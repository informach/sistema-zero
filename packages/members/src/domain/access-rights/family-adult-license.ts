import {
  AccessActionSchema,
  AccessGrantSchema,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import {
  AccountFamilyMembershipSchema,
  familyMembershipsKnownAt,
} from '@sistemazero/core/account-session'
import { AuthorityWindowSchema, InstantSchema } from '@sistemazero/core/contracts'
import { familyGraceAccessEnd, isFamilyBaseResources } from '@sistemazero/core/family-commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { evaluateGrantCoverage, type LicenseCoverage } from './access-decision'
import { CurrentGrantSourceSchema, type GrantEvidence } from './access-facts'

export type FamilyAdultLicenseCoverage =
  | (Extract<LicenseCoverage, { state: 'covered' }> & {
      /** Actual commercial interval, independent of the short factual lease. */
      period: { startsAt: string; endsAt: string | null }
    })
  | Exclude<LicenseCoverage, { state: 'covered' }>

export const FamilyAdultLicenseSelectionSchema = z
  .strictObject({
    accountId: IdentityUuidSchema,
    resource: ResourceRefSchema,
    action: AccessActionSchema,
    /** A catalog grant needs current publication evidence; a direct course grant remains independent. */
    catalogPublished: z.boolean().optional(),
  })
  .readonly()
export type FamilyAdultLicenseSelection = z.infer<typeof FamilyAdultLicenseSelectionSchema>
export const CurrentAccountFamilyMembershipSchema = z
  .strictObject({
    facts: AccountFamilyMembershipSchema,
    window: AuthorityWindowSchema,
  })
  .readonly()
export type CurrentAccountFamilyMembership = z.infer<typeof CurrentAccountFamilyMembershipSchema>

const PeriodSchema = z
  .strictObject({
    startsAt: InstantSchema,
    endsAt: InstantSchema,
    pricingMode: z.enum(['one_time', 'subscription']),
    baseSourceId: IdentityUuidSchema.nullable(),
    additionalProfiles: z.number().int().positive().nullable(),
  })
  .refine(
    (period) =>
      Date.parse(period.endsAt) > Date.parse(period.startsAt) &&
      (period.baseSourceId === null) === (period.additionalProfiles === null),
    'Período de compra inconsistente.',
  )
  .readonly()

/** Fontes reais: nenhuma alocação infantil, matrícula ou beneficiário é fabricado nesta finalidade. */
export const FamilyAdultSourceEvidenceSchema = z
  .strictObject({
    source: CurrentGrantSourceSchema,
    familyId: IdentityUuidSchema,
    profileCapacity: z.number().int().positive().nullable(),
    periodsRecorded: z.boolean(),
    currentPeriods: z.array(PeriodSchema).max(2).readonly(),
    grants: z.array(AccessGrantSchema).max(1000).readonly(),
  })
  .readonly()
export type FamilyAdultSourceEvidence = z.infer<typeof FamilyAdultSourceEvidenceSchema>

const key = (source: { kind: string; id: string }) => `${source.kind}:${source.id}`

/** Parse the bounded source inventory once when projecting a whole catalog. No lease renewal. */
export class FamilyAdultLicenseSnapshot {
  private constructor(
    private readonly membership: CurrentAccountFamilyMembership,
    private readonly sources: readonly FamilyAdultSourceEvidence[],
  ) {}

  static capture(
    membership: CurrentAccountFamilyMembership | undefined,
    sources: readonly FamilyAdultSourceEvidence[] | null,
  ) {
    const scope = CurrentAccountFamilyMembershipSchema.safeParse(membership),
      evidence = z.array(FamilyAdultSourceEvidenceSchema).max(1000).safeParse(sources)
    return scope.success && evidence.success
      ? new FamilyAdultLicenseSnapshot(scope.data, evidence.data)
      : null
  }

  coverage(selection: FamilyAdultLicenseSelection, at: Date) {
    return evaluateFamilyAdultLicense(selection, this.membership, this.sources, at)
  }

  get directCourseIds(): readonly string[] {
    return [
      ...new Set(
        this.sources.flatMap((source) =>
          source.grants.flatMap((grant) =>
            grant.resource.kind === 'course' ? [grant.resource.courseId] : [],
          ),
        ),
      ),
    ].sort()
  }

  get hasCatalogResource() {
    return this.sources.some((source) =>
      source.grants.some((grant) => grant.resource.kind === 'digital_catalog'),
    )
  }

  /** Catalog coverage is evaluated once, irrespective of the number of published courses. */
  projectCourses(accountId: string, courses: readonly { id: string; status: string }[], at: Date) {
    const catalog = this.coverage(
        { accountId, resource: { kind: 'digital_catalog', audience: 'family' }, action: 'read' },
        at,
      ),
      direct = new Set(this.directCourseIds),
      result = new Map<string, Extract<FamilyAdultLicenseCoverage, { state: 'covered' }>>()
    for (const course of courses) {
      const coverage = direct.has(course.id)
        ? this.coverage(
            {
              accountId,
              resource: { kind: 'course', courseId: course.id },
              action: 'read',
              catalogPublished: course.status === 'published',
            },
            at,
          )
        : course.status === 'published'
          ? catalog
          : null
      if (coverage?.state === 'unavailable') return { state: 'unavailable' as const }
      if (coverage?.state === 'covered') result.set(course.id, coverage)
    }
    return { state: 'known' as const, courses: result }
  }
}

/** Licença de recurso digital da família; pertença financeira nunca autoriza oficina ou dados de aluno. */
export function familyAdultLicenseCoverage(
  input: FamilyAdultLicenseSelection,
  membership: CurrentAccountFamilyMembership | undefined,
  sources: readonly FamilyAdultSourceEvidence[] | null,
  at: Date,
): FamilyAdultLicenseCoverage {
  return (
    FamilyAdultLicenseSnapshot.capture(membership, sources)?.coverage(input, at) ?? {
      state: 'unavailable',
    }
  )
}

function evaluateFamilyAdultLicense(
  input: FamilyAdultLicenseSelection,
  snapshot: CurrentAccountFamilyMembership,
  sources: readonly FamilyAdultSourceEvidence[],
  at: Date,
): FamilyAdultLicenseCoverage {
  const selection = FamilyAdultLicenseSelectionSchema.parse(input),
    now = at.getTime()
  if (!Number.isFinite(now)) throw new Error('Relógio de autorização inválido.')
  if (
    snapshot.facts.accountId !== selection.accountId ||
    now < Date.parse(snapshot.window.checkedAt) ||
    now >= Date.parse(snapshot.window.validUntil) ||
    !familyMembershipsKnownAt(snapshot.facts, Date.parse(snapshot.window.checkedAt))
  )
    return { state: 'unavailable' }
  if (
    ![
      'digital_catalog',
      'course',
      'activity_library',
      'free_tool',
      'journey',
      'arquipelago',
    ].includes(selection.resource.kind)
  )
    return { state: 'not_covered' }
  if (
    selection.resource.kind === 'activity_library' &&
    selection.resource.catalogAudience !== 'family'
  )
    return { state: 'not_covered' }
  const members = new Map(
      snapshot.facts.memberships
        .filter((member) => member.endsAt === null || Date.parse(member.endsAt) > now)
        .map((member) => [member.familyId, member]),
    ),
    ids = new Set<string>(),
    grantIds = new Set<string>(),
    deadlines = new Map<string, number>(),
    periods = new Map<string, { start: number; end: number }>(),
    evidence: GrantEvidence[] = []
  for (const fact of sources) {
    const id = key(fact.source)
    if (ids.has(id)) return { state: 'unavailable' }
    ids.add(id)
    for (const grant of fact.grants) {
      if (
        grantIds.has(grant.id) ||
        key(grant.source) !== id ||
        grant.beneficiary.kind !== 'family' ||
        grant.beneficiary.familyId !== fact.familyId
      )
        return { state: 'unavailable' }
      grantIds.add(grant.id)
      if (grantIds.size > 1000) return { state: 'unavailable' }
    }
    const member = members.get(fact.familyId)
    if (
      !member ||
      fact.profileCapacity === null ||
      fact.source.kind === 'work_continuity' ||
      fact.source.kind === 'institution_link' ||
      fact.source.kind === 'institution_contract'
    )
      continue
    const base =
      fact.profileCapacity !== null &&
      isFamilyBaseResources(fact.grants.map((grant) => grant.resource))
    if (fact.currentPeriods.length > 1 || (!fact.periodsRecorded && fact.currentPeriods.length > 0))
      return { state: 'unavailable' }
    let start = Date.parse(member.startsAt),
      end = member.endsAt === null ? Infinity : Date.parse(member.endsAt)
    if (fact.source.kind === 'purchase' && (fact.periodsRecorded || base)) {
      if (!fact.periodsRecorded) return { state: 'unavailable' }
      const period = fact.currentPeriods[0]
      if (!period) continue
      const accessEnd =
        period.pricingMode === 'subscription' ? familyGraceAccessEnd(period.endsAt) : period.endsAt
      if (Date.parse(period.startsAt) > now || Date.parse(accessEnd) <= now)
        return { state: 'unavailable' }
      // Extras ampliam vagas de dependentes; não substituem a licença base dos adultos.
      if (period.baseSourceId !== null) continue
      start = Math.max(start, Date.parse(period.startsAt))
      end = Math.min(end, Date.parse(accessEnd))
    } else if (fact.periodsRecorded) return { state: 'unavailable' }
    deadlines.set(id, Math.min(Date.parse(snapshot.window.validUntil), end))
    periods.set(id, { start, end })
    evidence.push(
      ...fact.grants.map((grant) => ({
        grant,
        source: fact.source,
        allocation: null,
        familyDependency: null,
      })),
    )
  }
  const coverage = evaluateGrantCoverage(
    selection,
    evidence,
    at,
    (entry) =>
      entry.grant.beneficiary.kind === 'family' &&
      members.has(entry.grant.beneficiary.familyId) &&
      (selection.resource.kind !== 'course' ||
        entry.grant.resource.kind !== 'digital_catalog' ||
        selection.catalogPublished === true),
  )
  if (coverage.state !== 'covered') return coverage
  let validUntil = coverage.validUntil ?? Infinity
  let startsAt = Infinity,
    endsAt = -Infinity
  for (const entry of coverage.grants) {
    const id = key(entry.source),
      deadline = deadlines.get(id),
      period = periods.get(id)
    if (deadline === undefined || !period) return { state: 'unavailable' }
    validUntil = Math.min(validUntil, deadline)
    startsAt = Math.min(startsAt, Math.max(period.start, Date.parse(entry.grant.startsAt)))
    endsAt = Math.max(
      endsAt,
      Math.min(period.end, entry.grant.endsAt === null ? Infinity : Date.parse(entry.grant.endsAt)),
    )
  }
  return {
    ...coverage,
    validUntil,
    period: {
      startsAt: new Date(startsAt).toISOString(),
      endsAt: endsAt === Infinity ? null : new Date(endsAt).toISOString(),
    },
  }
}
