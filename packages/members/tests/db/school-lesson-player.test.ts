/**
 * C2: the common lesson player on the school tablet, through the production composition of the
 * native execution (`createLearningExecution`) on real PostgreSQL. Auth (the badge source) and
 * the school seat are labelled fixtures; catalogue, admission, facts, quiz, completion and the
 * course projection are the real SQL writers and readers.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { and, eq } from 'drizzle-orm'
import { LearnerCourseService } from '../../src/application/learning/learner-course.service'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import { SectionProgressionService } from '../../src/application/learning/section-progression.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { CourseNotFoundError, LessonLockedError } from '../../src/domain/course/course.errors'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'
import { DrizzleCertificateRepository } from '../../src/infrastructure/persistence/drizzle/certificate.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningCourseRatingRepository } from '../../src/infrastructure/persistence/drizzle/learning-course-rating.repository'
import { DrizzleLearningCourseStateReader } from '../../src/infrastructure/persistence/drizzle/learning-course-state.reader'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle/progress.repository'
import { DrizzleQuizAttemptRepository } from '../../src/infrastructure/persistence/drizzle/quiz-attempt.repository'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  lessonBlocks,
  lessonCompletions,
  lessonStructures,
  lessons,
  modules,
  quizAttempts,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { createLearningExecution } from '../../src/learning-execution.composition'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
const refuse = (what: string) => async () => {
  throw new Error(`A sessão do crachá não consulta ${what}.`)
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'C2: o player da aula no tablet da escola, pelos gravadores nativos no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      quizId = randomUUID(),
      textId = randomUUID(),
      studioId = randomUUID(),
      studioLessonId = randomUUID(),
      checkLessonId = randomUUID(),
      checkBlockId = randomUUID(),
      checkSectionId = randomUUID(),
      checkStructure = randomUUID(),
      partsLessonId = randomUUID(),
      partsVideoId = randomUUID(),
      partsActivityId = randomUUID(),
      partsSectionId = randomUUID(),
      partsStructure = randomUUID(),
      moldaId = randomUUID(),
      pintaLessonId = randomUUID(),
      pintaId = randomUUID(),
      scene = sceneToJson(
        createLessonSceneDocument({
          start: { kind: 'template', templateId: 'nave' },
          modelName: 'minha-nave',
          id: 'modelo-da-aula',
        }),
      ) as unknown as Record<string, unknown>,
      revision = 'a'.repeat(32),
      studioRevision = 'b'.repeat(32),
      outsideCourseId = randomUUID(),
      outsideLessonId = randomUUID(),
      project = createBlankProjectSnapshot(studioId, 'Projeto da escola')
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      // A entrega do trabalho exige a fonte canônica dos recados (fixture vazia do banco novo).
      await activateEmptyConversationSourceFixture(db, () => at)
      await db.insert(courses).values({
        id: courseId,
        slug: `jornada-c2-${courseId}`,
        title: 'Jornada escolar C2',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade C2', createdAt: at, updatedAt: at })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: lessonId,
        title: 'Aula C2',
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values([
        {
          id: textId,
          lessonId,
          kind: 'rich_text',
          sortOrder: 0,
          content: { kind: 'rich_text', markdown: 'Olá, turma.' },
        },
        {
          id: quizId,
          lessonId,
          kind: 'quiz',
          sortOrder: 1,
          contentRevision: revision,
          content: {
            kind: 'quiz',
            passingScore: 100,
            questions: [
              {
                id: 'q1',
                prompt: 'Escolha',
                choices: [
                  { id: 'yes', label: 'Sim' },
                  { id: 'no', label: 'Não' },
                ],
                correctChoiceIds: ['yes'],
              },
            ],
          },
        },
      ])
      await db.insert(lessons).values({
        id: studioLessonId,
        moduleId,
        courseId,
        slug: studioLessonId,
        title: 'Aula C2 do Estúdio',
        sortOrder: 1,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values([
        {
          id: studioId,
          lessonId: studioLessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: studioRevision,
          content: { kind: 'studio', initialProject: project },
        },
        {
          id: moldaId,
          lessonId: studioLessonId,
          kind: 'molda',
          sortOrder: 1,
          contentRevision: 'f'.repeat(32),
          content: {
            kind: 'molda',
            start: { kind: 'template', templateId: 'nave' },
            modelName: 'minha-nave',
          },
        },
      ])
      // A aula do Pinta: o crachá desenha (rascunhos do C1) e lê o que é dele; o envio fica fora.
      await db.insert(lessons).values({
        id: pintaLessonId,
        moduleId,
        courseId,
        slug: pintaLessonId,
        title: 'Aula C2 do Pinta',
        sortOrder: 4,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values({
        id: pintaId,
        lessonId: pintaLessonId,
        kind: 'pinta',
        sortOrder: 0,
        contentRevision: '9'.repeat(32),
        content: { kind: 'pinta' },
      })
      // A aula dos objetivos: uma parte com o objetivo estático do projeto (usar um laço).
      await db.insert(lessons).values({
        id: checkLessonId,
        moduleId,
        courseId,
        slug: checkLessonId,
        title: 'Aula C2 dos objetivos',
        sortOrder: 2,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values({
        id: checkBlockId,
        lessonId: checkLessonId,
        kind: 'studio',
        sortOrder: 0,
        contentRevision: 'c'.repeat(32),
        content: {
          kind: 'studio',
          initialProject: createBlankProjectSnapshot(checkBlockId, 'Objetivos'),
        },
      })
      await db.insert(lessonStructures).values({
        lessonId: checkLessonId,
        revision: checkStructure,
        sections: [
          {
            ...defaultLessonSection(checkSectionId, 'Use um laço', []),
            intent: 'application',
            workspaceBlockId: checkBlockId,
            completion: {
              version: 1,
              blockIds: [],
              projectChecks: [{ id: 'laco', label: 'Use um laço', rule: { type: 'usesLoop' } }],
            },
          },
        ],
      })
      // A aula das partes: o vídeo e a atividade interativa obrigatória numa parte.
      await db.insert(lessons).values({
        id: partsLessonId,
        moduleId,
        courseId,
        slug: partsLessonId,
        title: 'Aula C2 das partes',
        sortOrder: 3,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values([
        {
          id: partsVideoId,
          lessonId: partsLessonId,
          sortOrder: 0,
          kind: 'video',
          content: { kind: 'video', provider: 'file', src: '/synthetic.mp4' },
          contentRevision: 'd'.repeat(32),
        },
        {
          id: partsActivityId,
          lessonId: partsLessonId,
          sortOrder: 1,
          kind: 'interactive',
          contentRevision: 'e'.repeat(32),
          content: {
            kind: 'interactive',
            title: 'Escolha',
            instructions: 'Escolha uma opção.',
            hints: [],
            required: true,
            activity: { type: 'html', html: '<p>Escolha</p>' },
            checkpoint: {
              prompt: 'Qual?',
              choices: [
                { id: 'yes', label: 'Sim' },
                { id: 'no', label: 'Não' },
              ],
              correctChoiceId: 'yes',
              explanation: 'Sim.',
            },
          },
        },
      ])
      await db.insert(lessonStructures).values({
        lessonId: partsLessonId,
        revision: partsStructure,
        sections: [
          {
            ...defaultLessonSection(partsSectionId, 'Assista e escolha', [
              partsVideoId,
              partsActivityId,
            ]),
            completion: { version: 1, blockIds: [partsActivityId] },
          },
        ],
      })
      const outsideModuleId = randomUUID()
      await db.insert(courses).values({
        id: outsideCourseId,
        slug: `so-kids-c2-${outsideCourseId}`,
        title: 'Curso só do Kids C2',
        audience: 'kids',
        origin: 'app_specific',
        destination: 'kids',
        learner: 'child',
        modality: 'recorded',
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(modules).values({
        id: outsideModuleId,
        courseId: outsideCourseId,
        title: 'Unidade fora da licença',
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessons).values({
        id: outsideLessonId,
        moduleId: outsideModuleId,
        courseId: outsideCourseId,
        slug: outsideLessonId,
        title: 'Aula fora da licença',
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })

    function compose(options: { seat?: () => boolean } = {}) {
      const f = schoolExecutionRequestFixture(),
        db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        seats = {
          covers: async () =>
            (options.seat?.() ?? true) ? { grantIds: [randomUUID()], validUntil: null } : null,
        },
        sections = new LearnerSectionProgressionService({
          facts: new DrizzleLearningSectionFactsReader(db, clock),
          sections: new DrizzleLearningSectionProgressRepository(db, clock),
          actions: new DrizzleLearningPlatformActionRepository(db, clock),
          appearance: new DrizzleLearningAppearanceReader(db, clock),
          preferences: new DrizzleLearningPreferencesRepository(db, clock),
          clock,
        })
      const execution = createLearningExecution({
        db,
        clock,
        schoolSeats: seats,
        schoolAdmission: new SchoolLearningAdmissionService({
          seats,
          store: new DrizzleSchoolLearningAdmissionRepository(db, clock),
        }),
        courses: catalogue,
        legacyAccess: { requireById: refuse('a matrícula da conta') },
        recorded: { read: refuse('o acesso gravado da conta') },
        lifecycle: { read: refuse('o ciclo de vida da conta') },
        decisions: { decide: refuse('a decisão de acesso da conta') },
        journey: { courseState: refuse('a Jornada da conta') },
        preview: { read: refuse('a prévia da equipe') },
        parent: { read: refuse('a sessão dos pais') },
        regular: { read: refuse('a sessão da conta') },
        sections,
        content: new DrizzleLearningRepository(db),
        projectEvaluator: new SectionProgressionService(
          new DrizzleLearningRepository(db),
          new DrizzleProgressRepository(db),
          new DrizzleQuizAttemptRepository(db),
          new DrizzleStudioSubmissionRepository(db),
          clock,
          new DrizzleCertificateRepository(db),
          new DrizzleCreationsRepository(db),
          async () => 'recorded',
        ),
      })
      const course = new LearnerCourseService({
        authorization: { course: refuse('a licença da conta') },
        schoolAuthorization: new SchoolLessonAuthorization({ seats, courses: catalogue, clock }),
        state: new DrizzleLearningCourseStateReader(db, clock),
        catalogue,
        ratings: new DrizzleLearningCourseRatingRepository(db, clock),
      })
      // Each HTTP request resolves a new badge source (the factory of the production routes).
      const request = () => createSchoolLearningExecutionRequest(f.options)
      return { f, db, execution, course, request }
    }
    async function rows(profileId: string) {
      const db = database.connection.db
      return {
        profiles: await db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, profileId)),
        anchors: await db
          .select()
          .from(creationSubjectGenerations)
          .where(
            and(
              eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
              eq(creationSubjectGenerations.subjectId, profileId),
            ),
          ),
        origins: await db
          .select()
          .from(subjectDomainOrigins)
          .where(eq(subjectDomainOrigins.subjectId, profileId)),
      }
    }
    const slug = () => `jornada-c2-${courseId}`,
      outsideSlug = () => `so-kids-c2-${outsideCourseId}`

    test('abrir o curso e a aula antes da primeira escrita: vazio, sem materializar o perfil', async () => {
      const { f, execution, course, request } = compose()
      const detail = await course.schoolDetail(request(), slug())
      expect(detail.viewMode).toBe('study')
      expect(detail.access.accessType).toBe('institution_contract')
      // O tablet chega pelo id do curso da atividade da escola: a mesma projeção, com o slug.
      const byId = await course.schoolDetail(request(), courseId.toUpperCase())
      expect([byId.viewMode, byId.slug]).toEqual(['study', slug()])
      expect(await failure(course.schoolDetail(request(), outsideCourseId))).toBeInstanceOf(
        CourseNotFoundError,
      )
      const view = await execution.open(request(), slug(), lessonId, 'kids')
      expect(view.id).toBe(lessonId)
      expect(view.completed).toBe(false)
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.origins).toEqual([])
    })

    test('quiz, Estúdio, posição e conclusão pelos gravadores nativos; a regra não satisfeita recusa', async () => {
      const { f, db, execution, course, request } = compose()
      // Concluir antes do quiz: a regra real da aula recusa, nunca a trava genérica do editor.
      const early = await failure(execution.complete(request(), lessonId))
      expect((early as { code?: string } | null)?.code).toBe('QUIZ_GATE_NOT_PASSED')
      // A recusa da regra veio depois da admissão explícita (é uma escrita), sem conta inventada.
      const admitted = await rows(f.profileId)
      expect(admitted.profiles[0]?.creatorAccountSnapshotId).toBeNull()
      expect(admitted.anchors[0]?.creatorAccountSnapshotId).toBeNull()
      expect(admitted.origins.map((row) => row.domain).sort()).toEqual([
        'creations',
        'curriculum',
        'gamification',
        'learning',
        'persona',
      ])
      const wrong = await execution.quiz(
        request(),
        lessonId,
        quizId,
        { q1: ['no'] },
        randomUUID(),
        revision,
      )
      expect(wrong.passed).toBe(false)
      f.advance(60 * 60_000)
      const right = await execution.quiz(
        request(),
        lessonId,
        quizId,
        { q1: ['yes'] },
        randomUUID(),
        revision,
      )
      expect(right.passed).toBe(true)
      const position = await execution.position(request(), slug(), lessonId, 42)
      expect(position.positionSeconds).toBe(42)
      const done = await execution.complete(request(), lessonId)
      expect(done.completedLessons).toBe(1)
      const again = await execution.complete(request(), lessonId)
      expect(again.completedLessons).toBe(1)
      // A aula do Estúdio: sem o envio, a regra do bloco recusa; com o envio, conclui.
      const unsent = await failure(execution.complete(request(), studioLessonId))
      expect((unsent as { code?: string } | null)?.code).toBe('STUDIO_GATE_NOT_SUBMITTED')
      const baseline = await execution.studioContext(request(), studioLessonId, studioId, 'kids')
      expect(baseline.readOnly).toBe(false)
      const sent = await execution.submit(request(), {
        operationId: randomUUID(),
        lessonId: studioLessonId,
        blockId: studioId,
        revision: studioRevision,
        kind: 'studio',
        project: { ...project, name: 'Trabalho da escola' },
      })
      expect(sent).toBeTruthy()
      const own = await execution.ownSubmission(request(), studioLessonId, studioId)
      expect(own.project === null ? 'missing' : 'stored').toBe('stored')
      // O Molda da mesma aula: sem o envio do modelo, a regra recusa; com ele, conclui.
      expect((await failure(execution.complete(request(), studioLessonId))) === null).toBe(false)
      await execution.submit(request(), {
        operationId: randomUUID(),
        lessonId: studioLessonId,
        blockId: moldaId,
        revision: 'f'.repeat(32),
        kind: 'molda',
        project: scene,
      })
      const model = await execution.ownSubmission(request(), studioLessonId, moldaId, 'molda')
      expect(model.project === null ? 'missing' : 'stored').toBe('stored')
      const second = await execution.complete(request(), studioLessonId)
      expect(second.completedLessons).toBe(2)
      const attempts = await db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.userId, f.profileId))
      expect(attempts.length).toBe(2)
      const completions = await db
        .select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.userId, f.profileId))
      expect(completions.map((row) => row.subjectKind)).toEqual([
        'learner_profile',
        'learner_profile',
      ])
      // Reabrir numa requisição nova do mesmo crachá: os mesmos fatos.
      const reopened = await execution.open(request(), slug(), lessonId, 'kids')
      expect(reopened.completed).toBe(true)
      expect(reopened.positionSeconds).toBe(42)
      // A continuação da cadeia e as vagas de arte: leituras do próprio perfil, sem nada guardado.
      expect(await execution.carryover(request(), studioLessonId, studioId)).toEqual({
        project: null,
      })
      expect(await execution.artSlots(request(), studioLessonId, studioId)).toEqual({ slots: [] })
      // A navegação entre as partes grava a parte de agora do perfil.
      const navigated = await execution.navigate(request(), checkLessonId, checkSectionId, true)
      expect(navigated).toBeTruthy()
      // Os objetivos da parte: o servidor confere o projeto; sem o laço a regra recusa.
      const blank = createBlankProjectSnapshot(checkBlockId, 'Objetivos')
      const missed = await execution.projectCheck(
        request(),
        checkLessonId,
        checkSectionId,
        checkStructure,
        blank,
        {},
      )
      expect(missed).toMatchObject({ passed: false })
      expect((await failure(execution.complete(request(), checkLessonId))) === null).toBe(false)
      const looped = {
        ...blank,
        ir: {
          ...blank.ir,
          behavior: {
            ...blank.ir.behavior,
            loops: [{ type: 'repeat', times: { type: 'num', value: 3 }, body: [] }],
          },
        },
      }
      const checked = await execution.projectCheck(
        request(),
        checkLessonId,
        checkSectionId,
        checkStructure,
        looped,
        {},
      )
      expect(checked).toMatchObject({ passed: true, results: [{ id: 'laco', passed: true }] })
      const third = await execution.complete(request(), checkLessonId)
      expect(third.completedLessons).toBe(3)
      // As partes: o vídeo assistido (progresso) e a atividade interativa (tentativa) pelos
      // gravadores das partes; sem a tentativa certa, a regra da parte recusa a conclusão.
      const watched = await execution.save(request(), partsLessonId, partsVideoId, {
        revision: 'd'.repeat(32),
        answers: { videoDuration: 100, videoRanges: ['0:45'] },
        hintsUsed: 0,
        positionSeconds: 45,
      })
      expect(watched).toBeTruthy()
      expect((await failure(execution.complete(request(), partsLessonId))) === null).toBe(false)
      const tried = await execution.attempt(request(), partsLessonId, partsActivityId, {
        id: randomUUID(),
        revision: 'e'.repeat(32),
        answers: { participated: true, checkpoint: 'yes' },
        hintsUsed: 0,
      })
      expect(tried.attempt.result?.passed).toBe(true)
      const fourth = await execution.complete(request(), partsLessonId)
      expect(fourth.completedLessons).toBe(4)
      // O Pinta: as leituras do próprio perfil abrem (nada enviado ainda); a aula não conclui.
      expect(await execution.ownSubmission(request(), pintaLessonId, pintaId, 'pinta')).toEqual({
        project: null,
      })
      expect(await execution.carryover(request(), pintaLessonId, pintaId, 'pinta')).toEqual({
        project: null,
      })
      expect((await failure(execution.complete(request(), pintaLessonId))) === null).toBe(false)
      const detail = await course.schoolDetail(request(), slug())
      if (detail.viewMode !== 'study') throw new Error('Projeção de estudo esperada.')
      expect(detail.progress.completedLessons).toBe(4)
    }, 60_000)

    test('outro aluno não vê nada do colega; sem vaga, nada é gravado nem admitido', async () => {
      const first = compose()
      await first.execution.position(first.request(), slug(), lessonId, 9)
      const other = compose()
      const view = await other.execution.open(other.request(), slug(), lessonId, 'kids')
      expect(view.completed).toBe(false)
      expect(view.positionSeconds === null ? 'none' : 'leaked').toBe('none')
      expect(
        await failure(other.execution.ownSubmission(other.request(), studioLessonId, studioId)),
      ).toBeInstanceOf(LessonLockedError)
      expect((await rows(other.f.profileId)).profiles).toEqual([])
      let covered = true
      const revoked = compose({ seat: () => covered })
      covered = false
      for (const work of [
        () => revoked.execution.position(revoked.request(), slug(), lessonId, 5),
        () =>
          revoked.execution.quiz(
            revoked.request(),
            lessonId,
            quizId,
            { q1: ['yes'] },
            randomUUID(),
            revision,
          ),
        () => revoked.execution.complete(revoked.request(), lessonId),
        () => revoked.execution.open(revoked.request(), slug(), lessonId, 'kids'),
      ])
        expect(await failure(work())).toBeInstanceOf(SchoolSeatRequiredError)
      const state = await rows(revoked.f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.origins).toEqual([])
      const writes = await database.connection.db
        .select()
        .from(quizAttempts)
        .where(eq(quizAttempts.userId, revoked.f.profileId))
      expect(writes).toEqual([])
    })

    test('curso fora da Jornada compartilhada: a sessão do crachá não abre nem grava', async () => {
      const { f, execution, request } = compose()
      expect(
        await failure(execution.open(request(), outsideSlug(), outsideLessonId, 'kids')),
      ).toBeInstanceOf(CourseNotFoundError)
      expect(await failure(execution.complete(request(), outsideLessonId))).toBeInstanceOf(
        CourseNotFoundError,
      )
      expect((await rows(f.profileId)).profiles).toEqual([])
    })
  },
)
