import { and, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm'
import type {
  StandaloneCourseEntitlementRow,
  StandaloneCoursePurchaseReader,
} from '../../../domain/ports/standalone-course-purchases.port'
import type { Database } from './db'
import { entitlements } from './schema'

/**
 * Matrícula de curso ATIVA (status e validade em `now`) vinda de pagamento avulso: `payment`, sem
 * `subscription_id`, produto `course` com acesso `course` e origem que não é de instituição
 * (`sourceId` sem `institution:`, conferido por `left()`, nunca LIKE com curinga).
 */
export class DrizzleStandaloneCoursePurchaseReader implements StandaloneCoursePurchaseReader {
  constructor(private readonly db: Database) {}

  async listActive(
    accountIds: readonly string[],
    now: Date,
  ): Promise<readonly StandaloneCourseEntitlementRow[]> {
    if (accountIds.length === 0) return []
    const rows = await this.db
      .select({
        paymentId: entitlements.sourceId,
        accountId: entitlements.userId,
        offerId: entitlements.offerId,
        offerSlug: sql<string>`${entitlements.snapshot} ->> 'offerSlug'`,
        name: sql<string>`${entitlements.snapshot} ->> 'name'`,
        expiresAt: entitlements.expiresAt,
      })
      .from(entitlements)
      .where(
        and(
          inArray(entitlements.userId, [...accountIds]),
          eq(entitlements.status, 'active'),
          eq(entitlements.sourceKind, 'payment'),
          isNull(entitlements.subscriptionId),
          eq(entitlements.productKind, 'course'),
          eq(entitlements.accessType, 'course'),
          or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
          sql`left(${entitlements.sourceId}, 12) <> 'institution:'`,
        ),
      )
    return rows.map((row) => ({
      ...row,
      offerSlug: row.offerSlug ?? 'curso',
      name: row.name ?? 'Curso',
      expiresAt: row.expiresAt ? new Date(row.expiresAt) : null,
    }))
  }
}
