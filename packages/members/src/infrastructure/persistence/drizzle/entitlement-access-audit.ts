import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  ENTITLEMENT_SOURCE_KINDS,
  ENTITLEMENT_STATUSES,
} from '../../../domain/entitlement/entitlement.status'
import type { Database } from './db'

const uuid = IdentityUuidSchema.transform((value) => value.toLowerCase())
const requestSchema = z.strictObject({
  accountId: uuid.optional(),
  afterId: uuid.optional(),
  limit: z.number().int().min(1).max(500).default(100),
})
const label = z.string().min(1).max(200)
const rowSchema = z.strictObject({
  id: uuid,
  userId: uuid,
  claimedSourceKind: z.enum(ENTITLEMENT_SOURCE_KINDS),
  claimedSourceId: z.string().max(4096).nullable(),
  sourceIdOmitted: z.boolean(),
  physicalStatus: z.enum(ENTITLEMENT_STATUSES),
  classification: label,
  currentStatus: z.enum(['active', 'inactive', 'review']),
  authority: label.nullable(),
  proofReason: label.nullable(),
  currentReason: label.nullable(),
  licensedCurrent: z.boolean(),
  licensedStatus: label,
  manualCurrent: z.boolean(),
  manualStatus: label,
})

export function parseAccessAuditRequest(raw: unknown) {
  return requestSchema.parse(raw)
}

/** Operational diagnostics only. Claimed receipt fields are not authority, and this page
 * cannot be used to grant access, qualify an original, migrate data or activate a consumer.
 * Pages have independent MVCC snapshots; finishing one cursor is not global readiness. */
export async function readEntitlementAccessAuditPage(db: Database, raw: unknown) {
  const request = parseAccessAuditRequest(raw)
  return db.transaction(
    async (tx) => {
      await tx.execute(sql`set local statement_timeout = '5000ms'`)
      const [context] = await tx.execute<{ at: string; readOnly: string }>(sql`
        select clock_timestamp()::text as at, current_setting('transaction_read_only') as "readOnly"
      `)
      if (context?.readOnly !== 'on') throw new Error('ACCESS_AUDIT_READ_ONLY_REQUIRED')
      const instant = new Date(context.at)
      if (
        !Number.isFinite(instant.getTime()) ||
        instant.getUTCFullYear() < 100 ||
        instant.getUTCFullYear() > 9999
      )
        throw new Error('ACCESS_AUDIT_CLOCK_UNAVAILABLE')
      const at = instant.toISOString()
      const rows = await tx.execute(sql`
      with selected as materialized (
        select id,user_id,source_kind,status,
          case when octet_length(source_id) <= 4096 then source_id end as source_id,
          octet_length(source_id) > 4096 as source_id_omitted
        from members.entitlements
        where ${request.accountId ? sql`user_id = ${request.accountId}::uuid` : sql`true`}
          and ${request.afterId ? sql`id > ${request.afterId}::uuid` : sql`true`}
        order by id limit ${request.limit + 1}
      )
      select e.id::text as id, e.user_id::text as "userId",
        e.source_kind::text as "claimedSourceKind", e.status::text as "physicalStatus",
        e.source_id as "claimedSourceId", e.source_id_omitted as "sourceIdOmitted",
        p.classification, p.reason as "proofReason", p.licensed_current as "licensedCurrent",
        p.licensed_status as "licensedStatus", p.manual_current as "manualCurrent", p.manual_status as "manualStatus",
        w.status as "currentStatus", w.authority, w.reason as "currentReason"
      from selected e
      cross join lateral members.inspect_entitlement_access_authority(e.user_id,e.id,${at}::timestamptz) p
      cross join lateral members.projected_entitlement_access_window(e.user_id,e.id,${at}::timestamptz) w
      order by e.id
    `)
      const validated = z
        .array(rowSchema)
        .max(request.limit + 1)
        .parse(rows)
      const selected = validated.slice(0, request.limit)
      const counts = { active: 0, inactive: 0, review: 0 }
      for (const row of selected) counts[row.currentStatus]++
      const hasMore = validated.length > request.limit
      const last = selected.at(-1)
      if (hasMore && !last) throw new Error('ACCESS_AUDIT_CURSOR_UNAVAILABLE')
      const page = {
        kind: 'entitlement-access-audit-page' as const,
        evaluatedAt: at,
        readOnly: true as const,
        rows: selected,
        counts,
        hasMore,
        nextAfterId: hasMore && last ? last.id : null,
      }
      if (new TextEncoder().encode(JSON.stringify(page)).byteLength > 4 * 1024 * 1024)
        throw new Error('ACCESS_AUDIT_OUTPUT_BUDGET')
      return page
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}
