import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { SchoolWallSourceKey } from '@sistemazero/core/institutions'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import { SchoolWallRuntimeService } from '../../src/application/school-access/school-wall-runtime.service'
import { SchoolWallSourceChangedError } from '../../src/application/school-access/school-wall-source.service'
import type { SchoolWallSourceRecord } from '../../src/domain/ports/school-wall-source.port'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { authoringFixture } from '../fakes/studio-authoring-policy'

/**
 * D2 (Sistema Zero Escola): o ambiente Python do jogo do mural, só a partir da fonte de agora (a
 * mesma revisão e impressão do envio), só para executar, com quem joga no ator.
 */
const FP = `v2:${'a'.repeat(64)}`
const profileId = randomUUID(),
  lessonId = randomUUID(),
  blockId = randomUUID(),
  postId = randomUUID()

async function failure(work: PromiseLike<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

async function setup(kind: 'classic' | 'pro' = 'classic') {
  const fixture = await authoringFixture('python', kind)
  const project = { ...fixture.project, id: blockId }
  const policy = await createStudioRuntimePolicy(
    fixture.configuration,
    createStudioRuntimeHosts(fixture.configuration.catalog, [
      { runtime: project.runtime, origin: 'https://runtime.example.test' },
    ]),
  )
  const record: SchoolWallSourceRecord = {
    revision: 3,
    contentFingerprint: FP,
    formatVersion: 3,
    kind,
    bytes: 512,
    storageRef: 'subject-lesson-creations/v1/learner_profile/x',
    parts: [],
    generationCreatedAt: '2026-12-05T12:00:00.123456Z',
    title: 'O farol que pisca',
  }
  const asked: SchoolWallSourceKey[][] = []
  let current: SchoolWallSourceRecord | null = record
  const service = new SchoolWallRuntimeService(
    {
      read: async (keys) => {
        asked.push([...keys])
        return keys.map(() => current)
      },
    },
    policy,
    () => 1_000_000,
  )
  const subject = studioRuntimeSubject(project)
  const body = (patch: Record<string, unknown> = {}) => ({
    viewer: {
      kind: 'school_student',
      profileId: randomUUID(),
      institutionId: randomUUID(),
      sessionId: randomUUID(),
    },
    source: { profileId, lessonId, blockId },
    request: {
      operation: 'execute',
      subject,
      revision: 'e'.repeat(64),
      context: { kind: 'school-wall', postId, revision: 3, contentFingerprint: FP },
    },
    ...patch,
  })
  return {
    service,
    subject,
    body,
    asked,
    change: (next: SchoolWallSourceRecord | null) => {
      current = next
    },
    record,
  }
}

describe('D2: o ambiente Python do jogo do mural no Members', () => {
  test('o Python clássico e o do Pro: só executar e pausar, preso ao envio, com o crachá no ator', async () => {
    for (const kind of ['classic', 'pro'] as const) {
      const f = await setup(kind)
      const input = f.body()
      const decision = await f.service.execute(input)
      expect(f.asked).toEqual([[{ profileId, lessonId, blockId }]])
      expect(decision.context).toEqual(input.request.context)
      expect(decision.operation).toBe('execute')
      expect(decision.projectId).toBe(blockId)
      expect(decision.revision).toBe('e'.repeat(64))
      expect(decision.subjectSha256).toBe(await sha256Hex(canonicalJson(f.subject)))
      expect(decision.blockIds).toEqual([])
      expect(decision.capabilities.every((c) => c === 'execute' || c === 'pause')).toBe(true)
      expect(decision.capabilities.includes('execute')).toBe(true)
      expect(decision.expiresAt - decision.issuedAt).toBe(30_000)
      expect(decision.frame.url.startsWith('https://runtime.example.test/')).toBe(true)
      // O escopo do crachá vem do pedido do BFF; a vista do tablet é trocada só no BFF.
      expect(decision.actor).toEqual({
        userId: input.viewer.profileId,
        accountId: null,
        school: {
          purpose: 'school_learning_scope_v1',
          profileId: input.viewer.profileId,
          institutionId: input.viewer.institutionId,
          sessionId: input.viewer.sessionId,
        },
      })
    }
  })

  test('a equipe no app Escola joga com a própria conta', async () => {
    const f = await setup()
    const userId = randomUUID()
    const decision = await f.service.execute(f.body({ viewer: { kind: 'school_staff', userId } }))
    expect(decision.actor).toEqual({ userId, accountId: userId })
  })

  test('o jogo editado, apagado ou de outra versão não ganha ambiente (409)', async () => {
    const f = await setup()
    for (const next of [
      { ...f.record, revision: 4 },
      { ...f.record, contentFingerprint: `v2:${'b'.repeat(64)}` },
      null,
    ]) {
      f.change(next)
      expect(await failure(f.service.execute(f.body()))).toBeInstanceOf(
        SchoolWallSourceChangedError,
      )
    }
  })

  test('o pedido torto, o JavaScript, outro projeto ou sem a política são recusados antes de ler', async () => {
    const f = await setup()
    const base = f.body()
    for (const forged of [
      { ...base, request: { ...base.request, operation: 'analyze' } },
      {
        ...base,
        request: { ...base.request, context: { ...base.request.context, kind: 'public' } },
      },
      { ...base, viewer: { kind: 'school_student', profileId } },
      { ...base, viewer: { kind: 'parent', userId: randomUUID() } },
      { ...base, source: { profileId, lessonId } },
      { ...base, extra: true },
      { ...base, request: { ...base.request, subject: { ...f.subject, id: randomUUID() } } },
    ])
      expect(await failure(f.service.execute(forged))).not.toBeNull()
    // O JavaScript (Clássico e Pro) roda no navegador ou no compilador do Pro: nunca pede ambiente.
    for (const kind of ['classic', 'pro'] as const) {
      const js = await authoringFixture('javascript', kind)
      const subject = studioRuntimeSubject({ ...js.project, id: blockId })
      expect(
        (
          (await failure(
            f.service.execute({ ...base, request: { ...base.request, subject } }),
          )) as { code?: string } | null
        )?.code,
      ).toBe('ACCESS_DENIED')
    }
    const noPolicy = new SchoolWallRuntimeService({ read: async () => [f.record] }, undefined)
    expect(((await failure(noPolicy.execute(f.body()))) as { code?: string } | null)?.code).toBe(
      'ACCESS_DENIED',
    )
    expect(f.asked).toEqual([])
  })
  test('o jogo com a extensão em construção (o Multiplayer escondido) não ganha ambiente', async () => {
    const f = await setup()
    const base = f.body()
    const subject = {
      ...f.subject,
      installedExtensions: [{ id: 'multiplayer', version: '1.0.0' }],
    }
    const refused = (await failure(
      f.service.execute({ ...base, request: { ...base.request, subject } }),
    )) as { code?: string; message?: string } | null
    expect(refused?.code).toBe('SCHOOL_WALL_UNRELEASED_EXTENSION')
    expect(refused?.message).toBe(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
    expect(f.asked).toEqual([])
  })
})
