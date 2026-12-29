import { afterEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import {
  compileSavedMultiplayerProject,
  SavedWorldMapUnavailable,
} from '@sistemazero/studio/multiplayer-saved-project'
import { multiplayerGatewayFromEnv } from '../../../api-gateway/src/infrastructure/config/multiplayer-routes'
import { flatWorld3dMap } from '../../../studio/src/official-extensions/multiplayer/__tests__/world3dMap'
import {
  // MP-58: a sala online só abre o jogo que cabe no teto de saída (em 3D, a coleta com 4 faíscas).
  onlineFamilyProject as familyProject,
  onlineFamilyProjectFormat2 as familyProjectFormat2,
} from '../../../studio/tests/multiplayer/fixtures'
import type { MultiplayerActor } from '../../src/domain/actor'
import {
  compiledRefusal,
  SAVED_PROJECT_RESOLVE_TIMEOUT_MS,
  SavedProjectResolver,
} from '../../src/infrastructure/origin/saved-project.resolver'
import { SavedProjectArtifacts } from '../../src/infrastructure/origin/saved-project-artifacts'
import { roomOriginKey } from '../../src/infrastructure/persistence/drizzle/room-origin'
import {
  type SealedProject,
  savedProjectRequest,
  sealProject,
  startSealedStorage,
  TINY_PNG,
} from '../helpers/sealed-project'

const stops: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const stop of stops.splice(0)) await stop()
})

function team(): MultiplayerActor {
  const id = randomUUID()
  return { subjectId: id, accountId: id, role: 'admin', delegatedSession: false }
}

function project(withAsset = true, engine: 'game-2d' | 'world-3d' = 'game-2d', format2 = false) {
  // O formato 2 é o que o Estúdio grava no JavaScript; o 3, o dos documentos novos.
  const base = format2
    ? familyProjectFormat2('cooperative', engine)
    : familyProject('cooperative', engine)
  return {
    ...base,
    id: '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF',
    assets: withAsset
      ? [{ id: 'heroi', name: 'heroi', kind: 'image', dataUrl: TINY_PNG, source: 'upload' }]
      : [],
  }
}

function setup(
  options: {
    actor?: MultiplayerActor
    sealedFor?: string
    tamper?: (s: SealedProject) => void
    artifacts?: SavedProjectArtifacts
    /** O espaço da cópia selada e o que o BFF declara no pedido (o do sujeito atestado). */
    audience?: 'kids' | 'adult'
    requestAudience?: 'kids' | 'adult'
    /** A cópia no armazenamento canônico desse sujeito (Virada, 6.4b). */
    canonical?: LearningStorageIdentity
    /** O projeto do Mundo 3D e a porta do mapa do studio-runtime. */
    world?: (project: unknown, signal: AbortSignal) => Promise<unknown>
    /** O jogo JavaScript como o Estúdio grava hoje (formato 2). */
    format2?: boolean
  } = {},
) {
  const actor = options.actor ?? team()
  const raw = project(true, options.world ? 'world-3d' : 'game-2d', options.format2)
  const audience = options.audience ?? 'kids'
  const sealed = sealProject(
    raw,
    { userId: options.sealedFor ?? actor.subjectId, audience, itemId: raw.id },
    options.canonical ? { canonical: options.canonical } : {},
  )
  options.tamper?.(sealed)
  const storage = startSealedStorage(sealed.objects)
  stops.push(() => storage.stop())
  const artifacts = options.artifacts ?? new SavedProjectArtifacts()
  const resolver = new SavedProjectResolver({
    storageBase: new URL(storage.base),
    allowLoopbackHttp: true,
    kernelHash: COMMITTED_KERNEL_HASH,
    compile: options.world
      ? (document, kernelHash, signal) =>
          compileSavedMultiplayerProject(document, kernelHash, signal, {
            captureWorld3dCollisionMap: options.world as never,
          })
      : compileSavedMultiplayerProject,
    artifacts,
  })
  const request = savedProjectRequest(storage.base, sealed, {
    projectId: raw.id,
    revision: 7,
    audience: options.requestAudience ?? audience,
  })
  return { actor, raw, sealed, storage, artifacts, resolver, request }
}

const now = () => new Date('2026-12-08T12:00:00.000Z')

describe('origem "projeto salvo": a cópia selada, conferida e compilada no servidor', () => {
  test('a cópia do próprio autor vira origem, manifesto do servidor e regras guardadas para a sala', async () => {
    const s = setup()
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(result.room.origin).toEqual({
      kind: 'saved-project',
      projectId: s.raw.id,
      revision: 7,
      sourceHash: s.sealed.receipt.jsonSha256,
      accountId: s.actor.accountId,
      profileId: s.actor.subjectId,
      audience: 'kids',
    })
    expect(result.room.ownershipReceiptHash).toBeNull()
    expect(result.room.manifest.kernelHash).toBe(COMMITTED_KERNEL_HASH)
    // As extensões vêm da cópia conferida (a regra de abrir confere se o autor já as ganhou).
    expect(result.room.extensions).toEqual(['game-2d', 'multiplayer'])
    // As regras só ficam quando a sala nasce (o serviço confirma a reserva depois da transação).
    result.room.hold?.commit(now())
    const rules = await s.artifacts.rules({
      origin: result.room.origin,
      rulesHash: result.room.manifest.rulesHash,
    })
    expect(rules.ok).toBe(true)
    const artifact = s.artifacts.artifact(result.room.origin)
    expect(artifact?.project.id).toBe(s.raw.id)
    expect(artifact?.project.assets).toHaveLength(1)
    // Outro hash de regras não sai desta origem.
    expect(
      (await s.artifacts.rules({ origin: result.room.origin, rulesHash: 'f'.repeat(64) })).ok,
    ).toBe(false)
  })

  test('o jogo JavaScript do formato 2 abre a sala, e a sala leva o jogo como a criança guardou', async () => {
    const s = setup({ format2: true })
    const saved = JSON.stringify(s.raw)
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(result.room.manifest.engine).toMatchObject({
      engineId: 'game-2d',
      language: 'javascript',
    })
    // As mesmas regras do mesmo código no formato 3.
    const current = setup()
    const reference = await current.resolver.resolve({
      actor: current.actor,
      origin: current.request,
      now: now(),
    })
    if (!reference.ok) throw new Error(`recusado: ${reference.reason}`)
    expect(result.room.manifest.rulesHash).toBe(reference.room.manifest.rulesHash)
    result.room.hold?.commit(now())
    // Nada convertido: o jogo da sala é o formato 2 guardado, com o código e os materiais.
    const artifact = s.artifacts.artifact(result.room.origin)
    expect(artifact?.project).toMatchObject({
      formatVersion: 2,
      files: s.raw.files,
      installedExtensions: s.raw.installedExtensions,
    })
    expect(artifact?.project.assets).toHaveLength(1)
    expect(artifact && 'runtime' in artifact.project).toBe(false)
    expect(JSON.stringify(s.raw)).toBe(saved)
  })

  test('o Mundo 3D abre com o mapa conferido, e o mapa publicado vai ao jogo da sala', async () => {
    const s = setup({ world: async () => flatWorld3dMap() })
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(result.room.manifest.engine.engineId).toBe('world-3d')
    result.room.hold?.commit(now())
    const artifact = s.artifacts.artifact(result.room.origin)
    expect(artifact?.engineData).toMatchObject({ version: 1, engineId: 'world-3d' })
  })

  test('sem o mapa pronto, a sala não abre: preparando pede nova tentativa; fora do ar e mundo recusado, não', async () => {
    const cases = [
      [
        new SavedWorldMapUnavailable('preparing', { retryAfterMs: 3_000 }),
        { ok: false, reason: 'OWNERSHIP_UNRESOLVED', retryAfterMs: 3_000 },
      ],
      [new SavedWorldMapUnavailable('unavailable'), { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }],
      [
        new SavedWorldMapUnavailable('world', { hint: 'world-pending' }),
        { ok: false, reason: 'RULES_INVALID', hint: 'world-pending' },
      ],
    ] as const
    for (const [error, expected] of cases) {
      const artifacts = new SavedProjectArtifacts()
      const s = setup({
        artifacts,
        world: async () => {
          throw error
        },
      })
      expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual(
        expected,
      )
      expect(artifacts.size).toBe(0)
    }
  })

  test('MP-38: o mundo grande demais recusa a sala com a dica da frase de simplificar', async () => {
    const artifacts = new SavedProjectArtifacts()
    const crowded = {
      ...flatWorld3dMap(),
      colliders: Array.from({ length: 600 }, (_, i) => ({ x: i / 100, z: 4, r: 0.3, ground: 0 })),
    }
    const s = setup({ artifacts, world: async () => crowded })
    expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual({
      ok: false,
      reason: 'RULES_INVALID',
      hint: 'world-budget',
    })
    expect(artifacts.size).toBe(0)
  })

  test('a cópia de outra pessoa não abre sala, nem com os endereços assinados', async () => {
    const s = setup({ sealedFor: randomUUID() })
    expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual({
      ok: false,
      reason: 'OWNERSHIP_UNRESOLVED',
    })
    // Recusado antes de ler qualquer byte.
    expect(s.storage.reads).toEqual([])
  })

  test('a revisão selada da conta nova (armazenamento canônico) do próprio autor abre como a V1', async () => {
    for (const subject of ['adult_account', 'learner_profile'] as const) {
      const actor = team()
      const audience = subject === 'adult_account' ? 'adult' : 'kids'
      const canonical: LearningStorageIdentity =
        subject === 'adult_account'
          ? { kind: 'adult_account', accountId: actor.subjectId }
          : {
              kind: 'learner_profile',
              profileId: actor.subjectId,
              creatorAccountSnapshotId: randomUUID(),
            }
      const s = setup({ actor, audience, canonical })
      expect(s.request.source.storageKey.startsWith(`subject-creations/v1/${subject}/`)).toBe(true)
      const result = await s.resolver.resolve({ actor, origin: s.request, now: now() })
      if (!result.ok) throw new Error(`recusado (${subject}): ${result.reason}`)
      // A mesma origem da cópia V1: o projeto, a revisão e o SHA-256 do manifesto conferido.
      expect(result.room.origin).toEqual({
        kind: 'saved-project',
        projectId: s.raw.id,
        revision: 7,
        sourceHash: s.sealed.receipt.jsonSha256,
        accountId: actor.accountId,
        profileId: actor.subjectId,
        audience,
      })
      expect(s.storage.reads.sort()).toEqual(
        [s.sealed.manifestKey, ...s.sealed.parts.map((part) => part.storageKey)].sort(),
      )
      result.room.hold?.release()
    }
  })

  test('a cópia canônica de outra pessoa ou de outro tipo de sujeito não abre, antes da rede', async () => {
    const actor = team()
    const other = randomUUID()
    const cases = [
      // A conta nova de outra pessoa, nos endereços assinados dela.
      setup({
        actor,
        audience: 'adult',
        sealedFor: other,
        canonical: { kind: 'adult_account', accountId: other },
      }),
      // A conta adulta da própria pessoa declarada como o espaço do perfil (outro prefixo).
      setup({
        actor,
        audience: 'adult',
        requestAudience: 'kids',
        canonical: { kind: 'adult_account', accountId: actor.subjectId },
      }),
    ]
    for (const s of cases) {
      expect(await s.resolver.resolve({ actor, origin: s.request, now: now() })).toEqual({
        ok: false,
        reason: 'OWNERSHIP_UNRESOLVED',
      })
      expect(s.storage.reads).toEqual([])
    }
  })

  test('endereço fora do armazenamento configurado é recusado antes da rede', async () => {
    const s = setup()
    const elsewhere = {
      ...s.request,
      source: { ...s.request.source, url: 'http://169.254.169.254/latest/meta-data' },
    }
    expect(await s.resolver.resolve({ actor: s.actor, origin: elsewhere, now: now() })).toEqual({
      ok: false,
      reason: 'OWNERSHIP_UNRESOLVED',
    })
    const otherKey = {
      ...s.request,
      parts: s.request.parts.map((part) => ({ ...part, url: s.request.source.url })),
    }
    expect((await s.resolver.resolve({ actor: s.actor, origin: otherKey, now: now() })).ok).toBe(
      false,
    )
    expect(s.storage.reads).toEqual([])
  })

  test('bytes trocados no armazenamento não passam pelo recibo', async () => {
    const manifest = setup({
      tamper: (sealed) => {
        const bytes = sealed.objects.get(sealed.manifestKey)!
        // Um byte trocado no meio (o último do gzip é o tamanho e pode já ser zero).
        sealed.objects.set(
          sealed.manifestKey,
          bytes.map((byte, index) => (index === 20 ? byte ^ 0xff : byte)),
        )
      },
    })
    expect(
      (
        await manifest.resolver.resolve({
          actor: manifest.actor,
          origin: manifest.request,
          now: now(),
        })
      ).ok,
    ).toBe(false)
    const part = setup({
      tamper: (sealed) => {
        const first = sealed.parts[0]!
        sealed.objects.set(first.storageKey, Uint8Array.from([1, 2, 3]))
      },
    })
    expect(
      (await part.resolver.resolve({ actor: part.actor, origin: part.request, now: now() })).ok,
    ).toBe(false)
    expect(part.artifacts.size).toBe(0)
  })

  test('recibo de outro manifesto, parte faltando ou a mais e projeto de outro id são recusados', async () => {
    const s = setup()
    const wrongHash = {
      ...s.request,
      receipt: { ...s.request.receipt, jsonSha256: 'e'.repeat(64) },
    }
    expect((await s.resolver.resolve({ actor: s.actor, origin: wrongHash, now: now() })).ok).toBe(
      false,
    )
    const missing = { ...s.request, parts: [] }
    expect((await s.resolver.resolve({ actor: s.actor, origin: missing, now: now() })).ok).toBe(
      false,
    )
    const otherId = { ...s.request, projectId: '01JF8ZQ2V3X4Y5Z6A7B8C9D0XX' }
    expect((await s.resolver.resolve({ actor: s.actor, origin: otherId, now: now() })).ok).toBe(
      false,
    )
    expect(s.artifacts.size).toBe(0)
  })

  test('armazenamento fora do ar responde indisponível, sem regra de cliente no lugar', async () => {
    const s = setup()
    await s.storage.stop()
    expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual({
      ok: false,
      reason: 'OWNERSHIP_UNRESOLVED',
    })
  })

  test('o projeto que não compila como sala é recusado pelo motivo do compilador', async () => {
    const actor = team()
    const raw = {
      ...project(false),
      installedExtensions: [{ id: 'game-2d', version: '1.0.0', installedAt: 1 }],
    }
    const sealed = sealProject(raw, { userId: actor.subjectId, audience: 'kids', itemId: raw.id })
    const storage = startSealedStorage(sealed.objects)
    stops.push(() => storage.stop())
    const resolver = new SavedProjectResolver({
      storageBase: new URL(storage.base),
      allowLoopbackHttp: true,
      kernelHash: COMMITTED_KERNEL_HASH,
      compile: compileSavedMultiplayerProject,
      artifacts: new SavedProjectArtifacts(),
    })
    const request = savedProjectRequest(storage.base, sealed, {
      projectId: raw.id,
      revision: 1,
      audience: 'kids',
    })
    expect(await resolver.resolve({ actor, origin: request, now: now() })).toEqual({
      ok: false,
      reason: 'ADAPTER_UNSUPPORTED',
    })
  })

  test('as regras ficam só enquanto alguma sala aberta usa a origem', async () => {
    const s = setup()
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error('recusado')
    result.room.hold?.commit(now())
    // Recém-guardada, a origem espera a varredura ver a sala no banco.
    s.artifacts.retainOnly([], now())
    expect(s.artifacts.size).toBe(1)
    // Passado o prazo sem sala aberta, sai.
    s.artifacts.retainOnly([], new Date(now().getTime() + 5 * 60_000))
    expect(s.artifacts.size).toBe(0)
  })

  test('resolver sem a sala nascer (criação recusada ou repetida) não guarda nada', async () => {
    const s = setup()
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(s.artifacts.size).toBe(0)
    expect(s.artifacts.artifact(result.room.origin)).toBeNull()
    result.room.hold?.release()
    // Confirmar depois de soltar não guarda: a reserva vale uma vez.
    result.room.hold?.commit(now())
    expect(s.artifacts.size).toBe(0)
  })

  test('com o teto de entradas cheio de salas abertas, a origem nova é recusada e nenhuma sala perde as regras', async () => {
    const artifacts = new SavedProjectArtifacts({ maxEntries: 2, maxBytes: 64 * 1024 * 1024 })
    const s = setup({ artifacts })
    const origins: RoomOrigin[] = []
    for (const revision of [1, 2]) {
      const result = await s.resolver.resolve({
        actor: s.actor,
        origin: { ...s.request, revision },
        now: now(),
      })
      if (!result.ok) throw new Error(`recusado: ${result.reason}`)
      result.room.hold?.commit(now())
      origins.push(result.room.origin)
    }
    expect(
      await s.resolver.resolve({
        actor: s.actor,
        origin: { ...s.request, revision: 3 },
        now: now(),
      }),
    ).toEqual({ ok: false, reason: 'CAPACITY_REACHED' })
    for (const origin of origins) expect(artifacts.artifact(origin)).not.toBeNull()
    // A sala da revisão 1 fechou: a varredura solta a entrada dela e a nova cabe.
    artifacts.retainOnly([roomOriginKey(origins[1]!)], new Date(now().getTime() + 5 * 60_000))
    const third = await s.resolver.resolve({
      actor: s.actor,
      origin: { ...s.request, revision: 3 },
      now: now(),
    })
    expect(third.ok).toBe(true)
  })

  test('o teto também é de bytes, e a reserva pendente conta até ser solta', async () => {
    const probe = setup()
    const first = await probe.resolver.resolve({
      actor: probe.actor,
      origin: probe.request,
      now: now(),
    })
    if (!first.ok) throw new Error('recusado')
    first.room.hold?.commit(now())
    const one = probe.artifacts.bytes
    expect(one).toBeGreaterThan(0)
    const artifacts = new SavedProjectArtifacts({ maxEntries: 32, maxBytes: Math.floor(one * 1.5) })
    const s = setup({ artifacts })
    const pending = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!pending.ok) throw new Error('recusado')
    const other = { ...s.request, revision: 8 }
    expect(await s.resolver.resolve({ actor: s.actor, origin: other, now: now() })).toEqual({
      ok: false,
      reason: 'CAPACITY_REACHED',
    })
    pending.room.hold?.release()
    expect((await s.resolver.resolve({ actor: s.actor, origin: other, now: now() })).ok).toBe(true)
    expect(
      await setup({
        artifacts: new SavedProjectArtifacts({ maxEntries: 32, maxBytes: 1 }),
      }).resolver.resolve({ actor: s.actor, origin: s.request, now: now() }),
    ).toMatchObject({ ok: false })
  })

  test('quem pediu desistiu (a borda cancelou): nada é lido até o fim nem guardado', async () => {
    const s = setup()
    const controller = new AbortController()
    controller.abort()
    expect(
      await s.resolver.resolve({
        actor: s.actor,
        origin: s.request,
        now: now(),
        signal: controller.signal,
      }),
    ).toMatchObject({ ok: false })
    expect(s.artifacts.size).toBe(0)
  })

  test('o prazo da conferência cabe no prazo da borda para criar a sala, com folga para a transação', () => {
    const gateway = multiplayerGatewayFromEnv(
      {
        MULTIPLAYER_URL: 'http://multiplayer.internal:3019',
        MULTIPLAYER_INTERNAL_TOKEN: 'x'.repeat(32),
        MULTIPLAYER_SOCKET_ORIGINS: 'https://kids.example',
      },
      {
        loadBalancer: 'round-robin',
        timeoutMs: 15_000,
        circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
        retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
      },
      () => {},
    )
    const create = gateway?.routes.find((route) => route.id === 'multiplayer-room-create')
    expect(create?.timeoutMs).toBeNumber()
    // A conferência e a compilação, mais a leitura do corpo e a transação, dentro do prazo da borda.
    expect(SAVED_PROJECT_RESOLVE_TIMEOUT_MS + 2_000).toBeLessThanOrEqual(create?.timeoutMs ?? 0)
  })
})

describe('MP-58: o jogo que manda demais às telas', () => {
  test('a recusa do compilador pela saída vira ROOM_OUTPUT_EXCEEDED (projeto salvo e publicação)', () => {
    expect(
      compiledRefusal({
        ok: false,
        reason: 'output',
        projection: {} as never,
        detail: 'A sala mandaria 400 KiB/s às telas.',
      }),
    ).toEqual({ ok: false, reason: 'ROOM_OUTPUT_EXCEEDED' })
  })
})
