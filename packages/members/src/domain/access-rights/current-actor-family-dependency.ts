import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { FamilyDependencySnapshot } from './family-dependency-snapshot'

/** Reuse captured profile financing facts and the actor's original clock; no new RPC or lease. */
export function currentActorFamilyDependency(
  source: CurrentLearningActorContext,
  operation: {
    readonly validUntil: string
    assertCurrent(): number
    restrictUntil(until: string): void
  },
) {
  const assertCurrent = () => {
    source.assertCurrent()
    return operation.assertCurrent()
  }
  assertCurrent()
  const facts =
    source.frames.kind === 'learner_profile'
      ? source.frames.study
      : source.frames.kind === 'owned_learner_profile'
        ? source.frames.ownership
        : null
  if (!facts) return undefined
  return new FamilyDependencySnapshot(
    {
      current: () => new Date(assertCurrent()),
      narrow: (until: Date | string | null) => {
        if (until !== null)
          operation.restrictUntil(typeof until === 'string' ? until : until.toISOString())
        assertCurrent()
      },
      snapshot: () => {
        assertCurrent()
        return Object.freeze({ checkedAt: source.checkedAt, validUntil: operation.validUntil })
      },
      remainingMs: () =>
        Math.min(
          source.remainingMs,
          Math.max(1, Math.floor(Date.parse(operation.validUntil) - assertCurrent())),
        ),
    },
    facts,
  )
}
