import { and, eq, inArray, or } from 'drizzle-orm'
import {
  CourseCreditConflictError,
  readCourseCreditClaims,
} from '../../../domain/payment/course-credit-claim'
import type { PaymentSnapshot } from '../../../domain/payment/payment.aggregate'
import type { Database } from './db'
import { courseCreditKeys } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Mesma TX do CAS/outbox; nunca copia estado nem remove chave ao liberar uma reserva. */
export async function projectCourseCreditKeys(tx: Tx, payment: PaymentSnapshot): Promise<void> {
  const claims = readCourseCreditClaims(payment.metadata)
  const expected = claims.map((claim) => ({
    claimId: claim.id.toLowerCase(),
    consumerId: claim.consumerId,
    operationId: claim.operationId.toLowerCase(),
    sourcePaymentId: payment.id,
  }))
  if (expected.length) await tx.insert(courseCreditKeys).values(expected).onConflictDoNothing()
  const stored = await tx
    .select()
    .from(courseCreditKeys)
    .where(
      or(
        eq(courseCreditKeys.sourcePaymentId, payment.id),
        expected.length
          ? inArray(
              courseCreditKeys.claimId,
              expected.map((key) => key.claimId),
            )
          : undefined,
        expected.length
          ? and(
              eq(courseCreditKeys.consumerId, payment.consumerId),
              inArray(
                courseCreditKeys.operationId,
                expected.map((key) => key.operationId),
              ),
            )
          : undefined,
      ),
    )
  const same = (a: typeof courseCreditKeys.$inferSelect, b: typeof courseCreditKeys.$inferSelect) =>
    a.claimId === b.claimId &&
    a.consumerId === b.consumerId &&
    a.operationId === b.operationId &&
    a.sourcePaymentId === b.sourcePaymentId
  const storedById = new Map(stored.map((key) => [key.claimId, key]))
  const expectedById = new Map(expected.map((key) => [key.claimId, key]))
  if (
    expected.some((key) => {
      const row = storedById.get(key.claimId)
      return !row || !same(row, key)
    }) ||
    stored.some((row) => {
      if (row.sourcePaymentId !== payment.id) return false
      const key = expectedById.get(row.claimId)
      return !key || !same(row, key)
    })
  )
    throw new CourseCreditConflictError(
      'Chaves históricas do crédito do curso não correspondem à fonte.',
    )
}
