import { createHash } from 'node:crypto'
import {
  ReferralBonusFactsRequestSchema,
  ReferralBonusFactsResponseSchema,
  type ReferralBonusPaymentFact,
  readFamilyCashAllocation,
  referralBonusFactsCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { FAMILY_BONUS_BASIS_KEYS, readFamilyBonusBasis } from '@sistemazero/core/referrals'
import { inArray, sql } from 'drizzle-orm'
import { PaymentAggregate } from '../../../domain/payment/payment.aggregate'
import type { ReferralBonusFactsReader } from '../../../domain/ports/referral-bonus-facts.port'
import type { Database } from './db'
import { rowToSnapshot } from './payment.repository'
import { payments } from './schema'

/** Projeção financeira completa, mínima e sem contato/motivo/provedor. */
export class DrizzleReferralBonusFactsReader implements ReferralBonusFactsReader {
  constructor(
    private readonly db: Database,
    private readonly clock = () => new Date(),
  ) {}
  async read(raw: Parameters<ReferralBonusFactsReader['read']>[0]) {
    const started = this.clock().getTime(),
      monotonic = performance.now()
    let last = started,
      closed = false
    const current = () => {
      const now = this.clock().getTime(),
        elapsed = performance.now() - monotonic
      if (
        closed ||
        !Number.isFinite(now) ||
        now < last ||
        now >= started + 2000 ||
        elapsed >= 2000
      ) {
        closed = true
        throw new Error('Fatos de bônus indisponíveis.')
      }
      last = now
      return Math.max(1, Math.floor(Math.min(started + 2000 - now, 2000 - elapsed)))
    }
    try {
      const request = ReferralBonusFactsRequestSchema.parse(raw)
      const facts = await this.db.transaction(
        async (tx) => {
          const ms = String(current())
          await tx.execute(
            sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
          )
          current()
          const rows = await tx
            .select()
            .from(payments)
            .where(inArray(payments.id, request.paymentIds))
          current()
          const map = new Map(rows.map((row) => [row.id, row]))
          return request.paymentIds.map((paymentId) => {
            current()
            const row = map.get(paymentId)
            const missing: ReferralBonusPaymentFact = {
              paymentId,
              resolution: 'absent',
              consumerId: null,
              version: null,
              status: null,
              amountCents: null,
              fullRefundState: null,
              allocation: null,
              bonusBasisState: 'none',
              bonusBasis: null,
              partialRefunds: [],
            }
            if (!row) return missing
            const payment = PaymentAggregate.restore(rowToSnapshot(row)),
              bonusBasis = readFamilyBonusBasis(payment.metadata)
            return {
              paymentId,
              resolution: 'found' as const,
              consumerId: payment.consumerId,
              version: payment.version,
              status: payment.status,
              amountCents: payment.amount.amountInCents.toString(),
              fullRefundState: payment.refundOperation?.state ?? null,
              allocation: readFamilyCashAllocation(payment.metadata),
              bonusBasis,
              bonusBasisState: bonusBasis
                ? ('qualified' as const)
                : Object.values(FAMILY_BONUS_BASIS_KEYS).some((key) => key in payment.metadata)
                  ? ('unqualified' as const)
                  : ('none' as const),
              partialRefunds: payment.partialRefunds.map((refund) => ({
                id: refund.id,
                amountCents: refund.amountInCents,
                state: refund.state,
                completedAt: refund.completedAt,
                attribution: refund.attribution ?? null,
              })),
            }
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      current()
      const answer = ReferralBonusFactsResponseSchema.parse({
        request,
        complete: true,
        facts,
        factsSha256: createHash('sha256').update(referralBonusFactsCanonical(facts)).digest('hex'),
        checkedAt: new Date(started).toISOString(),
        validUntil: new Date(started + 2000).toISOString(),
      })
      current()
      return answer
    } catch {
      throw new Error('Fatos de bônus indisponíveis.')
    }
  }
}
