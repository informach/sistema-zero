import { afterAll, expect, mock, spyOn, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../../src/lib/cookies'

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => ({
      value:
        name === ACCESS_COOKIE ? 'expired-human' : name === REFRESH_COOKIE ? 'refresh-human' : '',
    }),
    set: () => {},
  }),
}))
let secret: string | undefined = 'weekly-review-bff-test-secret'
mock.module('@/lib/env', () => ({
  getEnv: () => ({ GATEWAY_URL: 'https://gateway.test', ADMIN_HMAC_SECRET: secret }),
  isProd: () => false,
}))
const { gatewayFetch } = await import('../../src/server/gateway')
const nowSpy = spyOn(Date, 'now')
let milliseconds = 1_800_000_000_000
nowSpy.mockImplementation(() => milliseconds)
const calls: { url: string; init?: RequestInit }[] = []
const implementation = Object.assign(
  async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init })
    if (url.endsWith('/auth/refresh'))
      return Response.json({
        tokens: {
          accessToken: 'current-human',
          refreshToken: 'current-refresh',
          tokenType: 'Bearer',
          expiresIn: 900,
          refreshExpiresIn: 3600,
        },
      })
    const first = new Headers(init?.headers).get('authorization') === 'Bearer expired-human'
    if (first) milliseconds += 1_000
    return Response.json({ ok: true }, { status: first ? 401 : 200 })
  },
  { preconnect: globalThis.fetch.preconnect },
)
const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(implementation)
afterAll(() => {
  fetchSpy.mockRestore()
  nowSpy.mockRestore()
})

test('renovar o JWT refaz a assinatura sobre o mesmo comando e preserva o ator humano', async () => {
  const path = '/helpdesk/team/weekly-reviews/2026-11-30/close'
  const command = { signals: { activeFamilies: 20 } }
  expect(
    (await gatewayFetch(path, { method: 'POST', body: command, signAsAdminBff: true })).status,
  ).toBe(200)
  const closes = calls.filter((call) => call.url.endsWith(path))
  expect(closes).toHaveLength(2)
  expect(closes.map(({ init }) => new Headers(init?.headers).get('authorization'))).toEqual([
    'Bearer expired-human',
    'Bearer current-human',
  ])
  const signatures: string[] = []
  for (const { init } of closes) {
    const headers = new Headers(init?.headers)
    const signature = headers.get('x-signature')
    if (!signature || !secret) throw new Error('Prova do produtor ausente')
    signatures.push(signature)
    expect(headers.get('x-consumer-id')).toBe('admin-bff')
    expect(init?.body).toBe(JSON.stringify(command))
    expect(init?.redirect).toBe('error')
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({ method: 'POST', path, body: JSON.stringify(command) }),
        signatureHeader: signature,
        nowSeconds: Math.floor(milliseconds / 1000),
        toleranceSeconds: 2,
      }).valid,
    ).toBe(true)
  }
  expect(signatures[0]).not.toBe(signatures[1])
})

test('sem credencial do produtor não despacha um fechamento só com o JWT', async () => {
  secret = undefined
  calls.length = 0
  expect(
    (
      await gatewayFetch('/helpdesk/team/weekly-reviews/2026-11-30/close', {
        method: 'POST',
        body: {},
        signAsAdminBff: true,
      })
    ).status,
  ).toBe(503)
  expect(calls).toEqual([])
})
