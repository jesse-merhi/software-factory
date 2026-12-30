# Software Factory

A portable way to take a request from an issue to a verified release. A reader who missed the entire conversation should be able to decide whether to ship the change.

**Design stage.** This repository uses GitHub Issues to plan its own development. There is no installer or automated enforcement yet.

- [Read the product specification](SPEC.md) and see [how the workflow handles missing proof](SPEC.md#three-walkthroughs).
- [Start with the first working increment](https://github.com/jesse-merhi/software-factory/issues/2). Even a one-line change needs an independent check of its evidence.
- [Follow the work](https://github.com/jesse-merhi/software-factory/issues). Use synthetic examples in public reports. Keep private code, credentials, logs and customer data out of issues and attachments.

## How the factory works

[Open the full map](factory.svg) and read each row from left to right. **Triage** turns a request or finding into a new issue or an update to an existing one. A support report and an alert about the same bug belong on one ticket. Triage ends there.

**The tracker** keeps the goal, status, blockers, owner and results. This project uses GitHub Issues. People can also file issues directly.

**Automatic pickup** starts when an issue opens in a project that has enabled it. An agent reads the current issue. If the work is ready and allowed, one agent claims it and starts work. Otherwise, the agent routes new information to the existing owner or records the blocker. Clearing a blocker triggers another check. [See how pickup works](SPEC.md#automatic-issue-pickup).

For a failed build or release, start with the repair steps. Alert the maintainer immediately if users could be affected. Then return to step 01 and reuse the existing ticket and lead agent when available.

During [setup](SPEC.md#delivery-permissions), choose which low-risk changes agents can merge and which isolated test environments they can deploy to. The agent records the evidence without sending routine messages.

After review, **step 05 asks what the merge or deployment will do automatically**. A test site that emails customers still reaches real users. Only a person can start that action or any production deployment, even if the release happens hours after the merge. If the agent cannot tell what will happen, it stops. Step 06 verifies each result.

![Software Factory map. Requests, issue updates, support reports, alerts, failed runs and approved improvements feed one tracker. Triage saves the issue. Opening it triggers a separate check. One agent claims ready work and gets independent review. Blocked work waits. The agent records evidence and checks the destination. Approved low-risk work can merge or deploy to isolated tests quietly. A person initiates production and anything that could affect users. Failed builds and releases return to an agent for repair. Continuous improvement runs separately.](factory.svg)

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
