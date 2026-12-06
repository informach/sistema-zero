import { expect, test } from 'bun:test'
import {
  AiAdminAuthorityUnavailableError,
  CurrentAiAdminAuthority,
} from '../src/domain/current-admin-authority'
import { loadEnv } from '../src/infrastructure/config/env'
import { AiAdminAuthorityClient } from '../src/infrastructure/gateways/current-admin-authority.client'
import { QA_ADMIN_ID, QA_SID } from './fakes'

const actor = () => ({
  userId: QA_ADMIN_ID,
  sessionId: QA_SID,
  sessionExpiresAt: new Date(Date.now() + 60000).toISOString(),
})
test('current authority binds the actor, exact operation/body, original JWT clip and terminal time', async () => {
  const start = Date.now()
  let now = start
  const command = { settings: { qa: 'document' }, expectedVersion: 0 }
  const cap = await CurrentAiAdminAuthority.capture({
    actor: { ...actor(), sessionExpiresAt: new Date(start + 1000).toISOString() },
    operation: 'settings_write',
    command,
    clock: () => now,
    read: async (request) => {
      now += 400
      return {
        state: 'resolved',
        request,
        accountId: QA_ADMIN_ID,
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 2000).toISOString(),
      }
    },
  })
  expect(cap.validUntil).toBe(new Date(start + 1000).toISOString())
  cap.assertFor('settings_write', command, QA_ADMIN_ID)
  expect(() => cap.assertFor('settings_write', { ...command, expectedVersion: 1 })).toThrow()
  expect(() => cap.assertFor('settings_read', {})).toThrow()
  now = start + 1000
  expect(() => cap.assertCurrent()).toThrow(AiAdminAuthorityUnavailableError)
  now = start + 500
  expect(() => cap.assertCurrent()).toThrow(AiAdminAuthorityUnavailableError)
})
test('native AI client signs only the generic identity source without forwarding human credentials', async () => {
  let calls = 0
  const original = fetch
  const fetchImpl: typeof fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      calls++
      expect(String(input)).toBe('http://gateway.test/auth/internal/own-regular-session')
      expect(init?.redirect).toBe('error')
      expect(init?.cache).toBe('no-store')
      const headers = new Headers(init?.headers)
      expect([...headers.keys()].sort()).toEqual(['content-type', 'x-consumer-id', 'x-signature'])
      expect(headers.get('x-consumer-id')).toBe('ai')
      expect(headers.get('x-signature')).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/)
      const request: unknown = JSON.parse(String(init?.body))
      expect(request).toEqual({
        purpose: 'own_regular_session',
        actor: { userId: QA_ADMIN_ID, sessionId: QA_SID },
      })
      const at = Date.now()
      return Response.json({
        state: 'resolved',
        request,
        accountId: QA_ADMIN_ID,
        role: 'staff',
        userVersion: 2,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      })
    },
    { preconnect: original.preconnect },
  )
  const client = new AiAdminAuthorityClient({
    baseUrl: 'http://gateway.test',
    hmacSecret: 'qa-ai-hmac-not-a-production-key',
    fetchImpl,
  })
  expect((await client.capture(actor(), 'settings_read', {})).actorId).toBe(QA_ADMIN_ID)
  await expect(client.capture(actor(), 'settings_write', {})).rejects.toThrow()
  expect(calls).toBe(2)
})
test('production requires the current source and never enables the historical JWT-only bypass', () => {
  const base = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://qa-only',
    INTERNAL_API_TOKEN: 'qa-only-token-1234567890',
  }
  expect(() => loadEnv(base)).toThrow()
  expect(() =>
    loadEnv({
      ...base,
      GATEWAY_URL: 'http://gateway.test',
      AI_HMAC_SECRET: 'qa-only-hmac-1234567890',
      REQUIRE_STAFF: 'false',
    }),
  ).toThrow()
  expect(
    loadEnv({
      ...base,
      GATEWAY_URL: 'http://gateway.test',
      AI_HMAC_SECRET: 'qa-only-hmac-1234567890',
    }).GATEWAY_URL,
  ).toBe('http://gateway.test')
})
