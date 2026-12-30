import { createHash } from "node:crypto"
import { Effect, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"

import { inspectChange } from "./evidence.ts"

export const policy = {
  id: "readme-only-v1",
  rule: "Only README.md may change, and the owner must judge the risk low.",
}

export const Issue = Schema.Struct({
  url: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  state: Schema.String,
  updatedAt: Schema.NonEmptyString,
  body: Schema.String,
})

/** Fixed when the issue is claimed. Everything later is judged against it. */
export const Binding = Schema.Struct({
  runId: Schema.String,
  issueUrl: Schema.String,
  issueUpdatedAt: Schema.String,
  owner: Schema.String,
  reviewer: Schema.String,
  target: Schema.String,
  policy: Schema.String,
  base: Schema.String,
})
export type Binding = typeof Binding.Type

export const Proof = Schema.Literals(["document", "link"])

export const Submission = Schema.TaggedStruct("Submission", {
  risk: Schema.Literals(["low", "high"]),
  riskReason: Schema.NonEmptyString,
  claim: Schema.NonEmptyString,
  proof: Proof,
})

export const Verdict = Schema.TaggedStruct("Verdict", {
  requestId: Schema.String,
  revision: Schema.String,
  decision: Schema.Literals(["accept", "reject"]),
  reason: Schema.NonEmptyString,
  missing: Schema.NullOr(Schema.NonEmptyString),
})
export type Verdict = typeof Verdict.Type

export const Event = Schema.Union([Submission, Verdict])
export type Event = typeof Event.Type

export const Inspection = Schema.Union([
  Schema.TaggedStruct("Passed", {
    revision: Schema.String,
    files: Schema.Array(Schema.String),
    checks: Schema.Array(Schema.String),
    evidence: Schema.String,
    diff: Schema.String,
  }),
  Schema.TaggedStruct("Failed", { message: Schema.String }),
])
export type Inspection = typeof Inspection.Type

const ReviewRequest = Schema.Struct({
  id: Schema.String,
  submission: Submission,
  revision: Schema.String,
  files: Schema.Array(Schema.String),
  checks: Schema.Array(Schema.String),
  evidence: Schema.String,
  diff: Schema.String,
  status: Schema.Literals(["pending", "accepted", "rejected", "superseded"]),
  verdict: Schema.NullOr(Verdict),
})

export const Outcome = Schema.Literals([
  "review-requested",
  "unchanged",
  "already-rejected",
  "vetoed",
  "checks-failed",
  "accepted",
  "rejected",
  "stale-verdict",
])

const HistoryEntry = Schema.Struct({
  event: Schema.Int,
  at: Schema.String,
  actor: Schema.String,
  outcome: Outcome,
  requestId: Schema.NullOr(Schema.String),
  revision: Schema.NullOr(Schema.String),
  detail: Schema.String,
})

export const Run = Schema.Struct({
  binding: Binding,
  /** Events applied so far. */
  version: Schema.Int,
  /** Saved before the workflow is signalled, so a crash cannot lose it. */
  incoming: Schema.NullOr(Event),
  requests: Schema.Array(ReviewRequest),
  history: Schema.Array(HistoryEntry),
})
export type Run = typeof Run.Type

export const inspect = (base: string, proof: typeof Proof.Type): Inspection => {
  try {
    return { _tag: "Passed", ...inspectChange(process.cwd(), base, proof) }
  } catch (error) {
    return { _tag: "Failed", message: error instanceof Error ? error.message : String(error) }
  }
}

const policyVeto = (files: ReadonlyArray<string>, risk: string): string | null => {
  if (files.length === 0) return "Nothing has changed since the claim."
  const outside = files.filter((file) => file !== "README.md")
  if (outside.length > 0) return `The change touches files outside README.md: ${outside.join(", ")}.`
  return risk === "low" ? null : "The owner judged the risk high. This route only covers low-risk changes."
}

/** The review the run currently depends on. */
export const currentRequest = (run: Run) =>
  run.requests.find(({ status }) => status === "pending" || status === "accepted")

/** Applies one event using only recorded facts, so replay cannot change the answer. */
export const applyEvent = (run: Run, event: Event, inspection: Inspection, at: string): Run => {
  const record = (
    outcome: typeof Outcome.Type,
    detail: string,
    requests: Run["requests"] = run.requests,
    requestId: string | null = null,
  ): Run => ({
    ...run,
    version: run.version + 1,
    incoming: null,
    requests,
    history: [...run.history, {
      event: run.version + 1,
      at,
      actor: event._tag === "Submission" ? run.binding.owner : run.binding.reviewer,
      outcome,
      requestId,
      revision: inspection._tag === "Passed" ? inspection.revision : null,
      detail,
    }],
  })
  const superseded = run.requests.map((request) =>
    request.status === "pending" || request.status === "accepted"
      ? { ...request, status: "superseded" as const }
      : request
  )

  if (event._tag === "Verdict") {
    if (inspection._tag === "Failed" || inspection.revision !== event.revision) {
      return record(
        "stale-verdict",
        "The change was edited after this review was requested. Submit the current revision for a new review.",
        superseded,
        event.requestId,
      )
    }
    const status = event.decision === "accept" ? "accepted" as const : "rejected" as const
    return record(
      status,
      event.missing === null ? event.reason : `${event.reason} Still needed: ${event.missing}`,
      run.requests.map((request) => request.id === event.requestId ? { ...request, status, verdict: event } : request),
      event.requestId,
    )
  }

  if (inspection._tag === "Failed") return record("checks-failed", inspection.message, superseded)
  const veto = policyVeto(inspection.files, event.risk)
  if (veto) return record("vetoed", `${veto} Owner's risk judgment: ${event.risk}. ${event.riskReason}`, superseded)

  // Identical submissions share an ID, so retries reuse the review already requested.
  const id = `review-${
    createHash("sha256").update(JSON.stringify([
      run.binding.runId,
      inspection.revision,
      event.proof,
      event.claim,
      event.risk,
      event.riskReason,
    ])).digest("hex").slice(0, 16)
  }`
  const existing = run.requests.find((request) => request.id === id)
  if (existing?.status === "rejected") {
    return record("already-rejected", "This exact submission was already rejected. Correct the proof first.", superseded, id)
  }
  if (existing && existing.status !== "superseded") {
    return record("unchanged", `This submission already has a review: ${existing.status}.`, run.requests, id)
  }
  const { _tag: _, ...inspected } = inspection
  return record(
    "review-requested",
    `Risk ${event.risk}: ${event.riskReason}`,
    [
      ...superseded.filter((request) => request.id !== id),
      { id, submission: event, ...inspected, status: "pending", verdict: null },
    ],
    id,
  )
}

/** Compares the recorded review with the files as they are now. */
export const assess = (run: Run) => {
  const { binding } = run
  const request = currentRequest(run)
  const last = run.history.at(-1)
  if (!request) {
    return {
      ready: false,
      summary: last ? `Blocked: ${last.outcome}. ${last.detail}` : "Claimed. Nothing has been submitted for review yet.",
      next: `${binding.owner} (owner) must submit ${last ? "a corrected change or proof" : "the change with its proof"}.`,
    }
  }
  const inspection = inspect(binding.base, request.submission.proof)
  const problem = inspection._tag === "Failed"
    ? `checks now fail: ${inspection.message}`
    : inspection.revision !== request.revision
    ? "the change was edited after this review was requested"
    : policyVeto(inspection.files, request.submission.risk)
  if (problem) {
    return {
      ready: false,
      summary: `Blocked: the ${request.status} review no longer applies because ${problem}.`,
      next: `${binding.owner} (owner) must submit the current revision for a new review.`,
    }
  }
  return request.status === "pending"
    ? {
      ready: false,
      summary: "Waiting for independent review. Required checks passed, but nobody has accepted the evidence.",
      next: `${binding.reviewer} (reviewer) must accept or reject ${request.id}.`,
    }
    : {
      ready: true,
      summary: `Ready locally: ${binding.reviewer} accepted the evidence for this exact revision.`,
      next: "A maintainer still decides whether to merge. This tool never merges.",
    }
}

const decodeRun = Schema.decodeUnknownEffect(Schema.fromJsonString(Run))
const encodeRun = Schema.encodeEffect(Schema.fromJsonString(Run))

/** The state database holds one issue and at most one run. */
export const loadRun = Effect.gen(function*() {
  const sql = yield* SqlClient
  const [row] = yield* sql<{ state: string }>`SELECT state FROM run`
  return row ? yield* decodeRun(row.state) : null
})

/** Fails if the issue already has a run, which is what makes the claim exclusive. */
export const insertRun = Effect.fnUntraced(function*(run: Run) {
  const sql = yield* SqlClient
  yield* sql`INSERT INTO run (issue_url, state) VALUES (${run.binding.issueUrl}, ${yield* encodeRun(run)})`
})

export const saveRun = Effect.fnUntraced(function*(run: Run) {
  const sql = yield* SqlClient
  yield* sql`UPDATE run SET state = ${yield* encodeRun(run)} WHERE issue_url = ${run.binding.issueUrl}`
})
