import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleIndependentEntitlementGrantWriter } from '../../src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'

/** Create an original test grant through the real private writer. Never qualify a legacy row. */
export async function grantProvedIndependentCourse(
  db: Database,
  input: {
    userId: string
    accessType?: 'course' | 'all_courses' | 'all_kids_courses'
    courseRef: string | null
    grantedAt: Date
    asOf: Date
    sourceId?: string
    expiresAt?: Date | null
  },
) {
  const productId = randomUUID(),
    accessType = input.accessType ?? 'course'
  const item = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: input.userId,
    productId,
    productKind: 'course',
    accessType,
    courseRef: input.courseRef,
    offerId: null,
    sourceKind: 'manual',
    sourceId: input.sourceId ?? randomUUID(),
    grantedAt: input.grantedAt,
    expiresAt: input.expiresAt ?? null,
    idempotencyKey: randomUUID(),
    snapshot: {
      productId,
      offerId: '',
      offerSlug: '',
      sku: 'independent-course-fixture',
      name: 'Curso de teste local',
      kind: 'course',
      accessType,
      courseRef: input.courseRef,
      fulfillment: { accessType, ...(input.courseRef ? { courseRef: input.courseRef } : {}) },
      resolvedAt: input.grantedAt.toISOString(),
    },
  })
  const result = await new DrizzleIndependentEntitlementGrantWriter(
    db,
    () => new Date(input.asOf),
  ).commit({
    accountId: input.userId,
    items: [item],
    origin: { kind: 'admin', actorId: randomUUID() },
  })
  if (result !== 'committed') throw new Error('The original independent fixture did not commit')
  return item
}
