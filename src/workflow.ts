import { DateTime, Effect, Exit, Layer, Schema } from "effect"
import * as ClusterWorkflowEngine from "effect/cluster/ClusterWorkflowEngine"
import * as SingleRunner from "effect/cluster/SingleRunner"
import * as Digest from "effect/crypto/Digest"
import { Activity, DurableDeferred, Workflow } from "effect/workflow"

import {
  applyEvent,
  Binding,
  currentRequest,
  Event,
  inspect,
  Inspection,
  loadRun,
  type Run,
  saveRun,
} from "./tracker.ts"

export class Blocked extends Schema.TaggedError<Blocked>()("Blocked", { message: Schema.String }) {}

const LocalReadiness = Workflow.make("LocalReadiness", {
  payload: Binding,
  idempotencyKey: ({ runId }) => runId,
})

const incomingEvent = (number: number) => DurableDeferred.make(`event-${number}`, { success: Event })

/**
 * Waits for a submission or verdict, checks the files, records the result and repeats.
 * It never completes: even an accepted change can be edited and need another review.
 */
const LocalReadinessLive = LocalReadiness.toLayer(Effect.fnUntraced(function*(binding) {
  for (let number = 1;; number++) {
    const event = yield* DurableDeferred.await(incomingEvent(number))

    const inspection = yield* Activity.make({
      name: `inspect-${number}`,
      success: Inspection,
      execute: Effect.gen(function*() {
        if (event._tag === "Submission") return inspect(binding.base, event.proof)
        const run = yield* Effect.orDie(loadRun)
        const proof = run && currentRequest(run)?.submission.proof
        return proof
          ? inspect(binding.base, proof)
          : { _tag: "Failed" as const, message: "No review is waiting for a verdict." }
      }),
    })

    yield* Activity.make({
      name: `record-${number}`,
      execute: Effect.gen(function*() {
        const run = yield* loadRun
        // A crash can repeat this step after its write. The version makes that harmless.
        if (run?.version !== number - 1) return
        const at = DateTime.formatIso(yield* DateTime.now)
        yield* saveRun(applyEvent(run, event, inspection, at))
      }).pipe(Effect.orDie),
    })
  }
}))

const WorkflowLive = LocalReadinessLive.pipe(
  Layer.provideMerge(ClusterWorkflowEngine.layer),
  // The CLI holds an exclusive lock for its whole life, so runner locks need not persist.
  Layer.provideMerge(SingleRunner.layer({ runnerStorage: "memory", shardingConfig: { shardsPerGroup: 1 } })),
  Layer.provide(Digest.layerWebCrypto),
)

/** Starts the durable run, or resumes it and finishes any event saved before a crash. */
export const settle = Effect.fnUntraced(function*(run: Run) {
  const executionId = yield* LocalReadiness.execute(run.binding, { discard: true })
  if (run.incoming === null) return run
  const number = run.version + 1
  const deferred = incomingEvent(number)
  yield* DurableDeferred.done(deferred, {
    token: DurableDeferred.tokenFromExecutionId(deferred, { workflow: LocalReadiness, executionId }),
    exit: Exit.succeed(run.incoming),
  })
  for (;;) {
    const latest = yield* loadRun
    if (latest && latest.version >= number) return latest
    yield* Effect.sleep("20 millis")
  }
}, Effect.timeoutOrElse({
  duration: "60 seconds",
  orElse: () =>
    Effect.fail(new Blocked({ message: "The workflow did not finish. Your input is saved. Run `status` to resume it." })),
}), Effect.provide(WorkflowLive))
