import { afterAll, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SignJWT } from 'jose'

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({ headers: async () => new Headers() }))
mock.module('@/lib/env', () => ({ getEnv: () => ({ GATEWAY_URL: 'https://gateway.test' }) }))
const sid = randomUUID(),
  otherSid = randomUUID(),
  key = new TextEncoder().encode('chave-sintetica-so-desta-fixture-de-transporte')
const token = (sessionId: string) =>
  new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .sign(key)
const same = await token(sid),
  changed = await token(otherSid)
let access = same,
  renewed = same,
  rejectFirst = false,
  commands = 0,
  refreshes = 0
mock.module('@/server/session', () => ({
  getAccessToken: async () => access,
  getRefreshToken: async () => randomUUID(),
  setSessionCookies: async () => {},
  clearSessionCookies: async () => {},
}))
const originalFetch = globalThis.fetch
globalThis.fetch = Object.assign(
  async (input: Parameters<typeof fetch>[0]) => {
    if (new URL(String(input)).pathname === '/auth/refresh') {
      refreshes++
      return Response.json({
        tokens: {
          accessToken: renewed,
          refreshToken: randomUUID(),
          tokenType: 'Bearer',
          expiresIn: 900,
          refreshExpiresIn: 2592000,
        },
      })
    }
    commands++
    if (rejectFirst) {
      rejectFirst = false
      return Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
    }
    return Response.json({ received: true })
  },
  { preconnect: originalFetch.preconnect },
)
afterAll(() => {
  globalThis.fetch = originalFetch
})
const { gatewayFetch } = await import('../../src/server/gateway')

test('SID diferente impede a saída; a mesma família permite o comando', async () => {
  access = changed
  const denied = await gatewayFetch('/auth/admin/profile-merges/test/revert', {
    method: 'POST',
    documentSessionId: sid,
    body: {},
  })
  expect(denied.status).toBe(409)
  expect([commands, refreshes]).toEqual([0, 0])
  access = same
  expect(
    (
      await gatewayFetch('/auth/admin/profile-merges/test/revert', {
        method: 'POST',
        documentSessionId: sid,
        body: {},
      })
    ).status,
  ).toBe(200)
  expect(commands).toBe(1)
})

test('renovação com outra família não reenvia o comando; mesma família pode renovar', async () => {
  commands = 0
  refreshes = 0
  access = same
  renewed = changed
  rejectFirst = true
  const denied = await gatewayFetch('/auth/admin/profile-merges/test/revert', {
    method: 'POST',
    documentSessionId: sid,
    body: {},
  })
  expect(denied.status).toBe(409)
  expect([commands, refreshes]).toEqual([1, 1])
  commands = 0
  refreshes = 0
  renewed = same
  rejectFirst = true
  expect(
    (
      await gatewayFetch('/auth/admin/profile-merges/test/revert', {
        method: 'POST',
        documentSessionId: sid,
        body: {},
      })
    ).status,
  ).toBe(200)
  expect([commands, refreshes]).toEqual([2, 1])
})
