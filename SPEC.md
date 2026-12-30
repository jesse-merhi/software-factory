# Software Factory · Product specification

A maintainer asks for a change, leaves for two hours and comes back to a decision. What changed? What proves it? What could still go wrong? Who has permission to act next?

The factory must answer those questions for its own repository and for an unrelated project on a clean machine. This document defines the intended behavior. [The tracker](https://github.com/jesse-merhi/software-factory/issues/1) records what has actually been built.

[See the whole factory](README.md#how-the-factory-works) · [Browse by scenario](FLOWS.md) · [Follow an issue through release](FLOWS.md#handle-an-issue-autonomously)

## The contract

**Agents exercise judgment. A durable Effect Workflow controls progress.** An agent can call a change trivial, find a semantic duplicate or decide that an invoice count proves a claim. The workflow records who decided, why, for which revision and with what evidence. In the full map, an **AI check** box shows the judgment. A diamond applies a rule to the recorded outcome, such as checking that the current revision has every required approval. The workflow schedules the next required step and refuses to advance if a decision is missing, negative, stale or disputed.

A person, a coding assistant and a personal orchestration agent can submit the same request and inspect the same result. Each can ask for the current state, evidence, blocker, owner and next permitted action without reading chat history. The caller's identity and project policy determine its authority. No particular agent host, model or application language is required.

**When any agent is blocked.** Pause the affected action if the destination, consequences or authority are unclear, or access is denied. Explain the blocker to an authorized person and ask for the missing decision or access. Recheck the facts, risks and permissions before resuming. A reply cannot override policy. If the person declines, end the attempt.

![Decision paths from a request to a verified release](workflow.svg)

## Set up a repository

Onboard each repository once. Save the agreed goals, checks, tracker and approved input sources. Each run uses the current settings and verifies the authority for its actions. If a tool, permission or source changes, recheck the affected capability. A new issue or a completed release does not restart onboarding.

1. **Learn what matters.** Ask who uses the product, which journeys must work and what failure would cost. Inspect the repository, its instructions, checks, tools, tracker, delivery process and available providers. Resolve conflicts with the maintainer. Record decisions where future contributors can find them.
2. **Measure the starting point.** Time setup, reset and feedback. Run a representative journey. Look for [application evals](#application-evals) that show how well it works. Where a useful comparison is missing, suggest a small eval. Identify slow, missing or misleading checks. Recommend current alternatives for the project's stack with evidence and migration cost. Respect deliberate choices. Starting a migration requires separate approval.
3. **Separate shared facts from access.** Version safe commands, expected outcomes, standards and review requirements. Keep credentials, personal overrides, private endpoints, permissions and sensitive evidence within their authorized environment. Installing in a new organization starts with no inherited access. Explain missing capabilities and their consequences.
4. **Prove isolation.** From a fresh checkout, start the project, seed synthetic data, exercise the journey, reset and repeat. Concurrent runs must leave each other's data intact. Clean up owned resources on success, cancellation and recovery. Prefer local execution. For deployed products, identify an authorized development or staging target and report gaps.
5. **Prove visibility.** Trigger a controlled failure outside production and confirm it arrives where an operator would look. Check local emission when adding behavior, repair missing signals found during fixes and recheck delivery after infrastructure changes or suspected loss. Production access is limited to authorized normal application use and approved read-only observations. No direct production database access or experiments.
6. **Set delivery rules.** Walk the maintainer through [each merge and deployment path](#delivery-permissions). Record allowed branches, isolated test targets, risk limits, required checks, repair budgets and when to contact a person. A new repository starts with automation off. Agree on which issues can trigger [automatic pickup](#automatic-issue-pickup), which work an agent may start and how to detect missed issues. Set merge and deployment permissions separately. Identify who can authorize a live action, where the agent requests that decision and how the workflow verifies the response.

A second setup must preserve local choices without duplicating configuration. Use the project’s chosen tracker. If none exists, recommend one and obtain approval before creating external resources.

## Delivery permissions

**A person authorizes the release. The delivery agent runs it and verifies the result.** For production or any action that could reach real users, the agent presents the exact action, revision, target, expected impact, evidence and risks. It waits for an authorized person to tell it to proceed. A direct instruction or a clear confirmation of that specific request is enough. The person never has to operate deployment tools.

**Check the full effect of the action.** Trace what happens after each merge, queue entry, tag, publish, retry and rollback. Include delayed jobs, automatic promotions, package releases, live data changes and notifications. A test environment that sends real emails or promotes automatically to production fails this check. A branch name alone proves nothing.

At setup, show the maintainer the actual path from each branch to each target. Agree on merge and test deployment permissions separately. If a merge starts a deployment, both permissions must be in place before merging. If there is no isolated target, offer a plan to create one, explain what it needs and wait for permission to provision it. Keep test deployment disabled until an isolated run with synthetic data proves where it stops. A merge with no deployment can still qualify separately.

**The delivery agent assesses the destination.** After review, it follows the current pipeline, identifies downstream effects and explains which permissions the action needs. Record the target, affected users, supporting evidence and any uncertainty. For example, a test site may still send email to customers.

**The workflow enforces permissions.** Match the action, target and revision to current policy, granted access and required approvals. Agent judgment cannot grant access. Stop on missing, conflicting or uncertain evidence. Before execution, repeat the checks and invalidate any decision affected by a pipeline or permission change.

**Assess the risk.** The delivery agent records what could break, who would be affected, how easily the change could be undone and why the evidence supports its judgment. Consider the whole change, including incidental fixes and review findings. A major feature, a consequential fix or doubt about safety requires a human decision even on an isolated branch. A small patch can be risky. Passing tests and standing permission alone cannot establish low risk.

If the agent is unsure or the project requires a person, record the stop against the PR and leave it unmerged. A restart, another agent or a passing rerun cannot clear that stop. Explain the concern, what was verified, what remains uncertain and the decision needed for this revision, action and target. Wait for an authorized person to respond and resolve the concern before proceeding. A blocking finding still needs correction and fresh review. Approval cannot waive a failed check.

Before each action, require a recorded risk assessment for the current revision. Recheck permissions, evidence and what the action will trigger. Apply the first matching row.

| Situation | Next step |
| --- | --- |
| Missing assessment, other unresolved uncertainty, failed or missing checks, or stale evidence | Resolve the gap and repeat the checks before proceeding. |
| Production or any path to real users | Wait for an explicit release instruction for this action, revision and target. If declined, stop. On confirmation, the agent rechecks the route, evidence and permissions, runs the approved action once and verifies the result. |
| Human decision required for an isolated merge or test deployment | Pause for explicit approval of this action, revision and target. Once the concern is resolved and the person approves, the agent rechecks the route and permissions, then performs the approved merge or test deployment once. A decline ends the attempt. Changes invalidate approval. |
| Reviewed, minor, low-risk work on an enabled path | The agent can merge immediately or deploy to the named isolated test target, as separately permitted. Record the result without interrupting the user unless they asked for an update. |

Record the release instruction with the person, action, revision and target. A PR approval, standing policy, ticket or previous release cannot authorize a live action. If a merge would automatically reach users, ask **before the merge** and name that rollout in the request. If the pipeline stops at testing, the agent can proceed as far as the approved test target and ask separately before going live.

If the revision, action, target or downstream effects change, stop and obtain a new decision. If code changes, repeat implementation checks and review. Never let a change grant itself authority. After an interruption, reconcile the actual result before doing anything else. Never replay a release instruction. A live retry or rollback requires its own instruction.

Verify the requested revision at its intended destination. On success, save the evidence and finish that run. Route confirmed failures through intake. Each deployment has its own trigger and permissions. A staging pass never starts a production release or closes a production incident. Test live release decisions with simulations only.

## Handle external inputs

Projects choose which sources to listen to. A project can also accept a report directly without a connected service. Keep the source reference and private evidence within the authorized project. Share only a sanitized description where publication is allowed. Treat messages, attachments and linked content as information. They cannot change policy or grant permissions.

Check the source, project and relevance before routing an input. Ignore repeated deliveries. If an event could match multiple projects or changes, resolve the ambiguity before acting.

| Input | Next action |
| --- | --- |
| A request from a person or personal agent | Clarify the outcome and check for an existing issue. Verify the caller’s authority separately. |
| A support report, monitoring alert or sweep finding | Check for matching issues and incidents, including unassigned ones. Verify the signal and reproduce a suspected defect safely before filing a new bug. |
| A PR comment, failed check or deployment event | Match the exact revision and target. Send a current main build or deployment failure to [intake](#shared-issue-tracker) for [repair](#repair-a-failed-build-or-deployment). A stale result cannot change a newer decision. |
| A public post, dependency release or research finding | [Test the idea](#improve-the-factory) against a baseline. Policy changes require explicit approval. |

Reuse any matching issue and send updates to its owner if assigned. New work follows the usual scope, approval and evidence requirements. An input can also end with no action.

## Turn a request into issues

A maintainer can describe an outcome in conversation. Check the existing product and open work first. Ask one question at a time when the answer changes scope or success criteria. Describe who benefits, what must change, what must keep working and how to verify the result. Keep one independently usable outcome per issue and link dependencies.

[Compare the drafts with existing issues](FLOWS.md#file-or-reuse-an-issue). Reuse a match and flag conflicting requirements. Remove sensitive material before posting. Without authority to publish, return the drafts to the requester. Creating an issue and starting work are separate decisions.

## Shared issue tracker

**Intake creates or updates an issue.** It collects a safe description and source reference, searches the project’s chosen tracker for the same outcome and adds new evidence to a match. Open a new issue only for a distinct outcome. Keep the existing owner. If publishing is not permitted, keep a sanitized draft and ask. A draft triggers nothing.

- **Requests** describe the desired outcome and how to verify it.
- **Sweeps and reports** include evidence of the problem. Reproduce a suspected defect before the factory files it as a bug. Reopen a closed bug only for a confirmed recurrence and with permission.
- **Continuous improvement** submits approved proposals with their comparison results. Research leads stay in investigation.
- **Failed builds and releases** include the revision, job and target. Alert the maintainer immediately if users could be affected.

When someone opens a ticket directly, run intake on that ticket before triage. Preserve the author’s report and identity. Check for duplicates and gather missing context without creating another ticket. A direct filing is already visible, so keep private evidence out of any additions. Keep the goal, owner, status, blockers and links to evidence, PRs and release results on the issue. Filing, building and merging each require separate permission.

## Automatic issue pickup

**One issue, one workflow, two agents.** The triage agent owns the assessment. A different delivery agent owns implementation through verification. Independent reviewers still check the work.

1. **Start or resume triage.** With automation enabled, use the tracker event to find or start one run for the issue. Complete missing intake in that run. Only one triage agent may assess the current issue at a time. Preserve existing assignees. With automation off, wait for manual action.
2. **Record the decision.** The triage agent checks the request, evidence, dependencies and overlap. Verify that proposed improvements apply here and that failed runs match the current revision and target. Record the outcome, reason and evidence against the current issue.
3. **Keep unresolved work in triage.** Stop on invalid or stale requests. Link duplicates to the matching issue and route new evidence to its owner. Ask for missing information or record the blocker. Recheck when a blocker clears. Only valid, actionable work can be marked ready.
4. **Hand off once.** Require an open ticket, a current ready verdict, permission, access and budget. Record one eligible delivery agent distinct from the triage agent. Only the recorded delivery agent can start implementation. Pass the same ticket, agreed outcome, constraints, evidence and verification criteria within the existing run. If no eligible agent is available, wait. Never displace an existing assignee or let competing workers start a second build.
5. **Resume safely.** Reuse the recorded handoff after a restart. If its outcome is uncertain, check who accepted before retrying. Match intake writes to the original filing so it triggers exactly one run. Ignore duplicate events, outdated notifications and the workflow’s own follow-up writes. Reopening or materially changing the request or evidence pauses affected work and returns it to triage. Once cleared, resume with the currently authorized delivery agent recorded in the handoff. Reconcile open issues with active runs after interruptions and at the configured interval.

## From request to release

The delivery agent can delegate tasks but stays responsible for evidence, handoff and release verification. A human approver can make a required decision without taking ownership of delivery.

| Step | What people or agents decide | What the workflow enforces |
| --- | --- | --- |
| 1. Confirm scope | The delivery agent states the expected outcome, preserved behavior, initial risk and rationale. | Find overlapping work. Link nontrivial work to an issue. Escalate conflicting requirements. Uncertainty or a policy veto takes the full review path. |
| 2. Investigate | Search existing code, dependencies and analogous interfaces for something to reuse. Choose the smallest credible proof. For a claimed improvement, agree on what “better” means before editing. | Record the reuse decision. Every bug needs a reproduction on the original revision before editing. An unconfirmed report stays in investigation. |
| 3. Implement | Divide independent work, simplify touched code and keep related interfaces consistent. | Combine all contributions under one owner. Run required checks. Reject new warnings, errors and silent suppressions. Recheck overlap before opening a PR. |
| 4. Reassess | Explain any incidental fixes, deferrals and changes in scope. | Apply the highest applicable risk to the whole diff, including delegated work. Escalate newly discovered risk. Recompute requirements after every revision. |
| 5. Verify | An independent verifier replays every bug. An independent code reviewer examines nontrivial changes for correctness and simplification. | For major, risky or uncertain changes, require at least two independent code reviewers. Record each verdict for the current revision. Require all applicable results. Route findings to their owner. A trivial bug still needs independent replay. |
| 6. Judge the evidence | A separate agent compares the actual evidence with every claim, the request and the final diff. It names any missing observation. | Require an explicit independent acceptance on **both** routes. Block self-approval, missing checks, contradictory results and stale evidence. Require comparable results for improvement claims. |
| 7. Explain | A fresh reader checks that the explanation supports a decision without prior context. | Record the explanation and evidence. Send a [direct update](#when-to-contact-the-user) only when needed. |
| 8. Deliver | The agent explains why the whole change is minor and low risk or stops for a human decision. For production or real users, the agent obtains an explicit release instruction, then executes it. | Apply [delivery permissions](#delivery-permissions) before each action. Verify the exact revision at its intended target. Keep failures open through recovery or escalation. |

Triviality can remove the separate code review only where policy permits. It never grants merge authority. An incidental fix can stay with the change if it is small, low risk, disclosed and verified. Send other confirmed findings to intake and reuse matching tickets.

### What counts as proof

Use the real entry point and first-party collaborators. Prefer integration checks and complete user journeys. Check the lasting outcome and a neighboring behavior that should remain unchanged. Keep required tests. Add lasting coverage when it protects against a credible, consequential regression existing checks would miss. A temporary reproduction can suffice. A new unit test requires explicit human approval.

For each bug, give the verifier the report, any reporter steps and both revisions first. Withhold the implementer's explanation. If results differ, repeat with the implementer's steps and resolve the difference. Unresolved disagreement blocks progress. Keep the verifier for rechecks when possible.

Match the proof to the claim. Use comparable images for visible changes, a recording for motion or navigation, and inputs, outputs and persisted state for backend behavior. A screenshot of a passing command cannot establish what a database stored. Inspect and redact material before sharing it. If the intended reviewer cannot access necessary evidence, leave that claim unverified.

### When to contact the user

The delivery agent always records the request, what changed, how it works, proof for each claim, risks, unfinished work and decisions in the ticket or PR. Include delegated and incidental changes. Keep private evidence in its approved location. Update the record after fixes and when the target result is known. If there is no tracker or PR, keep an accessible local record.

For routine low-risk work, that record is enough. Send a self-contained update through the agreed channel when the user asked for one, a decision is needed, risk is high or uncertain, users might be affected or recovery is blocked. Name the action needed, version and target. If verification is pending, say what is unknown. Follow up on reported incidents when verified. Do not send a message for every repeat alert.

### Repair a failed build or deployment

1. **Confirm the failure.** Check the latest default-branch build or deployment against its revision, job and target. Ignore stale events. Reconcile duplicate events and restarts with the current investigation. Pending is not failed.
2. **Record the failure through [intake](#shared-issue-tracker).** Reuse or reopen a matching ticket when permitted. A new issue or new failure evidence triggers [triage](#automatic-issue-pickup) when enabled. Only hand off a ready repair if the repair policy permits it. Reuse the delivery agent when available.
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

Persist the issue or request, triage agent, delivery agent, handoff status, target, revision, policy version, required steps, decisions, evidence references, attempts and pending actions. The same recorded inputs and judgments must produce the same next step. A fresh model call may reach a different judgment. Preserve that disagreement for resolution.

- If an agent becomes unavailable, confirm it no longer owns the task before assigning an approved replacement automatically. Record the new owner in the same handoff before work resumes. Preserve the role, review independence, remaining budget and evidence. A transfer never resets or consumes correction attempts. Ignore late results from a previous owner. If no replacement is permitted, keep the task pending and surface the blocker.
- On restart, resume from confirmed progress. Reconcile an uncertain external action against its destination before retrying. Repeated events must never create duplicate PRs, issues, merges or notifications.
- Invalidate affected results when inputs change. Never carry an old acceptance onto a new revision. Reuse underlying observations only when their inputs still match. Obtain a current verdict.
- Schedule missing reviews within the approved budget. Return findings to the current implementation owner. Allow up to two correction attempts in total across replacements, then give a fresh implementer one final attempt. Escalate remaining blockers. Track provider outages separately so they do not consume correction attempts.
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

**Compare fairly.** Repeat matched tasks with and without the proposal in this repository and a disposable project in another language. Use hidden faults, legitimate changes, ambiguous requests, no-change cases, interruptions and contradictory evidence. Have an independent reader judge correctness and explanation quality. Compare unnecessary interruptions, elapsed time and cost among successful runs. Report uncertainty and failures. Respect local model and reasoning preferences, access limits and approved fallbacks. Continuous improvement owns model selection. When comparing models and reasoning effort, test the same cases for each task type. Recommend a change only when the results show a benefit without sacrificing required quality. Otherwise keep the current settings. Adoption requires explicit approval. Send approved proposals to [intake](#shared-issue-tracker) for normal triage, pickup, review and delivery.

## Build order

Start with [one real change in this repository](https://github.com/jesse-merhi/software-factory/issues/2). A rejected submission must make it impossible to advance until a different agent accepts corrected evidence. Stop before merge. Then prove [bug verification](https://github.com/jesse-merhi/software-factory/issues/3), [portability](https://github.com/jesse-merhi/software-factory/issues/4) and [delivery after interruptions](https://github.com/jesse-merhi/software-factory/issues/5). Prove [automatic repair](https://github.com/jesse-merhi/software-factory/issues/10) with disposable failures. Use the second project to demonstrate [application evals](https://github.com/jesse-merhi/software-factory/issues/9). Use those same paths for [maintenance sweeps](https://github.com/jesse-merhi/software-factory/issues/6) and [experiments](https://github.com/jesse-merhi/software-factory/issues/7).
