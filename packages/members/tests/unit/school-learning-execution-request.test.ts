import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createSchoolLearningScopeHttpGateway } from '../../src/infrastructure/gateways/school-learning-scope-http.gateway'
import { nativeLearningExecutionRequest } from '../../src/interfaces/http/learning-execution-request'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture as fixture } from '../support/school-execution-request-fixture'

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

test('o dispatcher nativo escolhe a fonte escolar antes de qualquer leitor de conta', async () => {
  const f = fixture()
  const account = () => {
    throw new Error('Account resolver must not run for a badge')
  }
  const request = nativeLearningExecutionRequest(f.options.headers, account, (headers) =>
    createSchoolLearningExecutionRequest({ ...f.options, headers }),
  )
  expect(request.actor.accountId).toBeNull()
  const scope = await request.storage.resolve()
  expect(scope.kind).toBe('learner_profile')
  expect(() => nativeLearningExecutionRequest(f.options.headers, account)).toThrow(
    LearningIdentityUnavailableError,
  )
  expect(() =>
    nativeLearningExecutionRequest(
      { ...f.options.headers, 'x-auth-account-id': randomUUID() },
      account,
      (headers) => createSchoolLearningExecutionRequest({ ...f.options, headers }),
    ),
  ).toThrow()
})

test('composição sem configuração Auth inicia mas a consulta escolar falha fechada, sem rede', async () => {
  const f = fixture(),
    request = createSchoolLearningExecutionRequest(f.options)
  let calls = 0
  for (const baseUrl of [undefined, '', 'not-a-url', 'file:///tmp/auth']) {
    const authority = createSchoolLearningScopeHttpGateway({
      baseUrl,
      internalToken: f.options.internalToken,
      clock: f.options.clock,
      fetchImpl: async () => {
        calls++
        throw new Error('Network must not run')
      },
    })
    await expect(authority.read(request.actor.school)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  }
  expect(calls).toBe(0)
})
