import { afterEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { compileSavedMultiplayerProject } from '@sistemazero/studio/multiplayer-saved-project'
import { familyProject } from '../../../studio/tests/multiplayer/fixtures'
import { RoomOriginRequestSchema } from '../../src/application/rooms/room-origin-request'
import type { MultiplayerActor } from '../../src/domain/actor'
import { RoomOriginRouter } from '../../src/infrastructure/origin/room-origin.router'
import { SavedProjectArtifacts } from '../../src/infrastructure/origin/saved-project-artifacts'
import { SchoolLessonDraftResolver } from '../../src/infrastructure/origin/school-lesson-draft.resolver'
import {
  roomOriginColumns,
  roomOriginKey,
} from '../../src/infrastructure/persistence/drizzle/room-origin'
import { actorFromGateway } from '../../src/interfaces/http/identity'
import {
  type SealedLessonDraft,
  schoolLessonDraftRequest,
  sealLessonDraft,
  startSealedStorage,
  TINY_PNG,
} from '../helpers/sealed-project'

// Multiplayer na escola (origem `school-lesson-draft`, aprovada em 23/12/2026): o serviço confere que
// o rascunho do bloco do Estúdio da aula é do próprio aluno (as chaves saem do perfil da sessão do
// crachá) ANTES de ler e compilar. Primeiro o que nunca abre; depois o rascunho que abre.

const SCHOOL = '11111111-1111-4111-a111-111111111111'
const LESSON = '88888888-8888-4888-a888-888888888888'
const BLOCK = '99999999-9999-4999-a999-999999999999'
const now = () => new Date('2026-12-23T12:00:00.000Z')

const stops: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const stop of stops.splice(0)) await stop()
})

function pupil(profileId = randomUUID(), institutionId = SCHOOL): MultiplayerActor {
  return actorFromGateway(
    new Headers({
      'x-auth-user-id': profileId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': randomUUID(),
      'x-auth-kids-institution-id': institutionId,
    }),
  )
}

function familyChild(): MultiplayerActor {
  return actorFromGateway(
    new Headers({
      'x-auth-user-id': randomUUID(),
      'x-auth-account-id': randomUUID(),
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': randomUUID(),
    }),
  )
}

function lessonGame() {
  return {
    ...familyProject('cooperative', 'game-2d'),
    id: BLOCK,
    assets: [{ id: 'heroi', name: 'heroi', kind: 'image', dataUrl: TINY_PNG, source: 'upload' }],
  }
}

function setup(
  options: {
    actor?: MultiplayerActor
    draftOf?: string
    tamper?: (draft: SealedLessonDraft) => void
    artifacts?: SavedProjectArtifacts
  } = {},
) {
  const actor = options.actor ?? pupil()
  const draft = sealLessonDraft(lessonGame(), { profileId: options.draftOf ?? actor.subjectId })
  options.tamper?.(draft)
  const storage = startSealedStorage(draft.objects)
  stops.push(() => storage.stop())
  const artifacts = options.artifacts ?? new SavedProjectArtifacts()
  const resolver = new SchoolLessonDraftResolver({
    storageBase: new URL(storage.base),
    allowLoopbackHttp: true,
    kernelHash: COMMITTED_KERNEL_HASH,
    compile: compileSavedMultiplayerProject,
    artifacts,
  })
  const request = schoolLessonDraftRequest(storage.base, draft, { lessonId: LESSON })
  return { actor, draft, storage, artifacts, resolver, request }
}

const closed = { ok: false, reason: 'OWNERSHIP_UNRESOLVED' }

describe('origem "rascunho da aula da escola": só o do próprio aluno, conferido e compilado', () => {
  test('a forma do pedido: sem chave, sem perfil nem escola no corpo, sem parte repetida', () => {
    const { request } = setup()
    expect(RoomOriginRequestSchema.safeParse(request).success).toBe(true)
    for (const extra of [
      { profileId: randomUUID() },
      { institutionId: SCHOOL },
      { audience: 'kids' },
      { receipt: {} },
    ])
      expect(RoomOriginRequestSchema.safeParse({ ...request, ...extra }).success).toBe(false)
    expect(
      RoomOriginRequestSchema.safeParse({
        ...request,
        source: { ...request.source, storageKey: 'creations/outro' },
      }).success,
    ).toBe(false)
    expect(
      RoomOriginRequestSchema.safeParse({ ...request, generationCreatedAt: '2026-12-05' }).success,
    ).toBe(false)
    const part = request.parts[0]
    if (!part) throw new Error('sem parte')
    expect(RoomOriginRequestSchema.safeParse({ ...request, parts: [part, part] }).success).toBe(
      false,
    )
  })

  test('fora da sessão do crachá o rascunho da aula não abre sala nenhuma, antes da rede', async () => {
    for (const actor of [familyChild(), { ...pupil(), school: undefined }]) {
      const s = setup({ actor })
      expect(await s.resolver.resolve({ actor, origin: s.request, now: now() })).toEqual({
        ok: false,
        reason: 'HOSTING_UNAVAILABLE',
      })
      expect(s.storage.reads).toEqual([])
    }
  })

  test('o rascunho de outro aluno não abre, nem com os endereços assinados, antes da rede', async () => {
    const s = setup({ draftOf: randomUUID() })
    expect(await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })).toEqual(
      closed,
    )
    expect(s.storage.reads).toEqual([])
  })

  test('outro bloco, outra revisão, outra geração ou endereço fora: recusado antes da rede', async () => {
    const s = setup()
    const cases = [
      { ...s.request, blockId: randomUUID() },
      { ...s.request, revision: s.request.revision + 1 },
      { ...s.request, generationCreatedAt: '2026-12-06T12:00:00.123456Z' },
      { ...s.request, source: { url: 'http://169.254.169.254/latest/meta-data' } },
      {
        ...s.request,
        parts: s.request.parts.map((part) => ({ ...part, rev: part.rev + 1 })),
      },
      {
        ...s.request,
        parts: s.request.parts.map((part) => ({ ...part, url: s.request.source.url })),
      },
    ]
    for (const origin of cases)
      expect(await s.resolver.resolve({ actor: s.actor, origin, now: now() })).toEqual(closed)
    expect(s.storage.reads).toEqual([])
  })

  test('bytes trocados, parte faltando ou a mais: nenhuma regra fica', async () => {
    const swapped = setup({
      tamper: (draft) => {
        const part = draft.parts[0]
        if (part) draft.objects.set(part.storageKey, new Uint8Array([1, 2, 3]))
      },
    })
    expect(
      await swapped.resolver.resolve({ actor: swapped.actor, origin: swapped.request, now: now() }),
    ).toEqual(closed)
    const s = setup()
    // Sem a parte que o manifesto declara.
    expect(
      await s.resolver.resolve({ actor: s.actor, origin: { ...s.request, parts: [] }, now: now() }),
    ).toEqual(closed)
    // Os bytes comprimidos declarados não batem.
    expect(
      await s.resolver.resolve({
        actor: s.actor,
        origin: {
          ...s.request,
          parts: s.request.parts.map((part) => ({ ...part, bytes: part.bytes + 1 })),
        },
        now: now(),
      }),
    ).toEqual(closed)
    expect(s.artifacts.size).toBe(0)
    expect(swapped.artifacts.size).toBe(0)
  })

  test('o próprio rascunho vira a origem da escola, com o SHA-256 do manifesto e as regras', async () => {
    const s = setup()
    const result = await s.resolver.resolve({ actor: s.actor, origin: s.request, now: now() })
    if (!result.ok) throw new Error(`recusado: ${result.reason}`)
    expect(result.room.origin).toEqual({
      kind: 'school-lesson-draft',
      institutionId: SCHOOL,
      lessonId: LESSON,
      blockId: BLOCK,
      revision: s.draft.revision,
      sourceHash: s.draft.manifestJsonSha256,
      profileId: s.actor.subjectId,
    })
    expect(result.room.manifest.kernelHash).toBe(COMMITTED_KERNEL_HASH)
    expect(s.storage.reads.sort()).toEqual(
      [s.draft.manifestKey, ...s.draft.parts.map((part) => part.storageKey)].sort(),
    )
    result.room.hold?.commit(now())
    const artifact = s.artifacts.artifact(result.room.origin)
    expect(artifact?.project.id).toBe(BLOCK)
    expect(
      (
        await s.artifacts.rules({
          origin: result.room.origin,
          rulesHash: result.room.manifest.rulesHash,
        })
      ).ok,
    ).toBe(true)
    // As colunas gravam a aula e o bloco; a chave da origem tem a escola e o perfil.
    expect(roomOriginColumns(result.room.origin, null)).toMatchObject({
      originKind: 'school-lesson-draft',
      projectId: null,
      publicationId: null,
      schoolLessonId: LESSON,
      schoolBlockId: BLOCK,
      revision: String(s.draft.revision),
      sourceHash: s.draft.manifestJsonSha256,
    })
    expect(JSON.parse(roomOriginKey(result.room.origin))).toEqual([
      'school-lesson-draft',
      SCHOOL,
      s.actor.subjectId,
      LESSON,
      BLOCK,
      s.draft.revision,
      s.draft.manifestJsonSha256,
    ])
  })

  test('o roteador manda o rascunho só à fonte dele; sem a fonte, fecha', async () => {
    const s = setup()
    expect(
      await new RoomOriginRouter({}).resolve({ actor: s.actor, origin: s.request, now: now() }),
    ).toEqual(closed)
    const routed = await new RoomOriginRouter({ schoolLessonDraft: s.resolver }).resolve({
      actor: s.actor,
      origin: s.request,
      now: now(),
    })
    expect(routed.ok).toBe(true)
    if (routed.ok) routed.room.hold?.release()
  })
})
