import {
  CanonicalObjectRetirementConfirmSchema,
  CanonicalObjectRetirementFailureSchema,
} from '@sistemazero/core/creations/canonical-object-retirement'
import type { CanonicalCreationRetirementRepository } from '../../../domain/ports/canonical-creation-retirement.port'
import { creationCleanupRetryDelayMs } from './creation-cleanup.service'

export class CanonicalCreationRetirementService {
  constructor(
    private readonly repository: CanonicalCreationRetirementRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  claim() {
    const now = this.clock()
    return this.repository.claim(now, new Date(now.getTime() - 600_000))
  }
  confirm(input: unknown) {
    const { job } = CanonicalObjectRetirementConfirmSchema.parse(input)
    return this.repository.confirm(job, this.clock())
  }
  fail(input: unknown) {
    const { job } = CanonicalObjectRetirementFailureSchema.parse(input)
    return this.repository.fail(
      job,
      new Date(this.clock().getTime() + creationCleanupRetryDelayMs(job.lease.attempt)),
    )
  }
}
