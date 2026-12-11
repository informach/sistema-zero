import { expect, test } from 'bun:test'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import type { FamilyOperationsAuthoritySource } from '../../src/server/family-order/family-operations-authority'
import { handleRenewalReviewAction } from '../../src/server/family-order/renewal-review-http'
import type { createFamilyRenewalReviewStore } from '../../src/server/family-order/renewal-review-store'
import { syntheticRiderReviewAuthority } from '../fixtures/rider-review-authority'

test('porta operacional conserva sessão, limites e comando estrito sem criar efeitos de cliente', async () => {
  const accountId = crypto.randomUUID(),
    sessionId = crypto.randomUUID()
  const headers = {
    'x-internal-token': 'test',
    'x-auth-user-id': accountId,
    'x-auth-user-role': 'superadmin',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': sessionId,
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
  }
  let effects = 0
  const authority: FamilyOperationsAuthoritySource = {
    capture: (_actor, action, body) => syntheticRiderReviewAuthority(action, body),
  }
  const reviews: ReturnType<typeof createFamilyRenewalReviewStore> = {
    async list() {
      effects++
      return { items: [], nextCursor: null }
    },
    async inspect() {
      throw new Error('Não deve inspecionar neste teste')
    },
    async retry() {
      throw new Error('Não deve retomar neste teste')
    },
  }
  const invoke = (patch: Record<string, string> = {}, body = '{}', action = 'renewal-reviews') =>
    handleRenewalReviewAction(
      new Request('https://test', {
        method: 'POST',
        headers: { ...headers, ...patch },
        body,
      }),
      action,
      { internalToken: 'test', authority, reviews },
    )
  const cases: {
    patch?: Record<string, string>
    body?: string
    action?: string
    status: number
  }[] = [
    { patch: { 'x-internal-token': 'wrong' }, status: 401 },
    { patch: { 'x-auth-regular-session-id': '' }, status: 401 },
    { patch: { 'x-auth-impersonator-id': accountId }, status: 403 },
    { patch: { 'x-auth-account-id': accountId }, status: 403 },
    { body: 'x'.repeat(2049), status: 413 },
    { body: '{', status: 400 },
    { body: JSON.stringify({ actorId: accountId }), status: 422 },
    { action: 'toString', status: 404 },
    {
      action: 'renewal-retry',
      body: JSON.stringify({ operationId: crypto.randomUUID() }),
      status: 422,
    },
  ]
  for (const item of cases) {
    const response = await invoke(item.patch, item.body, item.action)
    expect(response.status).toBe(item.status)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(effects).toBe(0)
  const result = await invoke()
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual({ items: [], nextCursor: null })
  expect(effects).toBe(1)
})
