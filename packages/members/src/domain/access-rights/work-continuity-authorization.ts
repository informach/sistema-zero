import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { ContinuityCandidate, ContinuityIssue } from '../ports/access-rights-operations.port'
import { FamilyDependencyUnavailableError } from './family-dependency.errors'
import type { FamilyDependencySnapshot } from './family-dependency-snapshot'

/** One source observation, bound to the original operation and exact coverage segment. */
export class WorkContinuityAuthorization {
  readonly #segment: string

  constructor(
    private readonly window: AuthorityWindowClock,
    private readonly facts: FamilyDependencySnapshot | undefined,
    candidate: ContinuityCandidate,
  ) {
    this.#segment = JSON.stringify([
      candidate.profileId,
      candidate.workStartId,
      candidate.grant.id,
      candidate.allocation?.id ?? null,
      candidate.segmentStartMs,
      candidate.segmentEndMs,
    ])
    Object.freeze(this)
  }

  get dependency() {
    this.assertCurrent()
    return this.facts
  }

  assertCurrent() {
    this.window.current()
    this.facts?.assertCurrent()
  }

  remainingMs() {
    this.assertCurrent()
    return this.window.remainingMs()
  }

  assertIssue(input: ContinuityIssue) {
    this.assertCurrent()
    if (
      this.#segment !==
      JSON.stringify([
        input.profileId,
        input.workStartId,
        input.grantId,
        input.allocationId,
        input.coveredFrom.getTime(),
        input.coveredUntil.getTime(),
      ])
    )
      throw new FamilyDependencyUnavailableError()
  }
}
