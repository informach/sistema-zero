import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'
import {
  INDEPENDENT_ENTITLEMENT_ACCESS_NORMALIZER,
  normalizeIndependentEntitlementAccess,
} from '../../../domain/entitlement/independent-entitlement-access'
import { assertIndependentEntitlementGrant } from '../../../domain/entitlement/independent-entitlement-grant'
import type { Database } from './db'
import { DrizzleEntitlementAccessDefinitionStore } from './entitlement-access-definition.store'
import { entitlementAdminActions } from './entitlement-admin-schema'
import {
  independentEntitlementGrants as grants,
  independentEntitlementAccessHeads as heads,
} from './independent-entitlement-schema'
import { entitlements } from './schema'

const LIMIT = 130,
  BYTES = 4 * 1024 * 1024

/** Caller holds the actual owner/deletion fence. Local SQL only; no original authority is
 * inferred from an absent financial head or a physical active flag. */
export class DrizzleIndependentEntitlementAccessStore {
  constructor(
    private readonly tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    private readonly accountId: string,
  ) {}

  async recordNew(rawRecords: readonly unknown[]) {
    if (rawRecords.length > LIMIT) throw new EntitlementAccessUnavailableError()
    const records = rawRecords.map(assertIndependentEntitlementGrant)
    if (
      new Set(records.map((r) => r.record.original.id)).size !== records.length ||
      records.some((r) => r.record.original.userId !== this.accountId) ||
      new TextEncoder().encode(JSON.stringify(records)).byteLength > BYTES
    )
      throw new EntitlementAccessUnavailableError()
    if (!records.length) return
    await this.tx.insert(grants).values(
      records.map(({ record, recordHash }) => ({
        entitlementId: record.original.id,
        accountId: record.original.userId,
        recordHash,
        record,
        recordedAt: new Date(record.recordedAt),
      })),
    )
  }

  async reconcile(rawIds: readonly string[], now: Date) {
    if (rawIds.length > LIMIT || !IdentityUuidSchema.safeParse(this.accountId).success)
      throw new EntitlementAccessUnavailableError()
    const ids = rawIds.map((id) => IdentityUuidSchema.parse(id).toLowerCase()).sort(),
      at = new Date(now.getTime())
    if (
      new Set(ids).size !== ids.length ||
      !Number.isFinite(at.getTime()) ||
      at.getUTCFullYear() < 100 ||
      at.getUTCFullYear() > 9999
    )
      throw new EntitlementAccessUnavailableError()
    if (!ids.length) return
    const scope = and(eq(entitlements.userId, this.accountId), inArray(entitlements.id, ids)),
      [budget] = await this.tx
        .select({
          count: sql<number>`count(*)`.mapWith(Number),
          bytes: sql<number>`coalesce(sum(octet_length(${entitlements.snapshot}::text)),0)`.mapWith(
            Number,
          ),
        })
        .from(entitlements)
        .where(scope)
    if (!budget || budget.count !== ids.length || budget.bytes > BYTES)
      throw new EntitlementAccessUnavailableError()
    const rows = await this.tx
        .select()
        .from(entitlements)
        .where(scope)
        .orderBy(asc(entitlements.id))
        .for('update'),
      receipts = await this.tx
        .select()
        .from(grants)
        .where(and(eq(grants.accountId, this.accountId), inArray(grants.entitlementId, ids))),
      actions = await this.tx
        .select()
        .from(entitlementAdminActions)
        .where(inArray(entitlementAdminActions.entitlementId, ids))
        .orderBy(
          asc(entitlementAdminActions.entitlementId),
          asc(entitlementAdminActions.resultingVersion),
        )
        .limit(4097)
    if (
      rows.length !== ids.length ||
      receipts.length !== ids.length ||
      actions.length > 4096 ||
      new TextEncoder().encode(JSON.stringify(actions)).byteLength > BYTES ||
      new TextEncoder().encode(JSON.stringify(receipts)).byteLength > BYTES
    )
      throw new EntitlementAccessUnavailableError()
    const byId = new Map(receipts.map((receipt) => [receipt.entitlementId, receipt])),
      byAction = new Map<string, typeof actions>(),
      prepared = []
    for (const action of actions) {
      const list = byAction.get(action.entitlementId) ?? []
      list.push(action)
      byAction.set(action.entitlementId, list)
    }
    for (const row of rows) {
      const receipt = byId.get(row.id)
      if (!receipt) throw new EntitlementAccessUnavailableError()
      const result = normalizeIndependentEntitlementAccess({
        grant: { record: receipt.record, recordHash: receipt.recordHash },
        entitlement: row,
        actions: byAction.get(row.id) ?? [],
        asOf: at.toISOString(),
      })
      if (result.status !== 'resolved') throw new EntitlementAccessUnavailableError()
      prepared.push({ row, result })
    }
    await new DrizzleEntitlementAccessDefinitionStore(this.tx).sealAll(
      prepared.map(({ result }) => result.definition),
      at,
    )
    await this.tx.execute(
      sql`select set_config('members.independent_entitlement_normalizer',${INDEPENDENT_ENTITLEMENT_ACCESS_NORMALIZER.hash},true)`,
    )
    await this.tx
      .insert(heads)
      .values(
        prepared.map(({ row, result }) => ({
          entitlementId: row.id,
          accountId: row.userId,
          grantHash: result.grantHash,
          definitionHash: result.definitionHash,
          normalizerVersion: result.normalizer.version,
          normalizerHash: result.normalizer.hash,
          adminVersion: result.adminVersion,
          entitlementVersion: row.version,
          status: row.status,
          expiresAt: row.expiresAt,
          revokedAt: row.revokedAt,
          normalizedAt: at,
        })),
      )
      .onConflictDoUpdate({
        target: heads.entitlementId,
        set: {
          definitionHash: sql`excluded.definition_hash`,
          normalizerVersion: sql`excluded.normalizer_version`,
          normalizerHash: sql`excluded.normalizer_hash`,
          adminVersion: sql`excluded.admin_version`,
          entitlementVersion: sql`excluded.entitlement_version`,
          status: sql`excluded.status`,
          expiresAt: sql`excluded.expires_at`,
          revokedAt: sql`excluded.revoked_at`,
          normalizedAt: sql`excluded.normalized_at`,
        },
        setWhere: sql`row(${heads.definitionHash},${heads.normalizerVersion},${heads.normalizerHash},${heads.adminVersion},${heads.entitlementVersion},${heads.status},${heads.expiresAt},${heads.revokedAt})
      is distinct from row(excluded.definition_hash,excluded.normalizer_version,excluded.normalizer_hash,excluded.admin_version,excluded.entitlement_version,excluded.status,excluded.expires_at,excluded.revoked_at)`,
      })
  }
}
