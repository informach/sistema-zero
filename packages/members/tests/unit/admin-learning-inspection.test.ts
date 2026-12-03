import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { AdminLearningHistoryService } from '../../src/application/learning/admin-learning-history.service'
import { captureAdminLearningInspection } from '../../src/domain/learning/admin-learning-inspection'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'

test('inspeção conserva o perfil, o criador e a geração, separados do operador atual', () => {
  const f = adminLearningInspectionFixture(),
    current = captureAdminLearningInspection(f.frame, f.clock)
  expect(current.identity).toMatchObject({
    kind: 'learner_profile',
    creatorAccountSnapshotId: f.creator,
  })
  expect(current.generationCreatedAt).toBe('2020-01-01T00:00:00.123456Z')
  expect(Object.isFrozen(current.frame.lifecycle.records)).toBe(true)
  f.setTime(f.at + 900)
  current.assertCurrent()
  f.setTime(f.at + 500)
  expect(() => captureAdminLearningInspection(current.frame, f.clock)).toThrow(
    LearningIdentityUnavailableError,
  )
  f.setTime(f.at + 2000)
  expect(current.assertCurrent).toThrow(LearningIdentityUnavailableError)
  f.setTime(f.at + 1000)
  expect(() => captureAdminLearningInspection(current.frame, f.clock)).toThrow(
    LearningIdentityUnavailableError,
  )
})
test('outro operador, namespace, hash ou janela não são aceitos como contexto administrativo', () => {
  const f = adminLearningInspectionFixture()
  const altered = [
    {
      ...f.frame,
      request: { ...f.frame.request, actor: { ...f.frame.request.actor, sessionId: randomUUID() } },
    },
    {
      ...f.frame,
      request: {
        ...f.frame.request,
        subject: { kind: 'adult_account' as const, accountId: randomUUID() },
      },
    },
    { ...f.frame, lifecycle: { ...f.frame.lifecycle, snapshotHash: 'f'.repeat(64) } },
    {
      ...f.frame,
      request: {
        ...f.frame.request,
        actor: { ...f.frame.request.actor, jwtExpiresAt: new Date(f.at + 50).toISOString() },
      },
    },
  ]
  for (const frame of altered)
    expect(() => captureAdminLearningInspection(frame, f.clock)).toThrow()
  expect(() =>
    captureAdminLearningInspection(
      { ...f.frame, operator: { ...f.frame.operator, role: 'staff' } },
      f.clock,
    ),
  ).toThrow(ForbiddenError)
})
test('o papel atual do Auth, sem privilégio de administrador, impede consulta do alvo e do banco', async () => {
  const f = adminLearningInspectionFixture()
  let targetCalls = 0,
    readCalls = 0
  const service = new AdminLearningHistoryService({
    regular: { read: async () => ({ ...f.frame.operator, role: 'customer' }) },
    lifecycle: {
      read: async () => {
        targetCalls++
        return f.frame.lifecycle
      },
    },
    reader: {
      ratings: async () => {
        readCalls++
        return { items: [], nextCursor: null, legacyState: 'known' }
      },
      certificates: async () => {
        throw new Error('Unexpected certificate read')
      },
    },
    clock: f.clock,
  })
  expect(
    await service.ratings(f.frame.request, {}).then(
      () => null,
      (error: unknown) => error,
    ),
  ).toBeInstanceOf(ForbiddenError)
  expect(targetCalls).toBe(0)
  expect(readCalls).toBe(0)
})
test('a consulta recusa resultado tardio sem renovar a janela depois do banco', async () => {
  const f = adminLearningInspectionFixture()
  const service = new AdminLearningHistoryService({
    regular: { read: async () => f.frame.operator },
    lifecycle: { read: async () => f.frame.lifecycle },
    reader: {
      ratings: async () => {
        f.setTime(f.at + 2000)
        return { items: [], nextCursor: null, legacyState: 'known' }
      },
      certificates: async () => {
        throw new Error('Unexpected certificate read')
      },
    },
    clock: f.clock,
  })
  expect(
    await service.ratings(f.frame.request, {}).then(
      () => null,
      (error: unknown) => error,
    ),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
})
