import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { StaffLearningPreviewRequest } from '@sistemazero/core/staff'
import { createStaffLearningPreviewHttpGateway } from '../../src/infrastructure/gateways/staff-learning-preview-http.gateway'

const at = Date.parse('2026-12-02T12:00:00Z')
function setup() {
  const request: StaffLearningPreviewRequest = {
    purpose: 'learning_preview',
    actor: { userId: randomUUID(), sessionId: randomUUID() },
    target: { kind: 'lesson', lessonId: randomUUID() },
  }
  let now = at,
    calls = 0,
    proof: unknown = {
      state: 'resolved',
      request,
      role: 'admin',
      userVersion: 1,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    }
  const gateway = createStaffLearningPreviewHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'test-private',
    clock: () => new Date(now),
    fetchImpl: async (url, init) => {
      calls++
      expect(url.pathname).toBe('/auth/internal/staff-learning-preview')
      expect(init.cache).toBe('no-store')
      expect(init.headers).toEqual({
        'content-type': 'application/json',
        'x-internal-token': 'test-private',
      })
      return Response.json(proof)
    },
  })
  return {
    gateway,
    request,
    set: (value: unknown) => {
      proof = value
    },
    time: (value: number) => {
      now = value
    },
    calls: () => calls,
  }
}

test('prévia usa SID próprio e alvo exato, mantendo a prova original e a recusa factual', async () => {
  const s = setup()
  expect(await s.gateway.read(s.request)).toMatchObject({ state: 'resolved', request: s.request })
  s.set({ state: 'denied', request: s.request })
  expect(await s.gateway.read(s.request)).toEqual({ state: 'denied', request: s.request })
})

test('prévia não aceita outro ator, SID ou alvo mesmo com janela válida', async () => {
  for (const dimension of ['user', 'session', 'target'] as const) {
    const s = setup(),
      request = structuredClone(s.request),
      changed = {
        ...request,
        actor: {
          userId: dimension === 'user' ? randomUUID() : request.actor.userId,
          sessionId: dimension === 'session' ? randomUUID() : request.actor.sessionId,
        },
        target:
          dimension === 'target'
            ? { kind: 'course' as const, courseId: randomUUID() }
            : request.target,
      }
    s.set({
      state: 'resolved',
      request: changed,
      role: 'admin',
      userVersion: 1,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    })
    const error = await s.gateway.read(request).then(
      () => null,
      (error: unknown) => error,
    )
    expect(error).toHaveProperty('code', 'LEARNING_IDENTITY_UNAVAILABLE')
  }
})

test('prévia fecha se a prova venceu ou o relógio é inválido, sem RPC quando não há credencial', async () => {
  const s = setup()
  s.time(at + 2000)
  expect(
    await s.gateway.read(s.request).then(
      () => null,
      (e: unknown) => e,
    ),
  ).toHaveProperty('code', 'LEARNING_IDENTITY_UNAVAILABLE')
  const noToken = createStaffLearningPreviewHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: undefined,
    clock: () => new Date(at),
    fetchImpl: async () => {
      throw new Error('Não deveria chamar a rede.')
    },
  })
  expect(
    await noToken.read(s.request).then(
      () => null,
      (e: unknown) => e,
    ),
  ).toHaveProperty('code', 'LEARNING_IDENTITY_UNAVAILABLE')
  const bad = setup()
  bad.time(NaN)
  expect(
    await bad.gateway.read(bad.request).then(
      () => null,
      (e: unknown) => e,
    ),
  ).toHaveProperty('code', 'LEARNING_IDENTITY_UNAVAILABLE')
  expect(bad.calls()).toBe(0)
})
