import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import type { CreationSourceMode } from '../../src/domain/ports/creation-source-mode.port'

/**
 * Galeria da aula em casa (decisão de 09/12/2026): a leitura da aula diz `creationSource:
 * 'canonical_subject'` só ao perfil de origem da escola (conta criadora nula) na sessão de casa e
 * só com a fonte global em `canonical`, pelo mesmo leitor que abre a galeria de sempre dele
 * (`LearnerGalleryDeliveryService`, lote V8). Com o campo, o player de casa troca a galeria da aula
 * do D3 pela galeria de sempre. Em `legacy` e `frozen` (a produção por semanas), sem a porta ou com
 * a leitura falhando, a resposta é a de antes. O crachá (o tablet) nunca recebe o campo, e o
 * `lessonDraftSource: 'canonical'` do C3b não muda em modo nenhum.
 */
const course = { id: randomUUID(), slug: 'jornada', audience: 'kids' } as Course
const profileId = randomUUID(),
  accountId = randomUUID(),
  institutionId = randomUUID()

type View = { lessonDraftSource?: string; creationSource?: string; tabletLessonDrafts?: string }

function compose(input: {
  creator: string | null
  mode?: CreationSourceMode | 'fails'
  reader?: false
  admitted?: boolean
}) {
  const reads: string[] = []
  const scope = (id: string) => ({
    context: {
      kind: 'learner_profile',
      scope: { identity: { profileId, creatorAccountSnapshotId: input.creator } },
    },
    course,
    lesson: {
      id,
      courseId: course.id,
      isPublished: true,
      blocks: [],
    } as unknown as LessonWithContent,
    commerceAccessSource: null,
    privileged: false,
    assertCurrent: () => Date.now(),
  })
  const service = new LearningExecutionService({
    schoolOriginAdmission: { admitted: async () => input.admitted ?? true },
    ...(input.reader === false
      ? {}
      : {
          creationSource: {
            mode: async () => {
              reads.push('mode')
              if (input.mode === 'fails') throw new Error('banco fora do ar')
              return input.mode ?? 'legacy'
            },
          },
        }),
    authorization: { lesson: async (_actor: unknown, _storage: unknown, id: string) => scope(id) },
    schoolAuthorization: { lesson: async (_request: unknown, id: string) => scope(id) },
    // O tablet abre a aula pela atividade da professora (a trava de sequência não entra aqui).
    schoolAssignments: { assigned: async () => true },
    progress: { read: async () => ({ completedLessonIds: [], modules: [] }) },
    view: { read: async (_context: unknown, item: LessonWithContent) => ({ id: item.id }) },
    content: { getStructure: async () => null },
    clock: () => new Date(),
  } as unknown as ConstructorParameters<typeof LearningExecutionService>[0])
  const home = {
    actor: { userId: profileId, accountId, privileged: false },
    storage: { resolve: async () => ({}) as never },
  }
  const badge = {
    actor: {
      kind: 'school_student' as const,
      userId: profileId,
      accountId: null,
      privileged: false as const,
      school: {
        purpose: 'school_learning_scope_v1' as const,
        profileId,
        sessionId: randomUUID(),
        institutionId,
      },
    },
    storage: { resolve: async () => ({}) as never },
    source: { resolve: async () => ({}) as never },
  }
  return {
    reads,
    home: () => service.open(home as never, course.slug, randomUUID()) as Promise<View>,
    badge: () => service.open(badge as never, course.slug, randomUUID()) as Promise<View>,
  }
}

describe('galeria da aula em casa: a fonte das criações do perfil de origem da escola', () => {
  test('canonical, em casa: `canonical_subject` junto com o `canonical` do C3b', async () => {
    const school = compose({ creator: null, mode: 'canonical' })
    const view = await school.home()
    expect(view.lessonDraftSource).toBe('canonical')
    expect(view.creationSource).toBe('canonical_subject')
    expect(school.reads).toEqual(['mode'])
  })

  test('legacy e frozen, em casa: sem o campo (a galeria da aula do D3, a resposta de antes)', async () => {
    for (const mode of ['legacy', 'frozen'] as const) {
      const view = await compose({ creator: null, mode }).home()
      expect(view.lessonDraftSource).toBe('canonical')
      expect('creationSource' in view).toBe(false)
    }
  })

  test('sem a porta ou com a leitura falhando: sem o campo (o mais restritivo)', async () => {
    for (const input of [{ mode: 'fails' as const }, { reader: false as const }]) {
      const view = await compose({ creator: null, ...input }).home()
      expect(view.lessonDraftSource).toBe('canonical')
      expect('creationSource' in view).toBe(false)
    }
  })

  test('o perfil ainda em preparo diz a fonte; o player segue com o texto do preparo', async () => {
    const view = await compose({ creator: null, mode: 'canonical', admitted: false }).home()
    expect(view.lessonDraftSource).toBe('school_origin_preparing')
    expect(view.creationSource).toBe('canonical_subject')
  })

  test('o perfil criado pela família nunca recebe o campo (o `lessonDraftSource` já diz a fonte)', async () => {
    for (const mode of ['legacy', 'frozen', 'canonical'] as const) {
      const family = compose({ creator: accountId, mode })
      const view = await family.home()
      expect('creationSource' in view).toBe(false)
      // Este leitor não é lido para ele em casa (a porta da V5 é outra).
      expect(family.reads).toEqual([])
    }
  })

  test('o crachá (o tablet) nunca recebe o campo, nem com a fonte em canonical', async () => {
    for (const mode of ['legacy', 'frozen', 'canonical'] as const) {
      const view = await compose({ creator: null, mode }).badge()
      expect('creationSource' in view).toBe(false)
      expect('lessonDraftSource' in view).toBe(false)
      expect(view.tabletLessonDrafts).toBe('available')
    }
  })
})
