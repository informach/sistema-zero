import { afterEach, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { PUBLICATION_AUTHOR_PATH } from '@sistemazero/core/multiplayer/hosted-play'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  STUDIO_ROOM_SOURCE_HASH_HEADER,
  STUDIO_ROOM_SOURCE_REVISION_HEADER,
} from '@sistemazero/core/studio/artifact-authorization'
import type { PublicationRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import {
  compileSavedMultiplayerProject,
  type SavedProjectRules,
} from '@sistemazero/studio/multiplayer-saved-project'
import { familyProject } from '../../../studio/tests/multiplayer/fixtures'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { RoomOriginResolution } from '../../src/domain/ports/room-origin-resolver.port'
import {
  PublicationOriginSource,
  publicationReceiptHash,
} from '../../src/infrastructure/origin/publication.resolver'
import { RoomOriginRouter } from '../../src/infrastructure/origin/room-origin.router'
import { SavedProjectArtifacts } from '../../src/infrastructure/origin/saved-project-artifacts'

const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
})

const NOW = new Date('2026-12-24T12:00:00.000Z')
const TOKEN = 'membros-token-de-teste-0123456789abcdef'
const capability = (seed: string) => `${seed.repeat(24)}.${'Q'.repeat(43)}`
const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')

function kid(): MultiplayerActor {
  const profile = randomUUID()
  const account = randomUUID()
  return {
    subjectId: profile,
    accountId: account,
    role: 'customer',
    delegatedSession: false,
    edge: {
      'x-auth-user-id': profile,
      'x-auth-account-id': account,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
    },
  }
}

interface Hits {
  members: { body: unknown; token: string | null }[]
  source: number
  redirected: number
}

/** O Members e o studio-runtime de verdade (loopback), contando cada pedido. */
function setup(
  options: {
    actor?: MultiplayerActor
    author?: (actor: MultiplayerActor) => Response
    source?: (bytes: Uint8Array<ArrayBuffer>, request: PublicationRoomRequest) => Response
    maxSourceBytes?: number
    compile?: (raw: unknown, kernelHash: string, signal: AbortSignal) => Promise<SavedProjectRules>
    artifacts?: SavedProjectArtifacts
  } = {},
) {
  const actor = options.actor ?? kid()
  const project = { ...familyProject('cooperative', 'game-2d'), name: 'Coleta  da\u0007 turma' }
  const bytes = new TextEncoder().encode(JSON.stringify(project))
  const revision = 'c'.repeat(64)
  const hits: Hits = { members: [], source: 0, redirected: 0 }
  let request!: PublicationRoomRequest
  const runtime = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch(incoming) {
      const path = new URL(incoming.url).pathname
      if (path === '/v1/elsewhere') {
        hits.redirected++
        return new Response(bytes, {
          headers: {
            [STUDIO_ROOM_SOURCE_REVISION_HEADER]: revision,
            [STUDIO_ROOM_SOURCE_HASH_HEADER]: sha256(bytes),
          },
        })
      }
      hits.source++
      if (options.source) return options.source(bytes, request)
      return new Response(bytes, {
        headers: {
          'content-type': 'application/json',
          [STUDIO_ROOM_SOURCE_REVISION_HEADER]: revision,
          [STUDIO_ROOM_SOURCE_HASH_HEADER]: sha256(bytes),
        },
      })
    },
  })
  stops.push(() => runtime.stop(true))
  const members = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(incoming) {
      if (new URL(incoming.url).pathname !== PUBLICATION_AUTHOR_PATH)
        return new Response('nada', { status: 404 })
      hits.members.push({
        body: await incoming.json(),
        token: incoming.headers.get(HOSTING_DECISIONS_TOKEN_HEADER),
      })
      return options.author
        ? options.author(actor)
        : Response.json({ visible: true, authorId: actor.subjectId, accountId: actor.accountId })
    },
  })
  stops.push(() => members.stop(true))
  const base = `http://127.0.0.1:${runtime.port}`
  request = {
    kind: 'publication',
    publicationId: randomUUID(),
    revision,
    audience: 'kids',
    pin: {
      roomId: randomUUID(),
      sourceHash: sha256(bytes),
      sourceUrl: `${base}/v1/room-sources/${capability('s')}`,
      leaseUrl: `${base}/v1/room-leases/${capability('l')}`,
      leaseUntil: NOW.getTime() + 24 * 60 * 60 * 1000,
    },
  }
  const artifacts = options.artifacts ?? new SavedProjectArtifacts()
  const source = new PublicationOriginSource({
    membersUrl: new URL(`http://127.0.0.1:${members.port}`),
    membersToken: TOKEN,
    runtimeBase: new URL(base),
    allowLoopbackHttp: true,
    kernelHash: COMMITTED_KERNEL_HASH,
    compile: options.compile ?? compileSavedMultiplayerProject,
    artifacts,
    ...(options.maxSourceBytes ? { maxSourceBytes: options.maxSourceBytes } : {}),
  })
  const resolve = (origin: PublicationRoomRequest = request, who: MultiplayerActor = actor) =>
    source.resolve({ actor: who, origin, now: NOW })
  return { actor, project, bytes, revision, hits, request, artifacts, source, resolve, base }
}

const unresolved: RoomOriginResolution = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }

describe('origem "publicação" (MP-27): recusas antes de qualquer regra', () => {
  test('fonte ou lease fora da origem do studio-runtime recusa sem nenhum pedido de rede', async () => {
    const s = setup()
    const elsewhere = 'http://127.0.0.2:9'
    for (const pin of [
      { ...s.request.pin, sourceUrl: `${elsewhere}/v1/room-sources/${capability('s')}` },
      { ...s.request.pin, leaseUrl: `${elsewhere}/v1/room-leases/${capability('l')}` },
      { ...s.request.pin, sourceUrl: s.request.pin.sourceUrl.replace('http://', 'https://') },
    ])
      expect(await s.resolve({ ...s.request, pin })).toEqual(unresolved)
    expect(s.hits.members).toEqual([])
    expect(s.hits.source).toBe(0)
  })

  test('a base do runtime precisa ser https (http só em loopback de teste)', () => {
    const build = (base: string, allowLoopbackHttp: boolean) =>
      new PublicationOriginSource({
        membersUrl: new URL('https://members.test'),
        membersToken: TOKEN,
        runtimeBase: new URL(base),
        allowLoopbackHttp,
        kernelHash: COMMITTED_KERNEL_HASH,
        compile: compileSavedMultiplayerProject,
        artifacts: new SavedProjectArtifacts(),
      })
    expect(() => build('http://runtime.test', true)).toThrow()
    expect(() => build('http://127.0.0.1:8787', false)).toThrow()
    expect(() => build('http://127.0.0.1:8787', true)).not.toThrow()
    expect(() => build('https://runtime.test', false)).not.toThrow()
  })

  test('MP-45: outra pessoa abre a sala do jogo visível de outro autor; o vínculo é do autor', async () => {
    const authorId = randomUUID()
    const authorAccount = randomUUID()
    const s = setup({
      author: () => Response.json({ visible: true, authorId, accountId: authorAccount }),
    })
    const result = await s.resolve()
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(result.room.origin).toEqual({
      kind: 'publication',
      binding: {
        publicationId: s.request.publicationId,
        revision: s.revision,
        accountId: authorAccount,
        profileId: authorId,
        audience: 'kids',
        ownershipVersion: 1,
        space: { kind: 'public', id: null },
      },
    })
    expect(s.hits.source).toBe(1)
  })

  test('MP-45: o jogo de outro autor escondido do Mural não abre, sem ler a fonte', async () => {
    const s = setup({
      author: () => Response.json({ visible: false, authorId: null, accountId: null }),
    })
    expect(await s.resolve()).toEqual({ ok: false, reason: 'PUBLICATION_HIDDEN' })
    expect(s.hits.source).toBe(0)
  })

  test('mesma pessoa em outra conta recusa', async () => {
    const s = setup({
      author: (actor) =>
        Response.json({ visible: true, authorId: actor.subjectId, accountId: randomUUID() }),
    })
    expect(await s.resolve()).toEqual(unresolved)
    expect(s.hits.source).toBe(0)
  })

  test('post invisível recusa como publicação indisponível', async () => {
    const s = setup({
      author: () => Response.json({ visible: false, authorId: null, accountId: null }),
    })
    expect(await s.resolve()).toEqual({ ok: false, reason: 'PUBLICATION_HIDDEN' })
    expect(s.hits.source).toBe(0)
  })

  test('post antigo sem a conta guardada (accountId nulo) não abre: dono não comprovado', async () => {
    const s = setup({
      author: (actor) =>
        Response.json({ visible: true, authorId: actor.subjectId, accountId: null }),
    })
    expect(await s.resolve()).toEqual(unresolved)
    expect(s.hits.source).toBe(0)
  })

  test('o público do pedido tem de ser o de quem pede; crachá da escola e convidado não abrem', async () => {
    const s = setup()
    expect(await s.resolve({ ...s.request, audience: 'adult' })).toEqual(unresolved)
    const school: MultiplayerActor = {
      ...s.actor,
      school: { institutionId: randomUUID(), sessionId: randomUUID() },
    }
    expect(await s.resolve(s.request, school)).toEqual(unresolved)
    const guest: MultiplayerActor = {
      ...s.actor,
      session: { kind: 'guest', sessionId: randomUUID(), accountId: s.actor.accountId },
    }
    expect(await s.resolve(s.request, guest)).toEqual(unresolved)
    expect(s.hits.members).toEqual([])
    expect(s.hits.source).toBe(0)
  })

  test('Members fora, resposta estranha ou status diferente de 200: indisponível', async () => {
    for (const author of [
      () => Response.json({ erro: 'x' }, { status: 500 }),
      () => new Response('não é json'),
      () => Response.json({ visible: true, authorId: 'nao-uuid', accountId: null }),
      () => Response.json({ visible: true }, { status: 302, headers: { location: '/x' } }),
    ]) {
      const s = setup({ author })
      expect(await s.resolve()).toEqual(unresolved)
      expect(s.hits.source).toBe(0)
    }
  })

  test('o pedido ao Members leva o token próprio e só o id e o público', async () => {
    const s = setup({
      author: () => Response.json({ visible: false, authorId: null, accountId: null }),
    })
    await s.resolve()
    expect(s.hits.members).toEqual([
      { body: { publicationId: s.request.publicationId, audience: 'kids' }, token: TOKEN },
    ])
  })

  test('redirecionamento na fonte recusa, sem seguir', async () => {
    const s = setup({
      source: () => new Response(null, { status: 302, headers: { location: '/v1/elsewhere' } }),
    })
    expect(await s.resolve()).toEqual(unresolved)
    expect(s.hits.redirected).toBe(0)
  })

  test('revisão ou hash divergentes (cabeçalho, bytes ou pedido) recusam', async () => {
    const headers = (revision: string, hash: string) => ({
      [STUDIO_ROOM_SOURCE_REVISION_HEADER]: revision,
      [STUDIO_ROOM_SOURCE_HASH_HEADER]: hash,
    })
    const cases: ((bytes: Uint8Array<ArrayBuffer>, request: PublicationRoomRequest) => Response)[] =
      [
        (bytes, request) =>
          new Response(bytes, { headers: headers('d'.repeat(64), request.pin.sourceHash) }),
        (bytes, request) =>
          new Response(bytes, { headers: headers(request.revision, 'e'.repeat(64)) }),
        (bytes, request) =>
          new Response(new Uint8Array([...bytes, 32]), {
            headers: headers(request.revision, request.pin.sourceHash),
          }),
        (bytes, request) =>
          new Response(bytes, {
            status: 203,
            headers: headers(request.revision, request.pin.sourceHash),
          }),
        (bytes) => new Response(bytes),
      ]
    for (const source of cases) {
      const s = setup({ source })
      expect(await s.resolve()).toEqual(unresolved)
      expect(s.artifacts.size).toBe(0)
    }
    // O pedido que declara outro hash também não passa (os bytes são os da revisão).
    const s = setup()
    expect(
      await s.resolve({ ...s.request, pin: { ...s.request.pin, sourceHash: 'f'.repeat(64) } }),
    ).toEqual(unresolved)
  })

  test('fonte acima do teto recusa (pelo tamanho declarado e pelo que chega)', async () => {
    const declared = setup({ maxSourceBytes: 64 })
    expect(await declared.resolve()).toEqual(unresolved)
    const streamed = setup({
      maxSourceBytes: 64,
      source: (bytes, request) =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(bytes)
              controller.close()
            },
          }),
          {
            headers: {
              [STUDIO_ROOM_SOURCE_REVISION_HEADER]: request.revision,
              [STUDIO_ROOM_SOURCE_HASH_HEADER]: request.pin.sourceHash,
            },
          },
        ),
    })
    expect(await streamed.resolve()).toEqual(unresolved)
  })

  test('pin já vencido ou com prazo além do que o Worker dá recusa sem rede', async () => {
    const s = setup()
    for (const leaseUntil of [NOW.getTime(), NOW.getTime() + 48 * 60 * 60 * 1000])
      expect(await s.resolve({ ...s.request, pin: { ...s.request.pin, leaseUntil } })).toEqual(
        unresolved,
      )
    expect(s.hits.members).toEqual([])
  })

  test('os desfechos do compilador são os do projeto salvo (Mundo 3D em preparo repete)', async () => {
    const outcomes: [SavedProjectRules, RoomOriginResolution][] = [
      [
        { ok: false, reason: 'world-map', state: 'preparing', retryAfterMs: 2_000 },
        { ok: false, reason: 'OWNERSHIP_UNRESOLVED', retryAfterMs: 2_000 },
      ],
      [
        { ok: false, reason: 'world-map', state: 'world', hint: 'world-pending' },
        { ok: false, reason: 'RULES_INVALID', hint: 'world-pending' },
      ],
      [
        { ok: false, reason: 'rules' },
        { ok: false, reason: 'RULES_INVALID' },
      ],
      [
        { ok: false, reason: 'engine' },
        { ok: false, reason: 'ADAPTER_UNSUPPORTED' },
      ],
      [{ ok: false, reason: 'document' }, unresolved],
    ]
    for (const [compiled, expected] of outcomes) {
      const s = setup({ compile: async () => compiled })
      expect(await s.resolve()).toEqual(expected)
      expect(s.artifacts.size).toBe(0)
    }
  })
})

describe('origem "publicação" (MP-27): o que a sala recebe', () => {
  test('o autor abre: origem pública, recibo, lease, nome e regras reservadas', async () => {
    const s = setup()
    const result = await s.resolve()
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    const binding = {
      publicationId: s.request.publicationId,
      revision: s.revision,
      accountId: s.actor.accountId,
      profileId: s.actor.subjectId,
      audience: 'kids' as const,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    expect(result.room.origin).toEqual({ kind: 'publication', binding })
    expect(result.room.ownershipReceiptHash).toBe(
      publicationReceiptHash({ ...binding, sourceHash: sha256(s.bytes) }),
    )
    // O recibo é o SHA-256 do JSON com as chaves em ordem alfabética.
    expect(result.room.ownershipReceiptHash).toBe(
      sha256(
        JSON.stringify({
          accountId: binding.accountId,
          audience: 'kids',
          profileId: binding.profileId,
          publicationId: binding.publicationId,
          revision: s.revision,
          sourceHash: sha256(s.bytes),
        }),
      ),
    )
    expect(result.room.artifactLease).toEqual({
      url: s.request.pin.leaseUrl,
      roomKey: s.request.pin.roomId,
      leaseUntil: new Date(s.request.pin.leaseUntil),
    })
    expect(result.room.title).toBe('Coleta da turma')
    expect(result.room.manifest.kernelHash).toBe(COMMITTED_KERNEL_HASH)
    expect(s.hits.source).toBe(1)
    // Só a reserva: as regras ficam quando a sala nasce.
    expect(s.artifacts.artifact(result.room.origin)).toBeNull()
    result.room.hold?.commit(NOW)
    expect(s.artifacts.artifact(result.room.origin)?.project.id).toBe(s.project.id)
    expect(
      (
        await s.artifacts.rules({
          origin: result.room.origin,
          rulesHash: result.room.manifest.rulesHash,
        })
      ).ok,
    ).toBe(true)
  })

  test('ids em maiúsculas do Members comparam em minúsculas', async () => {
    const s = setup({
      author: (actor) =>
        Response.json({
          visible: true,
          authorId: actor.subjectId.toUpperCase(),
          accountId: actor.accountId.toUpperCase(),
        }),
    })
    const result = await s.resolve()
    expect(result.ok).toBe(true)
    if (result.ok && result.room.origin.kind === 'publication')
      expect(result.room.origin.binding.profileId).toBe(s.actor.subjectId.toLowerCase())
  })

  test('o roteador leva a publicação à fonte; sem ela, fechado', async () => {
    const s = setup()
    expect(
      (
        await new RoomOriginRouter({ publication: s.source }).resolve({
          actor: s.actor,
          origin: s.request,
          now: NOW,
        })
      ).ok,
    ).toBe(true)
    expect(
      await new RoomOriginRouter({}).resolve({ actor: s.actor, origin: s.request, now: NOW }),
    ).toEqual(unresolved)
  })
})

describe('MP-25: a sala aberta confere se a publicação continua no ar', () => {
  const bindingOf = (s: ReturnType<typeof setup>) => ({
    publicationId: s.request.publicationId,
    revision: s.request.revision,
    accountId: s.actor.accountId,
    profileId: s.actor.subjectId,
    audience: 'kids' as const,
    ownershipVersion: 1,
    space: { kind: 'public' as const, id: null },
  })

  test('post visível, do mesmo autor e da mesma conta: continua no ar (pergunta só o id e o público)', async () => {
    const s = setup()
    expect(await s.source.visibility(bindingOf(s))).toBe('visible')
    expect(s.hits.members).toEqual([
      { body: { publicationId: s.request.publicationId, audience: 'kids' }, token: TOKEN },
    ])
    expect(s.hits.source).toBe(0)
  })

  test('post escondido ou apagado, ou de outro autor ou conta: retirada', async () => {
    for (const author of [
      () => Response.json({ visible: false, authorId: null, accountId: null }),
      () => Response.json({ visible: true, authorId: randomUUID(), accountId: randomUUID() }),
      (actor: MultiplayerActor) =>
        Response.json({ visible: true, authorId: actor.subjectId, accountId: randomUUID() }),
      (actor: MultiplayerActor) =>
        Response.json({ visible: true, authorId: actor.subjectId, accountId: null }),
    ]) {
      const s = setup({ author })
      expect(await s.source.visibility(bindingOf(s))).toBe('hidden')
    }
  })

  test('Members fora ou resposta estranha: sem resposta (nunca vira no ar nem retirada)', async () => {
    for (const author of [
      () => new Response('fora', { status: 503 }),
      () => Response.json({ visible: 'talvez' }),
    ]) {
      const s = setup({ author })
      expect(await s.source.visibility(bindingOf(s))).toBe('unavailable')
    }
  })
})
