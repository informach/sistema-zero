import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ResolvedSchoolLearningScopeSchema } from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'

function fixture() {
  const institutionId = randomUUID(),
    profileId = randomUUID(),
    sessionId = randomUUID(),
    registrationId = randomUUID(),
    deviceId = randomUUID(),
    badgeId = randomUUID(),
    base = Date.parse('2026-12-05T13:00:00Z'),
    token = 'school-http-test-token'
  let now = base,
    calls = 0,
    version = 1
  const options = {
    internalToken: token,
    clock: () => new Date(now),
    headers: {
      'x-internal-token': token,
      'x-auth-user-id': profileId,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': sessionId,
      'x-auth-kids-institution-id': institutionId,
    },
    authority: {
      read: async (request: {
        purpose: 'school_learning_scope_v1'
        profileId: string
        sessionId: string
        institutionId: string
      }) => {
        calls++
        return ResolvedSchoolLearningScopeSchema.parse({
          state: 'resolved',
          request,
          identity: {
            kind: 'learner_profile',
            profileId,
            creatorAccountSnapshotId: null,
            provenance: { kind: 'institution', institutionId, registrationId },
          },
          principal: { kind: 'learner_profile', profileId },
          generationCreatedAt: '2026-12-05T12:00:00.123456Z',
          authorizationVersion: version,
          registrationId,
          deviceId,
          badgeId,
          checkedAt: new Date(now).toISOString(),
          validUntil: new Date(now + 2000).toISOString(),
        })
      },
    },
  }
  return {
    options,
    base,
    profileId,
    calls: () => calls,
    advance: (offset: number) => {
      now = base + offset
    },
    change: () => {
      version++
    },
  }
}
test('o crachá produz um principal sem conta e revalida a mesma identidade entre efeitos', async () => {
  const f = fixture(),
    request = createSchoolLearningExecutionRequest(f.options)
  expect(request.actor.accountId).toBeNull()
  const first = await request.storage.resolve()
  expect(first.scope.identity.creatorAccountSnapshotId).toBeNull()
  expect(first.scope.identity.profileId).toBe(f.profileId)
  await request.storage.resolve()
  expect(f.calls()).toBe(1)
  f.advance(2100)
  const second = await request.storage.resolve()
  expect(f.calls()).toBe(2)
  expect(first.scope.validUntil).not.toBe(second.scope.validUntil)
  expect(first.scope.identity).toEqual(second.scope.identity)
})
test('mudar a revisão fecha a requisição; não recompõe uma sessão parental', async () => {
  const f = fixture(),
    request = createSchoolLearningExecutionRequest(f.options)
  await request.storage.resolve()
  f.advance(2100)
  f.change()
  await expect(request.storage.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  const calls = f.calls()
  await expect(request.storage.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(f.calls()).toBe(calls)
})
test('cabeçalho de conta ou sessão regular na entrada escolar é recusado antes do Auth', () => {
  const f = fixture()
  for (const extra of [
    { 'x-auth-account-id': randomUUID() },
    { 'x-auth-regular-session-id': randomUUID() },
  ])
    expect(() =>
      createSchoolLearningExecutionRequest({
        ...f.options,
        headers: { ...f.options.headers, ...extra },
      }),
    ).toThrow()
  expect(f.calls()).toBe(0)
})
