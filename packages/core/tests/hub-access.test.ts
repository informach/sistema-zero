import { expect, test } from 'bun:test'
import {
  HubAccessCheckRequestSchema,
  HubAccessCheckScopeSchema,
  ResolvedHubAccessCheckSchema,
} from '../src/hub-access'

const a = '11111111-1111-4111-8111-111111111111',
  p = '22222222-2222-4222-8222-222222222222',
  b = '33333333-3333-4333-8333-333333333333',
  sid = '44444444-4444-4444-8444-444444444444',
  familyId = '55555555-5555-4555-8555-555555555555'

test('a projeção por perfil não herda master e não transfere referências entre espaços', () => {
  const base = fixture(),
    target = { spaceId: a, readRefs: ['clube'], publishRefs: [] }
  const frame = {
    ...base,
    request: { ...base.request, communityTargets: [target] },
    financialOrigin: { ...base.financialOrigin, allocationRequired: true },
    access: { ...base.access, communities: [], fullPlan: false, profileSpaces: [target] },
  }
  expect(ResolvedHubAccessCheckSchema.safeParse(frame).success).toBe(true)
  for (const changed of [
    { ...frame, access: { ...frame.access, hasMasterKids: true } },
    { ...frame, access: { ...frame.access, fullPlan: true } },
    { ...frame, access: { ...frame.access, communities: ['clube'] } },
    { ...frame, access: { ...frame.access, profileSpaces: [{ ...target, spaceId: p }] } },
    {
      ...frame,
      access: { ...frame.access, profileSpaces: [{ ...target, publishRefs: ['clube'] }] },
    },
    { ...frame, financialOrigin: { ...frame.financialOrigin, accountId: b } },
    { ...frame, financialOrigin: { ...base.financialOrigin } },
  ])
    expect(ResolvedHubAccessCheckSchema.safeParse(changed).success).toBe(false)
  expect(
    HubAccessCheckRequestSchema.safeParse({ ...frame.request, communityTargets: [target, target] })
      .success,
  ).toBe(false)
})
function fixture() {
  const request = HubAccessCheckRequestSchema.parse({
    purpose: 'hub_access_check_v1',
    actor: {
      kind: 'learner_profile',
      actor: { userId: b, profileId: p, sessionId: sid },
      sessionExpiresAt: '2026-12-03T12:01:00.000Z',
    },
    courseRefs: ['jornada'],
    communityRefs: ['clube'],
  })
  return ResolvedHubAccessCheckSchema.parse({
    state: 'resolved',
    request,
    identity: { kind: 'learner_profile', profileId: p, creatorAccountSnapshotId: a },
    generationCreatedAt: '2020-01-01T00:00:00.123456Z',
    authorizerAccountId: b,
    currentRole: 'aluno',
    authorizationVersion: 4,
    currentUserVersion: null,
    financialOrigin: { state: 'known', accountId: null, familyId },
    access: {
      liveMural: 'unavailable',
      granted: ['jornada'],
      hasMaster: false,
      hasMasterKids: false,
      communities: ['clube'],
      clube: false,
      fullPlan: null,
      familyTier: null,
    },
    checkedAt: '2026-12-03T12:00:00.000Z',
    validUntil: '2026-12-03T12:00:00.250Z',
  })
}
test('a conta titular usa o perfil original, com versões próprias e concessões por espaço', () => {
  const base = fixture(),
    target = { spaceId: a, readRefs: ['clube'], publishRefs: [] },
    frame = {
      ...base,
      request: {
        ...base.request,
        actor: {
          kind: 'owned_learner_profile',
          accountId: b,
          profileId: p,
          sessionId: sid,
          sessionExpiresAt: base.request.actor.sessionExpiresAt,
        },
        communityTargets: [target],
      },
      currentRole: 'customer',
      currentUserVersion: 7,
      profileAgeVersion: 3,
      financialOrigin: { state: 'known', accountId: b, familyId: null },
      access: {
        ...base.access,
        communities: [],
        fullPlan: false,
        clube: null,
        profileSpaces: [target],
      },
    }
  expect(ResolvedHubAccessCheckSchema.safeParse(frame).success).toBe(true)
  for (const changed of [
    { ...frame, profileAgeVersion: undefined },
    { ...frame, authorizationVersion: null },
    { ...frame, currentUserVersion: null },
    { ...frame, authorizerAccountId: a },
    { ...frame, identity: { kind: 'adult_account', accountId: b } },
    { ...frame, identity: { ...base.identity, profileId: a } },
    { ...frame, financialOrigin: { ...frame.financialOrigin, accountId: a } },
    { ...frame, financialOrigin: { ...frame.financialOrigin, allocationRequired: true } },
    { ...frame, access: { ...frame.access, clube: true } },
    { ...frame, access: { ...frame.access, hasMaster: true } },
    { ...frame, access: { ...frame.access, communities: ['clube'] } },
    { ...frame, access: { ...frame.access, profileSpaces: undefined } },
    { ...frame, access: { ...frame.access, profileSpaces: [{ ...target, spaceId: p }] } },
    { ...base, profileAgeVersion: 3 },
  ])
    expect(ResolvedHubAccessCheckSchema.safeParse(changed).success).toBe(false)
})
test('contrato conserva sujeito/origem/autorizador e C nulo conhecido, com janela do recurso menor que2s', () => {
  const frame = fixture()
  expect(frame.identity).toEqual({
    kind: 'learner_profile',
    profileId: p,
    creatorAccountSnapshotId: a,
  })
  expect(frame.authorizerAccountId).toBe(b)
  expect(frame.financialOrigin.accountId).toBeNull()
  expect(frame.validUntil).toBe('2026-12-03T12:00:00.250Z')
  expect(frame.access.clube).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({ ...frame, access: { ...frame.access, clube: null } })
      .success,
  ).toBe(false)
  expect(frame.access.liveMural).toBe('unavailable')
})
test('retorno não amplia refs e request exige lista completa ordenada sem duplicatas ou truncamento', () => {
  const frame = fixture()
  expect(
    HubAccessCheckScopeSchema.safeParse({
      ...frame,
      access: { ...frame.access, liveMural: undefined },
    }).success,
  ).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({
      ...frame,
      access: { ...frame.access, liveMural: 'legacy' },
    }).success,
  ).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({
      ...frame,
      access: { ...frame.access, granted: ['outro'] },
    }).success,
  ).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({
      ...frame,
      access: { ...frame.access, communities: ['outro'] },
    }).success,
  ).toBe(false)
  expect(
    HubAccessCheckRequestSchema.safeParse({ ...frame.request, courseRefs: ['b', 'a'] }).success,
  ).toBe(false)
  expect(
    HubAccessCheckRequestSchema.safeParse({ ...frame.request, courseRefs: ['a', 'a'] }).success,
  ).toBe(false)
  expect(
    HubAccessCheckRequestSchema.safeParse({
      ...frame.request,
      courseRefs: Array.from({ length: 101 }, (_, i) => String(i).padStart(3, '0')),
    }).success,
  ).toBe(false)
})
test('conta/perfil e papel/versões não são intercambiáveis; envelope não aceita payload privado extra', () => {
  const frame = fixture()
  for (const changed of [
    { ...frame, currentRole: 'staff' },
    { ...frame, authorizationVersion: null },
    { ...frame, currentUserVersion: 1 },
    { ...frame, authorizerAccountId: a },
    { ...frame, identity: { kind: 'adult_account', accountId: p } },
    { ...frame, frame: { sid } },
  ])
    expect(HubAccessCheckScopeSchema.safeParse(changed).success).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({ ...frame, validUntil: '2026-12-03T12:00:02.001Z' })
      .success,
  ).toBe(false)
  expect(
    HubAccessCheckScopeSchema.safeParse({ state: 'denied', request: frame.request }).success,
  ).toBe(true)
  expect(
    HubAccessCheckScopeSchema.safeParse({
      state: 'denied',
      request: frame.request,
      identity: frame.identity,
    }).success,
  ).toBe(false)
})
