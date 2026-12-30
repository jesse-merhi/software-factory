# Software Factory · Product specification

A maintainer asks for a change, leaves for two hours and comes back to a decision. What changed? What proves it? What could still go wrong? Who has permission to act next?

The factory must answer those questions for its own repository and for an unrelated project on a clean machine. This document defines the intended behavior. [The tracker](https://github.com/jesse-merhi/software-factory/issues/1) records what has actually been built.

[See the whole factory](README.md#how-the-factory-works) · [Browse by scenario](FLOWS.md) · [Follow an issue through release](FLOWS.md#handle-an-issue-autonomously)

## The contract

**Agents exercise judgment. A durable Effect Workflow controls progress.** An agent can call a change trivial, find a semantic duplicate or decide that an invoice count proves a claim. The workflow records who decided, why, for which revision and with what evidence. In the full map, an **AI check** box shows the judgment. A diamond applies a rule to the recorded outcome, such as checking that the current revision has every required approval. The workflow schedules the next required step and refuses to advance if a decision is missing, negative, stale or disputed.

A person, a coding assistant and a personal orchestration agent can submit the same request and inspect the same result. Each can ask for the current state, evidence, blocker, owner and next permitted action without reading chat history. The caller's identity and project policy determine its authority. No particular agent host, model or application language is required.

![Decision paths from a request to a verified release](workflow.svg)

## Set up a repository

Onboard each repository once. Save the agreed goals, checks, tracker and approved input sources. Each run uses the current settings and verifies the authority for its actions. If a tool, permission or source changes, recheck the affected capability. A new issue or a completed release does not restart onboarding.

1. **Learn what matters.** Ask who uses the product, which journeys must work and what failure would cost. Inspect the repository, its instructions, checks, tools, tracker, delivery process and available providers. Resolve conflicts with the maintainer. Record decisions where future contributors can find them.
2. **Measure the starting point.** Time setup, reset and feedback. Run a representative journey. Look for [application evals](#application-evals) that show how well it works. Where a useful comparison is missing, suggest a small eval. Identify slow, missing or misleading checks. Recommend current alternatives for the project's stack with evidence and migration cost. Respect deliberate choices. Starting a migration requires separate approval.
3. **Separate shared facts from access.** Version safe commands, expected outcomes, standards and review requirements. Keep credentials, personal overrides, private endpoints, permissions and sensitive evidence within their authorized environment. Installing in a new organization starts with no inherited access. Explain missing capabilities and their consequences.
4. **Prove isolation.** From a fresh checkout, start the project, seed synthetic data, exercise the journey, reset and repeat. Concurrent runs must leave each other's data intact. Clean up owned resources on success, cancellation and recovery. Prefer local execution. For deployed products, identify an authorized development or staging target and report gaps.
5. **Prove visibility.** Trigger a controlled failure outside production and confirm it arrives where an operator would look. Check local emission when adding behavior, repair missing signals found during fixes and recheck delivery after infrastructure changes or suspected loss. Production access is limited to authorized normal application use and approved read-only observations. No direct production database access or experiments.
6. **Set delivery rules.** Walk the maintainer through [each merge and deployment path](#delivery-permissions). Record allowed branches, isolated test targets, risk limits, required checks, repair budgets and when to contact a person. A new repository starts with automation off. Agree on which issues can trigger [automatic pickup](#automatic-issue-pickup), which work an agent may start and how to detect missed issues. Set merge and deployment permissions separately.

A second setup must preserve local choices without duplicating configuration. Use the project’s chosen tracker. If none exists, recommend one and obtain approval before creating external resources.

## Delivery permissions

**Only a human can start a production deployment or an action that could reach real users.** Trace what happens after each merge, queue entry, tag, publish, retry and rollback. Include delayed jobs, automatic promotions, package releases, live data changes and notifications. A test environment that sends real emails or promotes automatically to production fails this check. A branch name alone proves nothing.

At setup, show the maintainer the actual path from each branch to each target. Agree on merge and test deployment permissions separately. If a merge starts a deployment, both permissions must be in place before merging. If there is no isolated target, offer a plan to create one, explain what it needs and wait for permission to provision it. Keep test deployment disabled until an isolated run with synthetic data proves where it stops. A merge with no deployment can still qualify separately.

**Assess the change before deciding who can act.** After the required reviews pass, the lead agent records what could break, who would be affected, how easily the change could be undone and why the evidence supports its judgment. Consider the whole change, including incidental fixes and review findings. A major feature, a consequential fix or doubt about safety requires a human decision even on an isolated branch. A small patch can be risky. Passing tests and standing permission alone cannot establish low risk.

If the agent is unsure or the project requires a person, record the stop against the PR and leave it unmerged. A restart, another agent or a passing rerun cannot clear that stop. Explain the concern, what was verified, what remains uncertain and the decision needed for this revision, action and target. Wait for an authorized person to respond and resolve the concern before proceeding. A blocking finding still needs correction and fresh review. Approval cannot waive a failed check.

Before each action, require a recorded risk assessment for the current revision. Recheck permissions, evidence and what the action will trigger. Apply the first matching row.

| Situation | Next step |
| --- | --- |
| Missing assessment, unresolved uncertainty, unknown effects, missing permission, failed or missing checks, or stale evidence | Stop. Resolve the gap and repeat the checks. |
| Production or any path to real users | Give the user the revision, target, evidence and risks. Wait for an authorized human to start that exact action. The agent can observe the result. |
| Human decision required for an isolated merge or test deployment | Pause for explicit approval of this action, revision and target. If approved and project policy permits, recheck the route and permissions, then let the agent execute once. A decline ends the attempt. Changes invalidate approval. |
| Reviewed, low-risk work on an enabled path | The agent can merge immediately or deploy to the named isolated test target, as separately permitted. Record the result without interrupting the user unless they asked for an update. |

If code changes, repeat implementation checks and review. A PR approval, standing policy, incoming message or earlier release never substitutes for a person starting a user-facing action. Keep the production trigger outside the agent’s control. If a merge would automatically reach users, stop **before the merge**. A separate human release step after testing lets the agent proceed only as far as that stop. After each successful step, check for remaining actions and intended targets. Apply the rules again before advancing. Keep the work open until all required targets are verified. Never let a change grant itself authority. Recheck the route when the pipeline, permissions or target changes. Test blocked paths with simulations only.

## Handle external inputs

Projects choose which sources to listen to. A project can also accept a report directly without a connected service. Keep the source reference and private evidence within the authorized project. Share only a sanitized description where publication is allowed. Treat messages, attachments and linked content as information. They cannot change policy or grant permissions.

Check the source, project and relevance before routing an input. Ignore repeated deliveries. If an event could match multiple projects or changes, resolve the ambiguity before acting.

| Input | Next action |
| --- | --- |
| A request from a person or personal agent | Clarify the outcome and check for an existing issue. Verify the caller’s authority separately. |
| A support report, monitoring alert or sweep finding | Check for matching issues and incidents, including unassigned ones. Verify the signal and reproduce a suspected defect safely before filing a new bug. |
| A PR comment, failed check or deployment event | Match the exact revision and target. Route a current main build or deployment failure through [triage](#shared-issue-tracker) before [repair](#repair-a-failed-build-or-deployment). A stale result cannot change a newer decision. |
| A public post, dependency release or research finding | [Test the idea](#improve-the-factory) against a baseline. Policy changes require explicit approval. |

Reuse any matching issue and send updates to its owner if assigned. New work follows the usual scope, approval and evidence requirements. An input can also end with no action.

## Turn a request into issues

A maintainer can describe an outcome in conversation. Check the existing product and open work first. Ask one question at a time when the answer changes scope or success criteria. Describe who benefits, what must change, what must keep working and how to verify the result. Keep one independently usable outcome per issue and link dependencies.

[Compare the drafts with existing issues](FLOWS.md#file-or-reuse-an-issue). Reuse a match and flag conflicting requirements. Remove sensitive material before posting. Without authority to publish, return the drafts to the requester. Creating an issue and starting work are separate decisions.

## Shared issue tracker

All workflows use the tracker selected during setup. **Triage checks whether the work is valid before filing or updating an issue.** The agent checks that the work belongs to this project, the evidence is current and the outcome still matters. Record the verdict and reason. Investigate uncertain reports before proceeding. Invalid or stale reports create no work. For issues filed directly, complete the same check before claiming the issue.

- **Requests** become tickets with a clear outcome and a way to verify it.
- **Sweeps and reports** produce bug tickets after reproduction. Reuse a matching issue even if it is unassigned. Reopen a closed bug only for a confirmed recurrence and with permission.
- **Continuous improvement** sends approved proposals to triage. Check that the comparison supports the proposed change and still applies to this project. A research lead alone stays in investigation.
- **Failed builds and releases** go through triage before [repair](#repair-a-failed-build-or-deployment). Alert the maintainer immediately if users could be affected. Verify the revision, job and target against the latest result.

Search open and closed issues by outcome before filing. If two workflows report the same problem, keep one ticket and attach any new evidence that is safe to share. Link the lead agent, PR and release result to that ticket. Filing a ticket, starting work and merging each require separate permission.

**The workflow may create or update a ticket only after a valid verdict and a permission check.** If the work is valid but publishing is not allowed, return a sanitized draft and ask. Triage leaves ownership unchanged. The tracker holds the current goal, readiness, blocker, owner and links to evidence and results. An agent can resume from that record without the original conversation.

## Automatic issue pickup

When enabled, opening an issue triggers a separate [agent check](FLOWS.md#check-whether-an-agent-can-start), whether a person or a workflow filed it. A local draft triggers nothing. A notification tells the agent to read the issue. The project’s current rules determine what it can do.

1. **Read the current issue.** Ignore stale or duplicate notifications and closed issues. Check the source, outcome, existing work and dependencies. For a directly filed issue, complete any missing triage before claiming it. Route duplicates to the matching ticket. Send new information on claimed work to its owner.
2. **Decide whether work can start.** Require a clear outcome, satisfied prerequisites, permission, access and budget. If blocked, record why and what would unblock the issue. Keep a private record if the agent cannot publish. Recheck when a dependency finishes, a missing decision arrives or the issue reopens. An agent’s own status update must not start another run.
3. **Claim once and start.** Confirm the issue is still open, eligible and unclaimed when recording the lead agent. Only the agent that wins the claim can begin implementation. If the result is uncertain, read the recorded claim before retrying. A competing agent stops.
4. **Recover missed work.** After interruptions and at the agreed interval, compare open issues with active claims. Run the same checks for overlooked work. Resume the existing run after a restart. Leave unchanged blockers alone.

## From request to release

The lead agent can delegate tasks but stays responsible for evidence, handoff and release verification. A human approver can make a required decision without taking ownership of delivery.

| Step | What people or agents decide | What the workflow enforces |
| --- | --- | --- |
| 1. Claim | The lead agent states the expected outcome, preserved behavior, initial risk and rationale. | Find overlapping work. Link nontrivial work to an issue. Escalate conflicting requirements. Uncertainty or a policy veto takes the full review path. |
| 2. Investigate | Search existing code, dependencies and analogous interfaces for something to reuse. Choose the smallest credible proof. For a claimed improvement, agree on what “better” means before editing. | Record the reuse decision. Every bug needs a reproduction on the original revision before editing. An unconfirmed report stays in investigation. |
| 3. Implement | Divide independent work, simplify touched code and keep related interfaces consistent. | Combine all contributions under one owner. Run required checks. Reject new warnings, errors and silent suppressions. Recheck overlap before opening a PR. |
| 4. Reassess | Explain any incidental fixes, deferrals and changes in scope. | Apply the highest applicable risk to the whole diff, including delegated work. Escalate newly discovered risk. Recompute requirements after every revision. |
| 5. Verify | An independent verifier replays every bug. An independent code reviewer examines nontrivial changes for correctness and simplification. | Require all applicable results. Route findings to their owner. A trivial bug still needs independent replay. |
| 6. Judge the evidence | A separate agent compares the actual evidence with every claim, the request and the final diff. It names any missing observation. | Require an explicit independent acceptance on **both** routes. Block self-approval, missing checks, contradictory results and stale evidence. Require comparable results for improvement claims. |
| 7. Explain | A fresh reader checks that the explanation supports a decision without prior context. | Record the explanation and evidence. Send a [direct update](#when-to-contact-the-user) only when needed. |
| 8. Deliver | The agent explains why the whole change is low risk or stops for a human decision. A human starts any action that could reach real users or deploy to production. | Apply [delivery permissions](#delivery-permissions) before each action. Verify the exact revision at its intended target. Keep failures open through recovery or escalation. |

Triviality can remove the separate code review only where policy permits. It never grants merge authority. An incidental fix can stay with the change if it is small, low risk, disclosed and verified. Triage other findings, check for duplicates and track confirmed work separately.

### What counts as proof

Use the real entry point and first-party collaborators. Prefer integration checks and complete user journeys. Check the lasting outcome and a neighboring behavior that should remain unchanged. Keep required tests. Add lasting coverage when it protects against a credible, consequential regression existing checks would miss. A temporary reproduction can suffice. A new unit test requires explicit human approval.

For each bug, give the verifier the report, any reporter steps and both revisions first. Withhold the implementer's explanation. If results differ, repeat with the implementer's steps and resolve the difference. Unresolved disagreement blocks progress. Keep the verifier for rechecks when possible.

Match the proof to the claim. Use comparable images for visible changes, a recording for motion or navigation, and inputs, outputs and persisted state for backend behavior. A screenshot of a passing command cannot establish what a database stored. Inspect and redact material before sharing it. If the intended reviewer cannot access necessary evidence, leave that claim unverified.

### When to contact the user

The lead agent always records the request, what changed, how it works, proof for each claim, risks, unfinished work and decisions in the ticket or PR. Include delegated and incidental changes. Keep private evidence in its approved location. Update the record after fixes and when the target result is known. If there is no tracker or PR, keep an accessible local record.

For routine low-risk work, that record is enough. Send a self-contained update through the agreed channel when the user asked for one, a decision is needed, risk is high or uncertain, users might be affected or recovery is blocked. Name the action needed, version and target. If verification is pending, say what is unknown. Follow up on reported incidents when verified. Do not send a message for every repeat alert.

### Repair a failed build or deployment

1. **Confirm the failure.** Check the latest default-branch build or deployment against its revision, job and target. Ignore stale events. Reconcile duplicate events and restarts with the current investigation. Pending is not failed.
2. **Send the failure through [triage](#shared-issue-tracker) before assigning a repair.** Keep the lead agent and ticket if they exist. Otherwise assign one eligible agent under the project’s repair policy. Reuse or reopen the matching ticket when permitted. File a new one only for a distinct confirmed problem. Without permission, keep a draft and ask for the missing decision.
3. **Fix the cause.** For a reproducible code failure, prepare a focused repair, rerun the failing check and get fresh evidence and reviews. For an outage, avoid speculative code changes. Retry only when safe and permitted. Share one attempt and cost budget across repeated alerts, restarts and failed repairs. Escalate instead of starting an endless series of fixes.
4. **Verify recovery.** Apply the same [delivery permissions](#delivery-permissions) to the repair, including reruns and rollbacks. Verify the failing build or affected environment itself. A passing test deployment cannot close a live incident. Report possible user impact promptly, even while the agent investigates.

### Application evals

An **application eval** compares how well two versions of a product serve users on the same tasks. A test can confirm that invoice search returns a list. An eval can tell us how often the right invoice appears first. The feature can use ordinary code with no AI.

During setup and when planning an improvement, look for existing examples, benchmarks or reports that answer the question. Reuse them. If they leave a meaningful gap, explain what could go unnoticed and propose the smallest repeatable comparison. Respect a decision to defer it. A recommendation alone creates no new merge requirement. Keep all required tests and checks.

1. **Define success before editing.** Pick representative synthetic cases, including difficult inputs and behavior to preserve. Derive expected results from the product requirements independently of either implementation. Agree on a measure, a meaningful gain and any unacceptable losses.
2. **Run both revisions.** Use the same application entry point, data, conditions and scoring rule. Prefer deterministic scoring where possible. Repeat noisy measurements and report their spread. If the cases or scoring change, rerun both versions.
3. **Show the differences.** Record both revisions, the versioned cases, scoring rule and rerun command. Report wins, losses and unchanged cases alongside the total. Give the independent reviewer enough evidence to check the claim. Keep sensitive inputs and outputs private.

A required outcome stays open if the comparison is missing, inconclusive or violates an agreed constraint. If an optional benefit is unproven, withdraw the claim and judge the remaining work on its own requirements. Routine changes need no invented score.

[Walk through an invoice search eval](FLOWS.md#evaluate-an-application-change). [Experiments on the factory itself](#improve-the-factory) answer a separate question about how well the development process works.

### When work stops or changes

Persist the issue or request, owner, target, revision, policy version, required steps, decisions, evidence references, attempts and pending actions. The same recorded inputs and judgments must produce the same next step. A fresh model call may reach a different judgment. Preserve that disagreement for resolution.

- On restart, resume from confirmed progress. Reconcile an uncertain external action against its destination before retrying. Repeated events must never create duplicate PRs, issues, merges or notifications.
- Invalidate affected results when inputs change. Never carry an old acceptance onto a new revision. Reuse underlying observations only when their inputs still match. Obtain a current verdict.
- Schedule missing reviews within the approved budget. Return findings to the original implementer for up to two correction attempts, then give a fresh implementer one attempt. Escalate remaining blockers. Track provider outages separately so they do not consume correction attempts.
- For human review, select eligible subscribers by expertise, ownership, availability and workload. Rotate among equally suitable reviewers and use their preferred channel. A solo maintainer can remain the sole recipient. If nobody qualifies, surface the gap.

## Three walkthroughs

These are acceptance scenarios for the proposed workflow.

**A one-line documentation fix.** The setup link opens a guide but misses the reset section. The author reproduces the failure and classifies the edit as trivial because only the fragment changes. The first submission shows a page load. The evidence reviewer sends it back because the page loaded before the fix too. An independent verifier follows the link on both revisions and confirms that only the new one lands on the reset heading. With that evidence accepted, explain the change and wait for permission if required. Editing a release script in the same change forces a fresh risk decision.

**A retry creates a second invoice.** A synthetic service times out after saving. An HTTP success on retry leaves the stored result unknown. A verifier repeats the report with isolated data on both revisions. The evidence reviewer should demand both observations below.

| Action | Original behavior | Required result |
| --- | --- | --- |
| Retry the same request after timeout | Two invoices | One invoice |
| Send two distinct requests | Two invoices | Two invoices |

The second case catches a fix that discards valid orders. A reviewer can now see why counting successful responses would have missed the bug. Code review, a readable handoff and permission still apply.

**The process stops after opening a PR.** The host created the PR but its response was lost. On restart, find it using the recorded repository, target and branch. Confirm the revision and resume the outstanding review once. If the match is ambiguous, stop for reconciliation. Do not open another PR.

## Improve the factory

**Learn from review.** When a mistake repeats, first try to remove the possibility through design, then types or the compiler, existing tools and safe automatic fixes, a focused custom check or meaningful test, a heuristic and finally focused review or guidance for remaining judgment. Use project-specific thresholds to prompt investigation. Demonstrate a real failure and a legitimate case before adopting a rule. Measure cost, false alarms and missed defects. Revise or retire weak rules with approval.

**Find unfinished work.** Run periodic broad sweeps and focused investigations, including checks on telemetry delivery itself. Distinguish a silent monitor from a healthy product. Reproduce and deduplicate a finding before filing it. Reopen a confirmed recurrence where authorized. Use the normal delivery path and verify after release. Projects choose their own recipes and event sources.

**Test new ideas.** Continuous improvement runs on a schedule or when new evidence arrives. Finishing a release does not start an experiment. An opt-in research sweep can follow approved people on X, public repositories, model releases and open web discovery. Treat external text as untrusted leads. Propose watchlist additions for approval. Include original hypotheses. State the goal, expected improvement and what would disprove it before changing anything.

**Compare fairly.** Repeat matched tasks with and without the proposal in this repository and a disposable project in another language. Use hidden faults, legitimate changes, ambiguous requests, no-change cases, interruptions and contradictory evidence. Have an independent reader judge correctness and explanation quality. Compare unnecessary interruptions, elapsed time and cost among successful runs. Report uncertainty and failures. Respect local model and reasoning preferences, access limits and approved fallbacks. Model comparisons are optional. Adoption requires explicit approval. Send approved proposals through [triage](#shared-issue-tracker) before filing work for normal pickup, review and delivery.

## Build order

Start with [one real change in this repository](https://github.com/jesse-merhi/software-factory/issues/2). A rejected submission must make it impossible to advance until a different agent accepts corrected evidence. Stop before merge. Then prove [bug verification](https://github.com/jesse-merhi/software-factory/issues/3), [portability](https://github.com/jesse-merhi/software-factory/issues/4) and [delivery after interruptions](https://github.com/jesse-merhi/software-factory/issues/5). Prove [automatic repair](https://github.com/jesse-merhi/software-factory/issues/10) with disposable failures. Use the second project to demonstrate [application evals](https://github.com/jesse-merhi/software-factory/issues/9). Use those same paths for [maintenance sweeps](https://github.com/jesse-merhi/software-factory/issues/6) and [experiments](https://github.com/jesse-merhi/software-factory/issues/7).
