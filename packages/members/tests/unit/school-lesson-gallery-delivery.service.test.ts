/**
 * Revisão do D3: the lesson gallery of the school (the badge and, at home, the profile taken from
 * the school). The experiment gallery is refused before the admission and the copy reservation;
 * the confirmed objects of the chosen works are read in parallel (at most 4 at a time) so 12 works
 * stay inside the gateway budget; and the snapshot records the fingerprint of each work, which the
 * SQL compares with the canonical row (`tests/db/school-lesson-c2b.test.ts`). Fakes are labelled.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import {
  type CanonicalGalleryDeliveryPrincipal,
  CanonicalGalleryLessonDelivery,
  SCHOOL_GALLERY_DOWNLOADS_AT_ONCE,
} from '../../src/application/school-access/school-lesson-gallery-delivery.service'

const FINGERPRINT = (index: number) => `v1:${index.toString(16).padStart(64, '0')}`

function fixture(options: { works: number; purpose?: 'experiment'; delayMs?: number }) {
  const profileId = randomUUID(),
    lessonId = randomUUID(),
    galleryId = randomUUID(),
    blockRevision = 'a'.repeat(32),
    generation = '2026-12-05T12:00:00.123456Z',
    calls: string[] = []
  const editors: string[] = Array.from({ length: options.works }, () => randomUUID())
  const identity = {
    kind: 'learner_profile' as const,
    profileId,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution' as const,
      institutionId: randomUUID(),
      registrationId: randomUUID(),
    },
  }
  let inFlight = 0,
    peak = 0
  const delivery = new CanonicalGalleryLessonDelivery({
    execution: {
      authorizeLesson: async () => {
        calls.push('authorize')
        return {
          privileged: false,
          context: { kind: 'learner_profile' },
          lesson: {
            blocks: [
              ...editors.map((id) => ({
                id,
                kind: 'pinta',
                contentRevision: 'b'.repeat(32),
                content: { kind: 'pinta', initialAsset: null },
              })),
              {
                id: galleryId,
                kind: 'pinta',
                contentRevision: blockRevision,
                content: {
                  kind: 'pinta',
                  initialAsset: null,
                  gallery: { minItems: 1, maxItems: 12 },
                  ...(options.purpose ? { purpose: options.purpose } : {}),
                },
              },
            ],
          },
          assertCurrent: () => {},
        } as never
      },
      submit: async () => {
        calls.push('submit')
        return { submittedAt: '2026-12-05T13:00:00.000Z' }
      },
    },
    sections: {
      assertBlock: async () => {
        calls.push('inspect')
        return { facts: { publication: {} } } as never
      },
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
  })
  const principal: CanonicalGalleryDeliveryPrincipal = {
    profileId,
    request: () => ({}) as never,
    // Fake da leitura canônica: cada objeto confirmado demora `delayMs` (a autorização inteira dele).
    async download(_tool, _lesson, blockId) {
      calls.push('download')
      inFlight++
      peak = Math.max(peak, inFlight)
      await Bun.sleep(options.delayMs ?? 0)
      inFlight--
      const index = editors.indexOf(blockId)
      return {
        item: {
          tool: 'lesson-pinta',
          itemId: blockId,
          name: `Desenho ${index + 1}`,
          kind: 'pixel-sprite',
          itemUpdatedAt: new Date('2026-12-05T12:30:00Z'),
          revision: index + 1,
          formatVersion: 8,
          bytes: 64,
          thumb: null,
          syncedAt: new Date('2026-12-05T12:30:00Z'),
          contentFingerprint: FINGERPRINT(index),
        },
        storageRef: canonicalLessonCreationObjectKey(
          identity,
          generation,
          creationStorageKey(profileId, 'lesson-pinta', blockId, index + 1, 'kids'),
        ),
        parts: [],
        source: { identity, generationCreatedAt: generation },
      }
    },
    admit: async () => {
      calls.push('admit')
    },
  }
  const command = {
    requestId: randomUUID(),
    revision: blockRevision,
    items: editors.map((itemId, index) => ({ itemId, revision: index + 1 })),
  }
  return {
    delivery,
    principal,
    target: { lessonId, blockId: galleryId },
    command,
    calls,
    editors,
    peak: () => peak,
  }
}

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe('a galeria da aula da escola (revisão do D3)', () => {
  test('a galeria de experimento recusa antes da admissão, da leitura dos trabalhos e da reserva da cópia', async () => {
    const f = fixture({ works: 1, purpose: 'experiment' })
    const error = await failure(f.delivery.prepareGallery(f.principal, f.target, f.command))
    expect((error as { code?: string } | null)?.code ?? null).toBe('VALIDATION_ERROR')
    expect(f.calls).toEqual(['authorize'])
  })

  test('12 trabalhos: leitura em paralelo de no máximo 4, na ordem da escolha, dentro do prazo da borda', async () => {
    const delayMs = 200
    const f = fixture({ works: 12, delayMs })
    const started = performance.now()
    const plan = await f.delivery.prepareGallery(f.principal, f.target, f.command)
    const elapsed = performance.now() - started
    if (plan.completed) throw new Error('Plano de cópia esperado.')
    expect(SCHOOL_GALLERY_DOWNLOADS_AT_ONCE).toBe(4)
    expect(f.peak()).toBe(4)
    // Uma por vez seriam 12 x 200 ms = 2,4 s; de 4 em 4, três rodadas (cerca de 600 ms). Com a
    // leitura real (cerca de 1 s por autorização), 12 trabalhos ficam perto de 3 s, longe dos 15 s.
    expect(elapsed < 12 * delayMs * 0.5).toBe(true)
    expect(plan.works.map((work) => work.itemId)).toEqual(f.editors)
    expect(plan.snapshot.items.map((item) => item.itemId)).toEqual(f.editors)
    expect(f.calls.filter((call) => call === 'download').length).toBe(12)
    expect(f.calls.slice(-2)).toEqual(['admit', 'reserve'])
  })

  test('a cópia guarda a impressão de cada trabalho conferida pelo BFF (o SQL compara com a linha)', async () => {
    const f = fixture({ works: 2 })
    const plan = await f.delivery.prepareGallery(f.principal, f.target, f.command)
    if (plan.completed) throw new Error('Plano de cópia esperado.')
    expect(plan.snapshot.items.map((item) => item.contentFingerprint)).toEqual([
      FINGERPRINT(0),
      FINGERPRINT(1),
    ])
    expect(plan.works.map((work) => work.contentFingerprint)).toEqual([
      FINGERPRINT(0),
      FINGERPRINT(1),
    ])
  })

  test('uma leitura que falha para as outras e nada é admitido nem reservado', async () => {
    const f = fixture({ works: 6, delayMs: 20 })
    const broken = f.editors[2]
    const download = f.principal.download.bind(f.principal)
    f.principal.download = async (tool, lesson, blockId) => {
      if (blockId === broken) throw new Error('Leitura indisponível.')
      return download(tool, lesson, blockId)
    }
    expect(
      await failure(f.delivery.prepareGallery(f.principal, f.target, f.command)),
    ).toBeInstanceOf(Error)
    expect(f.calls.includes('admit') || f.calls.includes('reserve')).toBe(false)
  })
})
