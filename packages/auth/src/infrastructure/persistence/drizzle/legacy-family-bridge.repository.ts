import {
  type LegacyFamilyBridge,
  type LegacyFamilyBridgeRequest,
  LegacyFamilyBridgeRequestSchema,
  LegacyFamilyBridgeSchema,
} from '@sistemazero/core/family-identity'
import { desc, eq, inArray } from 'drizzle-orm'
import type { Database } from './db'
import {
  familyAccounts,
  familyIdentityBackfillItems,
  familyIdentityBackfillRuns,
  profiles,
} from './schema'

/**
 * D3: um snapshot read-only com custódia, família, principal e o dono histórico de cada perfil,
 * mais o resultado do backfill mais recente. Perfil ausente volta `found: false`, na ordem pedida.
 */
export class DrizzleLegacyFamilyBridgeRepository {
  constructor(private readonly db: Database) {}

  async read(input: LegacyFamilyBridgeRequest): Promise<LegacyFamilyBridge> {
    const request = LegacyFamilyBridgeRequestSchema.parse(input)
    const ids = [...request.profileIds]
    return this.db.transaction(
      async (tx) => {
        const rows = await tx
          .select({
            id: profiles.id,
            status: profiles.status,
            custody: profiles.custodyKind,
            familyId: profiles.familyId,
            accountUserId: profiles.accountUserId,
            principal: familyAccounts.principalUserId,
          })
          .from(profiles)
          .leftJoin(familyAccounts, eq(familyAccounts.id, profiles.familyId))
          .where(inArray(profiles.id, ids))
        const items = await tx
          .select({
            profileId: familyIdentityBackfillItems.profileId,
            state: familyIdentityBackfillItems.state,
            capturedAt: familyIdentityBackfillRuns.capturedAt,
          })
          .from(familyIdentityBackfillItems)
          .innerJoin(
            familyIdentityBackfillRuns,
            eq(familyIdentityBackfillRuns.id, familyIdentityBackfillItems.runId),
          )
          .where(inArray(familyIdentityBackfillItems.profileId, ids))
          .orderBy(desc(familyIdentityBackfillRuns.capturedAt))
        const byId = new Map(rows.map((row) => [row.id, row]))
        const latest = new Map<string, (typeof items)[number]['state']>()
        for (const item of items)
          if (!latest.has(item.profileId)) latest.set(item.profileId, item.state)
        return LegacyFamilyBridgeSchema.parse({
          records: ids.map((profileId) => {
            const row = byId.get(profileId)
            return {
              profileId,
              found: Boolean(row),
              status: row?.status ?? null,
              custody: row?.custody ?? null,
              familyId: row?.familyId ?? null,
              familyPrincipalUserId: row?.principal ?? null,
              legacyAccountUserId: row?.accountUserId ?? null,
              backfill: latest.get(profileId) ?? null,
            }
          }),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
