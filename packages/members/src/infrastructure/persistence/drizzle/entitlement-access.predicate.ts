import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'

/** Current access for a real table or alias. Receipt status and deadline do not prove
 * permission; the shared SQL authority also checks source, original, audit and deletion.
 * This predicate is not an allocation query: future paid continuation has its own scope. */
export function activeEntitlementAccess(
  row: Readonly<{ id: SQLWrapper; userId: SQLWrapper }>,
  now: Date,
): SQL<boolean> {
  const at = accessInstant(now)
  return sql<boolean>`members.projected_entitlement_access_active(${row.userId},${row.id},${at}::timestamptz)`
}

/** SQL relation for a verified window, with an explicit processing clock and examined point.
 * A historical point is for lifecycle questions; current authorization uses the default point. */
export function entitlementAccessWindowAt(
  row: Readonly<{ id: SQLWrapper; userId: SQLWrapper }>,
  asOf: Date,
  point: Date | SQLWrapper = asOf,
): SQL {
  const proofAt = accessInstant(asOf),
    pointAt = point instanceof Date ? accessInstant(point) : point
  return sql`members.projected_entitlement_access_at(${row.userId},${row.id},${proofAt}::timestamptz,(${pointAt})::timestamptz)`
}

/** Exact resource scope, matching the course/master and community authorization contracts.
 * A master covers only courses of its audience; it does not grant a community or download. */
export function entitlementResourceWindowAt(
  row: Readonly<{
    userId: SQLWrapper
    accessType: SQLWrapper
    courseRef: SQLWrapper
    productId: SQLWrapper
  }>,
  asOf: Date,
  point: Date | SQLWrapper = asOf,
): SQL {
  const proofAt = accessInstant(asOf),
    pointAt = point instanceof Date ? accessInstant(point) : point
  const master = sql`case when ${row.accessType}::text = 'course' then (
    select case c.audience::text when 'kids' then 'all_kids_courses'
      when 'adult' then 'all_courses' end
    from members.courses c where c.slug = ${row.courseRef}
  ) end`
  return sql`members.resolve_projected_resource_access_at(
    ${row.userId},${row.accessType}::text,
    case when ${row.accessType}::text in ('course','community') then ${row.courseRef} end,
    case when ${row.accessType}::text = 'download' then ${row.productId} end,
    ${master},${proofAt}::timestamptz,(${pointAt})::timestamptz)`
}

/** A paying account requires money-backed access, independently of an Admin restoration. */
export function activeLicensedEntitlementAccess(
  row: Readonly<{ id: SQLWrapper; userId: SQLWrapper }>,
  now: Date,
): SQL<boolean> {
  const at = accessInstant(now)
  return sql<boolean>`exists (
    select 1 from members.inspect_entitlement_access_projection(${row.userId},${row.id},${at}::timestamptz) proof
    where proof.classification = 'financial' and proof.licensed_current and proof.licensed_status = 'resolved'
      and exists (
        select 1 from (
          select period.ends_at from members.entitlement_access_intervals period
          where period.definition_hash = proof.licensed_hash and period.starts_at <= ${at}::timestamptz
          order by period.starts_at desc limit 1
        ) point where point.ends_at is null or point.ends_at > ${at}::timestamptz
      )
  )`
}

/** Last reserved paid period, including a continuation that has not started yet.
 * `notBefore` is the purchase anchor; `asOf` is the trusted processing clock used for proof. */
export function latestLicensedEntitlementExpiry(
  row: Readonly<{ id: SQLWrapper; userId: SQLWrapper }>,
  notBefore: Date,
  asOf: Date,
): SQL<Date | null> {
  const anchor = accessInstant(notBefore),
    at = accessInstant(asOf)
  return sql<Date | null>`(
    select point.ends_at
      from members.inspect_entitlement_access_projection(${row.userId},${row.id},${at}::timestamptz) proof
      cross join lateral (
        select period.ends_at from members.entitlement_access_intervals period
        where period.definition_hash = proof.licensed_hash
        order by period.starts_at desc limit 1
      ) point
     where proof.classification = 'financial' and proof.licensed_current and proof.licensed_status = 'resolved'
       and point.ends_at > ${anchor}::timestamptz
  )`
}

/** A writer must retry/recover an unknown prior purchase rather than overlap its allocation. */
export function unavailableLicensedEntitlementAccess(
  row: Readonly<{ id: SQLWrapper; userId: SQLWrapper }>,
  now: Date,
): SQL<boolean> {
  const at = accessInstant(now)
  return sql<boolean>`not exists (
    select 1 from members.inspect_entitlement_access_projection(${row.userId},${row.id},${at}::timestamptz) proof
    where proof.classification = 'financial' and proof.licensed_current and proof.licensed_status = 'resolved'
  )`
}

function accessInstant(now: Date): string {
  const at = new Date(now.getTime())
  if (!Number.isFinite(at.getTime()) || at.getUTCFullYear() < 100 || at.getUTCFullYear() > 9999)
    throw new EntitlementAccessUnavailableError()
  return at.toISOString()
}
