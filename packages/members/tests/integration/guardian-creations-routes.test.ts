import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { creationDropsRoutes } from '../../src/interfaces/http/routes/creation-drops.routes'
import { buildApp } from '../helpers'

// Criações na área do responsável (16/12/2026): as rotas montadas no servidor, a validação dos
// parâmetros e a sessão do responsável antes do serviço.

const userId = randomUUID(),
  sessionId = randomUUID(),
  profileId = randomUUID(),
  ideaId = randomUUID(),
  token = 'private-creations-token'
const headers: Record<string, string> = {
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': sessionId,
}

function fixture() {
  const calls: Array<{ op: string; args: unknown[] }> = []
  const record =
    (op: string, result: unknown) =>
    async (...args: unknown[]) => {
      calls.push({ op, args })
      return result
    }
  const ctx = buildApp({
    internalToken: token,
    guardianProgress: {
      internalToken: token,
      service: undefined,
      creations: {
        list: record('list', { profileId, tool: 'pinta', items: [] }),
        download: record('download', { key: 'x' }),
        drops: record('drops', { profileId, tool: 'pinta', drops: [], remaining: 10 }),
        createDrop: record('createDrop', { id: 'x' }),
        cancelDrop: record('cancelDrop', { id: 'x', canceled: true, key: 'k' }),
      } as never,
      studioGames: {
        list: record('games', { profileId, items: [], removed: [] }),
        remove: record('remove', { id: 'praia', removed: {} }),
        restore: record('restore', { id: 'praia', restored: true }),
        rename: record('rename', { id: 'nave', pendingName: 'Foguete' }),
        cancelRename: record('cancelRename', { id: 'nave', pendingName: null }),
      } as never,
      moldaModels: {
        list: record('molda:list', { profileId, items: [], removed: [] }),
        remove: record('molda:remove', { id: 'm1', removed: {} }),
        restore: record('molda:restore', { id: 'm1', restored: true }),
        rename: record('molda:rename', { id: 'm1', pendingName: 'nave' }),
        cancelRename: record('molda:cancelRename', { id: 'm1', pendingName: null }),
      } as never,
      pensaIdeas: {
        list: record('pensa:list', { profileId, items: [], removed: [] }),
        remove: record('pensa:remove', { id: ideaId, removed: {} }),
        restore: record('pensa:restore', { id: ideaId, restored: true }),
        rename: record('pensa:rename', { id: ideaId, pendingName: 'Praia' }),
        cancelRename: record('pensa:cancelRename', { id: ideaId, pendingName: null }),
      } as never,
      pensaIdeaDownload: {
        download: record('pensa:download', { fileName: 'praia.pensa.json' }),
      } as never,
    },
  })
  const call = (
    method: string,
    path: string,
    body?: unknown,
    requestHeaders: Record<string, string> = headers,
  ) =>
    ctx.app.handle(
      new Request(`http://members.test/members/parents/children/${profileId}${path}`, {
        method,
        headers: body ? { ...requestHeaders, 'content-type': 'application/json' } : requestHeaders,
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    )
  return { calls, call }
}

test('lista, baixa e envios chegam ao serviço com o ator do responsável e os parâmetros', async () => {
  const ctx = fixture()
  const list = await ctx.call('GET', '/creations/pinta')
  expect(list.status).toBe(200)
  expect(list.headers.get('cache-control')).toBe('private, no-store')
  expect((await ctx.call('GET', '/creations/molda/casa-1/download')).status).toBe(200)
  expect((await ctx.call('GET', '/creations/pinta/drops')).status).toBe(200)
  const dropId = randomUUID()
  const body = { id: dropId, key: 'k', fileName: 'gato.pinta.json', sizeBytes: 10 }
  expect((await ctx.call('POST', '/creations/pinta/drops', body)).status).toBe(200)
  expect((await ctx.call('DELETE', `/creations/pinta/drops/${dropId}`)).status).toBe(200)
  const actor = { userId, sessionId }
  expect(ctx.calls).toEqual([
    { op: 'list', args: [actor, profileId, 'pinta'] },
    { op: 'download', args: [actor, profileId, 'molda', 'casa-1'] },
    { op: 'drops', args: [actor, profileId, 'pinta'] },
    { op: 'createDrop', args: [actor, profileId, 'pinta', body] },
    { op: 'cancelDrop', args: [actor, profileId, 'pinta', dropId] },
  ])
})

test('ferramenta, id, corpo e filtro fora da régua param antes do serviço', async () => {
  const ctx = fixture()
  for (const [method, path, body] of [
    ['GET', '/creations/studio'],
    ['GET', '/creations/pinta?limit=10'],
    ['GET', '/creations/pinta/gato%20x/download'],
    ['DELETE', '/creations/pinta/drops/nao-e-uuid'],
    ['POST', '/creations/pinta/drops', { id: randomUUID(), key: 'k', fileName: 'a.json' }],
  ] as const) {
    const response = await ctx.call(method, path, body)
    expect([path, response.status >= 400 && response.status < 500]).toEqual([path, true])
  }
  // Sessão da criança ou origem errada: nada chega ao serviço.
  expect(
    (
      await ctx.call('GET', '/creations/pinta', undefined, {
        ...headers,
        'x-auth-kids-context': 'student',
      })
    ).status,
  ).toBeGreaterThanOrEqual(400)
  expect(
    (await ctx.call('GET', '/creations/pinta', undefined, { ...headers, 'x-internal-token': 'x' }))
      .status,
  ).toBeGreaterThanOrEqual(400)
  expect(ctx.calls).toEqual([])
})

test('sem o serviço montado, a aba fica indisponível (503)', async () => {
  const ctx = buildApp({
    internalToken: token,
    guardianProgress: { internalToken: token, service: undefined },
  })
  const response = await ctx.app.handle(
    new Request(`http://members.test/members/parents/children/${profileId}/creations/pinta`, {
      headers,
    }),
  )
  expect(response.status).toBe(503)
})

test('o lado da criança: só o perfil na própria sessão; o adulto e o suporte são recusados', async () => {
  const calls: unknown[] = []
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      creationDropsRoutes({
        internalToken: token,
        service: {
          async list(...args) {
            calls.push(args)
            return { tool: 'pinta', drops: [] }
          },
          async ack(...args) {
            calls.push(args)
            return { id: 'x', imported: true, key: null }
          },
        },
        learner: {
          async resolve() {
            throw new Error('não chega aqui')
          },
        } as never,
      }),
    )
  const ask = (
    requestHeaders: Record<string, string>,
    path = '/members/creation-drops?tool=pinta',
  ) => app.handle(new Request(`http://members.test${path}`, { headers: requestHeaders }))
  const account = randomUUID()
  // Adulto (perfil = conta), suporte e sem o contexto de estudo: 403 antes de resolver a sessão.
  expect(
    (await ask({ ...headers, 'x-auth-user-id': account, 'x-auth-account-id': account })).status,
  ).toBe(403)
  expect(
    (
      await ask({
        ...headers,
        'x-auth-kids-context': 'student',
        'x-auth-account-id': account,
        'x-auth-impersonator-id': randomUUID(),
      })
    ).status,
  ).toBe(403)
  // Ferramenta fora das duas.
  expect(
    (
      await ask(
        { ...headers, 'x-auth-kids-context': 'student', 'x-auth-account-id': account },
        '/members/creation-drops?tool=studio',
      )
    ).status,
  ).toBe(400)
  expect(calls).toEqual([])
})

test('os jogos do Estúdio: lista, trazer de volta e nome novo chegam ao serviço (18/12/2026)', async () => {
  const ctx = fixture()
  expect((await ctx.call('GET', '/studio-games')).status).toBe(200)
  expect((await ctx.call('POST', '/studio-games/praia/remove')).status).toBe(200)
  expect((await ctx.call('POST', '/studio-games/praia/restore')).status).toBe(200)
  expect((await ctx.call('PUT', '/studio-games/nave/name', { name: 'Foguete' })).status).toBe(200)
  expect((await ctx.call('DELETE', '/studio-games/nave/name')).status).toBe(200)
  expect((await ctx.call('PUT', '/studio-games/nave/name', { name: '' })).status).toBe(400)
  expect((await ctx.call('POST', '/studio-games/a%20b/remove')).status).toBe(400)
  expect((await ctx.call('POST', '/studio-games/a%20b/restore')).status).toBe(400)
  const actor = { userId, sessionId }
  expect(ctx.calls).toEqual([
    { op: 'games', args: [actor, profileId] },
    { op: 'remove', args: [actor, profileId, 'praia'] },
    { op: 'restore', args: [actor, profileId, 'praia'] },
    { op: 'rename', args: [actor, profileId, 'nave', { name: 'Foguete' }] },
    { op: 'cancelRename', args: [actor, profileId, 'nave'] },
  ])
})

test('os modelos do Molda e as ideias do Pensa: as mesmas rotas e a baixa da ideia (19/12/2026)', async () => {
  const ctx = fixture()
  expect((await ctx.call('GET', '/molda-models')).status).toBe(200)
  expect((await ctx.call('POST', '/molda-models/m1/remove')).status).toBe(200)
  expect((await ctx.call('POST', '/molda-models/m1/restore')).status).toBe(200)
  expect((await ctx.call('PUT', '/molda-models/m1/name', { name: 'Nave' })).status).toBe(200)
  expect((await ctx.call('DELETE', '/molda-models/m1/name')).status).toBe(200)
  expect((await ctx.call('GET', '/pensa-ideas')).status).toBe(200)
  expect((await ctx.call('POST', `/pensa-ideas/${ideaId}/remove`)).status).toBe(200)
  expect((await ctx.call('POST', `/pensa-ideas/${ideaId}/restore`)).status).toBe(200)
  expect((await ctx.call('PUT', `/pensa-ideas/${ideaId}/name`, { name: 'Praia' })).status).toBe(200)
  expect((await ctx.call('DELETE', `/pensa-ideas/${ideaId}/name`)).status).toBe(200)
  const baixa = await ctx.call('GET', `/pensa-ideas/${ideaId}/download`)
  expect(baixa.status).toBe(200)
  expect(baixa.headers.get('cache-control')).toBe('private, no-store')
  // Fora da régua: nada chega ao serviço.
  expect((await ctx.call('GET', '/pensa-ideas/nave/download')).status).toBeGreaterThanOrEqual(400)
  expect((await ctx.call('GET', '/molda-models?x=1')).status).toBe(400)
  expect((await ctx.call('PUT', '/molda-models/m1/name', { name: '' })).status).toBe(400)
  const actor = { userId, sessionId }
  expect(ctx.calls).toEqual([
    { op: 'molda:list', args: [actor, profileId] },
    { op: 'molda:remove', args: [actor, profileId, 'm1'] },
    { op: 'molda:restore', args: [actor, profileId, 'm1'] },
    { op: 'molda:rename', args: [actor, profileId, 'm1', { name: 'Nave' }] },
    { op: 'molda:cancelRename', args: [actor, profileId, 'm1'] },
    { op: 'pensa:list', args: [actor, profileId] },
    { op: 'pensa:remove', args: [actor, profileId, ideaId] },
    { op: 'pensa:restore', args: [actor, profileId, ideaId] },
    { op: 'pensa:rename', args: [actor, profileId, ideaId, { name: 'Praia' }] },
    { op: 'pensa:cancelRename', args: [actor, profileId, ideaId] },
    { op: 'pensa:download', args: [actor, profileId, ideaId] },
  ])
})
