import { and, eq } from 'drizzle-orm'
import type {
  CourseCreditLookup,
  CourseCreditUniqueViolation,
} from '../../../domain/ports/course-credit-lookup.port'
import type { Database } from './db'
import { courseCreditKeys } from './schema'

/** Nomes dos índices parciais da migration do crédito do curso (`schema.ts`). */
export const COURSE_CREDIT_INDEXES = {
  claim: 'payments_course_credit_claim_uq',
  operation: 'payments_course_credit_operation_uq',
  family: 'payments_course_credit_family_uq',
} as const

function postgresError(error: unknown): { code?: unknown; constraint_name?: unknown } | null {
  for (let current = error, depth = 0; current && depth < 5; depth++) {
    if (typeof current !== 'object') return null
    const value = current as { code?: unknown; constraint_name?: unknown; cause?: unknown }
    if (value.code === '23505') return value
    current = value.cause
  }
  return null
}

/** Projeção indexada só localiza o pagamento; estado e recibos vêm sempre do agregado. */
export class DrizzleCourseCreditLookup implements CourseCreditLookup {
  constructor(private readonly db: Database) {}

  async paymentIdByOperation(consumerId: string, operationId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ id: courseCreditKeys.sourcePaymentId })
      .from(courseCreditKeys)
      .where(
        and(
          eq(courseCreditKeys.consumerId, consumerId),
          eq(courseCreditKeys.operationId, operationId),
        ),
      )
      .limit(1)
    return row?.id ?? null
  }

  async paymentIdByClaim(consumerId: string, claimId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ id: courseCreditKeys.sourcePaymentId })
      .from(courseCreditKeys)
      .where(
        and(eq(courseCreditKeys.consumerId, consumerId), eq(courseCreditKeys.claimId, claimId)),
      )
      .limit(1)
    return row?.id ?? null
  }

  uniqueViolation(error: unknown): CourseCreditUniqueViolation {
    const found = postgresError(error)
    if (!found) return null
    if (found.constraint_name === COURSE_CREDIT_INDEXES.family) return 'family'
    if (
      found.constraint_name === COURSE_CREDIT_INDEXES.operation ||
      found.constraint_name === 'course_credit_keys_operation_uq'
    )
      return 'operation'
    if (
      found.constraint_name === COURSE_CREDIT_INDEXES.claim ||
      found.constraint_name === 'course_credit_keys_pkey'
    )
      return 'claim'
    return null
  }
}
