# Software Factory

A portable way to take a request from an issue to a verified release. A reader who missed the entire conversation should be able to decide whether to ship the change.

**Design stage.** There is no installer or automated enforcement yet.

- [Read the product specification](SPEC.md) and see [how the workflow handles missing proof](SPEC.md#three-walkthroughs).
- [Start with the first working increment](https://github.com/jesse-merhi/software-factory/issues/2). Even a one-line change needs an independent check of its evidence.
- [Follow the work](https://github.com/jesse-merhi/software-factory/issues). Use synthetic examples in public reports. Keep private code, credentials, logs and customer data out of issues and attachments.

## How the factory works

[Open the full map](factory.svg) and follow the arrows into the shared issue tracker. A white robot on a blue **AI check** badge means an agent weighs the evidence and explains its judgment. A purple person marks a handoff to a human. At a diamond, the workflow applies a rule to recorded facts. For example, a reviewer judges whether the evidence supports a claim. The workflow checks whether every required reviewer accepted the current revision.

**Intake** files new work or adds context to a matching ticket. If you open an issue directly, intake uses that same ticket. Without permission to post, the agent keeps a private draft.

**One agent owns the issue from triage onward.** With automation enabled, the agent checks validity, evidence and dependencies. It records any blocker and resumes when the blocker clears. It builds only when the issue is ready and the project permits the work. [See how pickup works](SPEC.md#automatic-issue-pickup).

If a failed build or release could affect users, alert the maintainer immediately. Keep the existing ticket and lead agent when possible.

During [setup](SPEC.md#delivery-permissions), choose which minor, low-risk changes agents can merge and which isolated test environments they can deploy to. The agent records the evidence without sending routine messages.

**Who merges?** For an authorized branch that cannot reach real users, the agent assesses the whole change after review.

- **Minor and low risk** — The agent merges automatically when project rules allow it.
- **Major, risky or uncertain** — The agent shows you the risk and evidence. If you approve that revision and the concern is resolved, the agent rechecks permissions and merges. If you decline, it stops.

Only a person can start production or any action that could reach real users. This includes a merge that ships hours later and a test site that emails customers. Unknown effects block the action.

After each action, the agent verifies the outcome. The workflow tracks which targets still need a result.

![Intake handles new requests and direct filings. One agent triages the issue and builds only when allowed. After independent review, the agent merges eligible minor, low-risk changes automatically or waits for a person to approve the merge. Live actions require human initiation. Verify results and route failures back to intake.](factory.svg)

## Where do I start?

- **New repository** · [Set up the project](FLOWS.md#onboard-a-repository)
- **An idea in my own words** · [Turn requirements into issues](FLOWS.md#turn-a-request-into-issues)
- **A report, alert or outside idea** · [Decide what needs attention](FLOWS.md#handle-external-inputs)
- **An open issue** · [Let an agent take it through release](FLOWS.md#handle-an-issue-autonomously)
- **A request to improve a feature** · [Compare the old and new behavior with an application eval](FLOWS.md#evaluate-an-application-change)
- **A change awaiting review** · [Check the evidence](FLOWS.md#decide-whether-the-proof-is-enough)
- **A run that stopped** · [Recover without duplicating work](FLOWS.md#resume-interrupted-work)
- **Ongoing improvement** · [Find defects](FLOWS.md#find-problems-proactively), [prevent repeat mistakes](FLOWS.md#turn-feedback-into-a-standard) or [test a new idea](FLOWS.md#test-an-idea-from-research)

[Browse all workflow diagrams](FLOWS.md)
