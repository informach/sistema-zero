/**
 * Virada, lote V6: as rotas causais do Pinta pela porta canônica. As mesmas regras do protocolo da
 * porta V1, com a sessão de agora e a prova da página, o grafo canônico do sujeito e os endereços
 * projetados pelo sujeito que o Members atestou (o recibo privado de cada resposta).
 */
import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { PintaCausalBinding, PintaCausalEntry } from '@sistemazero/core/creations/pinta-causal'
import { pintaCausalBlobKey } from '@sistemazero/core/creations/pinta-causal'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createPintaCausalRoutes } = await import('../src/routes/pinta-causal')
const { createCanonicalPintaCausalDoor } = await import('../src/server/canonical-pinta-causal-door')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const OTHER = '55555555-5555-4555-8555-555555555555'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const kid = {
  id: PROFILE,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'student',
  status: 'active',
  sessionExpiresAt: '2099-01-01T00:00:00.000Z',
  kids: { kind: 'student', sessionId: SESSION, deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: ACCOUNT, name: 'Ana' },
} as unknown as SessionUser
const identity = {
  kind: 'learner_profile' as const,
  profileId: PROFILE,
  creatorAccountSnapshotId: ACCOUNT,
}
const entry: PintaCausalEntry = {
  itemId: 'folha',
  name: 'Folha',
  kind: 'tileset',
  revision: 1,
  formatVersion: 6,
  layoutRevision: null,
  sha256: 'c'.repeat(64),
  bytes: 40,
  itemUpdatedAt: '2026-12-01T10:00:00.000Z',
  coverage: 'certified',
}
function receipt(
  operation: string,
  actor = learningDeliveryActor(kid),
  catalogAudience: 'kids' | 'adult' = 'kids',
) {
  const now = Date.now()
  return {
    purpose: 'free_tool_access_read_v1',
    request: {
      purpose: 'free_tool_access_v1',
      actor,
      selection: {
        resource: { kind: 'free_tool', tool: 'pinta' },
        catalogAudience,
        operation,
      },
    },
    identity,
    generationCreatedAt: BIRTH,
    observationHash: 'a'.repeat(64),
    checkedAt: new Date(now - 10).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
  }
}

function harness(session: SessionUser = kid) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [],
    gets: string[] = [],
    puts: string[] = []
  let reply: (path: string) => GatewayResponse = () => ({ status: 200, body: null })
  const door = createCanonicalPintaCausalDoor({
    session: {
      getSession: async () => session,
      verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
    },
    refresh: { refreshSession: async () => ({ state: 'expired' }) as never },
    gateway: {
      gatewayFetchHmac: async <T>(path: string, opts?: CallOpts) => {
        calls.push({ path, body: opts?.body as Record<string, unknown> })
        return reply(path) as GatewayResponse<T>
      },
    },
    storage: {
      open: async () => null,
      create: async () => true,
      presignPut: async (input) => {
        puts.push(input.key)
        return `https://r2.test/put/${input.key}`
      },
      presignGet: async (key) => {
        gets.push(key)
        return `https://r2.test/get/${key}`
      },
    },
  })
  const routes = createPintaCausalRoutes({
    gateway: {
      gatewayFetchHmac: async () => {
        throw new Error('A porta V1 não pode ser usada.')
      },
      refreshSession: async () => ({ state: 'invalid' }) as never,
    },
    session: {} as never,
    enabled: () => true,
    door,
  })
  return {
    routes,
    calls,
    gets,
    puts,
    answer(fn: typeof reply) {
      reply = fn
    },
  }
}
const headers = { 'x-sz-session': SESSION, 'x-sz-viewer': PROFILE }
const get = (path: string, extra: Record<string, string> = headers) =>
  new Request(`http://app.test/api/criacoes/livres/pinta/causal${path}`, { headers: extra })

describe('virada, lote V6: a fila causal do Pinta pela porta canônica', () => {
  test('titular na Família lê o mesmo objeto físico do Pinta com apresentação adulta', async () => {
    const adult: SessionUser = {
        id: OTHER,
        email: '',
        firstName: 'Titular',
        lastName: '',
        role: 'customer',
        status: 'active',
        app: 'familia',
        regularSessionId: SESSION,
        sessionExpiresAt: kid.sessionExpiresAt,
      },
      actor = learningDeliveryActor(adult, PROFILE)
    if (!actor) throw new Error('Ator declarado inválido.')
    const h = harness(adult),
      logical = creationStorageKey(PROFILE, 'pinta', entry.itemId, entry.revision, 'kids').replace(
        /[^/]+$/,
        `units/${SESSION}/${entry.revision}.sealed.gz`,
      ),
      own = canonicalCreationObjectKey(identity, logical)
    h.answer(() => ({
      status: 200,
      body: {
        result: { entry, storageRef: own },
        readReceipt: receipt('read_own', actor, 'adult'),
      },
    }))
    const response = await h.routes.pintaCausalGraphItem.GET(
      get(`/graph/items/${entry.itemId}?epoch=0&revision=1&reader=7`, {
        'x-sz-session': SESSION,
        'x-sz-viewer': OTHER,
        'x-learning-profile-id': PROFILE,
      }),
      { params: Promise.resolve({ itemId: entry.itemId }) },
    )
    expect(response.status).toBe(200)
    expect(h.gets).toEqual([own])
    expect(h.calls[0]).toMatchObject({
      path: '/members/internal/free-creations/adult/pinta/graph/item',
      body: { actor, input: { catalogAudience: 'adult' } },
    })
  })
  test('o grafo vai ao caminho canônico do perfil, com o catálogo dentro do pedido', async () => {
    const h = harness()
    const page = { protocol: 1, epoch: '0', requiredFormat: 6, entries: [entry], nextCursor: null }
    h.answer(() => ({ status: 200, body: { result: page, readReceipt: receipt('read_own') } }))
    const response = await h.routes.pintaCausalGraph.GET(get('/graph?reader=7'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(page)
    expect(h.calls[0]?.path).toBe('/members/internal/free-creations/learner/pinta/graph/page')
    expect(h.calls[0]?.body).toEqual({
      actor: learningDeliveryActor(kid),
      input: { catalogAudience: 'kids', reader: 7 },
    })
  })

  test('o arquivo de uma revisão: só o endereço canônico do próprio sujeito é assinado', async () => {
    const h = harness()
    // A cabeça confirmada mora na unidade selada (o ponteiro que a regra do protocolo aceita).
    const sealedUnit = (owner: string) =>
      creationStorageKey(owner, 'pinta', entry.itemId, entry.revision, 'kids').replace(
        /[^/]+$/,
        `units/${SESSION}/${entry.revision}.sealed.gz`,
      )
    const own = canonicalCreationObjectKey(identity, sealedUnit(PROFILE))
    h.answer(() => ({
      status: 200,
      body: { result: { entry, storageRef: own }, readReceipt: receipt('read_own') },
    }))
    const ctx = { params: Promise.resolve({ itemId: entry.itemId }) }
    const ok = await h.routes.pintaCausalGraphItem.GET(
      get(`/graph/items/${entry.itemId}?epoch=0&revision=1&reader=7`),
      ctx,
    )
    expect(ok.status).toBe(200)
    expect(h.gets).toEqual([own])
    const other = canonicalCreationObjectKey({ ...identity, profileId: OTHER }, sealedUnit(OTHER))
    h.answer(() => ({
      status: 200,
      body: { result: { entry, storageRef: other }, readReceipt: receipt('read_own') },
    }))
    const refused = await h.routes.pintaCausalGraphItem.GET(
      get(`/graph/items/${entry.itemId}?epoch=0&revision=1&reader=7`),
      ctx,
    )
    expect(refused.status).toBeGreaterThanOrEqual(500)
    expect(h.gets).toEqual([own])
  })

  test('a unidade reservada assina o envio no endereço canônico projetado', async () => {
    const h = harness()
    const opId = randomUUID(),
      binding: PintaCausalBinding = {
        namespace: { userId: PROFILE, audience: 'kids', tool: 'pinta' },
        opId,
        itemId: entry.itemId,
        nonce: randomUUID(),
        intentHash: 'd'.repeat(64),
        baseEpoch: '0',
        baseRevision: 0,
        revision: 1,
        baseSha256: null,
        candidateSha256: 'e'.repeat(64),
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      }
    h.answer(() => ({
      status: 200,
      body: {
        result: {
          status: {
            state: 'reserved',
            opId,
            intentHash: binding.intentHash,
            nextCursor: null,
            tickets: [binding],
          },
          uploadBytes: { [entry.itemId]: 40 },
        },
        readReceipt: receipt('read_own'),
      },
    }))
    const response = await h.routes.pintaCausalStatus.GET(get(`/units/${opId}`), {
      params: Promise.resolve({ opId }),
    })
    expect(response.status).toBe(200)
    expect(h.puts).toEqual([
      canonicalCreationObjectKey(identity, pintaCausalBlobKey(binding, 'upload')),
    ])
    expect(h.calls[0]?.body).toEqual({
      actor: learningDeliveryActor(kid),
      input: { catalogAudience: 'kids', opId },
    })
  })

  test('as recusas da fonte viram motivos causais; a pausa leva o retry-after', async () => {
    const h = harness()
    h.answer(() => ({
      status: 409,
      body: { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource: 'legacy' } },
    }))
    const legacy = await h.routes.pintaCausalGraph.GET(get('/graph?reader=7'))
    expect(legacy.status).toBe(409)
    expect(await legacy.json()).toEqual({ reason: 'source-legacy' })
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
      retryAfter: '20',
    }))
    const paused = await h.routes.pintaCausalGraph.GET(get('/graph?reader=7'))
    expect(paused.status).toBe(503)
    expect(await paused.json()).toEqual({ reason: 'source-migrating' })
    expect(paused.headers.get('retry-after')).toBe('20')
  })

  test('outra página ou outro perfil: nada sai', async () => {
    const h = harness()
    const extras: Array<Record<string, string>> = [
      { 'x-sz-session': randomUUID(), 'x-sz-viewer': PROFILE },
      { 'x-sz-session': SESSION, 'x-sz-viewer': ACCOUNT },
      {},
    ]
    for (const extra of extras) {
      const response = await h.routes.pintaCausalGraph.GET(get('/graph?reader=7', extra))
      expect(response.status).toBe(409)
      expect(await response.json()).toEqual({ reason: 'viewer-mismatch' })
    }
    expect(h.calls).toEqual([])
  })

  test('lote V7a: a sessão própria (sem `act`) nunca manda a marca de suporte, nem na leitura nem na escrita', async () => {
    const h = harness()
    const page = { protocol: 1, epoch: '0', requiredFormat: 6, entries: [entry], nextCursor: null }
    h.answer(() => ({ status: 200, body: { result: page, readReceipt: receipt('read_own') } }))
    expect((await h.routes.pintaCausalGraph.GET(get('/graph?reader=7'))).status).toBe(200)
    const opId = randomUUID()
    await h.routes.pintaCausalStatus.GET(get(`/units/${opId}`), {
      params: Promise.resolve({ opId }),
    })
    await h.routes.pintaCausalAbort.POST(
      new Request(`http://app.test/api/criacoes/livres/pinta/causal/units/${opId}/abort`, {
        method: 'POST',
        headers,
      }),
      { params: Promise.resolve({ opId }) },
    )
    expect(h.calls.map((call) => call.path.split('/').slice(-2).join('/'))).toEqual([
      'graph/page',
      'units/status',
      'units/abort',
    ])
    for (const call of h.calls) {
      expect(Object.hasOwn(call.body, 'support')).toBe(false)
      expect(Object.hasOwn((call.body.input ?? {}) as object, 'support')).toBe(false)
    }
  })

  test('a sessão de suporte lê o grafo só para ler (como no V1) e nunca grava', async () => {
    const support = {
      ...kid,
      act: { sub: randomUUID(), role: 'support', mode: 'read' },
    } as unknown as SessionUser
    const h = harness(support)
    const page = { protocol: 1, epoch: '0', requiredFormat: 6, entries: [entry], nextCursor: null }
    h.answer(() => ({ status: 200, body: { result: page, readReceipt: receipt('read_own') } }))
    const read = await h.routes.pintaCausalGraph.GET(get('/graph?reader=7'))
    expect(read.status).toBe(200)
    // A identidade do aluno da sessão, sem o `act`, com a marca da leitura de suporte (lote V7a).
    expect(h.calls[0]?.body).toMatchObject({ actor: learningDeliveryActor(kid), support: true })
    const opId = randomUUID()
    const write = await h.routes.pintaCausalAbort.POST(
      new Request(`http://app.test/api/criacoes/livres/pinta/causal/units/${opId}/abort`, {
        method: 'POST',
        headers,
      }),
      { params: Promise.resolve({ opId }) },
    )
    expect(write.status).toBe(403)
    expect(await write.json()).toEqual({ reason: 'impersonation-readonly' })
    expect(h.calls).toHaveLength(1)
  })
})
