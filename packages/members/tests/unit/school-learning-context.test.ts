import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AccountSessionLearningStorageContextSchema,
  ResolvedSchoolLearningScopeSchema,
  type SchoolLearningScopeRequest,
  SchoolLearningScopeSchema,
  SchoolLearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { learningStoragePrincipalKey } from '../../src/domain/learning/learning-storage-principal'
import { SchoolLearningContext } from '../../src/domain/learning/school-learning-context'
import { createSchoolLearningScopeHttpGateway } from '../../src/infrastructure/gateways/school-learning-scope-http.gateway'

const base = Date.parse('2026-12-05T13:00:00Z')
const request = (): SchoolLearningScopeRequest => ({
  purpose: 'school_learning_scope_v1',
  profileId: randomUUID(),
  institutionId: randomUUID(),
  sessionId: randomUUID(),
})
function proof(input: SchoolLearningScopeRequest, at = base) {
  return ResolvedSchoolLearningScopeSchema.parse({
    state: 'resolved',
    request: input,
    identity: {
      kind: 'learner_profile',
      profileId: input.profileId,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: input.institutionId,
        registrationId: randomUUID(),
      },
    },
    principal: { kind: 'learner_profile', profileId: input.profileId },
    authorizationVersion: 1,
    generationCreatedAt: '2026-12-05T12:00:00.123456Z',
    registrationId: randomUUID(),
    deviceId: randomUUID(),
    badgeId: randomUUID(),
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
  })
}
test('o consumidor escolar usa a origem privada, sem conta substituta ou cache', async () => {
  const input = request(),
    scope = proof(input),
    calls: { url: URL; init: RequestInit }[] = []
  const gateway = createSchoolLearningScopeHttpGateway({
    baseUrl: 'https://auth.test',
    internalToken: 'internal-test-token',
    clock: () => new Date(base),
    fetchImpl: async (url, init) => {
      calls.push({ url, init })
      return Response.json(scope)
    },
  })
  const context = await SchoolLearningContext.resolve(gateway, input, () => new Date(base))
  expect(context.identity.creatorAccountSnapshotId).toBeNull()
  expect(context.school.institutionId).toBe(input.institutionId)
  expect(context.generationCreatedAt).toBe('2026-12-05T12:00:00.123456Z')
  expect(calls[0]?.url.pathname).toBe('/auth/internal/school-learning-scope')
  expect(JSON.parse(String(calls[0]?.init.body))).toEqual(input)
  expect(calls[0]?.init).toMatchObject({ cache: 'no-store', redirect: 'error' })
})

test('uma recaptura escolar mantém o principal sem passar por conta; trocar sessão, crachá ou geração muda a chave', async () => {
  const input = request(),
    scope = proof(input)
  const context = await SchoolLearningContext.resolve(
    { read: async () => scope },
    input,
    () => new Date(base),
  )
  const storage = context.storage,
    key = learningStoragePrincipalKey(storage)
  expect(AccountSessionLearningStorageContextSchema.safeParse(storage).success).toBe(false)
  expect(
    learningStoragePrincipalKey({
      ...storage,
      scope: {
        ...scope,
        checkedAt: new Date(base + 100).toISOString(),
        validUntil: new Date(base + 2100).toISOString(),
      },
    }),
  ).toBe(key)
  for (const changed of [
    { ...scope, request: { ...scope.request, sessionId: randomUUID() } },
    { ...scope, request: { ...scope.request, institutionId: randomUUID() } },
    { ...scope, deviceId: randomUUID() },
    { ...scope, badgeId: randomUUID() },
    { ...scope, registrationId: randomUUID() },
    { ...scope, generationCreatedAt: '2026-12-05T12:00:00.123457Z' },
    { ...scope, authorizationVersion: scope.authorizationVersion + 1 },
  ])
    expect(
      learningStoragePrincipalKey(
        SchoolLearningStorageContextSchema.parse({ ...storage, scope: changed }),
      ),
    ).not.toBe(key)
})
test('o prazo não renasce na resposta e uma fonte expirada não revive com relógio regressivo', async () => {
  const input = request()
  let now = base
  const context = await SchoolLearningContext.resolve(
    {
      read: async () => {
        now += 1000
        return proof(input, now)
      },
    },
    input,
    () => new Date(now),
  )
  expect(context.validUntil).toBe(new Date(base + 2000).toISOString())
  now = base + 2000
  expect(() => context.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  now = base
  expect(() => context.school).toThrow(LearningIdentityUnavailableError)
})
test('resposta de outra sessão ou HTTP recusado nunca chega ao gravador', async () => {
  const input = request()
  for (const response of [
    Response.json(proof({ ...input, sessionId: randomUUID() })),
    new Response(null, { status: 403 }),
  ]) {
    const gateway = createSchoolLearningScopeHttpGateway({
      baseUrl: 'https://auth.test',
      internalToken: 'token',
      clock: () => new Date(base),
      fetchImpl: async () => response,
    })
    await expect(
      SchoolLearningContext.resolve(gateway, input, () => new Date(base)),
    ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  }
})
