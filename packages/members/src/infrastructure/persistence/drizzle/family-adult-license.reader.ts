import { type ResourceRef, resourcesCovering } from '@sistemazero/core/access-rights'
import { familyMembershipsKnownAt } from '@sistemazero/core/account-session'
import { FAMILY_SUBSCRIPTION_RULES } from '@sistemazero/core/family-commerce'
import { and, asc, eq, gt, inArray, lte, or, type SQLWrapper, sql } from 'drizzle-orm'
import { AccessEvidenceUnavailableError } from '../../../domain/access-rights/access-evidence.errors'
import {
  type CurrentAccountFamilyMembership,
  CurrentAccountFamilyMembershipSchema,
  type FamilyAdultSourceEvidence,
  FamilyAdultSourceEvidenceSchema,
} from '../../../domain/access-rights/family-adult-license'
import type { AccessSourceTransaction } from './access-source-ledger'
import { legacySourceCurrentPredicate } from './legacy-access-source-state'
import { accessGrantSources, accessGrants, purchaseSourcePeriods } from './schema'

const MAX_GRANTS = 1000
const sourceKey = (source: { kind: string; id: string }) => `${source.kind}:${source.id}`

/** Same RR transaction and original Auth window; source → grant locks, never RPC or allocation. */
export async function readFamilyAdultSourceEvidenceOn(
  tx: AccessSourceTransaction,
  membership: CurrentAccountFamilyMembership,
  resource: ResourceRef | null,
  at: () => number,
  beforeSql: () => Promise<void>,
  lock = false,
): Promise<readonly FamilyAdultSourceEvidence[]> {
  const parsed = CurrentAccountFamilyMembershipSchema.safeParse(membership)
  if (!parsed.success) throw new AccessEvidenceUnavailableError()
  const scope = parsed.data
  if (!familyMembershipsKnownAt(scope.facts, Date.parse(scope.window.checkedAt)))
    throw new AccessEvidenceUnavailableError()
  const assertCurrent = () => {
    const now = at()
    if (
      !Number.isFinite(now) ||
      now < Date.parse(scope.window.checkedAt) ||
      now >= Date.parse(scope.window.validUntil)
    )
      throw new AccessEvidenceUnavailableError()
    return new Date(now)
  }
  const now = assertCurrent()
  const familyIds = scope.facts.memberships
    .filter((member) => member.endsAt === null || Date.parse(member.endsAt) > now.getTime())
    .map((member) => member.familyId)
  if (!familyIds.length) return []
  const budget = async () => {
    assertCurrent()
    await beforeSql()
    assertCurrent()
  }
  const covering =
    resource === null
      ? null
      : sql.join(
          resourcesCovering(resource).map((entry) => sql`${JSON.stringify(entry)}::jsonb`),
          sql`, `,
        )
  await budget()
  const query = tx
    .select({
      source: accessGrantSources,
      legacyCurrent: sql<boolean>`${legacySourceCurrentPredicate({
        kind: accessGrantSources.kind,
        id: accessGrantSources.id,
        legacyVersion: accessGrantSources.legacyEntitlementVersion,
      })}`,
      periodsRecorded: sql<boolean>`exists(select 1 from ${purchaseSourcePeriods} p
      where p.source_kind=${accessGrantSources.kind} and p.source_id=${accessGrantSources.id})`,
    })
    .from(accessGrantSources)
    .where(
      and(
        eq(accessGrantSources.beneficiaryKind, 'family'),
        inArray(accessGrantSources.beneficiaryId, familyIds),
        covering === null
          ? undefined
          : sql`exists(select 1 from ${accessGrants} g
      where g.source_kind=${accessGrantSources.kind} and g.source_id=${accessGrantSources.id}
        and g.resource in (${covering}))`,
      ),
    )
    .orderBy(asc(accessGrantSources.kind), asc(accessGrantSources.id))
    .limit(MAX_GRANTS + 1)
  const rows = lock ? await query.for('share') : await query
  assertCurrent()
  if (rows.length > MAX_GRANTS) throw new AccessEvidenceUnavailableError()
  if (!rows.length) return []
  const values = sql.join(
      rows.map(({ source }) => sql`(${source.kind}::text,${source.id}::uuid)`),
      sql`, `,
    ),
    selectedSources = (kind: SQLWrapper, id: SQLWrapper) => sql`(${kind},${id}) in (${values})`
  await budget()
  const grantQuery = tx
      .select()
      .from(accessGrants)
      .where(selectedSources(accessGrants.sourceKind, accessGrants.sourceId))
      .orderBy(asc(accessGrants.id))
      .limit(MAX_GRANTS + 1),
    grants = lock ? await grantQuery.for('share') : await grantQuery
  assertCurrent()
  if (grants.length > MAX_GRANTS) throw new AccessEvidenceUnavailableError()
  await budget()
  const periodQuery = tx
      .select()
      .from(purchaseSourcePeriods)
      .where(
        and(
          selectedSources(purchaseSourcePeriods.sourceKind, purchaseSourcePeriods.sourceId),
          lte(purchaseSourcePeriods.periodStartsAt, now),
          or(
            gt(purchaseSourcePeriods.periodEndsAt, now),
            and(
              eq(purchaseSourcePeriods.pricingMode, 'subscription'),
              sql`${purchaseSourcePeriods.periodEndsAt} + (${FAMILY_SUBSCRIPTION_RULES.graceDays} * interval '24 hours') > ${now.toISOString()}::timestamptz`,
              // O período pago atual prevalece sobre a carência do anterior.
              sql`not exists(select 1 from ${purchaseSourcePeriods} paid
                where paid.source_kind=${purchaseSourcePeriods.sourceKind} and paid.source_id=${purchaseSourcePeriods.sourceId}
                  and paid.period_starts_at<=${now.toISOString()}::timestamptz and paid.period_ends_at>${now.toISOString()}::timestamptz)`,
            ),
          ),
        ),
      )
      .orderBy(asc(purchaseSourcePeriods.sourceId), asc(purchaseSourcePeriods.periodStartsAt))
      .limit(rows.length * 2 + 1),
    periods = lock ? await periodQuery.for('share') : await periodQuery
  assertCurrent()
  if (periods.length > rows.length * 2) throw new AccessEvidenceUnavailableError()
  const grantsBySource = new Map<string, typeof grants>(),
    periodsBySource = new Map<string, typeof periods>()
  for (const grant of grants) {
    const key = sourceKey({ kind: grant.sourceKind, id: grant.sourceId }),
      list = grantsBySource.get(key) ?? []
    list.push(grant)
    grantsBySource.set(key, list)
  }
  for (const period of periods) {
    const key = sourceKey({ kind: period.sourceKind, id: period.sourceId }),
      list = periodsBySource.get(key) ?? []
    list.push(period)
    periodsBySource.set(key, list)
  }
  return rows.map(({ source, legacyCurrent, periodsRecorded }) => {
    const key = sourceKey(source)
    const fact = FamilyAdultSourceEvidenceSchema.safeParse({
      source: {
        kind: source.kind,
        id: source.id,
        version: source.version,
        state: source.state === 'revoked' || legacyCurrent ? source.state : 'unavailable',
      },
      familyId: source.beneficiaryId,
      profileCapacity: source.profileCapacity,
      periodsRecorded,
      currentPeriods: (periodsBySource.get(key) ?? []).map((period) => ({
        startsAt: period.periodStartsAt.toISOString(),
        endsAt: period.periodEndsAt.toISOString(),
        pricingMode: period.pricingMode,
        baseSourceId: period.baseSourceId,
        additionalProfiles: period.additionalProfiles,
      })),
      grants: (grantsBySource.get(key) ?? []).map((grant) => ({
        id: grant.id,
        source: { kind: grant.sourceKind, id: grant.sourceId, version: grant.sourceVersion },
        beneficiary: { kind: grant.beneficiaryKind, familyId: grant.beneficiaryId },
        resource: grant.resource,
        actions: grant.actions,
        startsAt: grant.startsAt.toISOString(),
        endsAt: grant.endsAt?.toISOString() ?? null,
        policyVersion: grant.policyVersion,
        status: grant.status,
      })),
    })
    if (!fact.success) throw new AccessEvidenceUnavailableError()
    return fact.data
  })
}
