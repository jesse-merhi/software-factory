import { SqliteClient } from "@effect/sql-sqlite-bun"
import { Database } from "bun:sqlite"
import { Console, Effect, FileSystem, Layer, Logger, Option, Path, Schema, Stdio, Terminal } from "effect"
import { Argument, CliConfig, Command, Flag, GlobalFlag } from "effect/cli"
import { ChildProcessSpawner } from "effect/process"
import { SqlClient } from "effect/sql/SqlClient"
import { execFileSync } from "node:child_process"
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto"
import { existsSync, mkdirSync, rmSync } from "node:fs"

import { assess, currentRequest, type Event, insertRun, Issue, loadRun, policy, type Run, saveRun } from "./tracker.ts"
import { Blocked, settle } from "./workflow.ts"

const stateFile = ".factory/state.db"
const blocked = (message: string) => Effect.fail(new Blocked({ message }))
const print = (value: unknown) => Console.log(JSON.stringify(value, null, 2))

type Role = "operator" | "owner" | "reviewer"

const hash = (token: string) => createHash("sha256").update(token).digest()

const issueToken = Effect.fnUntraced(function*(role: Role) {
  const sql = yield* SqlClient
  const token = randomBytes(24).toString("base64url")
  yield* sql`INSERT OR REPLACE INTO credential (role, hash) VALUES (${role}, ${hash(token).toString("hex")})`
  return token
})

const authorize = Effect.fnUntraced(function*(role: Role) {
  const sql = yield* SqlClient
  const [row] = yield* sql<{ hash: string }>`SELECT hash FROM credential WHERE role = ${role}`
  const token = process.env.FACTORY_TOKEN
  if (!row || !token || !timingSafeEqual(hash(token), Buffer.from(row.hash, "hex"))) {
    return yield* blocked(`Set FACTORY_TOKEN to the current ${role} token. Another role's token cannot do this.`)
  }
})

/** SQLite drops this lock when the process exits, even after a crash. */
const exclusive = Effect.acquireRelease(
  Effect.try({
    try: () => {
      mkdirSync(".factory", { recursive: true, mode: 0o700 })
      const lock = new Database(".factory/lock.db", { create: true })
      lock.run("PRAGMA busy_timeout = 30000")
      lock.run("BEGIN EXCLUSIVE")
      return lock
    },
    catch: (cause) => new Blocked({ message: `Another factory command is still running. ${cause}` }),
  }),
  (lock) => Effect.sync(() => lock.close()),
)

const openState = SqliteClient.layer({ filename: stateFile })

const withState = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  Effect.scoped(Effect.gen(function*() {
    yield* exclusive
    if (!existsSync(stateFile)) return yield* blocked("No local tracker here. Run `bun src/cli.ts init` first.")
    return yield* Effect.provide(effect, openState)
  }))

const loadIssue = Effect.gen(function*() {
  const sql = yield* SqlClient
  const [row] = yield* sql<{ data: string }>`SELECT data FROM issue`
  if (!row) return yield* blocked("The tracker has no issue. Run `reset`, then `init`.")
  return yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Issue))(row.data)
})

/** Loads the run and finishes whatever an interrupted command left behind. */
const resumeRun = Effect.gen(function*() {
  const run = yield* loadRun
  if (!run) return yield* blocked("Nobody has claimed the issue yet. Run `find`, then `claim`.")
  return run.incoming === null ? run : yield* settle(run)
})

const send = Effect.fnUntraced(function*(run: Run, event: Event) {
  const next = { ...run, incoming: event }
  yield* saveRun(next)
  return yield* settle(next)
})

/** Reports the latest event and fails the command if that event was blocked. */
const reportLast = Effect.fnUntraced(function*(run: Run, blockedOutcomes: ReadonlyArray<string>) {
  const { ready, summary, next } = assess(run)
  const last = run.history.at(-1)
  yield* print({ ...last, ready, summary, next })
  if (last && blockedOutcomes.includes(last.outcome)) process.exitCode = 1
})

const text = (name: string, description: string) =>
  Flag.String(name).pipe(Flag.withDescription(description), Flag.withSchema(Schema.NonEmptyString))

const init = Command.make("init", {
  issue: text("issue", "JSON snapshot of the issue").pipe(Flag.withDefault("fixtures/issue-2.json")),
}, Effect.fnUntraced(function*({ issue: file }) {
  const issue = yield* Effect.tryPromise({
    try: () => Bun.file(file).text(),
    catch: () => new Blocked({ message: `Cannot read the issue snapshot at ${file}.` }),
  }).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.fromJsonString(Issue))))
  yield* exclusive
  if (existsSync(stateFile)) return yield* blocked("The tracker already exists. Use `reset` to discard it.")
  yield* Effect.gen(function*() {
    const sql = yield* SqlClient
    const token = yield* sql.withTransaction(Effect.gen(function*() {
      yield* sql`CREATE TABLE issue (url TEXT PRIMARY KEY, data TEXT NOT NULL)`
      yield* sql`CREATE TABLE run (issue_url TEXT PRIMARY KEY REFERENCES issue (url), state TEXT NOT NULL)`
      yield* sql`CREATE TABLE credential (role TEXT PRIMARY KEY, hash TEXT NOT NULL)`
      yield* sql`CREATE TABLE usage (key TEXT PRIMARY KEY, role TEXT NOT NULL, model TEXT NOT NULL, calls INTEGER, cost_usd REAL)`
      yield* sql`INSERT INTO issue (url, data) VALUES (${issue.url}, ${JSON.stringify(issue)})`
      return yield* issueToken("operator")
    }))
    yield* print({ initialized: issue.url, operatorToken: token, note: "Shown once. Keep it away from both agents." })
  }).pipe(Effect.provide(openState))
}, Effect.scoped)).pipe(Command.withDescription("Create the local tracker from an issue snapshot and print the operator token"))

const reset = Command.make("reset", {}, Effect.fnUntraced(function*() {
  if (!existsSync(stateFile)) return yield* blocked("There is no local tracker to reset.")
  yield* exclusive
  yield* authorize("operator").pipe(Effect.provide(openState))
  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(stateFile + suffix)) rmSync(stateFile + suffix)
  }
  yield* print({ reset: true })
}, Effect.scoped)).pipe(Command.withDescription("Operator: delete the local tracker, run and tokens"))

const eligibility = Effect.gen(function*() {
  const issue = yield* loadIssue
  const run = yield* loadRun
  const reason = run ? `Already claimed by ${run.binding.owner}.` : issue.state === "open" ? null : "The issue is not open."
  return { issue, run, reason }
})

const find = Command.make("find", {}, () =>
  withState(Effect.gen(function*() {
    const { issue, reason } = yield* eligibility
    yield* print({
      eligible: reason === null ? [{ url: issue.url, title: issue.title }] : [],
      reason,
      modelCalls: 0,
    })
  }))).pipe(Command.withDescription("List open, unclaimed work without calling a model"))

const claim = Command.make("claim", {
  owner: text("owner", "Identity of the agent that will make the change"),
  reviewer: text("reviewer", "Identity of the different agent that will judge the evidence"),
  target: text("target", "Branch the change is meant for").pipe(Flag.withDefault("main")),
}, ({ owner, reviewer, target }) =>
  withState(Effect.gen(function*() {
    yield* authorize("operator")
    if (owner.trim().toLowerCase() === reviewer.trim().toLowerCase()) {
      return yield* blocked("The owner cannot review their own change. Name a different reviewer.")
    }
    const { issue, run: existing, reason } = yield* eligibility
    if (reason !== null) {
      if (existing) yield* settle(existing)
      return yield* print({ claimed: false, reason, runId: existing?.binding.runId ?? null, modelCalls: 0 })
    }
    const base = yield* Effect.try({
      try: () => execFileSync("git", ["rev-parse", "--verify", "HEAD"], { encoding: "utf8", stdio: "pipe" }).trim(),
      catch: () => new Blocked({ message: "Run this from a Git repository with at least one commit." }),
    })
    const run: Run = {
      binding: {
        runId: `run-${randomUUID()}`,
        issueUrl: issue.url,
        issueUpdatedAt: issue.updatedAt,
        owner: owner.trim(),
        reviewer: reviewer.trim(),
        target,
        policy: policy.id,
        base,
      },
      version: 0,
      incoming: null,
      requests: [],
      history: [],
    }
    yield* insertRun(run)
    yield* settle(run)
    yield* print({ claimed: true, ...run.binding, modelCalls: 0 })
  }))).pipe(Command.withDescription("Operator: claim eligible work and fix its owner, reviewer, target and base revision"))

const credential = Command.make("credential", {
  role: Argument.Literals("role", ["owner", "reviewer"]).pipe(Argument.withDescription("Role that will hold the token")),
}, ({ role }) =>
  withState(Effect.gen(function*() {
    yield* authorize("operator")
    const { binding } = yield* resumeRun
    yield* print({ role, identity: binding[role], token: yield* issueToken(role), note: "Shown once. Give it only to this agent." })
  }))).pipe(Command.withDescription("Operator: issue a role's token, replacing any earlier one"))

const submit = Command.make("submit", {
  risk: Flag.Literals("risk", ["low", "high"]).pipe(Flag.withDescription("Your risk judgment for the whole change")),
  riskReason: text("risk-reason", "Why you judged the risk that way"),
  claim: text("claim", "What the evidence is supposed to prove"),
  proof: Flag.Literals("proof", ["document", "link"]).pipe(
    Flag.withDescription("document: open the guide. link: follow the new link to its heading"),
  ),
}, (input) =>
  withState(Effect.gen(function*() {
    yield* authorize("owner")
    const run = yield* send(yield* resumeRun, { _tag: "Submission", ...input })
    yield* reportLast(run, ["vetoed", "checks-failed", "already-rejected"])
  }))).pipe(Command.withDescription("Owner: run the checks and request an independent review of this revision"))

const review = Command.make("review", {}, () =>
  withState(Effect.gen(function*() {
    yield* authorize("reviewer")
    const run = yield* resumeRun
    const request = currentRequest(run)
    if (request?.status !== "pending") return yield* blocked("No review is waiting for a verdict.")
    // The issue snapshot also describes the expected experiment outcomes.
    // Give the reviewer the independent requirement without those answers.
    const { url } = yield* loadIssue
    const requirement = "A reader following the new README link should reach the Respond to a rejected change heading in FLOWS.md."
    yield* print({ issue: { url, requirement }, policy, base: run.binding.base, request, state: assess(run) })
  }))).pipe(Command.withDescription("Reviewer: show the pending request, claim, evidence and diff"))

const verdict = Command.make("verdict", {
  requestId: text("request", "Request ID shown by review"),
  revision: text("revision", "Exact revision you reviewed"),
  decision: Flag.Literals("decision", ["accept", "reject"]).pipe(Flag.withDescription("Whether the evidence proves the claim")),
  reason: text("reason", "What the evidence does or does not prove"),
  missing: text("missing", "Specific proof the owner must supply. Required to reject").pipe(Flag.optional),
}, (input) =>
  withState(Effect.gen(function*() {
    yield* authorize("reviewer")
    const event = { _tag: "Verdict" as const, ...input, missing: Option.getOrNull(input.missing) }
    if ((event.decision === "reject") !== (event.missing !== null)) {
      return yield* blocked("Use --missing to name the proof you need when rejecting, and only when rejecting.")
    }
    const run = yield* resumeRun
    const request = run.requests.find(({ id }) => id === event.requestId)
    if (!request) return yield* blocked(`Unknown review request ${event.requestId}.`)
    if (request.revision !== event.revision) {
      return yield* blocked(`Request ${request.id} is for revision ${request.revision}, not ${event.revision}.`)
    }
    if (request.status !== "pending") {
      return yield* blocked(`Request ${request.id} is already ${request.status}. Its verdict cannot change.`)
    }
    yield* reportLast(yield* send(run, event), ["stale-verdict"])
  }))).pipe(Command.withDescription("Reviewer: accept or reject one request at one revision"))

const Usage = Schema.Struct({
  key: Schema.String,
  role: Schema.String,
  model: Schema.String,
  calls: Schema.NullOr(Schema.Int),
  costUsd: Schema.NullOr(Schema.Finite),
})

const loadUsage = Effect.gen(function*() {
  const sql = yield* SqlClient
  const rows = yield* sql`SELECT key, role, model, calls, cost_usd AS "costUsd" FROM usage ORDER BY rowid`
  return yield* Schema.decodeUnknownEffect(Schema.Array(Usage))(rows)
})

const nonNegative = Schema.isGreaterThanOrEqualTo(0)

const usage = Command.make("usage", {
  key: text("key", "Unique agent session ID, so repeating the command cannot count it twice"),
  role: Flag.Literals("role", ["owner", "reviewer"]).pipe(Flag.withDescription("Role the agent played")),
  model: text("model", "Model the agent actually used"),
  calls: Flag.Int("calls").pipe(
    Flag.withDescription("Model calls. Omit if unknown"),
    Flag.withSchema(Schema.Int.check(nonNegative)),
    Flag.optional,
  ),
  cost: Flag.Finite("cost-usd").pipe(
    Flag.withDescription("Estimated cost in US dollars. Omit if unknown"),
    Flag.withSchema(Schema.Finite.check(nonNegative)),
    Flag.optional,
  ),
}, ({ key, role, model, ...input }) =>
  withState(Effect.gen(function*() {
    yield* authorize("operator")
    yield* resumeRun
    const sql = yield* SqlClient
    const entry = { key, role, model, calls: Option.getOrNull(input.calls), costUsd: Option.getOrNull(input.cost) }
    yield* sql`INSERT OR IGNORE INTO usage (key, role, model, calls, cost_usd)
      VALUES (${key}, ${role}, ${model}, ${entry.calls}, ${entry.costUsd})`
    const saved = (yield* loadUsage).find((row) => row.key === key)
    if (JSON.stringify(saved) !== JSON.stringify(entry)) {
      return yield* blocked(`Usage for ${key} was already recorded with different values.`)
    }
    yield* print(entry)
  }))).pipe(Command.withDescription("Operator: record the model, calls and cost of a real agent session"))

const status = Command.make("status", {
  json: Flag.Boolean("json").pipe(Flag.withDescription("Print the full record as JSON"), Flag.withDefault(false)),
}, ({ json }) =>
  withState(Effect.gen(function*() {
    const issue = yield* loadIssue
    if (!(yield* loadRun)) {
      const next = "An operator must claim the issue."
      return yield* json ? print({ issue, run: null, ready: false, next }) : Console.log(`${issue.title}\n\nUnclaimed. ${next}`)
    }
    const run = yield* resumeRun
    const usage = yield* loadUsage
    const state = assess(run)
    if (json) return yield* print({ issue, policy, run, usage, ...state })
    const { binding } = run
    const request = currentRequest(run) ?? run.requests.at(-1)
    yield* Console.log([
      issue.title,
      issue.url,
      "",
      state.summary,
      `Next: ${state.next}`,
      "",
      `Owner: ${binding.owner}. Reviewer: ${binding.reviewer}. Target: ${binding.target}. Base: ${binding.base}`,
      `Policy ${binding.policy}: ${policy.rule}`,
      ...(request
        ? [
          "",
          `Latest review: ${request.id} (${request.status})`,
          `Revision: ${request.revision}`,
          `Risk: ${request.submission.risk}. ${request.submission.riskReason}`,
          `Claim: ${request.submission.claim}`,
          `Evidence: ${request.evidence}`,
          `Checks passed: ${request.checks.join("; ")}`,
        ]
        : []),
      "",
      "History:",
      ...run.history.map((entry) => `${entry.event}. ${entry.at} ${entry.actor}: ${entry.outcome}. ${entry.detail}`),
      "",
      "Agent usage reported by the operator:",
      ...(usage.length === 0 ? ["None recorded."] : usage.map((entry) =>
        `${entry.role}, ${entry.model}: ${entry.calls ?? "unknown"} calls, ${
          entry.costUsd === null ? "unknown cost" : `$${entry.costUsd}`
        }`
      )),
    ].join("\n"))
  }))).pipe(Command.withDescription("Explain the result, the evidence and the next decision"))

const ready = Command.make("ready", {}, () =>
  withState(Effect.gen(function*() {
    const state = assess(yield* resumeRun)
    yield* print(state)
    if (!state.ready) process.exitCode = 1
  }))).pipe(Command.withDescription("Exit 0 only if an independent reviewer accepted the files as they are now"))

const factory = Command.make("factory").pipe(
  Command.withDescription(
    "Block a small README change until a different agent accepts its evidence. State stays in .factory/. "
      + "Commands marked Operator, Owner or Reviewer read that role's token from FACTORY_TOKEN. "
      + "This tool never calls a model, contacts GitHub or merges.",
  ),
  Command.withExamples([
    { command: "bun src/cli.ts init", description: "Create the tracker and print the operator token" },
    { command: "bun src/cli.ts claim --owner builder --reviewer checker", description: "Claim the issue as the operator" },
    { command: "bun src/cli.ts credential reviewer", description: "Issue the reviewer's token as the operator" },
    { command: "bun src/cli.ts status", description: "See what happened and who acts next" },
  ]),
  Command.withSubcommands([init, find, claim, credential, submit, review, verdict, usage, status, ready, reset]),
)

// Only @effect/platform-bun ships full services. These commands use no prompts, file flags or child processes from them.
const unsupported = Effect.die(new Error("Interactive input is not supported"))
const CliServices = Layer.mergeAll(
  CliConfig.layer({ builtIns: [GlobalFlag.Help, GlobalFlag.Version, GlobalFlag.Completions, GlobalFlag.LogLevel] }),
  FileSystem.layerNoop({}),
  Path.layer,
  Stdio.layerTest({}),
  Layer.succeed(Terminal.Terminal, Terminal.make({
    columns: Effect.succeed(process.stdout.columns ?? 100),
    rows: Effect.succeed(process.stdout.rows ?? 24),
    size: unsupported,
    readInput: unsupported,
    readLine: unsupported,
    display: (output) => Effect.sync(() => process.stdout.write(output)),
  })),
  Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, ChildProcessSpawner.make(() => unsupported)),
)

await Command.runWith(factory, { version: "0.1.0" })(process.argv.slice(2)).pipe(
  Effect.catch((error) =>
    Effect.sync(() => {
      // Help already explains usage errors.
      if (error._tag !== "ShowHelp") console.error(`Error: ${error.message}`)
      process.exitCode = 1
    })
  ),
  Effect.provide([CliServices, Logger.layer([Logger.withConsoleError(Logger.formatSimple)])]),
  Effect.runPromise,
)
