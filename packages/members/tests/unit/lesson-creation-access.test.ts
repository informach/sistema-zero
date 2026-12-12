/** Fontes de protocolo sintéticas; gate de seção e contextos nominais reais. Não prova Auth/PG. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, playbackLessonStructure } from '@sistemazero/core/learning'
import { CurrentLearningActorUnavailableError } from '@sistemazero/core/learning-identity/current-actor'
import { LessonCreationAccessService } from '../../src/application/creations/lesson-creation-access.service'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import { isSchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { SectionLockedError } from '../../src/domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningSectionFacts } from '../../src/domain/ports/learning-section-facts-reader.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { requiredFixtureItem } from '../support/required-fixture-item'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'

const base = Date.parse('2027-04-01T12:00:00.000Z')
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
const unexpected = async (): Promise<never> => {
  throw new Error('Porta fora do escopo desta operação.')
}

function fixture(
  school?: ReturnType<typeof schoolExecutionRequestFixture>,
  kind: 'learner_profile' | 'owned_learner_profile' = 'learner_profile',
) {
  let now = base,
    writes = 0,
    lessons = 0,
    resolutions = 0,
    schoolSeat = true
  const clock = school?.options.clock ?? (() => new Date(now)),
    source = freeToolActorFixture({ clock, kind }),
    course: Course = {
      id: randomUUID(),
      version: 1,
      slug: 'curso-rascunhos',
      title: 'Curso de projetos',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      status: 'published',
      audience: 'kids',
      level: 'iniciante',
      track: '2d',
      sequentialLock: true,
      videoBeforeActivity: false,
      workloadHours: 1,
      modality: 'recorded',
      origin: 'shared_journey',
      learner: 'child',
      metadata: null,
      createdAt: clock(),
      updatedAt: clock(),
    },
    lessonId = randomUUID(),
    ids: [string, string, string, string] = [
      randomUUID(),
      randomUUID(),
      randomUUID(),
      randomUUID(),
    ],
    lesson: LessonWithContent = {
      id: lessonId,
      courseId: course.id,
      moduleId: randomUUID(),
      slug: 'aula',
      title: 'Crie',
      sortOrder: 0,
      estimatedMinutes: 5,
      isPublished: true,
      attachments: [],
      blocks: [
        {
          id: ids[0],
          lessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: 'studio-rev',
          content: { kind: 'studio', initialProject: null },
        },
        {
          id: ids[1],
          lessonId,
          kind: 'pinta',
          sortOrder: 1,
          contentRevision: 'pinta-rev',
          content: { kind: 'pinta', initialAsset: null },
        },
        {
          id: ids[2],
          lessonId,
          kind: 'molda',
          sortOrder: 2,
          contentRevision: 'molda-rev',
          content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'modelo' },
        },
        {
          id: ids[3],
          lessonId,
          kind: 'pensa',
          sortOrder: 3,
          contentRevision: 'pensa-rev',
          content: { kind: 'pensa', initialBoard: null },
        },
      ],
    },
    sections = ids.map((id, index) => ({
      ...defaultLessonSection(randomUUID(), `Parte ${index}`, [id]),
      intent: 'delivery' as const,
      completion: { version: 1 as const, blockIds: [id] },
    })),
    facts: LearningSectionFacts = {
      publication: {
        courseId: course.id,
        modality: 'recorded',
        structureRevision: randomUUID(),
        blocks: lesson.blocks.map((block) => ({
          id: block.id,
          revision: block.contentRevision ?? '',
          kind: block.kind,
          sortOrder: block.sortOrder,
        })),
      },
      structure: playbackLessonStructure(lesson, { revision: randomUUID(), sections }),
      lessonCompleted: false,
      lessonState: { completedAt: null, positionSeconds: null },
      records: [],
      learning: { sectionId: null, blocks: [] },
      quizzes: new Map(),
      submissions: new Map(),
      certificateIssued: false,
      drafts: new Map(),
      freeOrder: true,
    },
    sectionService = new LearnerSectionProgressionService({
      facts: { read: async () => facts },
      sections: {
        read: async () => [],
        save: async () => {
          writes++
          return null
        },
      },
      actions: { find: unexpected, save: unexpected },
      appearance: { avatar: unexpected, room: unexpected },
      preferences: {
        getPreferences: unexpected,
        getPalette: unexpected,
        setPalette: unexpected,
        setCreatorToolPreference: unexpected,
        setPlatformPreference: unexpected,
      },
      clock,
    }),
    service = new LessonCreationAccessService({
      school: school?.options.authority,
      actors: {
        resolve: async () => {
          if (school) throw new Error('A sessão escolar não pode consultar uma conta adulta.')
          resolutions++
          return source
        },
      },
      courses: { findBlockLessonId: async (id) => (ids.includes(id) ? lesson.id : null) },
      lessons: {
        authorizeLesson: async (request) => {
          lessons++
          if (isSchoolLearningExecutionRequest(request)) {
            return new SchoolLessonAuthorization({
              seats: {
                covers: async () =>
                  schoolSeat ? { grantIds: [randomUUID()], validUntil: null } : null,
              },
              courses: {
                findLessonWithContent: async () => lesson,
                findCourseById: async () => course,
              },
              clock,
            }).lesson(request, lesson.id)
          }
          const own = await new LearningOwnIdentityService({
            regular: { read: unexpected },
            clock,
          }).resolve(request)
          const context = own.context
          return {
            context,
            lesson,
            course,
            privileged: false,
            commerceAccessSource: null,
            assertCurrent: () => {
              const at = source.assertCurrent()
              own.assertCurrent()
              return at
            },
          }
        },
      },
      sections: sectionService,
      clock,
    })
  const request = (operation = 'reserve', tool = 'lesson-pinta', blockId = ids[1]) => ({
    purpose: 'lesson_creation_access_v1',
    actor: school
      ? {
          kind: 'school_student',
          school: {
            purpose: 'school_learning_scope_v1',
            profileId: school.profileId,
            institutionId: school.options.headers['x-auth-kids-institution-id'],
            sessionId: school.options.headers['x-auth-kids-session-id'],
          },
          sessionExpiresAt: new Date(school.base + 60000).toISOString(),
        }
      : source.actor,
    selection: { operation, tool, blockId, lessonId: lesson.id },
  })
  return {
    service,
    sectionService,
    clock,
    source,
    course,
    lesson,
    ids,
    facts,
    request,
    time: (at: number) => {
      now = at
    },
    setSchoolSeat: (value: boolean) => {
      schoolSeat = value
    },
    calls: () => ({ writes, lessons, resolutions }),
  }
}

test.each([
  'learner_profile',
  'owned_learner_profile',
] as const)('quatro ferramentas conservam P/A/B/C/geração e capacidade exclusiva, sem licença FREE ou escrita: %s', async (kind) => {
  const f = fixture(undefined, kind)
  for (const [index, tool] of [
    'lesson-studio',
    'lesson-pinta',
    'lesson-molda',
    'lesson-pensa',
  ].entries()) {
    const result = await f.service.authorize(
      f.request('reserve', tool, requiredFixtureItem(f.ids, index)),
    )
    expect(result.identity).toEqual(f.source.identity)
    expect(result.financialOrigin).toEqual(f.source.financialOrigin)
    expect(result.generationCreatedAt).toBe(f.source.generationCreatedAt)
    expect(result.sourceFrameSha256).toBe(f.source.frameHash)
    expect(result.curriculum?.blockId).toBe(requiredFixtureItem(f.ids, index))
    expect(result.creationContext('reserve').identity).toEqual(f.source.identity)
    expect(() => result.creationContext('remove_own')).toThrow(AccessDeniedError)
    expect(JSON.stringify(result)).toBe('{}')
  }
  expect(f.calls()).toEqual({ writes: 0, lessons: 4, resolutions: 4 })
})

test('recuperação própria não exige aula publicada/existente e não vira reserva; Pinta confirm mantém gate curricular', async () => {
  const f = fixture()
  for (const operation of ['read_own', 'export_own', 'remove_own', 'inspect_accepted']) {
    const result = await f.service.authorize(f.request(operation, 'lesson-pinta', randomUUID()))
    expect(result.curriculum).toBeNull()
    expect(() => result.creationContext('reserve')).toThrow(AccessDeniedError)
  }
  await f.service.authorize(f.request('confirm_accepted', 'lesson-molda', randomUUID()))
  expect(f.calls().lessons).toBe(0)
  await f.service.authorize(f.request('confirm_accepted'))
  expect(f.calls().lessons).toBe(1)
})

test('tool e bloco divergentes, galeria, em breve e contexto de outra Study são recusados', async () => {
  const f = fixture()
  expect(await failure(f.service.authorize(f.request('reserve', 'lesson-molda')))).toBeInstanceOf(
    LessonNotFoundError,
  )
  const pinta = f.lesson.blocks[1]
  if (pinta?.content.kind !== 'pinta') throw new Error('Fixture Pinta inválida.')
  pinta.content.gallery = { minItems: 1, maxItems: 3 }
  expect(await failure(f.service.authorize(f.request()))).toBeInstanceOf(LessonNotFoundError)
  delete pinta.content.gallery
  f.lesson.blocks.push({
    id: randomUUID(),
    lessonId: f.lesson.id,
    sortOrder: 9,
    kind: 'coming_soon',
    content: { kind: 'coming_soon' },
  })
  expect(await failure(f.service.authorize(f.request()))).toBeInstanceOf(LessonNotFoundError)
  expect(
    await failure(
      f.service.authorize({
        ...f.request(),
        actor: freeToolActorFixture({ clock: f.clock }).actor,
      }),
    ),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
  expect(f.calls().writes).toBe(0)
})

test('parte trancada mantém gate real e elegibilidade somente leitura não grava conclusão', async () => {
  const f = fixture(),
    storage = f.service.authorize(f.request('read_own')),
    context = (await storage).creationContext('read_own').storage
  f.lesson.blocks[0] = {
    ...requiredFixtureItem(f.lesson.blocks, 0),
    kind: 'interactive',
    content: {
      kind: 'interactive',
      title: 'Prepare',
      instructions: 'Confira antes de desenhar.',
      required: true,
      hints: [],
      activity: { type: 'html', html: '<p>Prepare.</p>' },
      checkpoint: {
        prompt: 'O que vem antes?',
        choices: [
          { id: 'prepare', label: 'Preparar' },
          { id: 'draw', label: 'Desenhar' },
        ],
        correctChoiceId: 'prepare',
        explanation: 'Prepare primeiro.',
      },
    },
  }
  requiredFixtureItem(f.facts.structure.sections, 0).intent = 'application'
  f.facts.freeOrder = false
  expect(
    await failure(f.sectionService.assertBlockReadOnly(context, f.lesson, f.ids[1])),
  ).toBeInstanceOf(SectionLockedError)
  f.facts.learning.blocks.push({
    blockId: f.ids[0],
    revision: 'studio-rev',
    positionSeconds: null,
    answers: { participated: true, checkpoint: 'prepare' },
    hintsUsed: 0,
    attemptsCount: 1,
    result: { participated: true, passed: true, feedback: 'Preparado.', verifiedBy: 'server' },
    updatedAt: f.clock().toISOString(),
  })
  const read = await f.sectionService.assertBlockReadOnly(context, f.lesson, f.ids[1])
  expect(
    read.sectionProgress?.sections.find(
      (item) => item.id === requiredFixtureItem(f.facts.structure.sections, 0).id,
    )?.status,
  ).toBe('completed')
  expect(f.calls().writes).toBe(0)
  await f.sectionService.assertBlock(context, f.lesson, f.ids[1])
  expect(f.calls().writes).toBe(1)
})

test('budget SQL mantém prazo/latch originais, sem renovar após espera ou recuo', async () => {
  const f = fixture(),
    result = await f.service.authorize(f.request()),
    window = result.sqlWindow(async () => {
      f.time(base + 2001)
    })
  expect(await failure(window.beforeSql())).toBeInstanceOf(CurrentLearningActorUnavailableError)
  f.time(base)
  expect(() => result.assertCurrent()).toThrow(CurrentLearningActorUnavailableError)
})

test('schemas estritos recusam ferramentas livres e identidade alternativa antes de consultar fonte', async () => {
  const f = fixture()
  expect(await failure(f.service.authorize(f.request('reserve', 'pinta')))).toBeInstanceOf(Error)
  expect(await failure(f.service.authorize({ ...f.request(), privileged: true }))).toBeInstanceOf(
    Error,
  )
  expect(f.calls()).toEqual({ writes: 0, lessons: 0, resolutions: 0 })
})

test('captura da conta é ancestral da autorização de curso e não depende das restrições adicionadas depois', () => {
  const f = fixture(),
    context = LearningCreationContext.capture(f.source, f.clock),
    captured = context.captureAccountSession(),
    originalEnd = captured.context.executionWindow?.validUntil
  if (!originalEnd) throw new Error('Janela original ausente.')
  expect(() =>
    context.restrictBy({
      validUntil: new Date(base + 1000).toISOString(),
      assertCurrent: captured.assertCurrent,
    }),
  ).not.toThrow()
  f.time(base + 1000)
  expect(() => context.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  expect(captured.assertCurrent()).toBe(base + 1000)
  f.time(Date.parse(originalEnd))
  expect(() => captured.assertCurrent()).toThrow()
  f.time(base + 500)
  expect(() => captured.assertCurrent()).toThrow()
})

test('captura conserva as restrições que já existiam e sua recusa é terminal', () => {
  const f = fixture(),
    context = LearningCreationContext.capture(f.source, f.clock)
  let denied = false
  context.restrictBy({
    validUntil: new Date(base + 1500).toISOString(),
    assertCurrent: () => {
      if (denied) throw new AccessDeniedError()
      return f.clock().getTime()
    },
  })
  const captured = context.captureAccountSession()
  denied = true
  expect(() => captured.assertCurrent()).toThrow(AccessDeniedError)
  denied = false
  expect(() => captured.assertCurrent()).toThrow()
})

test('restrictBy captura callback e prazo originais; negação posterior fecha também o contexto SQL', () => {
  const f = fixture(),
    context = LearningCreationContext.capture(f.source, f.clock)
  let denied = false
  const authority = {
    validUntil: new Date(base + 1000).toISOString(),
    assertCurrent: () => {
      if (denied) throw new AccessDeniedError()
      return f.clock().getTime()
    },
  }
  context.restrictBy(authority)
  authority.assertCurrent = () => base
  authority.validUntil = new Date(base + 60000).toISOString()
  denied = true
  expect(() => context.assertCurrent()).toThrow(AccessDeniedError)
  denied = false
  expect(() => context.storage).toThrow(LearningIdentityUnavailableError)
})

test('restrictBy não renova data mutada e não revive ao recuar relógio após expiração', () => {
  const f = fixture(),
    context = LearningCreationContext.capture(f.source, f.clock),
    authority = {
      validUntil: new Date(base + 500).toISOString(),
      assertCurrent: () => f.clock().getTime(),
    }
  context.restrictBy(authority)
  authority.validUntil = new Date(base + 60000).toISOString()
  f.time(base + 500)
  expect(() => context.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  f.time(base)
  expect(() => context.assertCurrent()).toThrow(CurrentLearningActorUnavailableError)
})

test('crachá usa a fonte escolar e a vaga da Jornada em toda operação do arquivo, sem autoria de responsável', async () => {
  const school = schoolExecutionRequestFixture(),
    f = fixture(school)
  for (const operation of [
    'reserve',
    'read_own',
    'export_own',
    'inspect_accepted',
    'confirm_accepted',
    'remove_own',
  ]) {
    const result = await f.service.authorize(f.request(operation, 'lesson-studio', f.ids[0]))
    expect(result.identity.kind).toBe('learner_profile')
    if (result.identity.kind !== 'learner_profile') throw new Error('Perfil escolar esperado.')
    expect(result.identity.creatorAccountSnapshotId).toBeNull()
    expect(result.identity.profileId).toBe(school.profileId)
    expect(result.financialOrigin.accountId).toBeNull()
    expect(() => result.creationContext(operation === 'reserve' ? 'read_own' : 'reserve')).toThrow()
  }
  expect(f.calls().resolutions).toBe(0)
  expect(f.calls().lessons).toBe(6)
  f.setSchoolSeat(false)
  await expect(
    f.service.authorize(f.request('read_own', 'lesson-studio', f.ids[0])),
  ).rejects.toBeInstanceOf(Error)
  expect(f.calls().writes).toBe(0)
})

test('arquivo escolar exige a aula, preserva a trava e recusa expiração', async () => {
  const school = schoolExecutionRequestFixture(),
    f = fixture(school)
  const request = f.request('read_own', 'lesson-studio', f.ids[0])
  const { lessonId: _lesson, ...selection } = request.selection
  await expect(f.service.authorize({ ...request, selection })).rejects.toBeInstanceOf(Error)
  f.facts.freeOrder = false
  await expect(
    f.service.authorize(f.request('reserve', 'lesson-molda', f.ids[2])),
  ).rejects.toBeInstanceOf(SectionLockedError)
  f.facts.freeOrder = true
  const context = await f.service.authorize(request)
  school.advance(2000)
  expect(() => context.assertCurrent()).toThrow()
})

test('a autoridade escolar recusa catálogo adulto, curso particular e aula ao vivo', async () => {
  for (const patch of [
    { audience: 'adult' as const },
    { origin: 'app_specific' as const },
    { modality: 'live' as const },
    { learner: 'parents' as const },
  ]) {
    const school = schoolExecutionRequestFixture(),
      f = fixture(school)
    Object.assign(f.course, patch)
    await expect(
      f.service.authorize(f.request('reserve', 'lesson-studio', f.ids[0])),
    ).rejects.toBeInstanceOf(Error)
    expect(f.calls().writes).toBe(0)
  }
})
