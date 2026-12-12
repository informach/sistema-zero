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

/** Licença de recurso digital da família; pertença financeira nunca autoriza oficina ou dados de aluno. */
export function familyAdultLicenseCoverage(
  input: FamilyAdultLicenseSelection,
  membership: CurrentAccountFamilyMembership | undefined,
  sources: readonly FamilyAdultSourceEvidence[] | null,
  at: Date,
): FamilyAdultLicenseCoverage {
  const selection = FamilyAdultLicenseSelectionSchema.parse(input),
    now = at.getTime(),
    snapshot = CurrentAccountFamilyMembershipSchema.safeParse(membership),
    parsed = z.array(FamilyAdultSourceEvidenceSchema).max(1000).safeParse(sources)
  if (!Number.isFinite(now)) throw new Error('Relógio de autorização inválido.')
  if (
    !snapshot.success ||
    !parsed.success ||
    snapshot.data.facts.accountId !== selection.accountId ||
    now < Date.parse(snapshot.data.window.checkedAt) ||
    now >= Date.parse(snapshot.data.window.validUntil) ||
    !familyMembershipsKnownAt(snapshot.data.facts, Date.parse(snapshot.data.window.checkedAt))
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
      snapshot.data.facts.memberships
        .filter((member) => member.endsAt === null || Date.parse(member.endsAt) > now)
        .map((member) => [member.familyId, member]),
    ),
    ids = new Set<string>(),
    grantIds = new Set<string>(),
    deadlines = new Map<string, number>(),
    periods = new Map<string, { start: number; end: number }>(),
    evidence: GrantEvidence[] = []
  for (const fact of parsed.data) {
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
    deadlines.set(id, Math.min(Date.parse(snapshot.data.window.validUntil), end))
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
