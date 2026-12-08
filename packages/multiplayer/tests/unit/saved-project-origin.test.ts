import { afterEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { compileSavedMultiplayerProject } from '@sistemazero/studio/multiplayer-saved-project'
import { familyProject } from '../../../studio/tests/multiplayer/fixtures'
import type { MultiplayerActor } from '../../src/domain/actor'
import { SavedProjectResolver } from '../../src/infrastructure/origin/saved-project.resolver'
import { SavedProjectArtifacts } from '../../src/infrastructure/origin/saved-project-artifacts'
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

function project(withAsset = true) {
  const base = familyProject('cooperative', 'game-2d')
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
  } = {},
) {
  const actor = options.actor ?? team()
  const raw = project()
  const sealed = sealProject(raw, {
    userId: options.sealedFor ?? actor.subjectId,
    audience: 'kids',
    itemId: raw.id,
  })
  options.tamper?.(sealed)
  const storage = startSealedStorage(sealed.objects)
  stops.push(() => storage.stop())
  const artifacts = new SavedProjectArtifacts()
  const resolver = new SavedProjectResolver({
    storageBase: new URL(storage.base),
    allowLoopbackHttp: true,
    kernelHash: COMMITTED_KERNEL_HASH,
    compile: compileSavedMultiplayerProject,
    artifacts,
  })
  const request = savedProjectRequest(storage.base, sealed, {
    projectId: raw.id,
    revision: 7,
    audience: 'kids',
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

  test('a cópia de outra pessoa não abre sala, nem com os endereços assinados', async () => {
    const s = setup({ sealedFor: randomUUID() })
    expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual({
      ok: false,
      reason: 'OWNERSHIP_UNRESOLVED',
    })
    // Recusado antes de ler qualquer byte.
    expect(s.storage.reads).toEqual([])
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
    // Recém-resolvida, a origem espera a sala nascer.
    s.artifacts.retainOnly([], now())
    expect(s.artifacts.size).toBe(1)
    // Passado o prazo sem sala, sai.
    s.artifacts.retainOnly([], new Date(now().getTime() + 5 * 60_000))
    expect(s.artifacts.size).toBe(0)
  })
})
