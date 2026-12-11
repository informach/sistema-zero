import { expect, test } from 'bun:test'
import type { OwnRegularSessionRequest } from '@sistemazero/core/account-session'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import {
  FamilyAccountAuthorityUnavailableError,
  FamilyAccountReauthenticationRequiredError,
} from '../../src/server/family-order/account-authority'
import {
  CurrentFamilyOperationsAuthority,
  type FamilyOperationsAction,
  FamilyOperationsRoleDeniedError,
} from '../../src/server/family-order/family-operations-authority'
import { handleRiderReviewAction } from '../../src/server/family-order/rider-review-http'
import { syntheticRiderReviewAuthority } from '../fixtures/rider-review-authority'

const userId = '11111111-1111-4111-8111-111111111111',
  sessionId = '22222222-2222-4222-8222-222222222222'
const start = Date.parse('2026-12-05T01:00:00.000Z')
function fixture(role: 'customer' | 'staff' | 'admin' = 'admin') {
  let now = start
  const read = async (request: OwnRegularSessionRequest) => ({
    state: 'resolved',
    request,
    accountId: userId,
    role,
    userVersion: 0,
    checkedAt: new Date(start).toISOString(),
    validUntil: new Date(start + 1000).toISOString(),
    ...(request.includeAuthentication
      ? {
          authentication: {
            authenticatedAt: new Date(start).toISOString(),
            passwordSet: true,
          },
        }
      : {}),
  })
  const input = {
    actor: { userId, sessionId, sessionExpiresAt: new Date(start + 1500).toISOString() },
    action: 'rider-review-end' as const,
    body: { orderId: userId, componentId: sessionId, key: 'k', note: 'Conferido na fonte.' },
    clock: () => new Date(now),
    read,
  }
  return {
    input,
    later: (ms: number) => {
      now = start + ms
    },
  }
}
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error) => error,
  )
test('role vem do frame atual: staff lê, mas customer/staff não escrevem', async () => {
  for (const role of ['customer', 'staff'] as const) {
    const f = fixture(role)
    expect(await failure(CurrentFamilyOperationsAuthority.capture(f.input))).toBeInstanceOf(
      FamilyOperationsRoleDeniedError,
    )
  }
  const f = fixture('staff')
  const cap = await CurrentFamilyOperationsAuthority.capture({
    ...f.input,
    action: 'rider-reviews',
    body: { limit: 25, after: null },
  })
  expect(cap.actorId).toBe(userId)
})
test('frame divergente é indisponibilidade, nunca papel tomado do header/objeto', async () => {
  const f = fixture('customer')
  expect(
    await failure(
      CurrentFamilyOperationsAuthority.capture({
        ...f.input,
        read: async (request) => ({
          ...(await f.input.read(request)),
          request: { ...request, actor: { ...request.actor, userId: sessionId } },
          accountId: sessionId,
        }),
      }),
    ),
  ).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
})
test('operações da equipe exigem senha preparada e mutações usam a autenticação persistida', async () => {
  const f = fixture()
  for (const passwordSet of [false, true]) {
    const captured = () =>
      CurrentFamilyOperationsAuthority.capture({
        ...f.input,
        action: 'renewal-inspect',
        body: { operationId: userId, requestId: sessionId },
        read: async (request) => ({
          ...(await f.input.read(request)),
          authentication: {
            authenticatedAt: new Date(start - 3600000).toISOString(),
            passwordSet,
          },
        }),
      })
    expect(await failure(captured())).toBeInstanceOf(
      passwordSet ? FamilyAccountReauthenticationRequiredError : FamilyOperationsRoleDeniedError,
    )
  }
  expect(
    await failure(
      CurrentFamilyOperationsAuthority.capture({
        ...f.input,
        read: async (request) => ({ ...(await f.input.read(request)), authentication: undefined }),
      }),
    ),
  ).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
})
test('inspeção é nominal: staff confere sem retomar; admin retoma somente o comando capturado', async () => {
  const body = { operationId: userId, requestId: sessionId }
  for (const role of ['staff', 'admin'] as const) {
    const f = fixture(role)
    const cap = await CurrentFamilyOperationsAuthority.capture({
      ...f.input,
      action: 'renewal-inspect',
      body,
    })
    expect(cap.canPerform('renewal-retry')).toBe(role === 'admin')
    expect(cap.operator('renewal-inspect', body)).toEqual({
      accountId: userId,
      sessionId,
      role,
      at: new Date(start),
    })
    expect(() => cap.operator('renewal-retry', body)).toThrow()
    expect(() => cap.operator('renewal-inspect', { ...body, requestId: userId })).toThrow()
    if (role === 'staff')
      expect(
        await failure(
          CurrentFamilyOperationsAuthority.capture({
            ...f.input,
            action: 'renewal-retry',
            body,
          }),
        ),
      ).toBeInstanceOf(FamilyOperationsRoleDeniedError)
  }
})
test('ação/corpo exatos e janela menor ficam presos; retrocesso não reabre', async () => {
  const f = fixture()
  const cap = await CurrentFamilyOperationsAuthority.capture(f.input)
  cap.assertFor(f.input.action, f.input.body)
  expect(() => cap.assertFor('rider-review-retry', f.input.body)).toThrow()
  expect(() => cap.assertFor(f.input.action, { ...f.input.body, key: 'other' })).toThrow()
  f.later(1000)
  expect(() => cap.assertCurrent()).toThrow()
  f.later(1)
  expect(() => cap.assertCurrent()).toThrow()
})
test('RED65: headers admin sem SID/exp não chegam à mutação', async () => {
  let effects = 0
  const response = await handleRiderReviewAction(
    new Request('https://test/api/internal/family-rider-reviews/rider-review-end', {
      method: 'POST',
      headers: {
        'x-internal-token': 'test',
        'x-auth-user-id': userId,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
      },
      body: '{}',
    }),
    'rider-review-end',
    {
      internalToken: 'test',
      authority: {
        async capture() {
          throw new Error('Não pode consultar fonte sem SID/exp')
        },
      },
      riders: {
        async reviews() {
          return { items: [], nextCursor: null }
        },
        async retryReview() {
          return { orderId: userId, componentId: sessionId, state: 'review', note: null }
        },
        async endReview() {
          effects++
          return { orderId: userId, componentId: sessionId, state: 'ended', note: null }
        },
      },
    },
  )
  expect(effects).toBe(0)
  expect(response.status).toBe(401)
})

test('HTTP conserva token/anti-suporte/limites/input estrito e 503 distinto de sessão negada', async () => {
  const command = {
    orderId: userId,
    componentId: sessionId,
    key: 'key',
    note: 'Conferido na fonte financeira.',
  }
  let effects = 0
  const headers = {
    'x-internal-token': 'test',
    'x-auth-user-id': userId,
    'x-auth-user-status': 'active',
    'x-auth-user-role': 'admin',
    'x-auth-regular-session-id': sessionId,
    'x-auth-session-auth-time': String(Math.floor(Date.now() / 1000)),
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
  }
  const deps = {
    internalToken: 'test',
    authority: {
      capture: async (_actor: unknown, action: FamilyOperationsAction, body: unknown) =>
        syntheticRiderReviewAuthority(action, body),
    },
    riders: {
      async reviews() {
        effects++
        return { items: [], nextCursor: null }
      },
      async retryReview() {
        effects++
        return { orderId: userId, componentId: sessionId, state: 'joining' as const, note: null }
      },
      async endReview() {
        effects++
        return { orderId: userId, componentId: sessionId, state: 'ended' as const, note: null }
      },
    },
  }
  const cases: { patch: Record<string, string>; body?: string; action?: string; status: number }[] =
    [
      { patch: { 'x-internal-token': 'wrong' }, status: 401 },
      { patch: { 'x-auth-user-id': '' }, status: 401 },
      { patch: { 'x-auth-user-status': 'blocked' }, status: 403 },
      { patch: { 'x-auth-impersonator-id': userId }, status: 403 },
      { patch: { 'x-auth-account-id': userId }, status: 403 },
      { patch: {}, action: 'other', status: 404 },
      { patch: {}, body: 'x'.repeat(3000), status: 413 },
      { patch: {}, body: '{', status: 400 },
      { patch: {}, body: JSON.stringify({ ...command, role: 'superadmin' }), status: 422 },
    ]
  for (const item of cases) {
    const response = await handleRiderReviewAction(
      new Request('https://test', {
        method: 'POST',
        headers: { ...headers, ...item.patch },
        body: item.body ?? JSON.stringify(command),
      }),
      item.action ?? 'rider-review-end',
      deps,
    )
    expect(response.status).toBe(item.status)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  const request = () =>
    new Request('https://test', { method: 'POST', headers, body: JSON.stringify(command) })
  const down = await handleRiderReviewAction(request(), 'rider-review-end', {
    ...deps,
    authority: {
      async capture() {
        throw new FamilyAccountAuthorityUnavailableError()
      },
    },
  })
  expect(down.status).toBe(503)
  const denied = await handleRiderReviewAction(request(), 'rider-review-end', {
    ...deps,
    authority: {
      capture: async (actor) =>
        CurrentFamilyOperationsAuthority.capture({
          actor,
          action: 'rider-review-end',
          body: command,
          clock: () => new Date(),
          read: async (request) => ({ state: 'denied', request }),
        }),
    },
  })
  expect(denied.status).toBe(401)
  expect(effects).toBe(0)
})
