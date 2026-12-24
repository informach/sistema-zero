import { expect, test } from 'bun:test'
import { createPublicationAuthorizer } from '../src/publications'
import { fetchWithRuntimeTokens, isRuntimeAuthorized, runtimeTokens } from '../src/runtime-auth'
import { publicPlay } from './helpers/artifact-decisions'

test('rollover admits both exact keys and removing the old key revokes it', () => {
  const old = new Request('https://runtime.test', {
    headers: { Authorization: 'Bearer old-private' },
  })
  const next = new Request('https://runtime.test', {
    headers: { Authorization: 'Bearer new-private' },
  })
  expect(isRuntimeAuthorized(old, 'old-private', 'new-private')).toBe(true)
  expect(isRuntimeAuthorized(next, 'old-private', 'new-private')).toBe(true)
  expect(isRuntimeAuthorized(old, 'new-private')).toBe(false)
  expect(isRuntimeAuthorized(next, 'new-private')).toBe(true)
  expect(isRuntimeAuthorized(next, '', 'new-private')).toBe(false)
  expect(runtimeTokens('old-private', 'old-private')).toEqual(['old-private'])
  expect(
    isRuntimeAuthorized(new Request('https://runtime.test'), 'old-private', 'new-private'),
  ).toBe(false)
})

test('callback rollover retries an authentication refusal at the same configured endpoint', async () => {
  const attempts: string[] = []
  const init = { method: 'POST', body: '{}', signal: AbortSignal.timeout(1000) }
  const response = await fetchWithRuntimeTokens(
    'https://configured.test',
    init,
    ['old-private', 'new-private'],
    async (url, request) => {
      expect(url).toBe('https://configured.test')
      expect(request?.redirect).toBe('manual')
      expect(request?.signal).toBe(init.signal)
      expect(request?.body).toBe('{}')
      const token = new Headers(request?.headers).get('authorization')!
      attempts.push(token)
      return new Response(null, { status: token === 'Bearer old-private' ? 401 : 200 })
    },
  )
  expect(response.status).toBe(200)
  expect(attempts).toEqual(['Bearer old-private', 'Bearer new-private'])
})

test.each([
  200, 302, 403, 404, 429, 500,
])('callback does not retry status %d with another credential', async (status) => {
  let calls = 0
  const response = await fetchWithRuntimeTokens(
    'https://configured.test',
    {},
    ['old-private', 'new-private'],
    async () => {
      calls++
      return new Response(null, { status })
    },
  )
  expect(response.status).toBe(status)
  expect(calls).toBe(1)
})

test('publication remains visible through mixed-version callback hosts without bypassing visibility', async () => {
  const authorize = createPublicationAuthorizer(
    ['https://old.test', 'https://new.test'],
    'old-private',
    async (url, init) => {
      const expected = url === 'https://old.test' ? 'old-private' : 'new-private'
      return new Headers(init?.headers).get('authorization') === `Bearer ${expected}`
        ? Response.json({ visible: url === 'https://new.test' })
        : new Response(null, { status: 401 })
    },
    'new-private',
  )
  expect((await authorize(publicPlay(crypto.randomUUID()))).allowed).toBe(true)
  const denied = createPublicationAuthorizer(
    'https://new.test',
    'old-private',
    async (_url, init) =>
      new Headers(init?.headers).get('authorization') === 'Bearer new-private'
        ? Response.json({ visible: false })
        : new Response(null, { status: 401 }),
    'new-private',
  )
  expect((await denied(publicPlay(crypto.randomUUID()))).allowed).toBe(false)
})
