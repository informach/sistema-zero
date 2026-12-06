import { and, eq, lte } from 'drizzle-orm'
import { BonusReconciliationService } from '../../src/application/conversions/bonus-reconciliation.service'
import { DrizzleBonusReconciliationRepository } from '../../src/infrastructure/persistence/drizzle/bonus-reconciliation.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleReferralRepository } from '../../src/infrastructure/persistence/drizzle/referral.repository'
import { conversions } from '../../src/infrastructure/persistence/drizzle/schema'
import { act, evidence, financialFact, uuid } from './bonus-financial-facts'

export const fixtureOperatorId = uuid('707')
/** Real qualified repository, explicit source protocol double for pre-existing repository fixtures. */
export function qualifiedBonusRepository(db: Database) {
  const ledger = new DrizzleBonusReconciliationRepository(db)
  const legacy = new DrizzleReferralRepository(db)
  const service = new BonusReconciliationService(ledger, {
    async read(ids) {
      const [row] = await db
        .select()
        .from(conversions)
        .where(eq(conversions.paymentId, ids[0] ?? ''))
      if (!row) throw new Error('fixture payment missing')
      return evidence(
        financialFact({
          paymentId: row.paymentId,
          amountCents: row.amountCents.toString(),
          allocation: null,
          bonusBasisState: 'none',
          bonusBasis: null,
        }),
      )
    },
  })
  return {
    async matureConversions(observed: Date, limit: number) {
      const rows = await db
        .select()
        .from(conversions)
        .where(and(eq(conversions.status, 'pending'), lte(conversions.maturesAt, observed)))
        .limit(limit)
      let count = 0
      for (const row of rows) {
        // Explicit staging operation advances this test's guarantee; source/commit use the real clock.
        await legacy.setConversionMaturesNow(row.id)
        const frame = evidence(
          financialFact({
            paymentId: row.paymentId,
            amountCents: row.amountCents.toString(),
            allocation: null,
            bonusBasisState: 'none',
            bonusBasis: null,
          }),
        )
        const result = await ledger.apply(row.paymentId, frame, { mature: true })
        if (result?.promoted) count++
      }
      return count
    },
    async markConversionPaid(id: string, _by: string, note: string | null) {
      const [row] = await db.select().from(conversions).where(eq(conversions.id, id))
      if (row?.status !== 'eligible') return false
      const current = await service.refresh(id)
      if (!current || current.effectiveBonusCents === null)
        throw new Error('fixture financial view missing')
      await act(service, id, {
        kind: 'payment',
        actorId: fixtureOperatorId,
        command: {
          operationId: crypto.randomUUID(),
          expectedLedgerVersion: current.ledgerVersion,
          expectedBonusCents: current.effectiveBonusCents,
          reference: note ?? 'Comprovante manual da fixture',
        },
      })
      return true
    },
  }
}
