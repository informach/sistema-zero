import { AccessGrantSchema, grantResourceCovers } from '@sistemazero/core/access-rights'
import type { ActivityLibrarySlug } from '@sistemazero/core/activity-library'
import {
  FamilyQuoteCoverageSchema,
  FamilyQuoteLibrarySelectionSchema,
} from '@sistemazero/core/family-commerce'
import { and, eq, gt, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import { type GrantEvidence, GrantEvidenceSchema } from '../../../domain/access-rights/access-facts'
import { effectiveProfileAllocationEnd } from '../../../domain/access-rights/family-dependency-policy'
import { classifyLegacyRight } from '../../../domain/access-rights/legacy-coverage'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type { FamilyCheckoutScope } from '../../../domain/ports/family-commerce-authority.port'
import type { Database } from './db'
import {
  accessGrantSources,
  accessGrants,
  activityLibraries,
  entitlements,
  profileAllocations,
  purchaseSourcePeriods,
} from './schema'

/** Ligação factual para a migração P1-03: uma fonte explícita por matrícula original. */
export const legacyCommerceSourceId = (entitlementId: string) => entitlementId

type CoverageTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Base de compra direta com o período que vale agora e as crianças extras já ligadas a ela
 * (proposta Família). Plano de parceria ou legado não tem período de compra: `null`. Mais de uma
 * base vigente na mesma família também responde `null` (a cotação recusa o extra em vez de
 * escolher uma). Mesma transação e snapshot das concessões.
 */
const currentBase = alias(accessGrantSources, 'current_base')

async function currentPlanBase(
  tx: CoverageTransaction,
  plans: readonly (readonly ReturnType<typeof AccessGrantSchema.parse>[])[],
  now: Date,
) {
  const versions = new Map<string, number>()
  for (const group of plans)
    for (const grant of group)
      if (grant.source.kind === 'purchase') versions.set(grant.source.id, grant.source.version)
  if (!versions.size) return null
  const current = and(
    eq(purchaseSourcePeriods.sourceKind, 'purchase'),
    lte(purchaseSourcePeriods.periodStartsAt, now),
    gt(purchaseSourcePeriods.periodEndsAt, now),
  )
  const bases = await tx
    .select()
    .from(purchaseSourcePeriods)
    .where(
      and(
        current,
        inArray(purchaseSourcePeriods.sourceId, [...versions.keys()]),
        isNull(purchaseSourcePeriods.baseSourceId),
      ),
    )
    .limit(2)
  const [row] = bases
  const licenseVersion = row ? versions.get(row.sourceId) : undefined
  if (bases.length !== 1 || !row || licenseVersion === undefined) return null
  const [extras] = await tx
    .select({
      total: sql<number>`coalesce(sum(${purchaseSourcePeriods.additionalProfiles}), 0)::int`,
    })
    .from(purchaseSourcePeriods)
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
        eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
        eq(accessGrantSources.state, 'confirmed'),
      ),
    )
    .where(and(current, eq(purchaseSourcePeriods.baseSourceId, row.sourceId)))
  // Renovação do plano de 12 meses já contratada: outra base confirmada da mesma família começa
  // exatamente no fim desta (o período novo de `renew_license`).
  const [successor] = await tx
    .select({ sourceId: purchaseSourcePeriods.sourceId })
    .from(purchaseSourcePeriods)
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, purchaseSourcePeriods.sourceKind),
        eq(accessGrantSources.id, purchaseSourcePeriods.sourceId),
        eq(accessGrantSources.state, 'confirmed'),
      ),
    )
    .innerJoin(
      currentBase,
      and(
        eq(currentBase.kind, 'purchase'),
        eq(currentBase.id, row.sourceId),
        eq(currentBase.beneficiaryKind, accessGrantSources.beneficiaryKind),
        eq(currentBase.beneficiaryId, accessGrantSources.beneficiaryId),
      ),
    )
    .where(
      and(
        eq(purchaseSourcePeriods.sourceKind, 'purchase'),
        isNull(purchaseSourcePeriods.baseSourceId),
        eq(purchaseSourcePeriods.periodStartsAt, row.periodEndsAt),
        ne(purchaseSourcePeriods.sourceId, row.sourceId),
      ),
    )
    .limit(1)
  return {
    licenseId: row.sourceId,
    licenseVersion,
    pricingMode: row.pricingMode,
    periodStart: row.periodStartsAt.toISOString(),
    periodEnd: row.periodEndsAt.toISOString(),
    extraProfiles: Number(extras?.total ?? 0),
    renewed: successor !== undefined,
  }
}

/** Todos os recursos/alocações vêm do mesmo snapshot; nenhum HTTP ocorre nesta transação. */
export class DrizzleFamilyCommerceCoverageRepository {
  constructor(private readonly db: Database) {}

  async read(
    scope: NonNullable<FamilyCheckoutScope['family']>,
    now: Date,
    assertCurrent: () => void,
    requestedLibraries: readonly ActivityLibrarySlug[] = [],
  ) {
    const result = await this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local statement_timeout = '2000ms'`)
        assertCurrent()
        const selection = FamilyQuoteLibrarySelectionSchema.parse(requestedLibraries),
          libraries = selection.length
            ? await tx
                .select({ id: activityLibraries.id, slug: activityLibraries.slug })
                .from(activityLibraries)
                .where(inArray(activityLibraries.slug, [...selection]))
            : []
        if (libraries.length !== selection.length) throw new ParentAuthorityUnavailableError()
        const selectedLibraryIds = libraries.map((library) => library.id)
        const legacy = scope.legacyAccountIds.length
          ? await tx
              .select()
              .from(entitlements)
              .where(
                and(
                  inArray(entitlements.userId, scope.legacyAccountIds),
                  eq(entitlements.status, 'active'),
                  or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
                ),
              )
              .limit(1_001)
          : []
        if (legacy.length > 1_000) throw new ParentAuthorityUnavailableError()
        const relevant = legacy.filter(
          (row) =>
            !['adult_scope', 'visitor_neutral', 'not_access'].includes(classifyLegacyRight(row)),
        )
        if (relevant.length) {
          const qualified = await tx
            .select()
            .from(accessGrantSources)
            .where(
              and(
                eq(accessGrantSources.kind, 'legacy'),
                inArray(
                  accessGrantSources.id,
                  relevant.map((row) => legacyCommerceSourceId(row.id)),
                ),
              ),
            )
          if (
            relevant.some(
              (row) =>
                !qualified.some(
                  (source) =>
                    source.id === row.id &&
                    source.legacyEntitlementVersion === row.version &&
                    source.state === 'confirmed' &&
                    // Uma matrícula já qualificada em outra família está conhecida, mas não cobre esta.
                    // A leitura de concessões abaixo aplica o escopo; o histórico do adulto não vira erro.
                    (source.beneficiaryKind === 'family' ||
                      (source.beneficiaryKind === 'profile' &&
                        source.beneficiaryId === row.userId)),
                ),
            )
          )
            throw new ParentAuthorityUnavailableError()
        }
        const rows = await tx
          .select({
            grant: accessGrants,
            source: accessGrantSources,
            allocation: profileAllocations,
            legacy: entitlements,
          })
          .from(accessGrants)
          .innerJoin(
            accessGrantSources,
            and(
              eq(accessGrantSources.kind, accessGrants.sourceKind),
              eq(accessGrantSources.id, accessGrants.sourceId),
            ),
          )
          .leftJoin(
            entitlements,
            and(eq(accessGrantSources.kind, 'legacy'), eq(entitlements.id, accessGrantSources.id)),
          )
          .leftJoin(
            profileAllocations,
            and(
              eq(profileAllocations.sourceKind, accessGrants.sourceKind),
              eq(profileAllocations.sourceId, accessGrants.sourceId),
              eq(profileAllocations.state, 'active'),
              inArray(profileAllocations.profileId, scope.profileIds),
            ),
          )
          .where(
            and(
              eq(accessGrants.sourceVersion, accessGrantSources.version),
              or(
                sql`${accessGrants.resource}->>'kind' <> 'activity_library'`,
                selectedLibraryIds.length
                  ? inArray(sql`${accessGrants.resource}->>'libraryId'`, selectedLibraryIds)
                  : sql`false`,
              ),
              or(
                and(
                  eq(accessGrants.beneficiaryKind, 'family'),
                  eq(accessGrants.beneficiaryId, scope.familyId),
                ),
                and(
                  eq(accessGrants.beneficiaryKind, 'profile'),
                  inArray(accessGrants.beneficiaryId, scope.profileIds),
                ),
                inArray(profileAllocations.profileId, scope.profileIds),
              ),
            ),
          )
          .limit(10_001)
        if (rows.length > 10_000) throw new ParentAuthorityUnavailableError()
        const evidence = new Map<string, GrantEvidence[]>()
        const familyGrants = new Map<string, ReturnType<typeof AccessGrantSchema.parse>[]>()
        for (const row of rows) {
          if (
            row.source.kind === 'legacy' &&
            (row.source.legacyEntitlementVersion === null ||
              row.legacy?.version !== row.source.legacyEntitlementVersion ||
              (row.legacy?.status === 'revoked' && row.source.state !== 'revoked'))
          )
            throw new ParentAuthorityUnavailableError()
          const beneficiary =
            row.grant.beneficiaryKind === 'family'
              ? { kind: 'family', familyId: row.grant.beneficiaryId }
              : row.grant.beneficiaryKind === 'profile'
                ? { kind: 'profile', profileId: row.grant.beneficiaryId }
                : { kind: 'institution', institutionId: row.grant.beneficiaryId }
          const grant = AccessGrantSchema.parse({
            id: row.grant.id,
            source: {
              kind: row.grant.sourceKind,
              id: row.grant.sourceId,
              version: row.grant.sourceVersion,
            },
            beneficiary,
            resource: row.grant.resource,
            actions: row.grant.actions,
            startsAt: row.grant.startsAt.toISOString(),
            endsAt: row.grant.endsAt?.toISOString() ?? null,
            policyVersion: row.grant.policyVersion,
            status: row.grant.status,
          })
          if (
            beneficiary.kind === 'family' &&
            beneficiary.familyId === scope.familyId &&
            row.source.state === 'confirmed' &&
            grant.status === 'active' &&
            row.grant.startsAt <= now &&
            (!row.grant.endsAt || row.grant.endsAt > now)
          ) {
            const key = `${row.source.kind}:${row.source.id}`,
              group = familyGrants.get(key) ?? []
            if (!group.some((item) => item.id === grant.id)) group.push(grant)
            familyGrants.set(key, group)
          }
          for (const profileId of scope.profileIds) {
            if (
              !(
                (beneficiary.kind === 'profile' && beneficiary.profileId === profileId) ||
                row.allocation?.profileId === profileId
              )
            )
              continue
            const allocation =
              row.allocation?.profileId === profileId
                ? {
                    grantId: grant.id,
                    profileId,
                    owner:
                      row.allocation.beneficiaryKind === 'family'
                        ? { kind: 'family', familyId: row.allocation.beneficiaryId }
                        : { kind: 'institution', institutionId: row.allocation.beneficiaryId },
                    state: row.allocation.state,
                    startsAt: row.allocation.startsAt.toISOString(),
                    endsAt:
                      effectiveProfileAllocationEnd(
                        row.allocation.endsAt,
                        row.allocation.familyDependentUntil,
                      )?.toISOString() ?? null,
                    version: row.allocation.version,
                  }
                : null
            const fact = GrantEvidenceSchema.parse({
              grant,
              allocation,
              source: {
                kind: row.source.kind,
                id: row.source.id,
                version: row.source.version,
                state: row.source.state,
              },
            })
            const list = evidence.get(profileId) ?? []
            if (!list.some((item) => item.grant.id === grant.id)) list.push(fact)
            evidence.set(profileId, list)
          }
        }
        const covered = (
          profileId: string,
          resource: Parameters<typeof licenseCoverage>[0]['resource'],
        ) => {
          const result = licenseCoverage(
            { profileId, resource, action: 'start' },
            (evidence.get(profileId) ?? []).filter((item) =>
              grantResourceCovers(item.grant.resource, resource),
            ),
            now,
          )
          if (result.state === 'unavailable') throw new ParentAuthorityUnavailableError()
          return result.state === 'covered'
        }
        const tools = ['studio', 'pinta', 'molda', 'pensa'] as const
        const plans = [...familyGrants.values()].filter((group) =>
          group.some(
            (grant) =>
              grant.resource.kind === 'journey' &&
              grant.resource.audience === 'kids' &&
              grant.actions.includes('start'),
          ),
        )
        const base = plans.length ? await currentPlanBase(tx, plans, now) : null
        const coverage = FamilyQuoteCoverageSchema.parse({
          asOf: now.toISOString(),
          admittedProfiles: scope.profileIds.length,
          activeFamilyPlan: plans.length
            ? {
                base,
                includesGame: plans.some((group) =>
                  group.some(
                    (grant) =>
                      grant.resource.kind === 'arquipelago' &&
                      grant.resource.worldRef === 'vagalume' &&
                      grant.actions.includes('start'),
                  ),
                ),
                includesDigitalCatalog: plans.some((group) =>
                  group.some(
                    (grant) =>
                      grant.resource.kind === 'digital_catalog' && grant.actions.includes('start'),
                  ),
                ),
                includesFreeTools: plans.some((group) =>
                  tools.every((tool) =>
                    group.some(
                      (grant) =>
                        grant.resource.kind === 'free_tool' &&
                        grant.resource.tool === tool &&
                        grant.actions.includes('start'),
                    ),
                  ),
                ),
              }
            : null,
          gameCoveredProfiles: scope.profileIds.filter((id) =>
            covered(id, { kind: 'arquipelago', worldRef: 'vagalume' }),
          ).length,
          freeToolsCoveredProfiles: scope.profileIds.filter((id) =>
            tools.every((tool) => covered(id, { kind: 'free_tool', tool })),
          ).length,
          libraries: libraries.map((library) => ({
            library: library.slug,
            coveredProfiles: scope.profileIds.filter((id) =>
              covered(id, {
                kind: 'activity_library',
                libraryId: library.id,
                catalogAudience: 'family',
              }),
            ).length,
          })),
        })
        assertCurrent()
        return coverage
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    assertCurrent()
    return result
  }
}
