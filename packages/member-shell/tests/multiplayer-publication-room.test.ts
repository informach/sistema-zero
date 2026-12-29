import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PublicationRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import {
  currentPublishedPublication,
  publicationCommand,
} from '../../studio-runtime/src/publications'
import { pinRoomRevision } from '../../studio-runtime/src/room-pins'
import { memoryArtifactBucket } from '../../studio-runtime/tests/artifact-bucket'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'publication-room-test-secret-with-32-chars'
const env = await import('../src/lib/env')
const ownership = await import('../src/server/studio-publication-ownership')
const { createMultiplayerRoutes } = await import('../src/routes/multiplayer')

const originalFetch = globalThis.fetch
afterEach(() => {
  mock.restore()
  globalThis.fetch = originalFetch
})

function kid(): SessionUser {
  return {
    id: randomUUID(),
    email: '',
    firstName: 'Bia',
    lastName: '',
    role: 'student',
    status: 'active',
    sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
    kids: { kind: 'student', sessionId: randomUUID() },
    activeProfile: { accountId: randomUUID() },
  } as SessionUser
}

/** O Worker de verdade (registro e pin) atrás do mesmo endereço que o BFF chama. */
async function setup(options: { author?: 'self' | 'other' | 'unknown'; disabled?: boolean } = {}) {
  const session = kid()
  const storage = memoryArtifactBucket()
  const playId = randomUUID()
  const owner = 'a'.repeat(64)
  const published = (await publicationCommand(storage.bucket, {
    operation: 'promote-classic',
    playId,
    owner,
    projectId: 'jogo-online',
    parentOrigin: 'https://kids.test',
    source: JSON.stringify({
      id: 'jogo-online',
      name: 'Jogo online',
      files: { 'index.html': '', 'style.css': '', 'script.js': 'a()' },
    }),
    expectedVersion: 0,
    requestId: randomUUID(),
  })) as { activeRevision: string }
  if (options.disabled)
    await publicationCommand(storage.bucket, {
      operation: 'activate',
      playId,
      owner,
      requestId: randomUUID(),
      expectedVersion: 1,
      revision: published.activeRevision,
      disabled: true,
    })
  spyOn(env, 'getEnv').mockReturnValue({
    ...env.getEnv(),
    STUDIO_PRO_RUNTIME_URL: 'https://runtime.test',
    STUDIO_PRO_RUNTIME_TOKEN: 'runtime-secret-fixture',
  })
  spyOn(ownership, 'readStudioPublicationOwner').mockImplementation(async (audience, id) =>
    options.author === 'unknown'
      ? null
      : {
          key: `studio/publication-owners/${audience}/${id}.json`,
          playId: id,
          authorId: options.author === 'other' ? randomUUID() : session.id,
          audience,
          bindingHash: undefined,
        },
  )
  const pins: string[] = []
  globalThis.fetch = Object.assign(
    mock(async (url: RequestInfo | URL, init?: RequestInit) => {
      expect(String(url)).toBe('https://runtime.test/v1/publications')
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer runtime-secret-fixture')
      const body = JSON.parse(String(init?.body))
      if (body.operation === 'resolve-metadata')
        return Response.json(await currentPublishedPublication(storage.bucket, body.playId))
      if (body.operation === 'room-pin') {
        pins.push(body.roomId)
        return Response.json(
          await pinRoomRevision(storage.bucket, body, {
            secret: 'worker-secret',
            origin: 'https://runtime.test',
            now: Date.now(),
          }),
        )
      }
      throw new Error(`Comando inesperado: ${body.operation}`)
    }),
    { preconnect: originalFetch.preconnect },
  )
  const created: { path: string; opts: CallOpts }[] = []
  const routes = createMultiplayerRoutes({
    session: { audience: 'kids', getSession: async () => session },
    gateway: {
      gatewayFetch: async () => ({ status: 500, body: null }),
      gatewayFetchHmac: async <T = unknown>() =>
        ({ status: 500, body: null }) as GatewayResponse<T>,
      gatewayFetchDual: async (path, opts) => {
        created.push({ path, opts })
        return { status: 201, body: { room: { roomId: randomUUID(), generation: 1 } } }
      },
    },
    members: {
      getCreationDownload: async () => {
        throw new Error('A sala da publicação não lê a cópia salva.')
      },
      authorizeMultiplayerRoomRuntime: async () => ({ status: 500, body: null }),
    },
    presignGet: (async () => 'https://storage.test/x') as never,
    socketUrl: () => 'https://gateway.test',
  })
  const create = (key = 'chave-da-sala-0001') =>
    routes.rooms.POST(
      new Request('https://kids.test/api/multiplayer/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': key },
        body: JSON.stringify({ origin: { kind: 'publication', playId } }),
      }),
    )
  return { storage, playId, revision: published.activeRevision, pins, created, create }
}

describe('sala de um jogo publicado (MP-27, BFF)', () => {
  test('publicação sem recibo neste público não prende revisão nem chega ao serviço de salas', async () => {
    const f = await setup({ author: 'unknown' })
    const response = await f.create()
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({ error: { code: 'OWNERSHIP_UNRESOLVED' } })
    expect(f.pins).toEqual([])
    expect(f.created).toEqual([])
  })

  test('MP-45: quem não é o autor abre a sala da publicação; o serviço confere o Mural e o direito', async () => {
    const f = await setup({ author: 'other' })
    const response = await f.create()
    expect(response.status).toBe(201)
    expect(f.pins).toHaveLength(1)
    const origin = (f.created[0]?.opts.body as { origin: PublicationRoomRequest }).origin
    // Só a publicação e a revisão ativa: nenhum dado de autoria vai do BFF ao serviço.
    expect(Object.keys(origin).sort()).toEqual(
      ['audience', 'kind', 'pin', 'publicationId', 'revision'].sort(),
    )
    expect(origin).toMatchObject({ kind: 'publication', publicationId: f.playId, audience: 'kids' })
  })

  test('link desligado: 404, sem pin', async () => {
    const f = await setup({ disabled: true })
    expect((await f.create()).status).toBe(404)
    expect(f.pins).toEqual([])
    expect(f.created).toEqual([])
  })

  test('o autor abre a sala na revisão ativa, com o pin e as capacidades do Worker', async () => {
    const f = await setup()
    const response = await f.create()
    expect(response.status).toBe(201)
    expect(f.created).toHaveLength(1)
    const call = f.created[0]
    expect(call?.path).toBe('/multiplayer/v1/rooms')
    const origin = (call?.opts.body as { origin: PublicationRoomRequest }).origin
    expect(origin).toMatchObject({
      kind: 'publication',
      publicationId: f.playId,
      revision: f.revision,
      audience: 'kids',
    })
    expect(origin.pin.roomId).toBe(f.pins[0] ?? '')
    expect(origin.pin.sourceUrl.startsWith('https://runtime.test/v1/room-sources/')).toBe(true)
    expect(origin.pin.leaseUrl.startsWith('https://runtime.test/v1/room-leases/')).toBe(true)
    expect(origin.pin.leaseUntil).toBeGreaterThan(Date.now())
    expect(f.storage.objects.has(`room-pins/${f.playId}/${origin.pin.roomId}.json`)).toBe(true)
    expect(new Headers(call?.opts.headers).get('idempotency-key')).toBe(`pub-${origin.pin.roomId}`)
  })

  test('repetir o mesmo pedido prende o mesmo pin (idempotente); outra chave é outra sala', async () => {
    const f = await setup()
    await f.create('chave-da-sala-0001')
    await f.create('chave-da-sala-0001')
    await f.create('chave-da-sala-0002')
    expect(f.pins[0]).toBe(f.pins[1] ?? '')
    expect(f.pins[2]).not.toBe(f.pins[0] ?? '')
  })
})
