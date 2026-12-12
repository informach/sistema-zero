/** Declared license facts; identity transport and SQL qualification have separate evidence. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ResourceRef } from '@sistemazero/core/access-rights'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import {
  OwnedProfileCourseLicenseSnapshot,
  ownedProfileCourseLicenseCoverage,
} from '../../src/domain/learning/owned-profile-course-license'

const profileId = randomUUID(),
  familyId = randomUUID(),
  course = {
    id: randomUUID(),
    status: 'published' as const,
    origin: 'app_specific' as const,
    destination: 'familia' as const,
    modality: 'recorded' as const,
  },
  at = new Date('2026-12-12T12:00:00.000Z'),
  cutoff = '2027-01-01T03:00:00.000Z',
  resource: ResourceRef = { kind: 'digital_catalog', audience: 'family' }

function direct(resource: ResourceRef): GrantEvidence {
  const source = { kind: 'manual' as const, id: randomUUID(), version: 1 }
  return {
    grant: {
      id: randomUUID(),
      source,
      resource,
      beneficiary: { kind: 'profile', profileId },
      actions: ['read'],
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: '2028-01-01T00:00:00.000Z',
      policyVersion: 'declared-manual',
      status: 'active',
    },
    source: { ...source, state: 'confirmed' },
    allocation: null,
    familyDependency: null,
  }
}

function allocated(): GrantEvidence {
  const base = direct(resource),
    source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
  return {
    ...base,
    grant: {
      ...base.grant,
      source,
      beneficiary: { kind: 'family', familyId },
      policyVersion: PURCHASE_FULFILLMENT_POLICY,
    },
    source: { ...source, state: 'confirmed' },
    allocation: {
      grantId: base.grant.id,
      profileId,
      owner: { kind: 'family', familyId },
      state: 'active',
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: null,
      version: 1,
    },
    familyDependency: {
      state: 'known',
      profileId,
      familyId,
      profileAgeVersion: 8,
      dependentUntil: cutoff,
      window: { checkedAt: at.toISOString(), validUntil: '2026-12-12T12:00:02.000Z' },
    },
  }
}

test('titular autônomo conserva a alocação real até seu corte, sem usar uma vaga de adulto', () => {
  const covered = ownedProfileCourseLicenseCoverage(profileId, course, [allocated()], at)
  expect(covered.state).toBe('covered')
  if (covered.state !== 'covered') throw new Error('Alocação declarada ausente.')
  expect(covered.period.endsAt).toBe(cutoff)
  expect(covered.validUntil).toBe(Date.parse('2026-12-12T12:00:02.000Z'))
  expect(ownedProfileCourseLicenseCoverage(randomUUID(), course, [allocated()], at).state).toBe(
    'not_covered',
  )
})

test('catálogo exige publicação; compra direta continua válida no curso arquivado', () => {
  const archived = { ...course, status: 'archived' as const }
  expect(ownedProfileCourseLicenseCoverage(profileId, archived, [allocated()], at).state).toBe(
    'not_covered',
  )
  expect(
    ownedProfileCourseLicenseCoverage(
      profileId,
      archived,
      [direct({ kind: 'course', courseId: course.id })],
      at,
    ).state,
  ).toBe('covered')
})

test('delegação institucional não se transforma em licença própria na área da família', () => {
  const base = direct(resource),
    institutionId = randomUUID(),
    source = { kind: 'institution_contract' as const, id: randomUUID(), version: 1 },
    delegated: GrantEvidence = {
      ...base,
      grant: { ...base.grant, source, beneficiary: { kind: 'institution', institutionId } },
      source: { ...source, state: 'confirmed' },
      allocation: {
        grantId: base.grant.id,
        profileId,
        owner: { kind: 'institution', institutionId },
        state: 'active',
        startsAt: '2026-12-01T00:00:00.000Z',
        endsAt: null,
        version: 1,
      },
    }
  expect(ownedProfileCourseLicenseCoverage(profileId, course, [delegated], at).state).toBe(
    'not_covered',
  )
  expect(
    ownedProfileCourseLicenseCoverage(
      profileId,
      { ...course, destination: 'escola' },
      [direct(resource)],
      at,
    ).state,
  ).toBe('not_covered')
})

test('fonte independente positiva conserva acesso quando a dependência está indisponível', () => {
  const unknown: GrantEvidence = { ...allocated(), familyDependency: { state: 'unavailable' } }
  expect(ownedProfileCourseLicenseCoverage(profileId, course, [unknown], at).state).toBe(
    'unavailable',
  )
  expect(
    ownedProfileCourseLicenseCoverage(profileId, course, [unknown, direct(resource)], at).state,
  ).toBe('covered')
})

test('catálogo do perfil projeta muitos cursos, preserva a compra direta arquivada e respeita o corte', () => {
  const archived = { ...course, status: 'archived' as const },
    snapshot = OwnedProfileCourseLicenseSnapshot.capture(profileId, [
      allocated(),
      direct({ kind: 'course', courseId: archived.id }),
    ]),
    published = Array.from({ length: 10_000 }, () => ({ ...course, id: randomUUID() }))
  if (!snapshot) throw new Error('Inventário declarado inválido.')
  const projection = snapshot.projectCourses(
    [
      ...published,
      archived,
      { ...course, id: randomUUID(), modality: 'live' },
      { ...course, id: randomUUID(), destination: 'escola' },
    ],
    at,
  )
  expect([...projection.values()].filter((item) => item.state === 'covered')).toHaveLength(10_001)
  expect(projection.get(published[0]?.id ?? '')).toMatchObject({
    state: 'covered',
    period: { endsAt: cutoff },
  })
  expect(
    snapshot.projectCourses(published.slice(0, 1), new Date(cutoff)).get(published[0]?.id ?? '')
      ?.state,
  ).toBe('unavailable')
})

test('catálogo não publica uma fonte incerta e mantém a licença independente positiva', () => {
  const unknown: GrantEvidence = { ...allocated(), familyDependency: { state: 'unavailable' } },
    snapshot = OwnedProfileCourseLicenseSnapshot.capture(profileId, [unknown, direct(resource)])
  expect(snapshot?.projectCourses([course], at).get(course.id)?.state).toBe('covered')
  expect(
    OwnedProfileCourseLicenseSnapshot.capture(profileId, [unknown])
      ?.projectCourses([course], at)
      .get(course.id)?.state,
  ).toBe('unavailable')
  expect(OwnedProfileCourseLicenseSnapshot.capture(profileId, [unknown, unknown])).toBeNull()
})
