/**
 * Revisão do C2b: the badge's Pinta delivery requires the content fingerprint of the confirmed C1
 * object. Without it, prepare refuses before the admission and the copy reservation (so the BFF
 * never copies), and commit refuses before the canonical writer.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { SchoolLessonDeliveryService } from '../../src/application/school-access/school-lesson-delivery.service'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'

const FINGERPRINT = `v1:${'a'.repeat(64)}`

function fixture(fingerprints: Array<string | undefined>) {
  const profileId = randomUUID(),
    institutionId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID(),
    blockRevision = 'a'.repeat(32),
    generation = '2026-12-05T12:00:00.123456Z',
    calls: string[] = []
  const identity = {
    kind: 'learner_profile' as const,
    profileId,
    creatorAccountSnapshotId: null,
    provenance: { kind: 'institution' as const, institutionId, registrationId: randomUUID() },
  }
  const storageRef = canonicalLessonCreationObjectKey(
    identity,
    generation,
    creationStorageKey(profileId, 'lesson-pinta', blockId, 1, 'kids'),
  )
  let downloads = 0
  const service = new SchoolLessonDeliveryService({
    execution: {
      authorizeLesson: async () => {
        calls.push('authorize')
        return {
          privileged: false,
          context: { kind: 'learner_profile' },
          lesson: {
            blocks: [{ id: blockId, contentRevision: blockRevision, content: { kind: 'pinta' } }],
          },
          assertCurrent: () => {},
        } as never
      },
      submit: async () => {
        calls.push('submit')
        return { submittedAt: '2026-12-05T13:00:00.000Z' }
      },
    },
    admission: {
      prepare: async () => {
        calls.push('admit')
        return { profileId, generationCreatedAt: generation, creationSource: 'canonical' as const }
      },
    },
    drafts: {
      download: async () => {
        calls.push('download')
        const contentFingerprint = fingerprints[Math.min(downloads++, fingerprints.length - 1)]
        return {
          item: {
            tool: 'lesson-pinta',
            itemId: blockId,
            name: 'Meu desenho',
            kind: 'pixel-sprite',
            itemUpdatedAt: new Date('2026-12-05T12:30:00Z'),
            revision: 1,
            formatVersion: 8,
            bytes: 64,
            thumb: null,
            syncedAt: new Date('2026-12-05T12:30:00Z'),
            ...(contentFingerprint ? { contentFingerprint } : {}),
          },
          storageRef,
          parts: [],
          source: { identity, generationCreatedAt: generation },
        }
      },
    },
    sections: {
      assertBlock: async () => ({ facts: { publication: {} } }) as never,
      assertSubmissionBlock: () => {},
    },
    submissions: { find: async () => null },
    copies: {
      reserve: async () => {
        calls.push('reserve')
        return 'reserved' as const
      },
      assertActive: async () => {
        calls.push('active')
      },
    },
    source: {
      load: async () => {
        calls.push('load')
        return {
          document: null as never,
          fingerprint: FINGERPRINT,
          sha256: 'd'.repeat(64),
          bytes: 64,
        }
      },
    },
    schoolRequest: () => ({}) as never,
  })
  const target = {
    actor: {
      kind: 'school_student' as const,
      school: {
        purpose: 'school_learning_scope_v1' as const,
        profileId,
        sessionId: randomUUID(),
        institutionId,
      },
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    },
    lessonId,
    blockId,
  }
  const command = { requestId: randomUUID(), revision: blockRevision, sourceRevision: 1 }
  return { service, target, command, calls }
}

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe('entrega do Pinta do crachá: a impressão do objeto do C1 (revisão do C2b)', () => {
  test('sem a impressão no objeto confirmado, preparar recusa antes da admissão e da reserva da cópia', async () => {
    const { service, target, command, calls } = fixture([undefined])
    const error = await failure(service.preparePinta(target, command))
    expect((error as { code?: string } | null)?.code ?? null).toBe('VALIDATION_ERROR')
    expect(calls).toEqual(['authorize', 'download'])
  })

  test('com a impressão, preparar admite e reserva a cópia', async () => {
    const { service, target, command, calls } = fixture([FINGERPRINT])
    const plan = await service.preparePinta(target, command)
    expect(plan.completed).toBe(false)
    expect(calls).toEqual(['authorize', 'download', 'admit', 'reserve'])
  })

  test('sem a impressão no objeto relido depois da cópia, confirmar recusa antes do gravador', async () => {
    // Downloads: preparar, o preparar de dentro do confirmar, a releitura depois da cópia e o resto.
    const { service, target, command, calls } = fixture([
      FINGERPRINT,
      FINGERPRINT,
      undefined,
      FINGERPRINT,
    ])
    const plan = await service.preparePinta(target, command)
    if (plan.completed) throw new Error('Plano de cópia esperado.')
    calls.length = 0
    const error = await failure(
      service.commitPinta(target, command, null, { copyGeneration: plan.copyGeneration }),
    )
    expect(error).toBeInstanceOf(LearningConflictError)
    expect(calls.includes('submit')).toBe(false)
  })
})
