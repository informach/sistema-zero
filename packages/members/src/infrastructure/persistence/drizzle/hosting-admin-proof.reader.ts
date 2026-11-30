import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { sql } from 'drizzle-orm'
import {
  type HostingSourceDefinition,
  HostingSourceUnavailableError,
} from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { entitlementAdminActions } from './entitlement-admin-schema'
import type { VerifiedHostingSourceRecord } from './hosting-source.reader'
import { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Authority = Extract<HostingSourceDefinition['authority'], { kind: 'entitlement' }>

/** Negative freshness fence for financial and derived Admin sources. Never authorizes a window. */
export async function readCurrentHostingAdminRevisions(
  tx: Transaction,
  records: VerifiedHostingSourceRecord[],
) {
  const authorities = new Map<string, Authority>()
  for (const { snapshot } of records) {
    const authority = snapshot.definition.authority
    // Initial manual grants and institutional licenses have their own receipt authorities.
    if (authority.kind !== 'entitlement' || authority.origin.kind === 'manual') continue
    const existing = authorities.get(authority.entitlementId)
    if (existing && canonicalJson(existing) !== canonicalJson(authority))
      throw new HostingSourceUnavailableError()
    authorities.set(authority.entitlementId, authority)
  }
  const current = new Map<string, number | null>([...authorities.keys()].map((id) => [id, null]))
  if (!authorities.size) return current
  const values = [...authorities.values()].map(
    (entry) =>
      sql`(${entry.entitlementId}::uuid,${entry.ownerId}::uuid,${entry.productId}::uuid,${entry.origin.kind}::text,${entry.origin.id}::text,${entry.snapshotHash}::text)`,
  )
  // Materialize only bounded metadata/booleans, not original snapshots or arbitrary legacy text.
  // Row locks also fence an old profile-owner writer that does not share the buyer account lock.
  const rows = await tx.execute<{ id: string; revision: number; valid: boolean }>(sql`
    with expected(id,owner_id,product_id,source_kind,source_id,snapshot_hash) as (values ${sql.join(values, sql`,`)}),
    locked as materialized (
      select e.id,e.version,
        (e.product_id=x.product_id and e.source_kind::text=x.source_kind and
          case when octet_length(e.source_id)=octet_length(x.source_id) then e.source_id=x.source_id else false end) as binding_valid
      from ${entitlements} e join expected x on e.id=x.id and e.user_id=x.owner_id
      order by e.id for share of e
    )
    select x.id::text as id,coalesce(a.resulting_version,0)::integer as revision,
      ((e.id is not null and e.binding_valid and
        (a.entitlement_id is null or (
          a.owner_id=x.owner_id and a.product_id=x.product_id and a.source_kind=x.source_kind
          and case when octet_length(a.source_id)=octet_length(x.source_id) then a.source_id=x.source_id else false end
          and a.snapshot_hash=x.snapshot_hash and a.resulting_version<=e.version and a.record_version in (1,2)
        ))) is true) as valid
    from expected x left join locked e on e.id=x.id
    left join lateral (
      select entitlement_id,resulting_version,owner_id,product_id,source_kind,source_id,snapshot_hash,record_version
      from ${entitlementAdminActions} where entitlement_id=e.id order by resulting_version desc limit 1
    ) a on true
  `)
  if (rows.length !== authorities.size) throw new HostingSourceUnavailableError()
  for (const row of rows)
    if (row.valid && Number.isSafeInteger(row.revision) && row.revision >= 0)
      current.set(row.id, row.revision)
  return current
}
