import { afterAll, afterEach, beforeAll, expect, mock, test } from 'bun:test'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer, request as httpRequest, type Server } from 'node:http'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { jwtVerify, SignJWT } from 'jose'
import type { SessionUser } from '../../src/lib/types'

const ownDOM = typeof document === 'undefined'
if (ownDOM) GlobalRegistrator.register({ url: 'http://familia.test/' })
const locationBefore = Object.getOwnPropertyDescriptor(globalThis, 'location')
Object.defineProperty(globalThis, 'location', {
  configurable: true,
  writable: true,
  value: new URL('http://familia.test/'),
})
mock.module('server-only', () => ({}))
const { createGuardianPairRoutes, createGuardianLibraryRoutes } = await import(
  '../../src/routes/activity-player'
)
const { sessionFetch } = await import('../../src/lib/session-fetch')
const accountId = '87000000-0000-4000-8000-000000000001',
  sidA = '87000000-0000-4000-8000-000000000002',
  sidB = '87000000-0000-4000-8000-000000000003',
  profileA = '87000000-0000-4000-8000-000000000004',
  profileB = '87000000-0000-4000-8000-000000000005',
  revision = '87000000-0000-4000-8000-000000000006',
  variant = '87000000-0000-4000-8000-000000000007',
  pairId = '87000000-0000-4000-8000-000000000008'
const secret = new TextEncoder().encode('synthetic-fam87-document-session-no-auth-provider')
const context = new AsyncLocalStorage<SessionUser>()
const calls: { path: string; method: string }[] = []
const pair = {
  id: pairId,
  libraryId: profileA,
  activityId: profileB,
  activityTitle: 'Dupla',
  revisionId: revision,
  variantId: variant,
  owner: { kind: 'family', familyId: null },
  operatorProfileId: null,
  version: 1,
  participants: [
    { profileId: profileA, attemptId: null, status: 'invited' },
    { profileId: profileB, attemptId: null, status: 'invited' },
  ],
  createdAt: '2026-12-04T00:00:00Z',
}
/** Estas provas não leem nem gravam projeto: o bucket recusa qualquer uso. */
const noStorage = {
  read: async () => {
    throw new Error('sem bucket nesta prova')
  },
  create: async () => {
    throw new Error('sem bucket nesta prova')
  },
}
const deps = {
  session: { getSession: async () => context.getStore() ?? null },
  storage: noStorage,
  gateway: async (path: string, options: { method: string }) => {
    calls.push({ path, method: options.method })
    return {
      status: 200,
      body: path.endsWith('/shared-learning-options')
        ? { kind: 'libraries', page: { items: [], hasMore: false, nextCursor: null } }
        : options.method === 'GET'
          ? { sessions: [pair], hasMore: false, nextCursor: null }
          : pair,
    }
  },
}
const routes = createGuardianPairRoutes(deps),
  libraries = createGuardianLibraryRoutes(deps)
const meta = document.createElement('meta')
meta.name = 'sz-session'
meta.content = sidA
document.head.append(meta)
const originalFetch = globalThis.fetch
let server: Server,
  origin = '',
  cookie = '',
  tokenA = '',
  tokenB = '',
  legacy = '',
  support = ''
beforeAll(async () => {
  // Carriers assinados sintéticos; não atestam Auth/guarda/licença. A borda BFF e o TCP são reais.
  const token = (sid: string, kind: 'regular' | 'kids_parent' | 'support' = 'regular') =>
    new SignJWT({
      sub: accountId,
      sid,
      ...(kind === 'kids_parent'
        ? {
            kids: {
              kind: 'parent',
              sessionId: sid,
              authenticatedAt: Math.floor(Date.now() / 1000),
            },
          }
        : {}),
      support: kind === 'support',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(secret)
  tokenA = await token(sidA)
  tokenB = await token(sidB)
  legacy = await token(sidA, 'kids_parent')
  support = await token(sidA, 'support')
  cookie = tokenA
  server = createServer(async (req, res) => {
    try {
      const raw = (req.headers.cookie ?? '').split('test_session=')[1] ?? ''
      const { payload } = await jwtVerify(raw, secret)
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string')
        throw new Error('Carrier inválido')
      const user: SessionUser = {
        id: payload.sub,
        email: 'synthetic@example.invalid',
        firstName: 'Pessoa',
        lastName: 'Teste',
        role: 'customer',
        status: 'active',
        ...(payload.support === true ? { act: { sub: profileB, mode: 'readonly' } } : {}),
      }
      if (
        payload.kids &&
        typeof payload.kids === 'object' &&
        'authenticatedAt' in payload.kids &&
        typeof payload.kids.authenticatedAt === 'number'
      )
        user.kids = {
          kind: 'parent',
          sessionId: payload.sid,
          authenticatedAt: payload.kids.authenticatedAt,
        }
      else user.regularSessionId = payload.sid
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(Buffer.from(chunk))
      const headers = new Headers()
      for (const [key, value] of Object.entries(req.headers))
        if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(',') : value)
      const web = new Request(origin + (req.url ?? '/'), {
        method: req.method,
        headers,
        ...(req.method === 'POST' ? { body: Buffer.concat(chunks).toString('utf8') } : {}),
      })
      const path = new URL(web.url).pathname
      const response = await context.run(user, async () => {
        if (path.endsWith('/opcoes')) return routes.options.GET(web)
        if (path === '/api/familia/duplas') return routes.create.POST(web)
        if (path.includes('/participantes/'))
          return routes.withdraw.POST(web, {
            params: Promise.resolve({ sessionId: pairId, profileId: profileA }),
          })
        return routes.list.GET(web, { params: Promise.resolve({ profileId: profileA }) })
      })
      res.statusCode = response.status
      response.headers.forEach((value, key) => {
        res.setHeader(key, value)
      })
      res.end(await response.text())
    } catch {
      res.statusCode = 500
      res.end('Fixture HTTP falhou')
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Porta não disponível')
  origin = `http://127.0.0.1:${address.port}`
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      headers.set('cookie', `test_session=${cookie}`)
      const body = init?.body
      if (body != null && typeof body !== 'string') throw new Error('Fixture só transporta JSON')
      return new Promise<Response>((resolve, reject) => {
        const outgoing = httpRequest(
          new URL(String(input), origin),
          {
            method: init?.method ?? 'GET',
            headers: Object.fromEntries(headers),
            signal: init?.signal ?? undefined,
          },
          (incoming) => {
            const chunks: Buffer[] = []
            incoming.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
            incoming.on('end', () => {
              const returned = new Headers()
              for (const [key, value] of Object.entries(incoming.headers))
                if (value !== undefined)
                  returned.set(key, Array.isArray(value) ? value.join(',') : value)
              resolve(
                new Response(Buffer.concat(chunks).toString('utf8'), {
                  status: incoming.statusCode ?? 500,
                  headers: returned,
                }),
              )
            })
          },
        )
        outgoing.on('error', reject)
        outgoing.end(body ?? undefined)
      })
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  calls.length = 0
  cookie = tokenA
})
afterAll(async () => {
  globalThis.fetch = originalFetch
  meta.remove()
  server.closeAllConnections()
  await new Promise<void>((resolve) => server.close(() => resolve()))
  if (locationBefore) Object.defineProperty(globalThis, 'location', locationBefore)
  if (ownDOM) GlobalRegistrator.unregister()
})
const options = `/api/familia/duplas/opcoes?profileIds=${profileA},${profileB}`
const targets = [
  { path: options, method: 'GET' },
  { path: `/api/familia/children/${profileA}/duplas`, method: 'GET' },
  { path: '/api/familia/duplas', method: 'POST' },
  { path: `/api/familia/duplas/${pairId}/participantes/${profileA}/retirar`, method: 'POST' },
]
const send = (target: (typeof targets)[number], proof = true) => {
  const init = {
    method: target.method,
    headers: { 'content-type': 'application/json', 'x-sz-viewer': accountId },
    ...(target.method === 'POST'
      ? {
          body: JSON.stringify({
            operationId: crypto.randomUUID(),
            revisionId: revision,
            variantId: variant,
            profileIds: [profileA, profileB],
            expectedVersion: 1,
          }),
        }
      : {}),
  }
  return proof ? sessionFetch(target.path, init) : fetch(target.path, init)
}
test('87 RED: cookie com SID trocado não chega ao Gateway nos quatro caminhos', async () => {
  for (const target of targets) expect((await send(target)).status).toBe(200)
  expect(calls.length).toBe(4)
  cookie = tokenB
  for (const target of targets) expect((await send(target)).status).toBe(409)
  expect(calls.length).toBe(4)
})
test('87: ausência de prova recusa; carrier kids.parent mantém leitura e escrita próprias', async () => {
  for (const target of targets) expect((await send(target, false)).status).toBe(409)
  expect(calls.length).toBe(0)
  cookie = legacy
  for (const target of targets) expect((await send(target)).status).toBe(200)
  expect(calls.length).toBe(4)
})
test('87: viewer ausente ou de outra conta recusa antes do Gateway', async () => {
  for (const target of targets)
    for (const viewer of [null, profileB]) {
      const headers = new Headers({ 'content-type': 'application/json' })
      if (viewer) headers.set('x-sz-viewer', viewer)
      const response = await sessionFetch(target.path, {
        method: target.method,
        headers,
        ...(target.method === 'POST' ? { body: '{}' } : {}),
      })
      expect(response.status).toBe(403)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
  expect(calls.length).toBe(0)
})
test('87: suporte lê sem receber capacidade de criar/retirar; bibliotecas conservam viewer obrigatório', async () => {
  cookie = support
  for (const target of targets)
    expect((await send(target)).status).toBe(target.method === 'GET' ? 200 : 403)
  expect(calls.length).toBe(2)
  const user: SessionUser = {
    id: accountId,
    email: 'fixture@example.invalid',
    firstName: 'Pessoa',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    regularSessionId: sidA,
  }
  const missingViewer = await context.run(user, () =>
    libraries.catalogue.GET(
      new Request(`${origin}/api/familia/children/${profileA}/bibliotecas`, {
        headers: { 'x-sz-session': sidA },
      }),
      { params: Promise.resolve({ profileId: profileA }) },
    ),
  )
  expect(missingViewer.status).toBe(403)
  expect(calls.length).toBe(2)
})
