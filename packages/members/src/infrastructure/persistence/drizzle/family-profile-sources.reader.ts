import { type ResourceRef, ResourceRefSchema } from '@sistemazero/core/access-rights'
import {
  type FamilyProfileSourcesPage,
  type FamilyProfileSourcesQuery,
  FamilyProfileSourceViewSchema,
  familyProfileSourcesPosition,
} from '@sistemazero/core/profile-admission'
import { and, eq, gt, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { paidFamilyPackageUntilOn } from './adult-family-package'
import type { Database } from './db'
import {
  accessGrantSources,
  accessGrants,
  courses,
  entitlements,
  profileAllocations,
} from './schema'

/**
 * Snapshot read-only das fontes confirmadas da família com capacidade de perfis: vagas ativas e
 * concessões presentes ou futuras ainda não vencidas. Retrato informativo, paginado depois da
 * elegibilidade; a reserva reconfere sob as próprias travas e não antecipa a vigência de uso.
 */
export class DrizzleFamilyProfileSourcesReader {
  constructor(private readonly db: Database) {}

  list(
    familyId: string,
    now: Date,
    deadline: () => void,
    query: FamilyProfileSourcesQuery,
  ): Promise<FamilyProfileSourcesPage> {
    const after = query.cursor === null ? null : familyProfileSourcesPosition(query.cursor)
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
              isNotNull(accessGrantSources.profileCapacity),
              sql`exists (select 1 from ${accessGrants}
                where ${accessGrants.sourceKind} = ${accessGrantSources.kind}
                  and ${accessGrants.sourceId} = ${accessGrantSources.id}
                  and ${accessGrants.sourceVersion} = ${accessGrantSources.version}
                  and ${accessGrants.beneficiaryKind} = 'family'
                  and ${accessGrants.beneficiaryId} = ${familyId}::uuid
                  and ${accessGrants.status} = 'active'
                  and (${accessGrants.endsAt} is null or ${accessGrants.endsAt} > ${now.toISOString()}::timestamptz))`,
              after
                ? or(
                    gt(accessGrantSources.kind, after.kind),
                    and(
                      eq(accessGrantSources.kind, after.kind),
                      gt(accessGrantSources.id, after.id),
                    ),
                  )
                : undefined,
            ),
          )
          .orderBy(accessGrantSources.kind, accessGrantSources.id)
          .limit(query.limit + 1)
        const hasMore = sources.length > query.limit
        const pageSources = sources.slice(0, query.limit)
        const legacySources = pageSources.filter((source) => source.kind === 'legacy')
        if (legacySources.length) {
          const legacy = await tx
            .select({
              id: entitlements.id,
              version: entitlements.version,
              status: entitlements.status,
            })
            .from(entitlements)
            .where(
              inArray(
                entitlements.id,
                legacySources.map((source) => source.id),
              ),
            )
          if (
            legacySources.some(
              (source) =>
                !legacy.some(
                  (row) =>
                    row.id === source.id &&
                    source.legacyEntitlementVersion !== null &&
                    row.version === source.legacyEntitlementVersion &&
                    row.status !== 'revoked',
                ),
            )
          )
            throw new ParentAuthorityUnavailableError()
        }
        const last = pageSources.at(-1)
        const page = {
          limit: query.limit,
          nextCursor: hasMore && last ? `${last.kind}:${last.id}` : null,
        }
        // Vagas podem vir de várias compras, inclusive adicionais e períodos futuros.
        // O plano base segue a mesma regra do convite, no mesmo retrato da família.
        let plano: Pick<FamilyProfileSourcesPage, 'paidPackageUntil'> = {}
        if (query.withPaidPackage && !after) {
          const ate = await paidFamilyPackageUntilOn(tx, familyId, now.toISOString())
          plano = { paidPackageUntil: ate === null ? null : new Date(ate).toISOString() }
          deadline()
        }
        if (!sources.length) {
          deadline()
          return { sources: [], page, ...plano }
        }
        const ids = pageSources.map((source) => source.id)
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
              or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
            ),
          )
        const courseIds = [
          ...new Set(
            grants.flatMap((grant) => {
              const resource = ResourceRefSchema.parse(grant.resource)
              return resource.kind === 'course' ? [resource.courseId] : []
            }),
          ),
        ]
        deadline()
        const courseTitles = courseIds.length
          ? await tx
              .select({ courseId: courses.id, title: courses.title })
              .from(courses)
              .where(inArray(courses.id, courseIds))
          : []
        deadline()
        const views = pageSources.flatMap((source) => {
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
              courseTitles: courseTitles.filter((course) =>
                [...resources.values()].some(
                  (ref) => ref.kind === 'course' && ref.courseId === course.courseId,
                ),
              ),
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
        return { sources: views, page, ...plano }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
