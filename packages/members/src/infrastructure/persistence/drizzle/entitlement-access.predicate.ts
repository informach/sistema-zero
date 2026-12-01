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
