import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { familyGraceAccessEnd } from '@sistemazero/core/family-commerce'
import {
  CurrentAccountFamilyMembershipSchema,
  FamilyAdultLicenseSnapshot,
  FamilyAdultSourceEvidenceSchema,
  familyAdultLicenseCoverage,
} from '../../src/domain/access-rights/family-adult-license'

const accountId = randomUUID(),
  peerId = randomUUID(),
  familyId = randomUUID(),
  sourceId = randomUUID(),
  at = new Date('2026-12-12T12:00:00.000Z'),
  startsAt = '2026-12-01T00:00:00.000Z',
  endsAt = '2027-01-01T00:00:00.000Z',
  window = {
    checkedAt: at.toISOString(),
    validUntil: '2026-12-12T12:00:02.000Z',
  }
function membership(id = accountId) {
  return CurrentAccountFamilyMembershipSchema.parse({
    window,
    facts: {
      source: 'auth-family-adult-membership-v1',
      accountId: id,
      memberships: [{ familyId, familyVersion: 2, membershipVersion: 3, startsAt, endsAt: null }],
    },
  })
}
function source(id = sourceId) {
  const origin = { kind: 'purchase', id, version: 1 }
  return FamilyAdultSourceEvidenceSchema.parse({
    source: { ...origin, state: 'confirmed' },
    familyId,
    profileCapacity: 2,
    periodsRecorded: true,
    currentPeriods: [
      {
        startsAt,
        endsAt,
        pricingMode: 'subscription',
        baseSourceId: null,
        additionalProfiles: null,
      },
    ],
    grants: [
      { kind: 'digital_catalog', audience: 'family' },
      { kind: 'free_tool', tool: 'molda' },
    ].map((resource) => ({
      id: randomUUID(),
      source: origin,
      resource,
      beneficiary: { kind: 'family', familyId },
      actions: ['start', 'read', 'continue', 'export'],
      startsAt,
      endsAt: familyGraceAccessEnd(endsAt),
      policyVersion: 'v1',
      status: 'active',
    })),
  })
}
const selection = (id = accountId) => ({
  accountId: id,
  resource: { kind: 'free_tool' as const, tool: 'molda' as const },
  action: 'start' as const,
})

test('a comunidade exige concessão própria do espaço e não nasce do catálogo digital', () => {
  const fact = source()
  const resource = { kind: 'community' as const, spaceId: randomUUID(), institutionId: null }
  const request = { accountId, resource, action: 'read' as const }
  expect(familyAdultLicenseCoverage(request, membership(), [fact], at).state).toBe('not_covered')
  const first = fact.grants[0]
  if (!first) throw Error('Fonte sem concessões.')
  const community = {
    ...first,
    id: randomUUID(),
    resource,
    actions: ['read', 'publish'],
  }
  const granted = FamilyAdultSourceEvidenceSchema.parse({
    ...fact,
    grants: [...fact.grants, community],
  })
  const read = familyAdultLicenseCoverage(request, membership(), [granted], at)
  expect(read.state).toBe('covered')
  if (read.state !== 'covered') throw Error('Concessão de comunidade não reconhecida.')
  expect(read.sourceGrantIds).toEqual([community.id])
  expect(
    familyAdultLicenseCoverage({ ...request, action: 'publish' }, membership(), [granted], at)
      .state,
  ).toBe('covered')
  expect(
    familyAdultLicenseCoverage(
      { ...request, resource: { ...resource, spaceId: randomUUID() } },
      membership(),
      [granted],
      at,
    ).state,
  ).toBe('not_covered')
})

test('concessão financeira familiar não autoriza um mural institucional', () => {
  const fact = source()
  const resource = {
    kind: 'community' as const,
    spaceId: randomUUID(),
    institutionId: randomUUID(),
  }
  const first = fact.grants[0]
  if (!first) throw Error('Fonte sem concessões.')
  const granted = FamilyAdultSourceEvidenceSchema.parse({
    ...fact,
    grants: [...fact.grants, { ...first, id: randomUUID(), resource }],
  })
  expect(
    familyAdultLicenseCoverage({ accountId, resource, action: 'read' }, membership(), [granted], at)
      .state,
  ).toBe('not_covered')
})

test('os dois adultos usam concessões familiares reais sem fabricar perfil, vaga ou matrícula', () => {
  const fact = source()
  const toolGrant = fact.grants.find(
    (grant) => grant.resource.kind === 'free_tool' && grant.resource.tool === 'molda',
  )
  if (!toolGrant) throw new Error('Concessão da ferramenta ausente.')
  for (const id of [accountId, peerId]) {
    const result = familyAdultLicenseCoverage(selection(id), membership(id), [fact], at)
    expect(result.state).toBe('covered')
    if (result.state !== 'covered') throw new Error('Fonte familiar não coberta.')
    expect(result.sourceGrantIds).toEqual([toolGrant.id])
    expect(result.validUntil).toBe(Date.parse(window.validUntil))
    expect(result.period).toEqual({ startsAt, endsAt: familyGraceAccessEnd(endsAt) })
    expect(
      result.grants.every(
        (entry) => entry.grant.beneficiary.kind === 'family' && entry.allocation === null,
      ),
    ).toBe(true)
    expect(result.validUntil).toBe(Date.parse(window.validUntil))
  }
  expect(
    familyAdultLicenseCoverage(
      {
        accountId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'read',
        catalogPublished: true,
      },
      membership(),
      [fact],
      at,
    ).state,
  ).toBe('covered')
})

test('o catálogo exige publicação atual; a concessão direta do curso continua independente', () => {
  const fact = source(),
    courseId = randomUUID(),
    request = {
      accountId,
      resource: { kind: 'course' as const, courseId },
      action: 'read' as const,
    }
  for (const catalogPublished of [undefined, false])
    expect(
      familyAdultLicenseCoverage({ ...request, catalogPublished }, membership(), [fact], at).state,
    ).toBe('not_covered')
  const direct = fact.grants.find((grant) => grant.resource.kind === 'free_tool')
  if (!direct) throw new Error('Concessão declarada ausente.')
  const withDirect = {
    ...fact,
    grants: [...fact.grants, { ...direct, id: randomUUID(), resource: request.resource }],
  }
  expect(
    familyAdultLicenseCoverage(
      { ...request, catalogPublished: false },
      membership(),
      [withDirect],
      at,
    ).state,
  ).toBe('covered')
})

test('a coleção projeta o catálogo e o curso avulso no mesmo snapshot, sem prolongar a prova', () => {
  const fact = source(),
    publishedId = randomUUID(),
    archivedId = randomUUID(),
    directId = randomUUID(),
    grant = fact.grants.find((item) => item.resource.kind === 'free_tool')
  if (!grant) throw new Error('Concessão declarada ausente.')
  const snapshot = FamilyAdultLicenseSnapshot.capture(membership(), [
    {
      ...fact,
      grants: [
        ...fact.grants,
        { ...grant, id: randomUUID(), resource: { kind: 'course', courseId: directId } },
      ],
    },
  ])
  if (!snapshot) throw new Error('Snapshot declarado inválido.')
  const courses = [
      { id: publishedId, status: 'published' },
      { id: archivedId, status: 'archived' },
      { id: directId, status: 'archived' },
    ],
    projected = snapshot.projectCourses(accountId, courses, at)
  expect(snapshot.directCourseIds).toEqual([directId])
  expect(projected.state).toBe('known')
  if (projected.state !== 'known') throw new Error('Catálogo declarado indisponível.')
  expect([...projected.courses.keys()]).toEqual([publishedId, directId])
  expect(snapshot.projectCourses(accountId, courses, new Date(window.validUntil)).state).toBe(
    'unavailable',
  )
})

test('o fim de um vínculo encerra só sua fonte, preservando outra família vigente na janela original', () => {
  const member = membership(),
    familyB = randomUUID(),
    second = source(randomUUID()),
    facts = {
      ...member,
      facts: {
        ...member.facts,
        memberships: [
          ...member.facts.memberships.map((entry) => ({
            ...entry,
            endsAt: '2026-12-12T12:00:00.500Z',
          })),
          ...member.facts.memberships.map((entry) => ({ ...entry, familyId: familyB })),
        ],
      },
    },
    other = {
      ...second,
      familyId: familyB,
      grants: second.grants.map((grant) => ({
        ...grant,
        beneficiary: { kind: 'family' as const, familyId: familyB },
      })),
    },
    time = new Date('2026-12-12T12:00:01.000Z')
  expect(familyAdultLicenseCoverage(selection(), facts, [source()], time).state).toBe('not_covered')
  expect(familyAdultLicenseCoverage(selection(), facts, [source(), other], time).state).toBe(
    'covered',
  )
})

test('vínculo não pedido, conta trocada, ausência conhecida e fonte sem comprovação não concedem licença', () => {
  const fact = source(),
    member = membership()
  expect(familyAdultLicenseCoverage(selection(), undefined, [fact], at).state).toBe('unavailable')
  expect(familyAdultLicenseCoverage(selection(peerId), member, [fact], at).state).toBe(
    'unavailable',
  )
  expect(
    familyAdultLicenseCoverage(
      selection(),
      { ...member, facts: { ...member.facts, memberships: [] } },
      [fact],
      at,
    ).state,
  ).toBe('not_covered')
  expect(familyAdultLicenseCoverage(selection(), member, null, at).state).toBe('unavailable')
  expect(
    familyAdultLicenseCoverage(selection(), member, [fact], new Date(window.validUntil)).state,
  ).toBe('unavailable')
})

test('período base, recursos e ação continuam obrigatórios; extra de filho não vira licença adulta', () => {
  const fact = source(),
    member = membership()
  expect(
    familyAdultLicenseCoverage(
      selection(),
      member,
      [
        {
          ...fact,
          currentPeriods: [
            {
              startsAt,
              endsAt,
              pricingMode: 'subscription',
              baseSourceId: randomUUID(),
              additionalProfiles: 1,
            },
          ],
        },
      ],
      at,
    ).state,
  ).toBe('not_covered')
  expect(
    familyAdultLicenseCoverage(selection(), member, [{ ...fact, currentPeriods: [] }], at).state,
  ).toBe('not_covered')
  expect(
    familyAdultLicenseCoverage(
      selection(),
      member,
      [{ ...fact, periodsRecorded: false, currentPeriods: [] }],
      at,
    ).state,
  ).toBe('unavailable')
  expect(
    familyAdultLicenseCoverage(selection(), member, [{ ...fact, profileCapacity: null }], at).state,
  ).toBe('not_covered')
  expect(
    familyAdultLicenseCoverage({ ...selection(), action: 'mediate' }, member, [fact], at).state,
  ).toBe('not_covered')
  expect(
    familyAdultLicenseCoverage(
      { ...selection(), resource: { kind: 'workshop_occurrence', occurrenceId: randomUUID() } },
      member,
      [fact],
      at,
    ).state,
  ).toBe('not_covered')
})

test('o adulto conserva a carência contratual da assinatura; um avulso não ganha carência artificial', () => {
  const time = new Date('2027-01-03T12:00:00.000Z'),
    fact = source(),
    member = membership(),
    fresh = {
      ...member,
      window: { checkedAt: time.toISOString(), validUntil: '2027-01-03T12:00:02.000Z' },
    }
  expect(familyAdultLicenseCoverage(selection(), fresh, [fact], time).state).toBe('covered')
  expect(
    familyAdultLicenseCoverage(selection(), fresh, [{ ...fact, currentPeriods: [] }], time).state,
  ).toBe('not_covered')
})

test('avulso familiar conserva sua licença explícita e nunca concede biblioteca institucional', () => {
  const fact = source(),
    resource = {
      kind: 'activity_library' as const,
      libraryId: randomUUID(),
      catalogAudience: 'family' as const,
    },
    first = fact.grants[0]
  if (!first) throw new Error('Concessão sintética ausente.')
  const standalone = {
    ...fact,
    periodsRecorded: false,
    currentPeriods: [],
    grants: [{ ...first, resource }],
  }
  expect(
    familyAdultLicenseCoverage(
      { accountId, resource, action: 'read' },
      membership(),
      [standalone],
      at,
    ).state,
  ).toBe('covered')
  const institutional = { ...resource, catalogAudience: 'institution' as const }
  expect(
    familyAdultLicenseCoverage(
      { accountId, resource: institutional, action: 'read' },
      membership(),
      [{ ...standalone, grants: [{ ...first, resource: institutional }] }],
      at,
    ).state,
  ).toBe('not_covered')
})

test('uma fonte revogada não corta outra válida; versão divergente e períodos sobrepostos são indisponíveis', () => {
  const fact = source(),
    other = source(randomUUID()),
    member = membership(),
    revoked = { ...fact, source: { ...fact.source, state: 'revoked' as const } }
  expect(familyAdultLicenseCoverage(selection(), member, [revoked], at).state).toBe('revoked')
  expect(familyAdultLicenseCoverage(selection(), member, [revoked, other], at).state).toBe(
    'covered',
  )
  expect(
    familyAdultLicenseCoverage(
      selection(),
      member,
      [{ ...fact, source: { ...fact.source, version: 2 } }],
      at,
    ).state,
  ).toBe('unavailable')
  expect(
    familyAdultLicenseCoverage(
      selection(),
      member,
      [{ ...fact, currentPeriods: [...fact.currentPeriods, ...fact.currentPeriods] }],
      at,
    ).state,
  ).toBe('unavailable')
  expect(familyAdultLicenseCoverage(selection(), member, [fact, fact], at).state).toBe(
    'unavailable',
  )
})
