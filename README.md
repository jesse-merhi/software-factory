# Software Factory

A portable way to take a request from an issue to a verified release. A reader who missed the entire conversation should be able to decide whether to ship the change.

**Design stage.** This repository uses GitHub Issues to plan its own development. There is no installer or automated enforcement yet.

- [Read the product specification](SPEC.md) and see [how the workflow handles missing proof](SPEC.md#three-walkthroughs).
- [Start with the first working increment](https://github.com/jesse-merhi/software-factory/issues/2). Even a one-line change needs an independent check of its evidence.
- [Follow the work](https://github.com/jesse-merhi/software-factory/issues). Use synthetic examples in public reports. Keep private code, credentials, logs and customer data out of issues and attachments.

## How the factory works

[Open the full map](factory.svg) and zoom in to follow the numbered path down the middle. The lead agent explains the change before merge and reports the release result to the user. Follow the orange arrow on the right to see how a failed release returns to incoming work. Setup and continuous improvement run separately. The green loop sends approved improvements to the [shared issue tracker](SPEC.md#shared-issue-tracker).

![Software Factory map. Requests, events and sweeps enter triage. Authorized workflows file or update tickets in the shared tracker. A lead agent claims eligible work, builds the change and gathers proof. Required reviews must pass before the agent presents the change to the user. After an authorized merge, the agent checks the release and reports the outcome. Failures go back to incoming work with the same lead. Approved improvements return to the tracker separately.](factory.svg)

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
