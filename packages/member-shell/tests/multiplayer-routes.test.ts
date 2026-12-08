import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMultiplayerRoutes } = await import('../src/routes/multiplayer')

const projectId = '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF'
const roomId = 'a0000000-0000-4000-8000-0000000000aa'
const SOCKET_URL = 'https://api-gateway-staging.example'

function user(role = 'admin'): SessionUser {
  return {
    id: randomUUID(),
    email: '',
    firstName: 'Equipe',
    lastName: '',
    role,
    status: 'active',
    sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
  }
}

/** O bilhete como o Members manda (o corpo chega como `unknown` ao BFF, que o confere). */
function ticketFor(owner: SessionUser, overrides: { summary?: Record<string, unknown> } = {}) {
  const nonce = randomUUID()
  const partNonce = randomUUID()
  const hash = 'e'.repeat(64)
  const locator = { userId: owner.id, audience: 'kids' as const, itemId: projectId }
  const ticket = {
    storageKey: studioSealedBlobKey(locator, nonce, 'sealed'),
    revision: 7,
    bytes: 120,
    summary: {
      tool: 'studio',
      itemId: projectId,
      name: 'Coleta',
      kind: 'game',
      revision: 7,
      bytes: 120,
      formatVersion: 3,
      updatedAt: new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    },
    parts: [
      {
        storageKey: studioSealedBlobKey(locator, partNonce, 'sealed', hash),
        hash,
        bytes: 40,
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        nonce: partNonce,
        gzipSha256: 'f'.repeat(64),
      },
    ],
    studioSealReceipt: {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      nonce,
      requirements: { envelopeVersion: 2, projectFormat: 3, materials: 'legacy' },
      gzipSha256: 'a'.repeat(64),
      jsonSha256: 'b'.repeat(64),
      manifestBytes: 120,
    },
    // A baixa com o leitor selado diz a fonte sempre (Members, revisão da 6.4).
    creationSource: 'legacy',
    ...overrides,
  }
  return ticket
}

function setup(
  options: {
    session?: SessionUser | null
    ticket?: GatewayResponse<unknown>
    socketUrl?: string
  } = {},
) {
  const session = options.session === undefined ? user() : options.session
  const calls: { kind: 'jwt' | 'dual'; path: string; opts: CallOpts }[] = []
  const presigned: string[] = []
  const replies = new Map<string, GatewayResponse>()
  const ticket: GatewayResponse<unknown> =
    options.ticket ??
    (session ? { status: 200, body: ticketFor(session) } : { status: 401, body: null })
  const routes = createMultiplayerRoutes({
    session: { audience: 'kids', getSession: async () => session },
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ kind: 'jwt', path, opts })
        return replies.get(path) ?? { status: 201, body: {} }
      },
      gatewayFetchDual: async (path, opts) => {
        calls.push({ kind: 'dual', path, opts })
        return (
          replies.get(path) ?? {
            status: 201,
            body: {
              room: { roomId, generation: 1, authorSlot: 1, revision: '7', status: 'reserved' },
            },
          }
        )
      },
    },
    members: { getCreationDownload: async () => ticket },
    presignGet: async (key) => {
      presigned.push(key)
      return `https://r2.example/bucket/${key}?X-Amz-Signature=x`
    },
    socketUrl: () => (options.socketUrl === undefined ? SOCKET_URL : options.socketUrl),
  })
  return { routes, calls, presigned, replies, session }
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://kids.test/api/multiplayer/salas', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
const ctx = { params: Promise.resolve({ roomId }) }
const KEY = { 'idempotency-key': 'sala-online-000000000001' }

describe('BFF da sala online (só a equipe, só o projeto salvo de quem pede)', () => {
  test('quem não é da equipe não alcança nada, nem a borda', async () => {
    for (const session of [user('customer'), null]) {
      const s = setup({ session })
      const responses = [
        await s.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)),
        await s.routes.admission.POST(post({ generation: 1 }), ctx),
        await s.routes.artifact.GET(new Request('https://kids.test/x'), ctx),
        await s.routes.close.POST(post({ generation: 1 }), ctx),
      ]
      expect(responses.map((response) => response.status)).toEqual([404, 404, 404, 404])
      expect(s.calls).toEqual([])
    }
  })

  test('o pedido do navegador escolhe só o projeto; o resto vem do Members e da assinatura', async () => {
    const s = setup()
    for (const body of [
      {},
      { origin: { kind: 'saved-project' } },
      { origin: { kind: 'saved-project', projectId, receipt: {} } },
      { origin: { kind: 'publication', publicationId: randomUUID() } },
      { origin: { kind: 'saved-project', projectId: '../x' } },
    ])
      expect((await s.routes.rooms.POST(post(body, KEY))).status).toBe(400)
    expect(
      (await s.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }))).status,
    ).toBe(400)
    expect(s.calls).toEqual([])
  })

  test('cria pela borda com a prova do BFF: recibo, chaves e endereços assinados, nunca regras', async () => {
    const s = setup()
    const response = await s.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ room: { roomId, generation: 1 } })
    expect(s.calls).toHaveLength(1)
    const [call] = s.calls
    expect(call?.kind).toBe('dual')
    expect(call?.path).toBe('/multiplayer/v1/rooms')
    expect(call?.opts.method).toBe('POST')
    expect(Object.keys(call?.opts.headers ?? {})).toEqual(['idempotency-key'])
    const origin = JSON.parse(JSON.stringify(call?.opts.body)).origin
    expect(Object.keys(origin).sort()).toEqual(
      ['audience', 'kind', 'parts', 'projectId', 'receipt', 'revision', 'source'].sort(),
    )
    expect(origin).toMatchObject({
      kind: 'saved-project',
      projectId,
      revision: 7,
      audience: 'kids',
    })
    expect(s.presigned).toHaveLength(2)
    expect(JSON.stringify(call?.opts.body)).not.toContain('"rules"')
    expect(origin.parts).toHaveLength(1)
  })

  test('cópia sem selo, de outro projeto ou com chave de outra pessoa não vira sala', async () => {
    const owner = user()
    const { studioSealReceipt: _receipt, ...unsealed } = ticketFor(owner)
    for (const ticket of [
      unsealed,
      ticketFor(owner, { summary: { ...ticketFor(owner).summary, itemId: 'outro' } }),
      ticketFor(user()),
    ]) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(409)
      expect(s.calls).toEqual([])
    }
    // Projeto que não está guardado na conta: a resposta do Members segue.
    const missing = setup({
      session: owner,
      ticket: { status: 404, body: { error: { code: 'NOT_FOUND' } } },
    })
    expect(
      (await missing.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)))
        .status,
    ).toBe(404)
  })

  test('a fonte nova do sujeito (conta nova) fica recusada com a frase própria, sem fingir a antiga', async () => {
    const owner = user()
    const s = setup({
      session: owner,
      ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'canonical_subject' } },
    })
    const response = await s.routes.rooms.POST(
      post({ origin: { kind: 'saved-project', projectId } }, KEY),
    )
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('SAVED_PROJECT_SOURCE_PENDING')
  })

  test('a baixa sem a fonte explícita (a leitura do modo falhou no Members) não abre a cópia V1', async () => {
    const owner = user()
    const { creationSource: _source, ...silent } = ticketFor(owner)
    for (const ticket of [silent, { ...ticketFor(owner), creationSource: 'outra' }]) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(503)
      expect((await response.json()).error.code).toBe('SERVICE_UNAVAILABLE')
      expect(s.calls).toEqual([])
      expect(s.presigned).toEqual([])
    }
    // Na pausa da virada (`migrating`) a cópia V1 ainda é a última: abre.
    const frozen = setup({
      session: owner,
      ticket: { status: 200, body: { ...ticketFor(owner), creationSource: 'migrating' } },
    })
    expect(
      (await frozen.routes.rooms.POST(post({ origin: { kind: 'saved-project', projectId } }, KEY)))
        .status,
    ).toBe(201)
  })

  test('a chave da borda é a do pedido presa à cópia: repetir reaproveita, outra cópia é outro pedido', async () => {
    const owner = user()
    const first = ticketFor(owner)
    const keys: string[] = []
    for (const ticket of [first, first, { ...ticketFor(owner), revision: 8 }]) {
      const s = setup({ session: owner, ticket: { status: 200, body: ticket } })
      const response = await s.routes.rooms.POST(
        post({ origin: { kind: 'saved-project', projectId } }, KEY),
      )
      expect(response.status).toBe(201)
      const key = s.calls[0]?.opts.headers?.['idempotency-key'] ?? ''
      expect(key).toMatch(/^[A-Za-z0-9_-]{16,128}$/)
      keys.push(key)
    }
    expect(keys[0]).toBe(keys[1] as string)
    expect(keys[2]).not.toBe(keys[0] as string)
    expect(keys[0]).not.toBe(KEY['idempotency-key'])
  })

  test('o corpo é lido com limite: o que passa de 4 KiB para de ser lido e é recusado', async () => {
    let pulled = 0
    const chunk = new TextEncoder().encode(`{"origin":"${'x'.repeat(1010)}`)
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        if (pulled > 1024) controller.close()
        else controller.enqueue(chunk)
      },
    })
    const s = setup()
    const response = await s.routes.rooms.POST(
      new Request('https://kids.test/api/multiplayer/salas', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...KEY },
        body: endless,
      }),
    )
    expect(response.status).toBe(400)
    expect(pulled).toBeLessThan(16)
    expect(s.calls).toEqual([])
  })

  test('a entrada pede o lugar e o bilhete, e devolve o endereço público do socket', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/seats`, {
      status: 201,
      body: { seat: { playerSlot: 2, reservationId: 'r-1', expiresAt: 'x' } },
    })
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/connect`, {
      status: 201,
      body: { seat: { roomId, sessionId: 's' }, upgradeTicket: 'bilhete' },
    })
    const response = await s.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({
      seat: { roomId, sessionId: 's' },
      upgradeTicket: 'bilhete',
      socketUrl: SOCKET_URL,
    })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(s.calls.map((call) => [call.kind, call.path, call.opts.body])).toEqual([
      ['jwt', `/multiplayer/v1/rooms/${roomId}/seats`, { generation: 1 }],
      ['jwt', `/multiplayer/v1/rooms/${roomId}/connect`, { generation: 1, reservationId: 'r-1' }],
    ])
  })

  test('lugar recusado pela sala segue com o código; sem o endereço do socket, nada abre', async () => {
    const refused = setup()
    refused.replies.set(`/multiplayer/v1/rooms/${roomId}/seats`, {
      status: 409,
      body: { error: { code: 'PLAYER_LIMIT' } },
    })
    const response = await refused.routes.admission.POST(post({ generation: 1 }), ctx)
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'PLAYER_LIMIT' } })
    const unset = setup({ socketUrl: '' })
    expect((await unset.routes.admission.POST(post({ generation: 1 }), ctx)).status).toBe(503)
    expect(unset.calls).toEqual([])
    for (const body of [{}, { generation: 0 }, { generation: 1, extra: true }])
      expect((await setup().routes.admission.POST(post(body), ctx)).status).toBe(400)
    const badRoom = { params: Promise.resolve({ roomId: '../x' }) }
    expect((await setup().routes.admission.POST(post({ generation: 1 }), badRoom)).status).toBe(400)
  })

  test('o jogo da sala e o encerramento passam pela borda com a identidade de quem pede', async () => {
    const s = setup()
    s.replies.set(`/multiplayer/v1/rooms/${roomId}/artifact`, {
      status: 200,
      body: { project: { id: projectId }, rules: {}, declarationRules: {} },
    })
    const artifact = await s.routes.artifact.GET(new Request('https://kids.test/x'), ctx)
    expect(artifact.status).toBe(200)
    expect(artifact.headers.get('cache-control')).toBe('private, no-store')
    const closed = await s.routes.close.POST(post({ generation: 1 }), ctx)
    expect(closed.status).toBe(201)
    expect(s.calls.map((call) => [call.kind, call.path, call.opts.method])).toEqual([
      ['jwt', `/multiplayer/v1/rooms/${roomId}/artifact`, 'GET'],
      ['jwt', `/multiplayer/v1/rooms/${roomId}/close`, 'POST'],
    ])
  })
})
