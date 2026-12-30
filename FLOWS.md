# How the factory handles work

These diagrams describe the [proposed workflows](SPEC.md). Start with [the whole factory](README.md#how-the-factory-works) or pick a situation below. A white robot on a blue **AI check** badge means an agent weighs the evidence and explains its judgment. A purple person marks a human decision. The agent carries it out. **Rule** marks a check the workflow can repeat from recorded facts.

- **Set up** · [Onboard a repository](#onboard-a-repository)
- **Plan work** · [Handle external inputs](#handle-external-inputs) · [Turn a request into issues](#turn-a-request-into-issues) · [File or reuse an issue](#file-or-reuse-an-issue) · [Evaluate an application change](#evaluate-an-application-change)
- **Deliver** · [Handle an issue autonomously](#handle-an-issue-autonomously) · [Check whether an agent can start](#check-whether-an-agent-can-start) · [Implement a change](#implement-a-change) · [Verify a bug fix](#verify-a-bug-fix)
- **Review** · [Decide whether the proof is enough](#decide-whether-the-proof-is-enough) · [Respond to a rejected change](#respond-to-a-rejected-change) · [Explain, merge and verify release](#explain-merge-and-verify-release)
- **Recover** · [Resume interrupted work](#resume-interrupted-work) · [Check a release](#check-a-release)
- **Improve** · [Find problems proactively](#find-problems-proactively) · [Turn feedback into a standard](#turn-feedback-into-a-standard) · [Test an idea from research](#test-an-idea-from-research)

## Handle an issue autonomously

With automatic pickup enabled, the triage agent checks the issue. When it is ready and permitted, the workflow hands it to a separate delivery agent. Every external action needs permission. If the owner cannot publish a PR, they keep the draft local and explain what is missing.

![The triage agent hands ready work to the delivery agent. Another agent checks the proof. A failed check returns the work for correction. A verified change still needs permission to merge.](diagrams/autonomous.svg)

If the agent cannot merge automatically, follow the [release guide](#explain-merge-and-verify-release). If access is denied, the agent pauses and asks a person. A live release needs its own explicit instruction. See [triage](#check-whether-an-agent-can-start) and [review](#decide-whether-the-proof-is-enough) for earlier steps. The [review diagram](workflow.svg) shows exactly what a trivial change can skip.

## Onboard a repository

**What can the factory safely do here?**

![Learn the product. Trace merges and deployments. Could this reach production or users? No — Set merge and test deployment limits. Yes — Require release approval. Unknown — Ask a person to clarify the destination.](diagrams/setup.svg)

Set up each repository once. Reuse its settings and recheck affected capabilities when they change. Two checkouts should run the same journey with separate sample data. Trigger a controlled failure outside production and confirm it reaches the operator. Repeat setup without overwriting personal choices. Ask before switching tools or creating a tracker. If a key journey has no useful way to measure quality, [suggest a small eval](#evaluate-an-application-change).

[Define delivery permissions](SPEC.md#delivery-permissions) separately for merging and deploying. Trace automatic jobs to the last destination. Set who can authorize live releases and how the agent will request and record that decision. If no safe test target exists, propose one and leave deployments off until the maintainer authorizes setup and isolation is verified. Choose when agents can repair failures and when to send a direct message.

Next, [describe the first request](#turn-a-request-into-issues) or [pick up an existing issue](#check-whether-an-agent-can-start). [All scenarios](#how-the-factory-handles-work)

## Handle external inputs

**What happens when a customer report and an alert describe the same problem?**

![Check source and relevance, ignore repeats and keep private details local. Reuse matching issues even if unassigned. Investigate new leads before proposing work.](diagrams/inputs.svg)

A customer reports two invoices after a retry. Monitoring flags the same retry. The agent checks for a matching issue and links the observations privately. Reuse a matching issue even if nobody owns it yet. Notify the owner if assigned. Only file a new bug when there is no match, the failure reproduces with synthetic data and the project allows filing. A repeat notification creates no new work.

A failing check belongs to its revision. A technique found on X goes to [an experiment](#test-an-idea-from-research). Neither can authorize a merge.

[See how to route each input](SPEC.md#handle-external-inputs) · [File or reuse an issue](#file-or-reuse-an-issue) · [All scenarios](#how-the-factory-handles-work)

## Turn a request into issues

**What does “let people export invoices” mean?**

![Start with the request. Describe a result you can check. Is the goal clear enough to write an issue? Clear enough — Draft one issue per usable outcome. Still unclear — Ask one question that changes scope.](diagrams/request.svg)

“Should the export include all invoices or only the filtered results?” changes the work. Once the answer is clear, write a concrete check. For example, selecting March should export March invoices and exclude April. Keep one issue for a single usable outcome. Link separate outcomes in dependency order.

Next, [check for existing issues](#file-or-reuse-an-issue). [All scenarios](#how-the-factory-handles-work)

## File or reuse an issue

**Does this need a new issue?**

![Draft the smallest useful issue. Search open and closed issues. Is the same outcome already tracked? New work — Post only with permission. Already tracked — Reuse the issue. Flag any conflict.](diagrams/file.svg)

Requests, sweep findings, approved improvements and failures go through [intake](SPEC.md#shared-issue-tracker). With permission, update a matching ticket or file a new one.

An existing “Export filtered invoices” issue can cover March. A separate “Schedule a monthly email” request has its own outcome. Remove private details before posting. Keep drafts local without permission. A closed bug needs confirmed recurrence before reopening. Intake ends here. Saving an issue leaves the current owner in place. Filing it grants no permission to implement it.

Next, [check whether work can begin](#check-whether-an-agent-can-start). [All scenarios](#how-the-factory-handles-work)

## Check whether an agent can start

**What happens when someone opens an issue?**

![The triage agent checks the issue. If ready and permitted, the workflow hands the issue and evidence to a different delivery agent. Otherwise, triage records the reason and stops.](diagrams/claim.svg)

A maintainer opens “Export filtered invoices” directly. With [automatic pickup](SPEC.md#automatic-issue-pickup) enabled, intake adds context to that issue. The triage agent discovers that the export depends on unfinished date filters. It records the blocker and waits.

When the filters are ready, the triage agent rechecks the request. If work is permitted, the workflow passes the ticket, filter examples and expected export to a delivery agent. That agent builds and tests the export. A repeated notification resumes the same run.

Next, [implement a change](#implement-a-change) or [investigate a bug](#verify-a-bug-fix). [All scenarios](#how-the-factory-handles-work)

## Evaluate an application change

**How would we know if invoice search got better?**

![Find a useful comparison or suggest one. Run the same cases on both versions. If the goal is met and protected cases still pass, show the evidence. Otherwise report the gap.](diagrams/evals.svg)

Suppose the app uses a simple text search. The agent finds a test for an empty query but nothing that measures relevance. It suggests ten synthetic searches with known answers. The goal is at least two more correct first results, with every exact invoice number still working.

| Illustrative result | Original | Proposed |
| --- | --- | --- |
| Exact numbers | 4 of 4 | 3 of 4 |
| Names and partial queries | 2 of 6 | 5 of 6 |
| **Right invoice first** | **6 of 10** | **8 of 10** |

In this example, three searches improved, one exact lookup broke and six outcomes stayed the same. The total reached the target, but the broken lookup rules out accepting this change. Fix it and repeat the same comparison.

[How to run an application eval](SPEC.md#application-evals) · [Review the evidence](#decide-whether-the-proof-is-enough) · [All scenarios](#how-the-factory-handles-work)

## Implement a change

**What should the agent do before opening a PR?**

![Agree on the proof. Reuse what fits and make the change. Do the checks pass on the whole change? Yes — Recheck overlap and assess final risk. No — Fix the failure. Run the checks again.](diagrams/build.svg)

For an improvement, [capture the baseline](#evaluate-an-application-change) before editing. Use an existing export service if it fits. Give helpers independent tasks and keep one accountable owner. Check the combined change for new warnings and conflicts before opening a PR. If the task grew, reassess the risk. Track unrelated findings separately. For a bug, complete independent replay before accepting the proof.

Next, [review the evidence](#decide-whether-the-proof-is-enough). [All scenarios](#how-the-factory-handles-work)

## Verify a bug fix

**Did the fix solve the reported problem?**

![Start from the original report. Have a verifier try both versions. Did the fix solve the reported problem? Confirmed — Send both results for evidence review. Failed or disputed — Return failed fixes. Resolve disputes.](diagrams/bugs.svg)

If nobody can reproduce the original failure, stay in investigation. After the fix, retrying one request should save one invoice. Two distinct requests must still save two. If results differ, repeat with the author’s steps and resolve the discrepancy. This replay applies even to trivial bugs. Send a confirmed failure back to the author.

Next, [review the evidence](#decide-whether-the-proof-is-enough). [All scenarios](#how-the-factory-handles-work)

## Decide whether the proof is enough

**Can this change go to the maintainer?**

![AI check — Assess risk and review the evidence. Rule — Did all required reviews pass? Accepted — Explain the result to a fresh reader. Rejected — Return findings or gaps to the author.](diagrams/proof.svg)

A blocking review finding stops the change even if all stated claims are true. Only a trivial change allowed by policy may skip independent code review. A loaded page cannot prove a link reached the right section. Show the destination. Use screenshots for visible differences, video for a sequence, or requests and stored results for a service.

If accepted, [prepare the handoff](#explain-merge-and-verify-release). Otherwise, [return the finding](#respond-to-a-rejected-change). [All scenarios](#how-the-factory-handles-work)

## Respond to a rejected change

**Who gets another attempt?**

![Name the unresolved problem. Give the author up to two attempts. Is the finding resolved? Yes — Review the current revision and proof. Still blocked — A new agent tries once. Escalate if it fails.](diagrams/repair.svg)

Stop on the first successful correction. Escalate only if the fresh attempt also fails. A provider outage leaves the task pending. A changed revision needs a current verdict, even when earlier observations are still relevant.

After a correction, [assess the new evidence](#decide-whether-the-proof-is-enough). [All scenarios](#how-the-factory-handles-work)

## Explain, merge and verify release

**Who decides whether to ship?**

![The delivery agent checks where a merge could lead and which permissions apply. The workflow enforces current permissions. If the destination is unclear or access is denied, pause and ask a person. For production or any action that could reach real users, you approve the exact release. The agent rechecks permissions, executes it once and verifies the result. On an authorized isolated branch, the agent merges minor, low-risk work automatically or merges after approval and resolution of concerns.](diagrams/release.svg)

**Same branch, different decisions.** A reviewed typo fix can merge quietly on an authorized branch that stops at testing. A new billing system on that branch needs a human decision even if every test passes. So does a one-line fix if the agent is unsure which invoices it will change. The agent leaves the PR open, shows the evidence and explains the concern.

If the person declines, stop. Once the concern is resolved and the person approves that revision, the agent rechecks permissions and isolation, then merges. If the destination is unclear or access is denied, the agent asks a person to clarify the destination or resolve access. It checks again before acting.

**When a merge goes live.** Even for the typo, the agent tells you which version would reach customers and what could go wrong. It asks, “Merge version 42 and release it to production?” If you confirm, the agent rechecks the version, destination and permissions, then merges and verifies the rollout. You never need to run a deployment command. An ordinary PR approval leaves the release on hold.

Keep the explanation and evidence with the work. [Contact the user](SPEC.md#when-to-contact-the-user) for risk, impact, requested updates or decisions. Before each action, [check what it triggers and who can start it](SPEC.md#delivery-permissions).

After merge, [check the release](#check-a-release). If interrupted, [resume from the last confirmed step](#resume-interrupted-work). [All scenarios](#how-the-factory-handles-work)

## Resume interrupted work

**Did the last action already happen?**

![Load the last confirmed step. Check the destination. Can you confirm what happened? Confirmed — Reuse the result or retry if safe and absent. Uncertain — Pause and resolve the mismatch.](diagrams/resume.svg)

After a timeout while creating a PR, look for the matching PR first. If it exists, resume its missing review once. If it definitely does not exist, recheck permission before retrying. If multiple matches exist, seek clarification. Apply the same rule to issues, merges and notifications. If a live release was already requested, check its status before doing anything else. A new attempt needs a fresh release instruction.

Continue [the existing run](#handle-an-issue-autonomously) with its owner and completed steps intact. [All scenarios](#how-the-factory-handles-work)

## Find problems proactively

**Should a sweep open an issue?**

![Investigate a signal. Try to reproduce the problem. Is there a confirmed defect? Yes — Find a match before filing or reopening. Unconfirmed — Keep investigating. Avoid a false report.](diagrams/sweep.svg)

A quiet error feed might mean that reporting stopped. Verify the signal separately. Confirmed findings from a scheduled or targeted sweep enter normal issue handling. Check the original symptom again after release.

Next, [file or reuse an issue](#file-or-reuse-an-issue). [All scenarios](#how-the-factory-handles-work)

## Turn feedback into a standard

**Can the project prevent a repeat mistake?**

![Find a recurring review comment. Try the simplest prevention. Does it catch only the right cases? Useful — Seek approval. Monitor false alarms. Too noisy — Refine it or keep a focused review.](diagrams/rules.svg)

A check for duplicate invoices should catch a retry that creates a second invoice and allow two distinct orders. Measure the cost and missed cases. Propose retiring checks that no longer help. Keep judgment with a reviewer when a reliable rule is unavailable.

Once approved, [file or update an issue](#file-or-reuse-an-issue) for [agent pickup](#check-whether-an-agent-can-start). For broader proposals, [compare the alternatives](#test-an-idea-from-research). [All scenarios](#how-the-factory-handles-work)

## Test an idea from research

**Would a new technique actually help?**

![Start with a hypothesis. Compare the same tasks both ways. Do independent results support it? Supported — Propose adoption. Wait for approval. No clear benefit — Keep current policy. Record the limits.](diagrams/research.svg)

An opt-in sweep might find an idea on X or in a repository. Treat posts as leads. Test repeated runs with hidden faults, interruptions and cases that need no changes. A faster model that misses a defect fails the comparison. Keep watchlist and policy changes subject to approval.

After approval, [file or update an issue](#file-or-reuse-an-issue) for [agent pickup](#check-whether-an-agent-can-start). [All scenarios](#how-the-factory-handles-work)

## Check a release

**What happens after a merge or deployment?**

![The agent uses approved checks to verify the version and outcome in the intended environment. If another deployment is required, such as production after staging, recheck the destination and permissions first. Finish only when every required step has passed. Route failures back to intake.](diagrams/delivery.svg)

The agent uses approved checks and links the evidence for each step to the ticket or PR. Suppose the change passes in staging and the plan also calls for production. The agent keeps the issue open, checks the production risks and permissions, and asks you to approve that release. Once you confirm, the agent deploys and verifies the change in production. If staging is the final required step, the agent finishes there.

While a deployment runs, the agent watches it without starting another one. A failed default-branch build or deployment goes through [intake](SPEC.md#shared-issue-tracker). The triage agent checks the failure and hands [authorized repairs](SPEC.md#repair-a-failed-build-or-deployment) to the delivery agent. For example, if the latest main build fails after a rename, the agent can fix the reference and repeat the build. Duplicate alerts reuse the same investigation. The fix goes through normal review and delivery checks. For a production retry or rollback, the agent needs a new instruction from you. It then runs the approved action and verifies recovery.

Log quiet recoveries on the ticket. Alert the user promptly about possible impact or a blocker. Follow up with the verified outcome.

A release can succeed while the original bug persists. If a customer still gets a duplicate invoice, check for a recurrence. Investigate with approved observations and reproduce outside production. Obtain permission before any recovery action that requires it.

If the symptom returns, [investigate the signal](#find-problems-proactively). [All scenarios](#how-the-factory-handles-work)
