import type { Logger } from '@sistemazero/core/logging'
import type { BonusReconciliationView } from '@sistemazero/core/referrals/bonus-reconciliation'
import { BonusConflictError } from '../../domain/bonus-reconciliation'
import type { CurrentBonusAdminAuthority } from '../../domain/current-bonus-admin-authority'
import type {
  BonusAction,
  BonusFinancialSource,
  BonusReconciliationRepository,
} from '../../domain/ports/bonus-reconciliation.port'

export class BonusReconciliationService {
  constructor(
    private readonly repo: BonusReconciliationRepository,
    private readonly source: BonusFinancialSource,
    private readonly logger?: Logger,
  ) {}
  async reconcilePayment(paymentId: string, authority?: CurrentBonusAdminAuthority) {
    const original = await this.source.read([paymentId])
    const evidence = authority ? authority.clip(original) : original
    const result = await this.repo.apply(paymentId, evidence)
    evidence.assertCurrent()
    return result
  }
  async refresh(id: string, authority?: CurrentBonusAdminAuthority) {
    authority?.assertFor(authority.actorId, id, 'refresh', {})
    const paymentId = await this.repo.findPayment(id)
    if (!paymentId) throw new BonusConflictError()
    return (await this.reconcilePayment(paymentId, authority))?.view ?? null
  }
  async act(id: string, action: BonusAction, authority: CurrentBonusAdminAuthority) {
    authority.assertFor(action.actorId, id, action.kind, action.command)
    const replay = await this.repo.replay(id, action)
    if (replay) {
      authority.assertCurrent()
      return replay
    }
    const paymentId = await this.repo.findPayment(id)
    if (!paymentId) throw new BonusConflictError()
    const evidence = authority.clip(await this.source.read([paymentId]))
    const result = await this.repo.apply(paymentId, evidence, {
      action,
      conversionId: id,
      authority,
    })
    evidence.assertCurrent()
    if (!result) throw new BonusConflictError()
    return result.view
  }
  async sweep(batchSize: number): Promise<number> {
    let after: string | null = null
    let promoted = 0
    while (true) {
      const rows = await this.repo.listCandidates(after, Math.min(50, batchSize))
      if (!rows.length) return promoted
      // Each accepted item retains its original batch frame. Unattempted items can request
      // a new snapshot; a timed-out/locked first item must not starve the rest of the page.
      let offset = 0
      while (offset < rows.length) {
        const chunk = rows.slice(offset, offset + 5)
        let evidence: Awaited<ReturnType<BonusFinancialSource['read']>>
        try {
          evidence = await this.source.read(chunk.map((r) => r.paymentId))
        } catch {
          this.logger?.warn('referrals.bonus_source_unavailable', { count: chunk.length })
          offset += chunk.length
          continue
        }
        for (const row of chunk) {
          try {
            evidence.assertCurrent()
          } catch {
            break
          }
          try {
            const result = await this.repo.apply(row.paymentId, evidence, { mature: true })
            if (result?.promoted) promoted++
          } catch {
            this.logger?.warn('referrals.bonus_item_held', { conversionId: row.id })
          }
          offset++
        }
        // A source already closed on arrival cannot cause an unbounded local retry.
        if (rows[offset]?.id === chunk[0]?.id) offset += chunk.length
      }
      after = rows.at(-1)?.id ?? null
      if (rows.length < Math.min(50, batchSize)) return promoted
    }
  }
  views(ids: readonly string[]): Promise<Map<string, BonusReconciliationView>> {
    return this.repo.views(ids)
  }
  history(id: string) {
    return this.repo.history(id)
  }
  async *notificationPages(batchSize: number) {
    let after: string | null = null
    while (true) {
      const rows = await this.repo.listCandidates(after, Math.min(50, batchSize))
      if (!rows.length) return
      yield rows.filter((r) => r.status === 'eligible' && r.notifiedAt === null)
      after = rows.at(-1)?.id ?? null
      if (rows.length < Math.min(50, batchSize)) return
    }
  }
}
