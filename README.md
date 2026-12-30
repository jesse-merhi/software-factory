# Software Factory

A portable way to take a request from an issue to a verified release. A reader who missed the entire conversation should be able to decide whether to ship the change.

**Local prototype.** The first working example checks whether a README change has independent evidence. It stops before merge. The rest of the workflow below describes the design.

With Bun 1.5 and Git installed, run `bun install --frozen-lockfile` and `bun run factory --help`. Run `bun test` for the isolated, scripted checks. They use a local copy of issue #2 and make no model calls or GitHub writes.

- [Read the product specification](SPEC.md) and see [how the workflow handles missing proof](SPEC.md#three-walkthroughs).
- [Start with the first working increment](https://github.com/jesse-merhi/software-factory/issues/2). Even a one-line change needs an independent check of its evidence.
- [Follow the work](https://github.com/jesse-merhi/software-factory/issues). Use synthetic examples in public reports. Keep private code, credentials, logs and customer data out of issues and attachments.

## How the factory works

[Open the full map](factory.svg) and follow the arrows into the shared issue tracker. A white robot on a blue **AI check** badge means an agent weighs the evidence and explains its judgment. A purple person marks a human decision. The agent carries it out. At a diamond, the workflow applies a rule to recorded facts. For example, a reviewer judges whether the evidence supports a claim. The workflow checks whether every required reviewer accepted the current revision.

**Intake** files new work or adds context to a matching ticket. If you open an issue directly, intake uses that same ticket. Without permission to post, the agent keeps a private draft.

**One workflow connects two agents.** The triage agent checks the issue, gathers evidence and records blockers. When the issue is ready and the project allows work, the workflow hands the same ticket and evidence to a different delivery agent. That agent builds, responds to independent review and verifies the result. [See how the handoff works](SPEC.md#automatic-issue-pickup).

If a failed build or release could affect users, alert the maintainer immediately. Reuse the ticket and return the repair to its delivery agent when possible.

During [setup](SPEC.md#delivery-permissions), choose which minor, low-risk changes agents can merge and which isolated test environments they can deploy to. The agent records the evidence without sending routine messages.

**Who merges?** The delivery agent traces what the merge could trigger and identifies the permissions it needs. The workflow checks those permissions against project policy. On an authorized branch that cannot reach users, the agent assesses the risk of the whole change.

- **Minor and low risk** — The agent merges automatically when project rules allow it.
- **Major, risky or uncertain** — The agent shows you the risk and evidence. If you approve that revision and the concern is resolved, the delivery agent rechecks the destination and permissions, then merges. If you decline, it stops.

**You decide when to go live. The agent runs the release.** Before any action that could reach production or real users, the agent shows you the version, destination and risks. It waits for your explicit instruction to release that version to that destination. This includes a merge that ships hours later and a test site that emails customers.

The agent verifies the result and records the evidence. A successful staging run ends there. Production requires a separate release instruction.

![Intake handles new requests and direct filings. The triage agent hands ready, permitted work to the delivery agent within the same workflow. After independent review, the agent merges eligible minor, low-risk changes automatically or waits for a person to approve the merge. For production or any action that could reach real users, you approve the exact release. The agent rechecks permissions, executes it once and verifies the result. Save the evidence and finish on success. Route failures back to intake.](factory.svg)

## Where do I start?

- **New repository** · [Set up the project](FLOWS.md#onboard-a-repository)
- **An idea in my own words** · [Turn requirements into issues](FLOWS.md#turn-a-request-into-issues)
- **A report, alert or outside idea** · [Decide what needs attention](FLOWS.md#handle-external-inputs)
- **An open issue** · [Let an agent take it through release](FLOWS.md#handle-an-issue-autonomously)
- **A request to improve a feature** · [Compare the old and new behavior with an application eval](FLOWS.md#evaluate-an-application-change)
- **A change awaiting review** · [Check the evidence](FLOWS.md#decide-whether-the-proof-is-enough)
- **A rejected change** · [Respond to a rejected change](FLOWS.md#respond-to-a-rejected-change)
- **A run that stopped** · [Recover without duplicating work](FLOWS.md#resume-interrupted-work)
- **Ongoing improvement** · [Find defects](FLOWS.md#find-problems-proactively), [prevent repeat mistakes](FLOWS.md#turn-feedback-into-a-standard) or [test a new idea](FLOWS.md#test-an-idea-from-research)

[Browse all workflow diagrams](FLOWS.md)
