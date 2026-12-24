import { describe, expect, test } from 'bun:test'
import { isStudioClassicPublication, studioProPublicationUrl } from '@sistemazero/core/studio'
import {
  STUDIO_ROOM_PIN_LEASE_MS,
  STUDIO_ROOM_SOURCE_CAPABILITY_MS,
  StudioRoomLeaseReplySchema,
  StudioRoomPinReplySchema,
} from '@sistemazero/core/studio/artifact-authorization'
import {
  collectPublicationGarbage,
  publicationCommand,
  publicationKey,
  purgePublication,
  servePublishedArtifact,
} from '../src/publications'
import {
  authorizeArtifact,
  pinRoomRevision,
  serveRoomLease,
  serveRoomSource,
  signRoomCapability,
} from '../src/room-pins'
import { roomPinKey } from '../src/room-pins-store'
import { memoryArtifactBucket } from './artifact-bucket'

/** Testes da MP-27: a sala em r1 segue lendo r1 com r2 publicada; ninguém mais lê r1. */
const SECRET = 'runtime-internal-token-fixture'
const ORIGIN = 'https://runtime.test'
const project = (text: string) =>
  JSON.stringify({
    id: 'jogo-da-sala',
    name: 'Jogo da sala',
    files: { 'index.html': '', 'style.css': '', 'script.js': text },
  })

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
/** A mesma capacidade com um bit de dados trocado no fim da assinatura (nunca só o enchimento). */
const forgedCapability = (token: string) =>
  `${token.slice(0, -1)}${BASE64URL[BASE64URL.indexOf(token.at(-1)!) ^ 32]}`

/** Matcher de status do rig: compara o `Response.status`, nada do fetch nativo. */
const statusOf = async (response: Promise<Response> | Response) => (await response).status

async function retainedRevisionFixture(options: { active: 'r2'; roomRevision: 'r1' }) {
  expect(options).toEqual({ active: 'r2', roomRevision: 'r1' })
  const storage = memoryArtifactBucket()
  const playId = crypto.randomUUID()
  const roomId = crypto.randomUUID()
  let now = Date.UTC(2027, 0, 10, 12)
  const base = {
    operation: 'promote-classic',
    playId,
    owner: 'a'.repeat(64),
    projectId: 'jogo-da-sala',
    parentOrigin: 'https://kids.test',
  }
  const promote = async (source: string, expectedVersion: number) => {
    const result = await publicationCommand(
      storage.bucket,
      { ...base, source, expectedVersion, requestId: crypto.randomUUID() },
      now,
    )
    if (!isStudioClassicPublication(result)) throw new Error('sem publicação clássica')
    return result
  }
  const r1 = await promote(project('r1()'), 0)
  // A sala nasce em r1 (a ativa naquele momento).
  const pin = StudioRoomPinReplySchema.parse(
    await pinRoomRevision(
      storage.bucket,
      {
        operation: 'room-pin',
        playId,
        revision: r1.activeRevision,
        roomId,
        generation: 1,
        rightsEpoch: 0,
      },
      { secret: SECRET, origin: ORIGIN, now },
    ),
  )
  // Depois o autor publica r2: a ativa muda, a sala continua em r1.
  const r2 = await promote(project('r2()'), 1)
  const revisions = { r1: r1.activeRevision, r2: r2.activeRevision }
  const deps = () => ({ secrets: [SECRET], now })
  const get = (url: string) => new Request(url)
  return {
    ...storage,
    playId,
    roomId,
    revisions,
    pin,
    advance(ms: number) {
      now += ms
    },
    now: () => now,
    fetchAsAdmittedRoom: (revision: 'r1') => {
      expect(revision).toBe('r1')
      return serveRoomSource(get(pin.source.url), storage.bucket, deps())
    },
    /** Sem a capacidade da sala: o contexto de outra sala, o player público e a URL direta. */
    fetchWithoutRoomCapability: async (revision: 'r1') => {
      const id = revisions[revision]
      const otherRoom = await authorizeArtifact(
        storage.bucket,
        {
          capability: 'room-source',
          playId,
          revision: id,
          roomId: crypto.randomUUID(),
          generation: 1,
          rightsEpoch: 0,
        },
        { now },
      )
      const publicPlay = await authorizeArtifact(
        storage.bucket,
        {
          capability: 'public-play',
          playId,
          revision: id,
          roomId: null,
          generation: null,
          rightsEpoch: null,
        },
        {
          now,
          // Mesmo um host que diria "sim" não abre o histórico: r1 não é a ativa.
          authorizePublic: async (context) => ({
            allowed: true,
            revision: context.revision,
            expiresAt: now + 30_000,
          }),
        },
      )
      const direct = await servePublishedArtifact(
        get(studioProPublicationUrl(ORIGIN, playId, id)),
        storage.bucket,
        async (context) => ({ allowed: true, revision: context.revision, expiresAt: now + 30_000 }),
        () => now,
      )
      const forged = await serveRoomSource(
        // Troca o último caractere da assinatura por um que muda um bit DE DADOS: nos 43 caracteres
        // de um HMAC-SHA256 em base64url, os 2 bits de baixo do último são enchimento, e trocar
        // só eles (como 'A' no lugar de 'B', 'C' ou 'D') daria a mesma assinatura (1 vez em 16).
        get(`${ORIGIN}/v1/room-sources/${forgedCapability(pin.source.url.split('/').at(-1)!)}`),
        storage.bucket,
        deps(),
      )
      if (otherRoom.allowed || publicPlay.allowed) return new Response(null, { status: 200 })
      return new Response(null, {
        status: direct.status === 404 && forged.status === 403 ? 403 : 500,
      })
    },
    closeRoom: () =>
      serveRoomLease(new Request(pin.lease.url, { method: 'DELETE' }), storage.bucket, deps()),
    renew: () =>
      serveRoomLease(new Request(pin.lease.url, { method: 'POST' }), storage.bucket, deps()),
  }
}

describe('revisão retida por sala (MP-27)', () => {
  test('somente a sala válida conserva acesso à revisão antiga', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    expect(await statusOf(f.fetchAsAdmittedRoom('r1'))).toBe(200)
    expect(await statusOf(f.fetchWithoutRoomCapability('r1'))).toBe(403)
    await f.closeRoom()
    expect(await statusOf(f.fetchAsAdmittedRoom('r1'))).toBe(403)
  })

  test('a sala lê exatamente r1, com a revisão e o hash que o serviço de salas confere', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    const response = await f.fetchAsAdmittedRoom('r1')
    expect(await response.text()).toBe(project('r1()'))
    expect(response.headers.get('X-Studio-Revision')).toBe(f.revisions.r1)
    expect(response.headers.get('X-Studio-Source-Sha256')).toBe(f.pin.sourceHash)
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  })

  test('a capacidade de fonte vence em 10 min; o lease não abre a fonte', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    const leaseAsSource = f.pin.lease.url.replace('/v1/room-leases/', '/v1/room-sources/')
    expect(
      await statusOf(
        serveRoomSource(new Request(leaseAsSource), f.bucket, { secrets: [SECRET], now: f.now() }),
      ),
    ).toBe(403)
    f.advance(STUDIO_ROOM_SOURCE_CAPABILITY_MS)
    expect(await statusOf(f.fetchAsAdmittedRoom('r1'))).toBe(403)
  })

  test('assinatura de outro segredo não vale; o segredo da troca coordenada vale', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    const token = f.pin.source.url.split('/').at(-1)!
    const url = `${ORIGIN}/v1/room-sources/${token}`
    expect(
      await statusOf(
        serveRoomSource(new Request(url), f.bucket, { secrets: ['outro'], now: f.now() }),
      ),
    ).toBe(403)
    expect(
      await statusOf(
        serveRoomSource(new Request(url), f.bucket, { secrets: ['novo', SECRET], now: f.now() }),
      ),
    ).toBe(200)
    const forged = await signRoomCapability('segredo-do-atacante', {
      v: 1,
      kind: 'source',
      playId: f.playId,
      revision: f.revisions.r1,
      roomId: f.roomId,
      generation: 1,
      rightsEpoch: 0,
      exp: f.now() + 60_000,
    })
    expect(
      await statusOf(
        serveRoomSource(new Request(`${ORIGIN}/v1/room-sources/${forged}`), f.bucket, {
          secrets: [SECRET],
          now: f.now(),
        }),
      ),
    ).toBe(403)
  })

  test('sala nova só na revisão ativa; link desligado não prende nada', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    const pin = (revision: string, roomId = crypto.randomUUID()) =>
      pinRoomRevision(
        f.bucket,
        {
          operation: 'room-pin',
          playId: f.playId,
          revision,
          roomId,
          generation: 1,
          rightsEpoch: 0,
        },
        { secret: SECRET, origin: ORIGIN, now: f.now() },
      )
    await expect(pin(f.revisions.r1)).rejects.toMatchObject({ status: 409 })
    await expect(
      pinRoomRevision(
        f.bucket,
        { operation: 'room-pin', playId: f.playId, revision: f.revisions.r2, roomId: 'x' },
        { secret: SECRET, origin: ORIGIN, now: f.now() },
      ),
    ).rejects.toMatchObject({ status: 400 })
    // A mesma sala com outra revisão é recusada; a repetição da mesma é idempotente.
    await expect(pin(f.revisions.r2, f.roomId)).rejects.toMatchObject({ status: 409 })
    const again = await pin(f.revisions.r2)
    expect(again.revision).toBe(f.revisions.r2)
    await publicationCommand(f.bucket, {
      operation: 'activate',
      playId: f.playId,
      owner: 'a'.repeat(64),
      requestId: crypto.randomUUID(),
      expectedVersion: 2,
      revision: f.revisions.r2,
      disabled: true,
    })
    await expect(pin(f.revisions.r2)).rejects.toMatchObject({ status: 404 })
  })

  test('corrida: o link desligado entre gravar o pin e conferir apaga o pin', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    const roomId = crypto.randomUUID()
    const racing = {
      ...f.bucket,
      async put(key: string, value: Uint8Array | string, options?: { onlyIf?: Headers }) {
        const written = await f.bucket.put(key, value, options)
        if (key === roomPinKey(f.playId, roomId)) {
          // Outro pedido desliga o link no meio.
          await publicationCommand(f.bucket, {
            operation: 'activate',
            playId: f.playId,
            owner: 'a'.repeat(64),
            requestId: crypto.randomUUID(),
            expectedVersion: 2,
            revision: f.revisions.r2,
            disabled: true,
          })
        }
        return written
      },
    }
    await expect(
      pinRoomRevision(
        racing,
        {
          operation: 'room-pin',
          playId: f.playId,
          revision: f.revisions.r2,
          roomId,
          generation: 1,
          rightsEpoch: 0,
        },
        { secret: SECRET, origin: ORIGIN, now: f.now() },
      ),
    ).rejects.toMatchObject({ status: 409 })
    expect(f.objects.has(roomPinKey(f.playId, roomId))).toBe(false)
  })

  test('fechar é idempotente; renovar estende o prazo e some depois de soltar', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    f.advance(60_000)
    const renewed = await f.renew()
    expect(renewed.status).toBe(200)
    expect(StudioRoomLeaseReplySchema.parse(await renewed.json()).leaseUntil).toBe(
      f.now() + STUDIO_ROOM_PIN_LEASE_MS,
    )
    expect((await f.closeRoom()).status).toBe(204)
    expect((await f.closeRoom()).status).toBe(204)
    expect((await f.renew()).status).toBe(404)
  })

  test('moderação apaga a publicação e os pins: a sala não lê mais nada', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    await purgePublication(f.bucket, f.playId, f.now())
    expect(f.objects.has(roomPinKey(f.playId, f.roomId))).toBe(false)
    expect(await statusOf(f.fetchAsAdmittedRoom('r1'))).toBe(403)
  })

  test('restaurar r1 como ativa não muda a sala; a sala segue em r1 depois de voltar a r2', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    for (const [revision, expectedVersion] of [
      [f.revisions.r1, 2],
      [f.revisions.r2, 3],
    ] as const)
      await publicationCommand(f.bucket, {
        operation: 'activate',
        playId: f.playId,
        owner: 'a'.repeat(64),
        requestId: crypto.randomUUID(),
        expectedVersion,
        revision,
        disabled: false,
      })
    const response = await f.fetchAsAdmittedRoom('r1')
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(project('r1()'))
  })
})

describe('coletor de lixo com salas (MP-27)', () => {
  /** O registro reescrito sem r1 (a revisão saiu do histórico): só o pin a segura. */
  async function dropFromHistory(f: Awaited<ReturnType<typeof retainedRevisionFixture>>) {
    const key = publicationKey(f.playId)
    const stored = await f.bucket.get(key)
    const state = JSON.parse(await stored!.text())
    state.revisions = state.revisions.filter(
      (revision: { id: string }) => revision.id !== f.revisions.r1,
    )
    await f.bucket.put(key, JSON.stringify(state))
    // Objetos antigos o bastante para o coletor (fora da carência de 48 h).
    for (const objectKey of f.objects.keys())
      if (objectKey.startsWith(`published/${f.playId}/`))
        f.uploaded.set(objectKey, new Date(f.now() - 72 * 3_600_000))
  }
  const r1Objects = (f: Awaited<ReturnType<typeof retainedRevisionFixture>>) =>
    [...f.objects.keys()].filter((key) =>
      key.startsWith(`published/${f.playId}/${f.revisions.r1}/`),
    )

  test('revisão fora do histórico fica enquanto a sala a prende e sai quando o pin vence', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    await dropFromHistory(f)
    expect(r1Objects(f).length).toBeGreaterThan(0)
    await f.bucket.delete(['maintenance/publications-cursor.json'])
    await collectPublicationGarbage(f.bucket, f.now())
    expect(r1Objects(f).length).toBeGreaterThan(0)
    // A sala ainda lê r1 pelo hash do pin, mesmo fora do histórico.
    expect(await statusOf(f.fetchAsAdmittedRoom('r1'))).toBe(200)
    f.advance(STUDIO_ROOM_PIN_LEASE_MS)
    await f.bucket.delete(['maintenance/publications-cursor.json'])
    await collectPublicationGarbage(f.bucket, f.now())
    expect(r1Objects(f)).toEqual([])
    expect(f.objects.has(roomPinKey(f.playId, f.roomId))).toBe(false)
  })

  test('pin ilegível segura tudo daquela publicação (ilegível não prova nada)', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    await dropFromHistory(f)
    await f.bucket.put(roomPinKey(f.playId, crypto.randomUUID()), '{"quebrado"')
    f.advance(STUDIO_ROOM_PIN_LEASE_MS)
    await collectPublicationGarbage(f.bucket, f.now())
    expect(r1Objects(f).length).toBeGreaterThan(0)
  })
})

describe('player público: nada fica guardado entre pedidos (MP-27)', () => {
  test('mudou o direito ou a visibilidade, o pedido seguinte já recusa, mesmo condicional', async () => {
    const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
    // A URL direta de um clássico nunca serve (só Pro compila arquivos); o contexto é o que muda.
    let allowed = true
    const seen: string[] = []
    const decide = async (context: Parameters<typeof authorizeArtifact>[1]) => {
      seen.push(context.revision)
      return authorizeArtifact(f.bucket, context, {
        now: f.now(),
        authorizePublic: async (inner) =>
          allowed
            ? { allowed: true, revision: inner.revision, expiresAt: f.now() + 30_000 }
            : { allowed: false, revision: inner.revision, expiresAt: null },
      })
    }
    const ask = () =>
      decide({
        capability: 'public-play',
        playId: f.playId,
        revision: f.revisions.r2,
        roomId: null,
        generation: null,
        rightsEpoch: null,
      })
    expect((await ask()).allowed).toBe(true)
    allowed = false
    expect((await ask()).allowed).toBe(false)
    allowed = true
    // Decisão vencida não serve.
    const stale = await servePublishedArtifact(
      new Request(studioProPublicationUrl(ORIGIN, f.playId, f.revisions.r2), {
        headers: { 'If-None-Match': '"qualquer"' },
      }),
      f.bucket,
      async (context) => ({ allowed: true, revision: context.revision, expiresAt: f.now() - 1 }),
      f.now,
    )
    expect(stale.status).toBe(404)
    expect(seen).toEqual([f.revisions.r2, f.revisions.r2])
  })
})
