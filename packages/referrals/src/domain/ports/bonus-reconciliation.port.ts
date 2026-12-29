import type { ReferralBonusPaymentFact } from '@sistemazero/core/commerce/family-refund-attribution'
import type {
  BonusLegacyReviewCommand,
  BonusPaymentCommand,
  BonusReconciliationView,
  BonusSettlementCommand,
} from '@sistemazero/core/referrals/bonus-reconciliation'
import type { BonusLedgerEntry } from '../bonus-reconciliation'
import type { CurrentBonusAdminAuthority } from '../current-bonus-admin-authority'

/** Captured before RPC. Methods retain a terminal latch and never renew that window. */
export interface BonusFinancialEvidence {
  readonly facts: readonly ReferralBonusPaymentFact[]
  readonly checkedAt: string
  readonly validUntil: string
  assertCurrent(): number
}
export interface BonusFinancialSource {
  read(paymentIds: readonly string[]): Promise<BonusFinancialEvidence>
}
export type BonusAction =
  | { kind: 'payment'; actorId: string; command: BonusPaymentCommand }
  | { kind: 'settlement'; actorId: string; command: BonusSettlementCommand }
  | { kind: 'legacy_review'; actorId: string; command: BonusLegacyReviewCommand }
export interface BonusReconciliationRepository {
  findPayment(id: string): Promise<string | null>
  /** Full keyset traversal; holds and paid rows do not starve later conversions. */
  listCandidates(
    after: string | null,
    limit: number,
  ): Promise<
    {
      id: string
      paymentId: string
      status: string
      ambassadorId: string | null
      notifiedAt: Date | null
    }[]
  >
  replay(id: string, action: BonusAction): Promise<BonusReconciliationView | null>
  apply(
    paymentId: string,
    evidence: BonusFinancialEvidence,
    options?: {
      mature?: boolean
      action?: BonusAction
      conversionId?: string
      authority?: CurrentBonusAdminAuthority
    },
  ): Promise<{ id: string; view: BonusReconciliationView; promoted: boolean } | null>
  views(ids: readonly string[]): Promise<Map<string, BonusReconciliationView>>
  history(id: string): Promise<BonusLedgerEntry[]>
}
