import { expect, test } from 'bun:test'
import { OwnRegularSessionRequestSchema } from '@sistemazero/core/account-session'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayFamilyAccountAuthority } from '../../src/server/family-order/account-authority.gateway'
import { handleFamilyAccountAction } from '../../src/server/family-order/account-http'

test('a porta sensível confere autenticação persistida mesmo com authTime recente na borda', async () => {
  const at = new Date('2026-12-11T15:00:00.000Z'),
    userId = '11111111-1111-4111-8111-111111111111',
    sessionId = '22222222-2222-4222-8222-222222222222',
    requests: unknown[] = []
  let ageMs = 3600000,
    unavailable = false,
    executed = 0
  const fetchImpl: typeof fetch = Object.assign(
    async (_url: RequestInfo | URL, init?: RequestInit) => {
      const request = OwnRegularSessionRequestSchema.parse(JSON.parse(String(init?.body)))
      requests.push(request)
      if (unavailable) return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
      return Response.json({
        state: 'resolved',
        request,
        accountId: userId,
        role: 'customer',
        userVersion: 1,
        checkedAt: at.toISOString(),
        validUntil: new Date(at.getTime() + 2000).toISOString(),
        ...(request.includeAuthentication
          ? {
              authentication: {
                authenticatedAt: new Date(at.getTime() - ageMs).toISOString(),
                passwordSet: false,
              },
            }
          : {}),
      })
    },
    { preconnect() {} },
  )
  const authority = gatewayFamilyAccountAuthority(
    createGatewayClient({
      baseUrl: 'https://gateway.test',
      consumerId: 'funnel',
      hmacSecret: 'synthetic-authentication-facts',
      fetchImpl,
    }),
    () => at,
  )
  const invoke = () =>
    handleFamilyAccountAction(
      new Request('https://funnel.test/api/internal/family-account/sensitive', {
        method: 'POST',
        body: JSON.stringify({ confirmed: true }),
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'synthetic-internal',
          'x-auth-user-id': userId,
          'x-auth-user-status': 'active',
          'x-auth-regular-session-id': sessionId,
          'x-auth-session-auth-time': String(Math.floor(at.getTime() / 1000) - 30),
          'x-auth-session-expires-at': new Date(at.getTime() + 3600000).toISOString(),
        },
      }),
      'sensitive',
      {
        internalToken: 'synthetic-internal',
        authority,
        clock: () => at,
        actions: {
          sensitive: {
            reauthMessage: 'Confirme seu acesso.',
            run: async () => {
              executed++
              return { ok: true }
            },
          },
        },
      },
    )
  const denied = await invoke()
  expect(denied.status).toBe(403)
  expect(await denied.json()).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
  expect(executed).toBe(0)
  expect(requests[0]).toEqual({
    purpose: 'own_regular_session',
    actor: { userId, sessionId },
    includeAuthentication: true,
  })
  ageMs = 0
  expect((await invoke()).status).toBe(200)
  expect(executed).toBe(1)
  unavailable = true
  expect((await invoke()).status).toBe(503)
  expect(executed).toBe(1)
})
