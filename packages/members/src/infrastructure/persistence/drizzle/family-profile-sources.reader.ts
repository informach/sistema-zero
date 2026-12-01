import { type ResourceRef, ResourceRefSchema } from '@sistemazero/core/access-rights'
import {
  type FamilyProfileSourceView,
  FamilyProfileSourceViewSchema,
} from '@sistemazero/core/profile-admission'
import { and, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import { accessGrantSources, accessGrants, profileAllocations } from './schema'

/**
 * Snapshot read-only das fontes confirmadas da família com capacidade de perfis: vagas ativas e
 * concessões vigentes agora. Retrato informativo; a reserva reconfere sob as próprias travas.
 */
export class DrizzleFamilyProfileSourcesReader {
  constructor(private readonly db: Database) {}

  list(familyId: string, now: Date, deadline: () => void): Promise<FamilyProfileSourceView[]> {
    return this.db.transaction(
      async (tx) => {
        const sources = await tx
          .select()
          .from(accessGrantSources)
          .where(
            and(
              eq(accessGrantSources.beneficiaryKind, 'family'),
              eq(accessGrantSources.beneficiaryId, familyId),
              eq(accessGrantSources.state, 'confirmed'),
            ),
          )
          .orderBy(accessGrantSources.kind, accessGrantSources.id)
          .limit(100)
        if (!sources.length) {
          deadline()
          return []
        }
        const ids = sources.map((source) => source.id)
        const allocations = await tx
          .select({
            kind: profileAllocations.sourceKind,
            id: profileAllocations.sourceId,
            count: sql<number>`count(*)::int`,
          })
          .from(profileAllocations)
          .where(
            and(
              inArray(profileAllocations.sourceId, ids),
              eq(profileAllocations.beneficiaryKind, 'family'),
              eq(profileAllocations.beneficiaryId, familyId),
              eq(profileAllocations.state, 'active'),
            ),
          )
          .groupBy(profileAllocations.sourceKind, profileAllocations.sourceId)
        const grants = await tx
          .select({
            kind: accessGrants.sourceKind,
            id: accessGrants.sourceId,
            version: accessGrants.sourceVersion,
            resource: accessGrants.resource,
            endsAt: accessGrants.endsAt,
          })
          .from(accessGrants)
          .where(
            and(
              inArray(accessGrants.sourceId, ids),
              eq(accessGrants.beneficiaryKind, 'family'),
              eq(accessGrants.beneficiaryId, familyId),
              eq(accessGrants.status, 'active'),
              lte(accessGrants.startsAt, now),
              or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
            ),
          )
        const views = sources.flatMap((source) => {
          if (source.profileCapacity === null) return []
          const own = grants.filter(
            (grant) =>
              grant.kind === source.kind &&
              grant.id === source.id &&
              grant.version === source.version,
          )
          if (!own.length) return []
          const resources = new Map<string, ResourceRef>()
          for (const grant of own) {
            const resource = ResourceRefSchema.parse(grant.resource)
            resources.set(JSON.stringify(resource), resource)
          }
          const ends = own.map((grant) => grant.endsAt)
          const endsAt = ends.some((value) => value === null)
            ? null
            : new Date(Math.max(...ends.map((value) => value?.getTime() ?? 0)))
          return [
            FamilyProfileSourceViewSchema.parse({
              source: { kind: source.kind, id: source.id, version: source.version },
              profileCapacity: source.profileCapacity,
              allocated:
                allocations.find((row) => row.kind === source.kind && row.id === source.id)
                  ?.count ?? 0,
              endsAt: endsAt?.toISOString() ?? null,
              resources: [...resources.values()].slice(0, 50),
            }),
          ]
        })
        deadline()
        return views
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
