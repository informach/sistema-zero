import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessDecision } from '@sistemazero/core/access-rights'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { learningCoursePeriod } from '../../src/domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

const profileId = randomUUID(),
  courseId = randomUUID(),
  familyId = randomUUID(),
  at = new Date('2026-12-02T12:00:00Z'),
  selection = {
    profileId,
    resource: { kind: 'course' as const, courseId },
    action: 'read' as const,
  }
const evidence = (startsAt: string, endsAt: string | null): GrantEvidence => {
  const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
  return {
    familyDependency: null,
    grant: {
      id: randomUUID(),
      source,
      beneficiary: { kind: 'profile', profileId },
      resource: selection.resource,
      actions: ['read'],
      startsAt,
      endsAt,
      policyVersion: 'v1',
      status: 'active',
    },
    allocation: null,
    source: { ...source, state: 'confirmed' },
  }
}
const allowed = (grants: GrantEvidence[]): Extract<AccessDecision, { status: 'allowed' }> => ({
  status: 'allowed',
  authority: 'license',
  sourceGrantIds: grants.map((g) => g.grant.id),
  actions: ['read'],
  validUntil: '2026-12-02T12:00:02Z',
  authorizationVersion: 4,
})

test('período comercial não vira os dois segundos da decisão de uso', () => {
  const grants = [evidence('2026-11-29T00:00:00Z', '2027-11-29T00:00:00Z')]
  expect(learningCoursePeriod(selection, allowed(grants), grants, at)).toEqual({
    startsAt: '2026-11-29T00:00:00.000Z',
    endsAt: '2027-11-29T00:00:00.000Z',
  })
})
test('alocação familiar limita o período à vigência real destinada ao perfil', () => {
  const grant = evidence('2026-11-29T00:00:00Z', '2027-11-29T00:00:00Z'),
    allocated: GrantEvidence = {
      ...grant,
      grant: { ...grant.grant, beneficiary: { kind: 'family', familyId } },
      allocation: {
        grantId: grant.grant.id,
        profileId,
        owner: { kind: 'family', familyId },
        state: 'active',
        startsAt: '2026-12-01T00:00:00Z',
        endsAt: '2027-01-01T00:00:00Z',
        version: 1,
      },
    }
  expect(learningCoursePeriod(selection, allowed([allocated]), [allocated], at)).toEqual({
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
  })
})
test('o período financiado termina no corte factual do dependente e não no prazo curto da prova', () => {
  const base = evidence('2026-11-29T00:00:00Z', '2027-11-29T00:00:00Z'),
    allocated: GrantEvidence = {
      ...base,
      grant: {
        ...base.grant,
        beneficiary: { kind: 'family', familyId },
        policyVersion: PURCHASE_FULFILLMENT_POLICY,
      },
      allocation: {
        grantId: base.grant.id,
        profileId,
        owner: { kind: 'family', familyId },
        state: 'active',
        startsAt: '2026-12-01T00:00:00Z',
        endsAt: null,
        version: 1,
      },
      familyDependency: {
        state: 'known',
        profileId,
        familyId,
        profileAgeVersion: 8,
        dependentUntil: '2027-01-01T03:00:00.000Z',
        window: {
          checkedAt: at.toISOString(),
          validUntil: '2026-12-02T12:00:02.000Z',
        },
      },
    }
  expect(learningCoursePeriod(selection, allowed([allocated]), [allocated], at)).toEqual({
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2027-01-01T03:00:00.000Z',
  })
})

test('fontes simultâneas formam união real e fonte futura não preenche lacuna', () => {
  const a = evidence('2026-11-29T00:00:00Z', '2027-01-01T00:00:00Z'),
    b = evidence('2026-12-01T00:00:00Z', '2027-02-01T00:00:00Z'),
    future = evidence('2027-03-01T00:00:00Z', '2027-04-01T00:00:00Z')
  expect(learningCoursePeriod(selection, allowed([a, b]), [a, b, future], at)).toEqual({
    startsAt: '2026-11-29T00:00:00.000Z',
    endsAt: '2027-02-01T00:00:00.000Z',
  })
})
test('fonte sem fim declarado é diferente de prazo desconhecido da requisição', () => {
  const grants = [evidence('2026-11-29T00:00:00Z', null)]
  expect(learningCoursePeriod(selection, allowed(grants), grants, at)).toEqual({
    startsAt: '2026-11-29T00:00:00.000Z',
    endsAt: null,
  })
})
test('mudança da fonte entre decisão e projeção não reutiliza recibo antigo', () => {
  const grants = [evidence('2026-11-29T00:00:00Z', '2027-01-01T00:00:00Z')]
  const stale = [{ ...grants[0]!, source: { ...grants[0]!.source, version: 2 } }]
  expect(() => learningCoursePeriod(selection, allowed(grants), stale, at)).toThrow(
    LearningIdentityUnavailableError,
  )
  expect(() => learningCoursePeriod(selection, allowed(grants), [], at)).toThrow(
    LearningIdentityUnavailableError,
  )
})
test('decisão vencida, recurso divergente e IDs extras não projetam período positivo', () => {
  const grants = [evidence('2026-11-29T00:00:00Z', '2027-01-01T00:00:00Z')],
    decision = allowed(grants)
  expect(() =>
    learningCoursePeriod(selection, decision, grants, new Date(decision.validUntil)),
  ).toThrow(LearningIdentityUnavailableError)
  expect(() =>
    learningCoursePeriod(
      { ...selection, resource: { kind: 'course', courseId: randomUUID() } },
      decision,
      grants,
      at,
    ),
  ).toThrow(LearningIdentityUnavailableError)
  expect(() =>
    learningCoursePeriod(selection, { ...decision, sourceGrantIds: [randomUUID()] }, grants, at),
  ).toThrow(LearningIdentityUnavailableError)
})
