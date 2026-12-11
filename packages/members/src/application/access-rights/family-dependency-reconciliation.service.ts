import { createAuthorityWindow } from '@sistemazero/core/contracts'
import type { Logger } from '@sistemazero/core/logging'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencyReconciliationRepository } from '../../domain/ports/family-dependency-reconciliation.port'
import type { FamilyDependencyAdmission } from '../profile-admission/family-dependency-admission'

/** Each source has its own original window. All Auth reads finish before its SQL writer. */
export class FamilyDependencyReconciliationService {
  constructor(
    private readonly deps: {
      repository: FamilyDependencyReconciliationRepository
      dependency: Pick<FamilyDependencyAdmission, 'prepareExisting'>
      clock: () => Date
      logger: Pick<Logger, 'error' | 'info'>
    },
  ) {}

  async runCycle(limit = 20) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new RangeError('Invalid reconciliation batch')
    const window = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
    const sources = await this.deps.repository.dueSources(window, limit)
    window.current()
    let ended = 0
    for (const source of sources) {
      try {
        const dependency = await this.deps.dependency.prepareExisting(source)
        dependency.assertCurrent()
        ended += await this.deps.repository.reconcile(source, dependency)
        dependency.assertCurrent()
      } catch (error) {
        this.deps.logger.error('family_dependency.reconciliation_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
    if (ended > 0) this.deps.logger.info('family_dependency.allocations_ended', { affected: ended })
    return ended
  }
}
