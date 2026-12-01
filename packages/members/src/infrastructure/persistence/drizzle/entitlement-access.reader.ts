import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'
import type { MembersDatabaseExecutor } from './db'

export const ENTITLEMENT_ACCESS_READ_LIMIT = 4096
const METADATA_BYTES = 4 * 1024 * 1024,
  hash = z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
  status = z.enum(['none', 'resolved', 'review'])

const rowSchema = z
  .strictObject({
    entitlement_id: IdentityUuidSchema,
    classification: z.enum(['missing', 'invalid', 'terminal', 'unregistered', 'financial']),
    licensed_hash: hash,
    licensed_status: status,
    licensed_current: z.boolean(),
    manual_hash: hash,
    manual_status: status,
    manual_current: z.boolean(),
    reason: z
      .string()
      .regex(/^[a-z][a-z0-9-]{0,199}$/)
      .nullable(),
  })
  .superRefine((row, ctx) => {
    const financial = row.classification === 'financial',
      invalid = financial
        ? row.licensed_status === 'none' ||
          (row.licensed_current && row.licensed_hash === null) ||
          (row.licensed_status === 'resolved' && row.licensed_hash === null) ||
          (row.manual_status === 'resolved' && row.manual_hash === null) ||
          (row.manual_status === 'none' && row.manual_hash !== null) ||
          (row.manual_current && row.manual_status !== 'none' && row.manual_hash === null)
        : row.licensed_current ||
          row.manual_current ||
          row.licensed_hash !== null ||
          row.manual_hash !== null ||
          row.licensed_status !== 'none' ||
          row.manual_status !== 'none' ||
          row.reason === null
    if (invalid) ctx.addIssue({ code: 'custom', message: 'Prova de acesso inconsistente.' })
  })

export type StoredEntitlementAccessProof = Readonly<z.infer<typeof rowSchema>>

/** Current metadata only. A flag is not a window, and unregistered never means authorized legacy. */
export class DrizzleEntitlementAccessReader {
  private readonly accountId: string
  constructor(
    private readonly db: MembersDatabaseExecutor,
    accountId: string,
  ) {
    const account = IdentityUuidSchema.safeParse(accountId)
    if (!account.success) throw new EntitlementAccessUnavailableError()
    this.accountId = account.data.toLowerCase()
  }

  /** One MVCC statement, no RPC, row mutation or financial lease renewal. Do not cache as authority. */
  async readMetadata(
    rawIds: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, StoredEntitlementAccessProof>> {
    if (rawIds.length > ENTITLEMENT_ACCESS_READ_LIMIT) throw new EntitlementAccessUnavailableError()
    const ids = rawIds
        .map((value) => {
          const id = IdentityUuidSchema.safeParse(value)
          if (!id.success) throw new EntitlementAccessUnavailableError()
          return id.data.toLowerCase()
        })
        .sort(),
      requested = new Set(ids),
      at = new Date(now.getTime())
    if (
      requested.size !== ids.length ||
      !Number.isFinite(at.getTime()) ||
      at.getUTCFullYear() < 100 ||
      at.getUTCFullYear() > 9999
    )
      throw new EntitlementAccessUnavailableError()
    if (!ids.length) return new Map()
    const values = ids.map((id) => sql`(${id}::uuid)`),
      rows = await this.db.execute(sql`with requested(id) as (values ${sql.join(values, sql`,`)})
        select requested.id::text as entitlement_id, p.* from requested
        cross join lateral members.inspect_entitlement_access_projection(${this.accountId}::uuid,requested.id,${at.toISOString()}::timestamptz) p`),
      result = new Map<string, StoredEntitlementAccessProof>()
    let bytes = 0
    if (rows.length !== ids.length) throw new EntitlementAccessUnavailableError()
    for (const row of rows) {
      const parsed = rowSchema.safeParse(row)
      if (
        !parsed.success ||
        !requested.has(parsed.data.entitlement_id) ||
        result.has(parsed.data.entitlement_id)
      )
        throw new EntitlementAccessUnavailableError()
      bytes += new TextEncoder().encode(canonicalJson(parsed.data)).byteLength
      if (bytes > METADATA_BYTES) throw new EntitlementAccessUnavailableError()
      result.set(parsed.data.entitlement_id, Object.freeze(parsed.data))
    }
    return result
  }
}
