import { afterEach, expect, setDefaultTimeout, test } from "bun:test"
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const cli = resolve(import.meta.dir, "../src/cli.ts")
const guideLink = "\n[Respond to a rejected change](FLOWS.md#respond-to-a-rejected-change)\n"
const roots: Array<string> = []

// Each test starts many CLI processes.
setDefaultTimeout(30_000)

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true })
})

const start = (root: string, args: Array<string>, env: Record<string, string> = {}) =>
  Bun.spawn(["bun", cli, ...args], {
    cwd: root,
    env: { ...process.env, FACTORY_TOKEN: "", ...env },
    stdout: "pipe",
    stderr: "pipe",
  })

const run = async (root: string, args: Array<string>, token = "") => {
  const child = start(root, args, { FACTORY_TOKEN: token })
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { code, stdout, stderr, json: () => JSON.parse(stdout) }
}

const git = (root: string, ...args: Array<string>) => {
  const result = Bun.spawnSync(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd: root })
  if (!result.success) throw new Error(result.stderr.toString())
}

const initialize = async (state = "open") => {
  const root = mkdtempSync(join(tmpdir(), "factory-test-"))
  roots.push(root)
  git(root, "init", "-q", "-b", "main")
  writeFileSync(join(root, ".gitignore"), ".factory/\n")
  writeFileSync(join(root, "README.md"), "# Sample\n")
  writeFileSync(join(root, "FLOWS.md"), "# Flows\n\n## Implement a change\n\n## Respond to a rejected change\n\nFix it.\n")
  writeFileSync(join(root, "issue.json"), JSON.stringify({
    url: "https://example.com/issues/1",
    title: "Link the guide",
    state,
    updatedAt: "2026-01-01T00:00:00Z",
    body: "Readers cannot find the guide.",
  }))
  git(root, "add", ".")
  git(root, "commit", "-qm", "Baseline")
  const operator: string = (await run(root, ["init", "--issue", "issue.json"])).json().operatorToken
  return { root, operator }
}

const claimed = async () => {
  const { root, operator } = await initialize()
  expect((await run(root, ["claim", "--owner", "builder", "--reviewer", "checker"], operator)).json().claimed).toBe(true)
  const token = async (role: string): Promise<string> => (await run(root, ["credential", role], operator)).json().token
  return { root, operator, owner: await token("owner"), reviewer: await token("reviewer") }
}

const submission = (proof: string, risk = "low") =>
  ["submit", "--risk", risk, "--risk-reason", "Only documentation", "--claim", "The link reaches the guide", "--proof", proof]

const verdict = (request: { requestId: string; revision: string }, decision: "accept" | "reject") => [
  "verdict", "--request", request.requestId, "--revision", request.revision, "--decision", decision,
  "--reason", decision === "accept" ? "The link landed on the heading." : "Opening a file does not follow the link.",
  ...(decision === "reject" ? ["--missing", "Follow the README link to its heading"] : []),
]

const recorded = async (root: string) => (await run(root, ["status", "--json"])).json()

test("a closed issue cannot be claimed, and a reset can start from the real issue snapshot", async () => {
  const { root, operator } = await initialize("closed")
  const claim = ["claim", "--owner", "builder", "--reviewer", "checker"]
  expect((await run(root, claim, operator)).json()).toMatchObject({ claimed: false, modelCalls: 0 })
  expect((await recorded(root)).run).toBeNull()
  expect((await run(root, ["reset"], operator)).code).toBe(0)
  const snapshot = resolve(import.meta.dir, "../fixtures/issue-2.json")
  const fresh = (await run(root, ["init", "--issue", snapshot])).json()
  expect((await run(root, claim, operator)).code).toBe(1)
  const result = (await run(root, claim, fresh.operatorToken)).json()
  expect(result.issueUrl).toBe("https://github.com/jesse-merhi/software-factory/issues/2")
  const usage = ["usage", "--key", "one", "--model", "sample", "--role", "owner", "--calls", "1"]
  for (const attempt of [usage, usage]) expect((await run(root, attempt, fresh.operatorToken)).code).toBe(0)
  expect((await recorded(root)).usage).toEqual([{ key: "one", role: "owner", model: "sample", calls: 1, costUsd: null }])
})

test("following a link to a different real heading fails before review", async () => {
  const { root, owner } = await claimed()
  appendFileSync(join(root, "README.md"), "\n[Respond to a rejected change](FLOWS.md#implement-a-change)\n")
  const result = await run(root, submission("link"), owner)
  expect(result.code).toBe(1)
  expect(result.json().detail).toContain("Implement a change")
  expect((await recorded(root)).run.requests).toEqual([])
})

test("concurrent claims produce one owner and an empty queue", async () => {
  const { root, operator } = await initialize()
  const claims = await Promise.all(["first", "second"].map((owner) =>
    run(root, ["claim", "--owner", owner, "--reviewer", "checker"], operator)
  ))

  const winners = claims.map((result) => result.json()).filter((result) => result.claimed)
  expect(winners).toHaveLength(1)
  expect((await recorded(root)).run.binding.owner).toBe(winners[0].owner)
  expect((await run(root, ["find"])).json()).toMatchObject({ eligible: [], modelCalls: 0 })
})

test("weak proof is rejected, corrected proof is accepted, and an edit blocks readiness again", async () => {
  const { root, operator, owner, reviewer } = await claimed()
  appendFileSync(join(root, "README.md"), guideLink)

  const weak = (await run(root, submission("document"), owner)).json()
  expect((await run(root, ["ready"])).code).toBe(1)

  // Neither the owner nor the operator can stand in for the reviewer.
  for (const token of [owner, operator]) {
    expect((await run(root, verdict(weak, "accept"), token)).code).toBe(1)
  }
  expect((await recorded(root)).run.requests[0].status).toBe("pending")

  expect((await run(root, verdict(weak, "reject"), reviewer)).code).toBe(0)
  const rejected = await run(root, ["status"])
  expect(rejected.stdout).toContain("Follow the README link to its heading")
  expect((await run(root, submission("document"), owner)).code).toBe(1)
  expect((await run(root, ["ready"])).code).toBe(1)

  const corrected = (await run(root, submission("link"), owner)).json()
  expect(corrected.revision).toBe(weak.revision)
  expect(corrected.requestId).not.toBe(weak.requestId)
  // A delayed retry of the rejected proof must not cancel its correction.
  expect((await run(root, submission("document"), owner)).code).toBe(1)
  expect((await recorded(root)).run.requests[1]).toMatchObject({ id: corrected.requestId, status: "pending" })
  expect((await run(root, verdict(weak, "accept"), reviewer)).code).toBe(1)
  expect((await run(root, verdict(corrected, "accept"), reviewer)).code).toBe(0)
  expect((await run(root, submission("document"), owner)).code).toBe(1)
  expect((await run(root, ["ready"])).code).toBe(0)
  expect((await run(root, submission("link"), owner)).json()).toMatchObject({
    outcome: "unchanged", requestId: corrected.requestId, ready: true,
  })

  const record = await recorded(root)
  expect(record.run.requests.map((request: { status: string }) => request.status)).toEqual(["rejected", "accepted"])
  for (const secret of [operator, owner, reviewer]) expect(JSON.stringify(record)).not.toContain(secret)

  appendFileSync(join(root, "README.md"), "One more line.\n")
  expect((await run(root, ["ready"])).code).toBe(1)
  expect((await run(root, verdict(corrected, "accept"), reviewer)).code).toBe(1)
  expect((await run(root, ["ready"])).code).toBe(1)
})

test("a verdict cannot accept files edited during review", async () => {
  const { root, owner, reviewer } = await claimed()
  const readme = join(root, "README.md")
  appendFileSync(readme, guideLink)
  const reviewed = readFileSync(readme)
  const request = (await run(root, submission("link"), owner)).json()

  appendFileSync(readme, "Unreviewed line.\n")
  const stale = await run(root, verdict(request, "accept"), reviewer)
  expect(stale.code).toBe(1)
  expect(stale.json().outcome).toBe("stale-verdict")

  // Restoring the old files must not bring the refused verdict back.
  writeFileSync(readme, reviewed)
  expect((await run(root, ["ready"])).code).toBe(1)
  const replacement = (await run(root, submission("link"), owner)).json()
  expect(replacement.revision).toBe(request.revision)
  expect(replacement.requestId).not.toBe(request.requestId)
  expect((await run(root, verdict(request, "accept"), reviewer)).code).toBe(1)
  expect((await run(root, ["ready"])).code).toBe(1)
  expect((await run(root, verdict(replacement, "accept"), reviewer)).code).toBe(0)
  expect((await recorded(root)).run.requests).toMatchObject([
    { id: request.requestId, status: "superseded" },
    { id: replacement.requestId, status: "accepted" },
  ])
})

test("policy blocks other files and high risk before any review is requested", async () => {
  const { root, owner } = await claimed()
  appendFileSync(join(root, "README.md"), guideLink)
  expect((await run(root, submission("link", "high"), owner)).json().outcome).toBe("vetoed")

  writeFileSync(join(root, "extra.txt"), "Outside the policy\n")
  const outside = await run(root, submission("link"), owner)
  expect(outside.code).toBe(1)
  expect(outside.json().detail).toContain("extra.txt")
  expect((await recorded(root)).run.requests).toEqual([])
})

test("a submission killed during its checks resumes as one review request", async () => {
  const { root, owner, reviewer } = await claimed()
  appendFileSync(join(root, "README.md"), guideLink)

  // Hold the required checks at their real Git boundary until the CLI is killed.
  const bin = join(root, ".factory/bin")
  const reached = join(root, ".factory/checks-started")
  mkdirSync(bin)
  writeFileSync(join(bin, "git"), `#!/bin/sh\ntouch '${reached}'\nwhile kill -0 $PPID 2>/dev/null; do sleep 0.05; done\n`)
  chmodSync(join(bin, "git"), 0o755)
  const interrupted = start(root, submission("link"), { FACTORY_TOKEN: owner, PATH: `${bin}:${process.env.PATH}` })
  while (!existsSync(reached)) {
    if (interrupted.exitCode !== null) throw new Error(await new Response(interrupted.stderr).text())
    await Bun.sleep(10)
  }
  interrupted.kill("SIGKILL")
  await interrupted.exited

  const pending = (await run(root, ["review"], reviewer)).json().request
  const repeated = (await run(root, submission("link"), owner)).json()
  expect(repeated).toMatchObject({ outcome: "unchanged", requestId: pending.id })
  expect((await recorded(root)).run.requests).toHaveLength(1)

  expect((await run(root, verdict(repeated, "accept"), reviewer)).code).toBe(0)
  expect((await run(root, ["ready"])).code).toBe(0)
})
