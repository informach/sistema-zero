import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  type FamilyDependencyChangesAckRequest,
  FamilyDependencyChangesAckResponseSchema,
  type FamilyDependencyChangesClaimRequest,
  FamilyDependencyChangesClaimResponseSchema,
} from '@sistemazero/core/family-continuity'
import type { Logger } from '@sistemazero/core/logging'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import type {
  FamilyDependencyChangesInbox,
  FamilyDependencyChangesSource,
  FamilyDependencyPriority,
} from '../../domain/ports/family-dependency-changes.port'
import type { FamilyDependencyReconciliationRepository } from '../../domain/ports/family-dependency-reconciliation.port'
import { canonicalJson } from '../../domain/shared/stable-json'
import type { FamilyDependencyAdmission } from '../profile-admission/family-dependency-admission'

/** Each source has its own original window. All Auth reads finish before its SQL writer. */
export class FamilyDependencyReconciliationService {
  constructor(
    private readonly deps: {
      repository: FamilyDependencyReconciliationRepository
      dependency: Pick<FamilyDependencyAdmission, 'prepareExisting'>
      changes: FamilyDependencyChangesSource
      inbox: FamilyDependencyChangesInbox
      clock: () => Date
      logger: Pick<Logger, 'error' | 'info'>
    },
  ) {}

  async runCycle(limit = 20) {
    if (!Number.isInteger(limit) || limit < 2 || limit > 100)
      throw new RangeError('Invalid reconciliation batch')
    await this.receiveChanges()
    const window = this.window()
    const priorities = await this.deps.inbox.priorities(window, limit - 1)
    window.current()
    const ordinaryWindow = this.window()
    const ordinary = await this.deps.repository.dueSources(
      ordinaryWindow,
      Math.max(1, limit - priorities.length),
    )
    ordinaryWindow.current()
    const plans = new Map<string, FamilyDependencyPriority>()
    for (const plan of priorities) plans.set(`${plan.source.kind}:${plan.source.id}`, plan)
    for (const source of ordinary) {
      const key = `${source.kind}:${source.id}`
      if (!plans.has(key)) plans.set(key, { source, profileIds: [] })
    }
    let ended = 0
    for (const { source, profileIds } of plans.values()) {
      try {
        const dependency = await this.deps.dependency.prepareExisting(source, profileIds)
        dependency.assertCurrent()
        ended += await this.deps.repository.reconcile(source, dependency)
        dependency.assertCurrent()
      } catch (error) {
        this.deps.logger.error('family_dependency.reconciliation_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
    const settleWindow = this.window()
    await this.deps.inbox.settle(settleWindow, 100)
    settleWindow.current()
    if (ended > 0) this.deps.logger.info('family_dependency.allocations_ended', { affected: ended })
    return ended
  }

  private window() {
    return createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
  }

  private async receiveChanges() {
    try {
      const window = this.window()
      const request: FamilyDependencyChangesClaimRequest = {
        purpose: 'family_dependency_changes_claim_v1',
        limit: 100,
        window: window.snapshot(),
      }
      const frame = FamilyDependencyChangesClaimResponseSchema.parse(
        await this.deps.changes.claim(request, AbortSignal.timeout(window.remainingMs())),
      )
      if (canonicalJson(frame.request) !== canonicalJson(request))
        throw new FamilyDependencyUnavailableError()
      window.narrowFrame({ checkedAt: frame.checkedAt, validUntil: frame.validUntil })
      if (!frame.records.length) return
      // A lost ACK can be retried after the lease; an uncommitted hint must never be acknowledged.
      await this.deps.inbox.record(frame.records, window)
      window.current()
      const ackWindow = this.window()
      const ackRequest: FamilyDependencyChangesAckRequest = {
        purpose: 'family_dependency_changes_ack_v1',
        records: frame.records.map(({ leaseUntil: _leaseUntil, ...record }) => record),
        window: ackWindow.snapshot(),
      }
      const ack = FamilyDependencyChangesAckResponseSchema.parse(
        await this.deps.changes.ack(ackRequest, AbortSignal.timeout(ackWindow.remainingMs())),
      )
      if (canonicalJson(ack.request) !== canonicalJson(ackRequest))
        throw new FamilyDependencyUnavailableError()
      ackWindow.narrowFrame({ checkedAt: ack.checkedAt, validUntil: ack.validUntil })
    } catch (error) {
      this.deps.logger.error('family_dependency.changes_failed', {
        error: error instanceof Error ? error.name : 'unknown',
      })
    }
  }
}
