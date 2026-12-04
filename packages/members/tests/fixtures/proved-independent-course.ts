import { randomUUID } from 'node:crypto'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import {
  EntitlementAggregate,
  type GrantEntitlementInput,
} from '../../src/domain/entitlement/entitlement.aggregate'
import type { EntitlementSnapshot } from '../../src/domain/entitlement/entitlement-snapshot'
import type { AccessType } from '../../src/domain/entitlement/fulfillment'
import type {
  Database,
  MembersDatabaseExecutor,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleIndependentEntitlementGrantWriter } from '../../src/infrastructure/persistence/drizzle/independent-entitlement-grant.transaction'

/** Create an original test grant through the real private writer. Never qualify a legacy row. */
export async function grantProvedIndependentResource(
  db: Database,
  input: {
    userId: string
    accessType?: AccessType
    productId?: string
    courseRef: string | null
    grantedAt: Date
    asOf: Date
    sourceId?: string
    sku?: string
    expiresAt?: Date | null
    commercial?: Pick<
      EntitlementSnapshot,
      'accessPolicy' | 'advertisedAccessDays' | 'advertisedEndsAt' | 'giftAudience'
    >
  },
) {
  const productId = input.productId ?? randomUUID(),
    accessType = input.accessType ?? 'course'
  const productKind =
    accessType === 'community' ? 'community' : accessType === 'download' ? 'download' : 'course'
  const item = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: input.userId,
    productId,
    productKind,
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
      sku: input.sku ?? 'independent-course-fixture',
      name: 'Curso de teste local',
      kind: productKind,
      accessType,
      courseRef: input.courseRef,
      fulfillment: { accessType, ...(input.courseRef ? { courseRef: input.courseRef } : {}) },
      resolvedAt: input.grantedAt.toISOString(),
      ...input.commercial,
    },
  })
  await commitProvedIndependentEntitlement(db, item, input.asOf)
  return item
}

/** Course-facing fixture keeps its narrower input while sharing the original writer. */
export function grantProvedIndependentCourse(
  db: Database,
  input: Omit<Parameters<typeof grantProvedIndependentResource>[1], 'accessType' | 'productId'> & {
    accessType?: 'course' | 'all_courses' | 'all_kids_courses'
  },
) {
  return grantProvedIndependentResource(db, input)
}

/** Exact original grant for SQL tests with specialized snapshots. The Admin authentication
 * boundary is an explicit synthetic actor; the production transaction and reconciliation are real. */
export async function grantProvedIndependentEntitlement(
  db: Database,
  input: Omit<GrantEntitlementInput, 'sourceKind' | 'offerId'> & { offerId?: string | null },
) {
  const item = EntitlementAggregate.grant({
    ...input,
    offerId: input.offerId ?? null,
    sourceKind: 'manual',
  })
  await commitProvedIndependentEntitlement(db, item, input.grantedAt)
  return item.id
}

async function commitProvedIndependentEntitlement(
  db: Database,
  item: EntitlementAggregate,
  asOf: Date,
) {
  const result = await new DrizzleIndependentEntitlementGrantWriter(
    db,
    () => new Date(asOf),
  ).commit({
    accountId: item.toSnapshot().userId,
    items: [item],
    origin: { kind: 'admin', actorId: randomUUID() },
  })
  if (result !== 'committed') throw new Error('The original independent fixture did not commit')
}

/** Real Admin action and projection, including when the concurrency test owns an outer SQL transaction. */
export function revokeProvedIndependentEntitlement(
  db: MembersDatabaseExecutor,
  id: string,
  at: Date,
) {
  return new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(db, () => new Date(at)),
    new DrizzleEntitlementRepository(db),
  ).execute({ id, action: 'revoke', actorId: randomUUID() })
}
