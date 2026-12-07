/**
 * C5 (Sistema Zero Escola): o aceite conjunto do aluno da escola, do tablet até a casa, num banco
 * PostgreSQL real e com os MESMOS ids do começo ao fim. Encadeia, pelas composições de produção, o
 * que os lotes provaram cada um no seu arquivo: a vaga da escola (E6, `SchoolAccessService` e
 * `SchoolSeatAccess` reais), o rascunho da aula no tablet (C1), o player comum do crachá (C2), o
 * Python (C2b), a admissão do resgate (C3), os rascunhos em casa (C3b) e a fonte do mural (C4).
 *
 * Dublês rotulados, só nas fronteiras de outro serviço: o Auth (a fonte do crachá e a sessão do
 * perfil em casa, com os mesmos quadros que o capturador real valida), a licença gravada da conta em
 * casa e o catálogo do executor do Estúdio. Os bytes ficam com o BFF (provados no member-shell): a
 * prova de bytes aqui é a que o BFF montaria a partir do tíquete aceito.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import {
  type LearningDeliveryActor,
  type SchoolLearningScopeRequest,
  SchoolLearningScopeSchema,
} from '@sistemazero/core/learning-identity'
import type { InstitutionalProfileAdmissionCommand } from '@sistemazero/core/profile-admission/institutional-admission'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { studioProjectContinuityReference } from '@sistemazero/core/studio/project-continuity'
import {
  STUDIO_PROJECT_FORMAT_VERSION,
  STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
} from '@sistemazero/core/studio/project-format'
import { resolvePythonLearningLevel } from '@sistemazero/core/studio/python-learning'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { and, eq, sql } from 'drizzle-orm'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import { LearnerCourseService } from '../../src/application/learning/learner-course.service'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import { ResolveLearningDeliveryActorService } from '../../src/application/learning/resolve-learning-delivery-actor.service'
import { SectionProgressionService } from '../../src/application/learning/section-progression.service'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { SchoolSeatAccess } from '../../src/application/school-access/school-student.service'
import {
  SchoolWallSourceChangedError,
  SchoolWallSourceService,
} from '../../src/application/school-access/school-wall-source.service'
import { SchoolOriginCreationSourceRequiredError } from '../../src/domain/creations/creation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import type { SchoolLearningScopeAuthority } from '../../src/domain/ports/school-learning-scope-authority.port'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleCertificateRepository } from '../../src/infrastructure/persistence/drizzle/certificate.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleInstitutionalFamilyAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/institutional-family-admission'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningCourseRatingRepository } from '../../src/infrastructure/persistence/drizzle/learning-course-rating.repository'
import { DrizzleLearningCourseStateReader } from '../../src/infrastructure/persistence/drizzle/learning-course-state.reader'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { lessonCreationIntents } from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle/progress.repository'
import { DrizzleQuizAttemptRepository } from '../../src/infrastructure/persistence/drizzle/quiz-attempt.repository'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  learningCreations,
  lessonBlocks,
  lessonCompletions,
  lessons,
  modules,
  quizAttempts,
  studioSubmissions,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { DrizzleSchoolWallSourceReader } from '../../src/infrastructure/persistence/drizzle/school-wall-source.reader'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { createLearningExecution } from '../../src/learning-execution.composition'
import {
  createSchoolLessonCreations,
  createSchoolOriginLessonCreations,
} from '../../src/school-lesson-creations.composition'
import { silentLogger } from '../fakes/in-memory'
import { authoringFixture } from '../fakes/studio-authoring-policy'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import {
  currentLearningActorFixture,
  institutionalLearningActorFixture,
} from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
async function failure(work: PromiseLike<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}
const code = (error: unknown) => (error as { code?: string } | null)?.code ?? null
/** Um campo da vista que só uma das leituras tem (o tablet ou a casa). */
const field = (view: object, key: string) => (view as Record<string, unknown>)[key]
const refuse = (what: string) => async (): Promise<never> => {
  throw new Error(`O aceite não consulta ${what}.`)
}
type ProfileDeliveryActor = Extract<LearningDeliveryActor, { kind: 'learner_profile' }>
type Pending = {
  state: 'pending'
  ticket: {
    operationId: string
    gzipSha256: string
    manifestBytes: number
    revision: number
    storageKey: string
    generationCreatedAt: string
    identity: unknown
  }
  ticketHash: string
}
function pending(intent: unknown): Pending {
  const view = intent as Pending | null
  if (view?.state !== 'pending') throw new Error('Intenção pendente esperada.')
  return view
}

const BASE = Date.parse('2026-12-05T13:00:00Z'),
  GENERATION = '2026-12-05T12:00:00.123456Z',
  TOKEN = 'c5-internal-token',
  JS1 = `v2:${'1'.repeat(64)}`,
  JS2 = `v2:${'2'.repeat(64)}`,
  JS3 = `v2:${'3'.repeat(64)}`,
  PY1 = `v2:${'4'.repeat(64)}`,
  PY2 = `v2:${'5'.repeat(64)}`,
  QUIZ_REVISION = 'a'.repeat(32),
  STUDIO_REVISION = 'b'.repeat(32),
  PYTHON_REVISION = 'c'.repeat(32),
  NEXT_QUIZ_REVISION = 'd'.repeat(32)

describe.skipIf(!accessRightsDatabaseUrl)(
  'C5: aceite conjunto do aluno da escola, do tablet à casa, nos mesmos ids, no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    let python: Awaited<ReturnType<typeof authoringFixture>>
    let schools: SchoolAccessService
    let now = BASE
    const clock = () => new Date(now)
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      slug = `jornada-c5-${courseId}`,
      jsLessonId = randomUUID(),
      quizId = randomUUID(),
      studioId = randomUUID(),
      pythonLessonId = randomUUID(),
      pythonBlockId = randomUUID(),
      nextLessonId = randomUUID(),
      nextQuizId = randomUUID()

    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      python = await authoringFixture('python', 'classic')
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      schools = new SchoolAccessService({
        repository: new DrizzleSchoolAccessRepository(db),
        clock,
        logger: silentLogger,
      })
      await publishKidsSeedForTest(db)
      // A entrega do trabalho exige a fonte canônica dos recados (fixture vazia do banco novo).
      await activateEmptyConversationSourceFixture(db, () => at)
      await db.insert(courses).values({
        id: courseId,
        slug,
        title: 'Jornada C5',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        // A trava de sequência tem prova própria (C2); aqui as três aulas abrem na ordem que o
        // aluno escolher, como a aula mandada pela professora.
        sequentialLock: false,
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade C5', createdAt: at, updatedAt: at })
      const lesson = (id: string, title: string, sortOrder: number) => ({
        id,
        moduleId,
        courseId,
        slug: id,
        title,
        sortOrder,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(lessons)
        .values([
          lesson(jsLessonId, 'A luz do farol', 0),
          lesson(pythonLessonId, 'O farol em Python', 1),
          lesson(nextLessonId, 'O farol continua', 2),
        ])
      const quiz = () => ({
        kind: 'quiz' as const,
        passingScore: 100,
        questions: [
          {
            id: 'q1',
            prompt: 'O farol pisca?',
            choices: [
              { id: 'yes', label: 'Sim' },
              { id: 'no', label: 'Não' },
            ],
            correctChoiceIds: ['yes'],
          },
        ],
      })
      await db.insert(lessonBlocks).values([
        {
          id: quizId,
          lessonId: jsLessonId,
          kind: 'quiz',
          sortOrder: 0,
          contentRevision: QUIZ_REVISION,
          content: quiz(),
        },
        {
          id: studioId,
          lessonId: jsLessonId,
          kind: 'studio',
          sortOrder: 1,
          contentRevision: STUDIO_REVISION,
          content: {
            kind: 'studio',
            initialProject: createBlankProjectSnapshot(studioId, 'O farol'),
            showcase: { enabled: true, title: 'O farol que pisca' },
          },
        },
        {
          id: pythonBlockId,
          lessonId: pythonLessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: PYTHON_REVISION,
          content: {
            kind: 'studio',
            initialProject: python.project,
            pythonLevel: resolvePythonLearningLevel(2),
          },
        },
        {
          id: nextQuizId,
          lessonId: nextLessonId,
          kind: 'quiz',
          sortOrder: 0,
          contentRevision: NEXT_QUIZ_REVISION,
          content: quiz(),
        },
      ])
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)

    // --- O Auth (dublê rotulado): a fonte atual do crachá, sessão a sessão ---------------------

    type Student = { profileId: string; institutionId: string; registrationId: string }
    /** As sessões abertas no Auth: sessão → aluno. Encerrar a sessão fecha a fonte. */
    const sessions = new Map<string, { student: Student; ended: boolean }>()
    /**
     * A matrícula em que cada perfil nasceu (`institution_learner_profiles.provisional_profile_id`
     * no Auth). Revisão final: a forma da consulta real. A origem atestada é sempre a do nascimento,
     * e o crachá de outra escola para esse perfil é recusado (`denied`).
     */
    const origins = new Map<string, { institutionId: string; registrationId: string }>()
    const school: SchoolLearningScopeAuthority = {
      read: async (request: SchoolLearningScopeRequest) => {
        const open = sessions.get(request.sessionId)
        const origin = origins.get(request.profileId)
        if (
          !open ||
          open.ended ||
          open.student.profileId !== request.profileId ||
          open.student.institutionId !== request.institutionId ||
          !origin ||
          origin.institutionId !== request.institutionId
        )
          return SchoolLearningScopeSchema.parse({ state: 'denied', request })
        const at = clock().getTime()
        return SchoolLearningScopeSchema.parse({
          state: 'resolved',
          request,
          identity: {
            kind: 'learner_profile',
            profileId: open.student.profileId,
            creatorAccountSnapshotId: null,
            provenance: {
              kind: 'institution',
              institutionId: origin.institutionId,
              registrationId: origin.registrationId,
            },
          },
          principal: { kind: 'learner_profile', profileId: open.student.profileId },
          generationCreatedAt: GENERATION,
          authorizationVersion: 1,
          registrationId: open.student.registrationId,
          deviceId: randomUUID(),
          badgeId: randomUUID(),
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        })
      },
    }

    // --- A vaga da escola: o contrato e as vagas pelo serviço real do E6 ---------------------

    const contracts = new Map<string, string>()
    async function enrolledStudent(institutionId = randomUUID()): Promise<Student> {
      let contractId = contracts.get(institutionId)
      if (!contractId) {
        contractId = randomUUID()
        contracts.set(institutionId, contractId)
        await schools.contract({
          institutionId,
          contractId,
          state: 'in_force',
          seats: 20,
          startsOn: '2026-02-01',
          endsOn: '2026-12-31',
          library: false,
        })
      }
      const student = { profileId: randomUUID(), institutionId, registrationId: randomUUID() }
      origins.set(student.profileId, {
        institutionId: student.institutionId,
        registrationId: student.registrationId,
      })
      await schools.seats({
        institutionId,
        contractId,
        seats: [{ profileId: student.profileId, library: false }],
        releases: [],
      })
      return student
    }
    async function releaseSeat(student: Student) {
      const contractId = contracts.get(student.institutionId)
      if (!contractId) throw new Error('Contrato ausente.')
      await schools.seats({
        institutionId: student.institutionId,
        contractId,
        seats: [],
        releases: [student.profileId],
      })
    }
    async function restoreSeat(student: Student) {
      const contractId = contracts.get(student.institutionId)
      if (!contractId) throw new Error('Contrato ausente.')
      await schools.seats({
        institutionId: student.institutionId,
        contractId,
        seats: [{ profileId: student.profileId, library: false }],
        releases: [],
      })
    }

    function sections() {
      const db = database.connection.db
      return new LearnerSectionProgressionService({
        facts: new DrizzleLearningSectionFactsReader(db, clock),
        sections: new DrizzleLearningSectionProgressRepository(db, clock),
        actions: new DrizzleLearningPlatformActionRepository(db, clock),
        appearance: new DrizzleLearningAppearanceReader(db, clock),
        preferences: new DrizzleLearningPreferencesRepository(db, clock),
        clock,
      })
    }
    function evaluator() {
      const db = database.connection.db
      return new SectionProgressionService(
        new DrizzleLearningRepository(db),
        new DrizzleProgressRepository(db),
        new DrizzleQuizAttemptRepository(db),
        new DrizzleStudioSubmissionRepository(db),
        clock,
        new DrizzleCertificateRepository(db),
        new DrizzleCreationsRepository(db),
        async () => 'recorded',
      )
    }
    async function runtimePolicy() {
      const hosts = createStudioRuntimeHosts(python.configuration.catalog, [
        { runtime: python.project.runtime, origin: 'https://runtime.example.test' },
      ])
      return createStudioRuntimePolicy(python.configuration, hosts)
    }

    /** Uma sessão do crachá no tablet: a fonte do Auth por pedido e a vaga real do Members. */
    async function badge(
      student: Student,
      options: { sessionId?: string; profileId?: string } = {},
    ) {
      const db = database.connection.db,
        sessionId = options.sessionId ?? randomUUID(),
        catalogue = new DrizzleCourseRepository(db),
        seats = new SchoolSeatAccess({ grants: new DrizzleAccessRightsRepository(db), clock }),
        learnerSections = sections()
      if (!options.sessionId) sessions.set(sessionId, { student, ended: false })
      const profileId = options.profileId ?? student.profileId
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
        journey: { courseCurriculum: refuse('a Jornada da conta') },
        preview: { read: refuse('a prévia da equipe') },
        parent: { read: refuse('a sessão dos pais') },
        regular: { read: refuse('a sessão da conta') },
        sections: learnerSections,
        content: new DrizzleLearningRepository(db),
        projectEvaluator: evaluator(),
        runtimePolicy: await runtimePolicy(),
      })
      const course = new LearnerCourseService({
        authorization: { course: refuse('a licença da conta') },
        schoolAuthorization: new SchoolLessonAuthorization({ seats, courses: catalogue, clock }),
        state: new DrizzleLearningCourseStateReader(db, clock),
        catalogue,
        ratings: new DrizzleLearningCourseRatingRepository(db, clock),
      })
      const drafts = createSchoolLessonCreations({
        db,
        clock,
        school,
        seats,
        courses: catalogue,
        lessons: execution,
        sections: learnerSections,
      })
      const headers = {
        'x-internal-token': TOKEN,
        'x-auth-user-id': profileId,
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'school',
        'x-auth-kids-session-id': sessionId,
        'x-auth-kids-institution-id': student.institutionId,
      }
      // Cada pedido HTTP resolve uma fonte nova (a fábrica das rotas de produção).
      const request = () =>
        createSchoolLearningExecutionRequest({
          headers,
          internalToken: TOKEN,
          authority: school,
          clock,
        })
      const target = (
        tool: 'lesson-studio' | 'lesson-pinta' | 'lesson-molda',
        lessonId: string,
        blockId: string,
      ) => ({
        actor: {
          kind: 'school_student' as const,
          school: {
            purpose: 'school_learning_scope_v1' as const,
            profileId,
            sessionId,
            institutionId: student.institutionId,
          },
          sessionExpiresAt: new Date(clock().getTime() + 10 * 60_000).toISOString(),
        },
        tool,
        blockId,
        lessonId,
      })
      return {
        sessionId,
        execution,
        course,
        drafts,
        request,
        target,
        end: () => {
          const open = sessions.get(sessionId)
          if (open) open.ended = true
        },
      }
    }
    type Badge = Awaited<ReturnType<typeof badge>>

    /**
     * A casa: a sessão do perfil no aparelho da família, depois do resgate. `origin: 'family'` é o
     * perfil criado pela conta (o V1 de sempre); sem ele, o perfil da escola que a família assumiu.
     * `as` muda a origem que o Auth atesta (a origem divergente).
     */
    async function home(
      student: Student,
      options: {
        origin?: 'school' | 'family'
        as?: { institutionId: string; registrationId: string }
        accountId?: string
      } = {},
    ) {
      const db = database.connection.db,
        catalogue = new DrizzleCourseRepository(db),
        accountId = options.accountId ?? randomUUID(),
        familyId = randomUUID(),
        origin = options.origin ?? 'school',
        attested = options.as ?? student,
        learnerSections = sections()
      const current = (actor: LearningDeliveryActor) =>
        origin === 'school'
          ? institutionalLearningActorFixture({
              clock,
              authCreatedAtUTC6: GENERATION,
              profileId: student.profileId,
              institutionId: attested.institutionId,
              registrationId: attested.registrationId,
              authorizerAccountId: accountId,
              familyId,
              deliveryActor: actor,
            })
          : currentLearningActorFixture({
              kind: 'learner_profile',
              clock,
              authCreatedAtUTC6: GENERATION,
              profileId: student.profileId,
              creatorAccountSnapshotId: accountId,
              authorizerAccountId: accountId,
              familyId,
              financialOriginAccountId: accountId,
              deliveryActor: actor,
            })
      const actor: ProfileDeliveryActor = {
        kind: 'learner_profile',
        actor: { userId: accountId, profileId: student.profileId, sessionId: randomUUID() },
        sessionExpiresAt: new Date(clock().getTime() + 10 * 60_000).toISOString(),
      }
      const profileScope = () => {
        const storage = LearningCreationContext.capture(current(actor), clock).accountSessionStorage
        if (storage.kind !== 'learner_profile') throw new Error('Sessão do perfil esperada.')
        return storage.scope
      }
      // A licença gravada da conta (a família em casa) não é o assunto desta prova: concede.
      const recorded = {
        read: async () => ({
          entitlement: null,
          validUntil: new Date(clock().getTime() + 2000).toISOString(),
          assertCurrent: () => clock().getTime(),
        }),
      }
      const execution = createLearningExecution({
        db,
        clock,
        courses: catalogue,
        legacyAccess: { requireById: refuse('a matrícula da conta') },
        recorded: recorded as never,
        lifecycle: { read: refuse('o ciclo de vida da entrega') },
        decisions: { decide: refuse('a decisão de acesso ao vivo') },
        journey: { courseCurriculum: refuse('a Jornada da conta') },
        preview: { read: refuse('a prévia da equipe') },
        parent: { read: refuse('a sessão dos pais') },
        regular: { read: refuse('a sessão da conta') },
        sections: learnerSections,
        content: new DrizzleLearningRepository(db),
        projectEvaluator: evaluator(),
        runtimePolicy: await runtimePolicy(),
      })
      const drafts = createSchoolOriginLessonCreations({
        db,
        clock,
        actors: { resolve: async (input) => current(input) },
        courses: catalogue,
        lessons: execution,
        sections: learnerSections,
      })
      const resolver = new ResolveLearningDeliveryActorService({
        learner: { resolve: async () => profileScope() as never },
        regular: { read: refuse('a sessão da conta') },
        clock,
      })
      return {
        accountId,
        familyId,
        execution,
        drafts,
        request: () => resolver.resolve(actor),
        target: (
          tool: 'lesson-studio' | 'lesson-pinta' | 'lesson-molda',
          lessonId: string,
          blockId: string,
        ) => ({
          actor,
          tool,
          lessonId,
          blockId,
        }),
      }
    }

    // --- Os pedidos de rascunho do Estúdio (JavaScript e Python) -----------------------------

    function studioDraft(
      blockId: string,
      baseRevision: number,
      contentFingerprint: string,
      language: 'javascript' | 'python' = 'javascript',
    ) {
      const format =
        language === 'python'
          ? STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
          : STUDIO_PROJECT_FORMAT_VERSION
      return {
        operationId: randomUUID(),
        tool: 'lesson-studio',
        blockId,
        baseRevision,
        name: language === 'python' ? 'Meu farol em Python' : 'Meu farol',
        kind: language === 'python' ? 'python' : 'classic',
        itemUpdatedAt: new Date(clock().getTime()).toISOString(),
        bytes: 256,
        formatVersion: format,
        maxReadFormatVersion: null,
        thumb: null,
        contentFingerprint,
        gzipSha256: 'c'.repeat(64),
        encoding: {
          kind: 'studio_parts',
          requirements: {
            envelopeVersion: 2,
            projectFormat: format,
            materials: 'legacy',
            ...(language === 'python' ? { programmingLanguage: 'python' } : {}),
          },
        },
        parts: [],
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
      }
    }
    /** A prova que o BFF montaria depois de ler os bytes da intenção aceita. */
    function proofOf(intent: unknown, verifiedFormatVersion: number) {
      const view = pending(intent)
      return {
        operationId: view.ticket.operationId,
        ticketHash: view.ticketHash,
        gzipSha256: view.ticket.gzipSha256,
        jsonSha256: 'e'.repeat(64),
        manifestBytes: view.ticket.manifestBytes,
        verifiedFormatVersion,
        parts: [],
      }
    }
    type Drafts = {
      reserve(
        target: never,
        request: unknown,
      ): Promise<{ reservation: { ok: boolean }; intent: unknown }>
      confirm(target: never, proof: unknown): Promise<{ result: { ok: boolean } }>
    }
    /** Reserva e confirma uma revisão do rascunho (tablet ou casa), pelo mesmo protocolo. */
    async function save(
      drafts: Drafts,
      target: unknown,
      blockId: string,
      baseRevision: number,
      fingerprint: string,
      language: 'javascript' | 'python' = 'javascript',
    ) {
      const request = studioDraft(blockId, baseRevision, fingerprint, language),
        reserved = await drafts.reserve(target as never, request),
        view = pending(reserved.intent)
      const confirmed = await drafts.confirm(
        target as never,
        proofOf(reserved.intent, request.formatVersion),
      )
      expect(confirmed.result.ok).toBe(true)
      return view.ticket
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
        intents: await db
          .select()
          .from(lessonCreationIntents)
          .where(eq(lessonCreationIntents.subjectId, profileId)),
        creations: await db
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.userId, profileId)),
        attempts: await db.select().from(quizAttempts).where(eq(quizAttempts.userId, profileId)),
        completions: await db
          .select()
          .from(lessonCompletions)
          .where(eq(lessonCompletions.userId, profileId)),
        submissions: await db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.userId, profileId)),
      }
    }
    const receipts = (state: Awaited<ReturnType<typeof rows>>) =>
      state.origins.map((row) => row.receiptRef).sort()
    function admissionCommand(
      student: Student,
      accountUserId: string,
    ): InstitutionalProfileAdmissionCommand {
      return {
        purpose: 'institutional_profile_admission_v1',
        profileId: student.profileId,
        accountUserId,
        institutionId: student.institutionId,
        registrationId: student.registrationId,
        authProfileCreatedAtUTC6: GENERATION,
      }
    }
    function familyAdmission() {
      const db = database.connection.db
      return new KidsProfileAdmissionService(
        new DrizzleKidsJourneyRepository(db, clock),
        new DrizzleInstitutionalFamilyAdmissionRepository(db, clock),
      )
    }
    const wallKey = (student: Student) => ({
      profileId: student.profileId,
      lessonId: jsLessonId,
      blockId: studioId,
    })
    async function passQuiz(
      session: { execution: Badge['execution'] },
      request: Parameters<Badge['execution']['quiz']>[0],
      lessonId: string,
      blockId: string,
      revision: string,
      answer: 'yes' | 'no',
    ) {
      return session.execution.quiz(
        request,
        lessonId,
        blockId,
        { q1: [answer] },
        randomUUID(),
        revision,
      )
    }

    test('JavaScript: criar, salvar, reabrir noutra sessão, quiz, concluir, resgatar e continuar em casa nos mesmos ids e arquivos', async () => {
      now = BASE
      const student = await enrolledStudent(),
        wall = new SchoolWallSourceService(
          new DrizzleSchoolWallSourceReader(database.connection.db),
        )

      // 1. Primeira sessão do crachá: abrir o curso e a aula é leitura (nada materializado).
      const first = await badge(student)
      const detail = await first.course.schoolDetail(first.request(), slug)
      expect([detail.viewMode, detail.access.accessType]).toEqual(['study', 'institution_contract'])
      const opened = await first.execution.open(first.request(), slug, jsLessonId, 'kids')
      expect([opened.id, opened.completed]).toEqual([jsLessonId, false])
      expect(
        (await first.drafts.read(first.target('lesson-studio', jsLessonId, studioId))).item,
      ).toBeNull()
      const untouched = await rows(student.profileId)
      expect([untouched.profiles, untouched.anchors, untouched.origins]).toEqual([[], [], []])

      // 2. Criar e salvar: a primeira reserva admite o perfil; a confirmação guarda a revisão 1.
      const v1 = await save(
        first.drafts,
        first.target('lesson-studio', jsLessonId, studioId),
        studioId,
        0,
        JS1,
      )
      expect(v1.revision).toBe(1)
      expect(
        v1.storageKey.includes(`/creations/${student.profileId}/lesson-studio/${studioId}/`),
      ).toBe(true)
      const admitted = await rows(student.profileId)
      expect(admitted.profiles.map((row) => row.creatorAccountSnapshotId)).toEqual([null])
      expect(admitted.profiles[0]?.originInstitutionId).toBe(student.institutionId)
      expect(admitted.profiles[0]?.originRegistrationId).toBe(student.registrationId)
      expect(admitted.origins.length).toBe(5)
      // O aluno sai: a sessão acaba no Auth e a página antiga não lê nem grava mais nada.
      first.end()
      expect(
        await failure(first.drafts.read(first.target('lesson-studio', jsLessonId, studioId))),
      ).toBeInstanceOf(AccessDeniedError)
      expect(
        await failure(first.execution.open(first.request(), slug, jsLessonId, 'kids')),
      ).toBeInstanceOf(AccessDeniedError)

      // 3. Reabrir noutra sessão do crachá (outro dia): o mesmo rascunho, revisão e endereço.
      now = BASE + 24 * 60 * 60_000
      const second = await badge(student)
      const reopened = await second.drafts.read(
        second.target('lesson-studio', jsLessonId, studioId),
      )
      expect(reopened.item).toMatchObject({
        itemId: studioId,
        revision: 1,
        contentFingerprint: JS1,
      })
      expect(
        (await second.drafts.download(second.target('lesson-studio', jsLessonId, studioId)))
          .storageRef,
      ).toBe(v1.storageKey)

      // 4. A entrega, o quiz e concluir. A regra real da aula recusa antes; o quiz é a parte
      // seguinte (abre depois da entrega do Estúdio, a primeira parte); errado e depois certo.
      expect(
        [
          'STUDIO_GATE_NOT_SUBMITTED',
          'QUIZ_GATE_NOT_PASSED',
          'SECTION_LOCKED',
          'LESSON_SECTIONS_INCOMPLETE',
        ].includes(
          code(await failure(second.execution.complete(second.request(), jsLessonId))) ?? 'ok',
        ),
      ).toBe(true)
      expect(
        code(
          await failure(
            passQuiz(second, second.request(), jsLessonId, quizId, QUIZ_REVISION, 'yes'),
          ),
        ),
      ).toBe('SECTION_LOCKED')
      await second.execution.submit(second.request(), {
        operationId: randomUUID(),
        lessonId: jsLessonId,
        blockId: studioId,
        revision: STUDIO_REVISION,
        kind: 'studio',
        project: { ...createBlankProjectSnapshot(studioId, 'O farol'), name: 'Meu farol' },
      })
      expect(code(await failure(second.execution.complete(second.request(), jsLessonId)))).toBe(
        'QUIZ_GATE_NOT_PASSED',
      )
      expect(
        (await passQuiz(second, second.request(), jsLessonId, quizId, QUIZ_REVISION, 'no')).passed,
      ).toBe(false)
      now += 60 * 60_000
      expect(
        (await passQuiz(second, second.request(), jsLessonId, quizId, QUIZ_REVISION, 'yes')).passed,
      ).toBe(true)
      expect((await second.execution.complete(second.request(), jsLessonId)).completedLessons).toBe(
        1,
      )
      // A conclusão no tablet vem da régua do servidor.
      const done = await second.execution.open(second.request(), slug, jsLessonId, 'kids')
      expect(done.completed).toBe(true)
      expect(field(done, 'tabletCompletion')).toBe(true)

      // 5. O jogo vai ao mural pela fonte de agora: a revisão 1 e a impressão que o tablet mandaria.
      expect((await wall.sources({ items: [wallKey(student)] })).items[0]?.source).toEqual({
        revision: 1,
        contentFingerprint: JS1,
        title: 'O farol que pisca',
      })
      second.end()

      // 6. A família resgata (assume o provisório): a admissão institucional reaproveita tudo.
      const family = randomUUID(),
        before = await rows(student.profileId)
      const receipt = await familyAdmission().initializeInstitutional(
        admissionCommand(student, family),
      )
      expect(receipt).toMatchObject({
        profileId: student.profileId,
        accountUserId: family,
        institutionId: student.institutionId,
        registrationId: student.registrationId,
        status: 'materialized',
      })
      const redeemed = await rows(student.profileId)
      expect(redeemed.profiles).toEqual(before.profiles)
      expect(redeemed.anchors).toEqual(before.anchors)
      expect(receipts(redeemed)).toEqual(receipts(before))
      expect(redeemed.attempts.length).toBe(before.attempts.length)
      expect(redeemed.completions).toEqual(before.completions)

      // 7. Em casa: os mesmos fatos, o mesmo rascunho e o mesmo endereço; continuar por cima.
      now += 60 * 60_000
      const house = await home(student, { accountId: family })
      const atHome = await house.execution.open(await house.request(), slug, jsLessonId, 'kids')
      expect(atHome.completed).toBe(true)
      expect(field(atHome, 'lessonDraftSource')).toBe('canonical')
      const homeTarget = house.target('lesson-studio', jsLessonId, studioId)
      expect((await house.drafts.read(homeTarget)).item).toMatchObject({
        itemId: studioId,
        revision: 1,
        contentFingerprint: JS1,
      })
      const homeDownload = await house.drafts.download(homeTarget)
      expect(homeDownload.storageRef).toBe(v1.storageKey)
      expect(homeDownload.source.identity).toMatchObject({
        profileId: student.profileId,
        creatorAccountSnapshotId: null,
        provenance: {
          institutionId: student.institutionId,
          registrationId: student.registrationId,
        },
      })
      expect(homeDownload.source.generationCreatedAt).toBe(GENERATION)
      const v2 = await save(house.drafts, homeTarget, studioId, 1, JS2)
      expect(v2.revision).toBe(2)
      expect(
        v2.storageKey.includes(`/creations/${student.profileId}/lesson-studio/${studioId}/`),
      ).toBe(true)
      // A aula seguinte, em casa: o quiz e a conclusão no mesmo perfil (o curso conta as duas).
      expect(
        (
          await passQuiz(
            house,
            await house.request(),
            nextLessonId,
            nextQuizId,
            NEXT_QUIZ_REVISION,
            'yes',
          )
        ).passed,
      ).toBe(true)
      expect(
        (await house.execution.complete(await house.request(), nextLessonId)).completedLessons,
      ).toBe(2)

      // 8. Editar em casa tira o jogo do mural: a fonte de agora é a revisão 2; a 1 não abre mais.
      expect((await wall.sources({ items: [wallKey(student)] })).items[0]?.source).toMatchObject({
        revision: 2,
        contentFingerprint: JS2,
      })
      expect(
        await failure(wall.download({ ...wallKey(student), revision: 1, contentFingerprint: JS1 })),
      ).toBeInstanceOf(SchoolWallSourceChangedError)

      // 9. De volta ao tablet: o que a criança fez em casa está lá (rascunho e aula concluída).
      now += 60 * 60_000
      const third = await badge(student)
      expect(
        (await third.drafts.read(third.target('lesson-studio', jsLessonId, studioId))).item,
      ).toMatchObject({ revision: 2, contentFingerprint: JS2 })
      expect(
        (await third.execution.open(third.request(), slug, nextLessonId, 'kids')).completed,
      ).toBe(true)
      const course = await third.course.schoolDetail(third.request(), slug)
      if (course.viewMode !== 'study') throw new Error('Projeção de estudo esperada.')
      expect(course.progress.completedLessons).toBe(2)
      // O tablet grava a próxima revisão por cima da de casa.
      expect(
        (
          await save(
            third.drafts,
            third.target('lesson-studio', jsLessonId, studioId),
            studioId,
            2,
            JS3,
          )
        ).revision,
      ).toBe(3)

      // 10. Um só dono: o perfil, com a conta criadora nula; a conta e a família nunca entram.
      const state = await rows(student.profileId)
      expect(state.profiles.length).toBe(1)
      expect(state.anchors.length).toBe(1)
      expect(receipts(state)).toEqual(receipts(before))
      expect(state.creations.length).toBe(1)
      expect(state.creations[0]?.accountId).toBeNull()
      expect(state.intents.length).toBe(3)
      expect(state.intents.every((row) => row.creatorAccountSnapshotId === null)).toBe(true)
      // A aula do tablet e a de casa: os dois fatos no mesmo sujeito, o perfil.
      expect(state.completions.map((row) => row.subjectKind)).toEqual([
        'learner_profile',
        'learner_profile',
      ])
      expect(state.completions.map((row) => row.lessonId).sort()).toEqual(
        [jsLessonId, nextLessonId].sort(),
      )
      expect(state.attempts.length).toBe(3)
      expect(state.submissions.map((row) => [row.subjectKind, row.accountId])).toEqual([
        ['learner_profile', null],
      ])
      const serialized = JSON.stringify(state)
      expect(serialized.includes(family)).toBe(false)
      expect(serialized.includes(house.familyId)).toBe(false)
    }, 120_000)

    test('Python: o mesmo caminho, com o ambiente preso à sessão no tablet e ao perfil em casa', async () => {
      now = BASE
      const student = await enrolledStudent()
      const first = await badge(student)
      // Abrir o bloco é leitura; confirmar o vínculo é a primeira escrita (admite o perfil).
      const opened = await first.execution.studioContext(
        first.request(),
        pythonLessonId,
        pythonBlockId,
        'kids',
      )
      const baselineId = (opened as { id: string }).id
      const tabletProject = (sessionId: string) => ({
        ...python.project,
        id: lessonStudioProjectId(pythonBlockId, sessionId),
      })
      await first.execution.studioContext(first.request(), pythonLessonId, pythonBlockId, 'kids', {
        baselineId,
        environment: studioProjectContinuityReference(tabletProject(first.sessionId)),
      })
      const runtime = (
        session: Badge | Awaited<ReturnType<typeof home>>,
        request: unknown,
        id: string,
      ) =>
        session.execution.lessonRuntime(
          request as Parameters<Badge['execution']['lessonRuntime']>[0],
          pythonLessonId,
          pythonBlockId,
          'kids',
          {
            baselineId,
            operation: 'execute',
            subject: studioRuntimeSubject({ ...python.project, id }),
            revision: 'a'.repeat(64),
          },
        )
      const decision = await runtime(
        first,
        first.request(),
        lessonStudioProjectId(pythonBlockId, first.sessionId),
      )
      expect(decision.actor).toMatchObject({ userId: student.profileId, accountId: null })
      // Criar e salvar o programa Python (formato 3): revisão 1, no perfil.
      const v1 = await save(
        first.drafts,
        first.target('lesson-studio', pythonLessonId, pythonBlockId),
        pythonBlockId,
        0,
        PY1,
        'python',
      )
      expect(v1.revision).toBe(1)
      first.end()

      // Outra sessão: o mesmo programa; o ambiente vale para o projeto desta sessão, não da outra.
      now = BASE + 24 * 60 * 60_000
      const second = await badge(student)
      expect(
        (await second.drafts.read(second.target('lesson-studio', pythonLessonId, pythonBlockId)))
          .item,
      ).toMatchObject({ revision: 1, contentFingerprint: PY1 })
      expect(
        (
          await runtime(
            second,
            second.request(),
            lessonStudioProjectId(pythonBlockId, second.sessionId),
          )
        ).projectId,
      ).toBe(lessonStudioProjectId(pythonBlockId, second.sessionId))
      expect(
        code(
          await failure(
            runtime(
              second,
              second.request(),
              lessonStudioProjectId(pythonBlockId, first.sessionId),
            ),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      // Entregar e concluir no tablet (a régua do C2b fecha a aula com Python no tablet).
      await second.execution.submit(second.request(), {
        operationId: randomUUID(),
        lessonId: pythonLessonId,
        blockId: pythonBlockId,
        revision: PYTHON_REVISION,
        kind: 'studio',
        project: tabletProject(second.sessionId),
      })
      expect(
        (await second.execution.complete(second.request(), pythonLessonId)).completedLessons,
      ).toBe(1)
      second.end()

      // O resgate e a casa: o mesmo programa, o ambiente pelo perfil, a próxima revisão.
      const family = randomUUID()
      await familyAdmission().initializeInstitutional(admissionCommand(student, family))
      now += 60 * 60_000
      const house = await home(student, { accountId: family })
      expect(
        (await house.execution.open(await house.request(), slug, pythonLessonId, 'kids')).completed,
      ).toBe(true)
      const homeTarget = house.target('lesson-studio', pythonLessonId, pythonBlockId)
      expect((await house.drafts.read(homeTarget)).item).toMatchObject({
        revision: 1,
        contentFingerprint: PY1,
      })
      expect((await house.drafts.download(homeTarget)).storageRef).toBe(v1.storageKey)
      const atHome = await runtime(
        house,
        await house.request(),
        lessonStudioProjectId(pythonBlockId, student.profileId),
      )
      expect(atHome.projectId).toBe(lessonStudioProjectId(pythonBlockId, student.profileId))
      expect(atHome.actor).toMatchObject({ userId: student.profileId })
      expect((await save(house.drafts, homeTarget, pythonBlockId, 1, PY2, 'python')).revision).toBe(
        2,
      )
      const third = await badge(student)
      expect(
        (await third.drafts.read(third.target('lesson-studio', pythonLessonId, pythonBlockId)))
          .item,
      ).toMatchObject({ revision: 2, contentFingerprint: PY2 })
      const state = await rows(student.profileId)
      expect(state.creations.map((row) => row.accountId)).toEqual([null])
      expect(JSON.stringify(state).includes(family)).toBe(false)
    }, 120_000)

    test('troca de aluno no tablet: a sessão de um não lê nem grava pelo outro, e o colega começa do zero', async () => {
      now = BASE
      const institutionId = randomUUID(),
        ana = await enrolledStudent(institutionId),
        bruno = await enrolledStudent(institutionId)
      const anaSession = await badge(ana)
      await save(
        anaSession.drafts,
        anaSession.target('lesson-studio', jsLessonId, studioId),
        studioId,
        0,
        JS1,
      )
      await passQuiz(
        anaSession,
        anaSession.request(),
        nextLessonId,
        nextQuizId,
        NEXT_QUIZ_REVISION,
        'yes',
      )
      anaSession.end()
      // O Bruno entra no mesmo tablet: nada da Ana aparece para ele.
      const brunoSession = await badge(bruno)
      expect(
        (await brunoSession.drafts.read(brunoSession.target('lesson-studio', jsLessonId, studioId)))
          .item,
      ).toBeNull()
      const view = await brunoSession.execution.open(
        brunoSession.request(),
        slug,
        jsLessonId,
        'kids',
      )
      expect(view.completed).toBe(false)
      expect((await rows(bruno.profileId)).profiles).toEqual([])
      // A página da Ana que ficou aberta, com a sessão do Bruno: o Auth não casa a sessão e o perfil.
      const stale = await badge(ana, { sessionId: brunoSession.sessionId })
      expect(
        await failure(stale.drafts.read(stale.target('lesson-studio', jsLessonId, studioId))),
      ).toBeInstanceOf(AccessDeniedError)
      expect(
        await failure(
          passQuiz(stale, stale.request(), nextLessonId, nextQuizId, NEXT_QUIZ_REVISION, 'yes'),
        ),
      ).toBeInstanceOf(AccessDeniedError)
      // O inverso: a sessão encerrada da Ana não grava pelo Bruno.
      const borrowed = await badge(bruno, { sessionId: anaSession.sessionId })
      expect(
        await failure(
          borrowed.drafts.reserve(
            borrowed.target('lesson-studio', jsLessonId, studioId),
            studioDraft(studioId, 0, JS2),
          ),
        ),
      ).toBeInstanceOf(AccessDeniedError)
      const brunoRows = await rows(bruno.profileId)
      expect([brunoRows.profiles, brunoRows.intents, brunoRows.attempts]).toEqual([[], [], []])
      // A Ana volta numa sessão nova e encontra só o que é dela.
      const back = await badge(ana)
      expect(
        (await back.drafts.read(back.target('lesson-studio', jsLessonId, studioId))).item,
      ).toMatchObject({ revision: 1, contentFingerprint: JS1 })
      expect((await rows(ana.profileId)).attempts.length).toBe(1)
    }, 120_000)

    test('licença e sessão vencidas: o tablet recusa sem gravar nem apagar; a casa continua; a vaga de volta reabre o mesmo trabalho', async () => {
      now = BASE
      const student = await enrolledStudent()
      const session = await badge(student)
      await save(
        session.drafts,
        session.target('lesson-studio', jsLessonId, studioId),
        studioId,
        0,
        JS1,
      )
      await passQuiz(
        session,
        session.request(),
        nextLessonId,
        nextQuizId,
        NEXT_QUIZ_REVISION,
        'yes',
      )
      const before = await rows(student.profileId)

      // A vaga sai (a escola tirou o aluno da turma ou o contrato acabou): o tablet não abre nada.
      await releaseSeat(student)
      for (const work of [
        () => session.execution.open(session.request(), slug, jsLessonId, 'kids'),
        () =>
          passQuiz(session, session.request(), nextLessonId, nextQuizId, NEXT_QUIZ_REVISION, 'yes'),
        () => session.execution.complete(session.request(), jsLessonId),
        () =>
          session.drafts.reserve(
            session.target('lesson-studio', jsLessonId, studioId),
            studioDraft(studioId, 1, JS2),
          ),
      ])
        expect(await failure(work())).toBeInstanceOf(SchoolSeatRequiredError)
      expect(
        await failure(session.drafts.read(session.target('lesson-studio', jsLessonId, studioId))),
      ).toBeInstanceOf(SchoolSeatRequiredError)
      // Nada foi gravado nem apagado.
      const revoked = await rows(student.profileId)
      expect(revoked.intents).toEqual(before.intents)
      expect(revoked.creations).toEqual(before.creations)
      expect(revoked.attempts.length).toBe(before.attempts.length)

      // A família que assumiu o perfil segue em casa, com a própria licença: o mesmo rascunho.
      const family = randomUUID()
      await familyAdmission().initializeInstitutional(admissionCommand(student, family))
      const house = await home(student, { accountId: family })
      expect(
        (await house.drafts.read(house.target('lesson-studio', jsLessonId, studioId))).item,
      ).toMatchObject({ revision: 1, contentFingerprint: JS1 })

      // A sessão vencida (encerrada no Auth): recusa tipada, sem gravar.
      await restoreSeat(student)
      session.end()
      expect(
        await failure(session.execution.open(session.request(), slug, jsLessonId, 'kids')),
      ).toBeInstanceOf(AccessDeniedError)
      // A vaga de volta, numa sessão nova: o mesmo trabalho reaparece.
      const again = await badge(student)
      expect(
        (await again.drafts.read(again.target('lesson-studio', jsLessonId, studioId))).item,
      ).toMatchObject({ revision: 1 })
      expect((await rows(student.profileId)).attempts.length).toBe(before.attempts.length)
    }, 120_000)

    test('origem divergente: o resgate, a casa e o crachá de outra escola recusam, e nada muda', async () => {
      now = BASE
      const student = await enrolledStudent()
      const session = await badge(student)
      await save(
        session.drafts,
        session.target('lesson-studio', jsLessonId, studioId),
        studioId,
        0,
        JS1,
      )
      const before = await rows(student.profileId)
      // O resgate com outra matrícula, outra escola ou outro nascimento: conflito.
      for (const forged of [
        { ...admissionCommand(student, randomUUID()), registrationId: randomUUID() },
        { ...admissionCommand(student, randomUUID()), institutionId: randomUUID() },
        {
          ...admissionCommand(student, randomUUID()),
          authProfileCreatedAtUTC6: '2026-12-05T12:00:00.000000Z',
        },
      ])
        expect(await failure(familyAdmission().initializeInstitutional(forged))).toBeInstanceOf(
          LearnerProfileConflictError,
        )
      // A casa com o Auth atestando outra matrícula para o mesmo perfil: não lê nem grava.
      const forgedHome = await home(student, {
        as: { institutionId: student.institutionId, registrationId: randomUUID() },
      })
      const target = forgedHome.target('lesson-studio', jsLessonId, studioId)
      expect(await failure(forgedHome.drafts.read(target))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(
        await failure(forgedHome.drafts.reserve(target, studioDraft(studioId, 1, JS2))),
      ).toBeInstanceOf(LearnerProfileConflictError)
      // O mesmo perfil num crachá de outra escola (outra vaga): a origem dele é a da escola A, e o
      // Auth real recusa a fonte (revisão final, `school-learning-scope.repository.ts`). Nada abre.
      const elsewhere = await enrolledStudent()
      const moved = {
        ...student,
        institutionId: elsewhere.institutionId,
        registrationId: randomUUID(),
      }
      await restoreSeat({ ...elsewhere, profileId: student.profileId })
      const other = await badge(moved)
      for (const work of [
        () =>
          other.drafts.reserve(
            other.target('lesson-studio', jsLessonId, studioId),
            studioDraft(studioId, 1, JS2),
          ),
        () => other.drafts.read(other.target('lesson-studio', jsLessonId, studioId)),
        () => other.execution.open(other.request(), slug, jsLessonId, 'kids'),
      ])
        expect(await failure(work())).toBeInstanceOf(AccessDeniedError)
      const after = await rows(student.profileId)
      expect(after.profiles).toEqual(before.profiles)
      expect(after.anchors).toEqual(before.anchors)
      expect(receipts(after)).toEqual(receipts(before))
      expect(after.intents).toEqual(before.intents)
      expect(after.creations).toEqual(before.creations)
    }, 120_000)

    test('concorrência: tablet e casa no mesmo rascunho, duas primeiras escritas e duas conclusões', async () => {
      now = BASE
      // Duas sessões do mesmo aluno fazem a primeira escrita ao mesmo tempo: um perfil, uma âncora.
      const student = await enrolledStudent()
      const [a, b] = [await badge(student), await badge(student)]
      const firsts = await Promise.all([
        a.execution.navigate(a.request(), jsLessonId, quizId, true).then(
          () => 'ok',
          (error: unknown) => code(error) ?? String(error),
        ),
        b.execution.position(b.request(), slug, jsLessonId, 7).then(
          () => 'ok',
          (error: unknown) => code(error) ?? String(error),
        ),
      ])
      const admitted = await rows(student.profileId)
      expect(admitted.profiles.length).toBe(1)
      expect(admitted.anchors.length).toBe(1)
      expect(admitted.origins.length).toBe(5)
      expect(firsts.includes('ok')).toBe(true)

      // O tablet e a casa salvam por cima da mesma revisão: um vence, o outro recebe o conflito.
      await save(a.drafts, a.target('lesson-studio', jsLessonId, studioId), studioId, 0, JS1)
      const family = randomUUID()
      await familyAdmission().initializeInstitutional(admissionCommand(student, family))
      const house = await home(student, { accountId: family })
      const attempt = async (drafts: Drafts, target: unknown, fingerprint: string) => {
        try {
          const request = studioDraft(studioId, 1, fingerprint),
            reserved = await drafts.reserve(target as never, request)
          if (!reserved.reservation.ok) return 'conflict'
          const confirmed = await drafts.confirm(
            target as never,
            proofOf(reserved.intent, request.formatVersion),
          )
          return confirmed.result.ok ? 'ok' : 'conflict'
        } catch (error) {
          return code(error) ?? 'conflict'
        }
      }
      const raced = await Promise.all([
        attempt(b.drafts, b.target('lesson-studio', jsLessonId, studioId), JS2),
        attempt(house.drafts, house.target('lesson-studio', jsLessonId, studioId), JS3),
      ])
      // Um vence; o outro recebe o conflito e o trabalho dele fica no aparelho (nada é perdido
      // calado). A revisão sobe a partir da 1 (uma reserva abandonada pode gastar um número).
      expect(raced.filter((result) => result === 'ok').length).toBe(1)
      const winner = raced[0] === 'ok' ? JS2 : JS3
      const item = (await b.drafts.read(b.target('lesson-studio', jsLessonId, studioId))).item
      expect((item?.revision ?? 0) > 1).toBe(true)
      expect(item?.contentFingerprint).toBe(winner)
      expect(
        (await house.drafts.read(house.target('lesson-studio', jsLessonId, studioId))).item,
      ).toEqual(item)
      expect((await rows(student.profileId)).creations.length).toBe(1)

      // Duas conclusões ao mesmo tempo (tablet e casa): uma conclusão gravada.
      await a.execution.submit(a.request(), {
        operationId: randomUUID(),
        lessonId: jsLessonId,
        blockId: studioId,
        revision: STUDIO_REVISION,
        kind: 'studio',
        project: createBlankProjectSnapshot(studioId, 'O farol'),
      })
      await passQuiz(a, a.request(), jsLessonId, quizId, QUIZ_REVISION, 'yes')
      const completed = await Promise.all([
        a.execution.complete(a.request(), jsLessonId),
        house.execution.complete(await house.request(), jsLessonId),
      ])
      expect(completed.map((result) => result.completedLessons)).toEqual([1, 1])
      expect((await rows(student.profileId)).completions.length).toBe(1)
    }, 120_000)

    test('regressões: o perfil criado pela família segue na V1, e o adulto com o mesmo UUID não colide', async () => {
      now = BASE
      const db = database.connection.db
      // O perfil criado pela conta e ligado à escola (`link_existing`): em casa segue na V1; o
      // gravador canônico de casa recusa com o código e não grava.
      const linked = {
        profileId: randomUUID(),
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      }
      const own = await home(linked, { origin: 'family' })
      expect(
        await failure(own.drafts.read(own.target('lesson-studio', jsLessonId, studioId))),
      ).toBeInstanceOf(SchoolOriginCreationSourceRequiredError)
      expect(
        await new DrizzleCreationsRepository(db).reserveUpload({
          userId: linked.profileId,
          accountId: own.accountId,
          tool: 'studio',
          formatVersion: 2,
          itemId: 'jogo-de-casa',
          name: 'Nave',
          kind: 'classic',
          itemUpdatedAt: clock(),
          bytes: 100,
          thumb: null,
          now: clock(),
          limits: { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 100_000, maxItemsPerTool: 3 },
        }),
      ).toMatchObject({ ok: true, revision: 1 })

      // O aluno da escola depois de todo o caminho: a cerca recusa o V1 Kids desse perfil, e o
      // namespace adulto com o mesmo UUID continua separado.
      const student = await enrolledStudent()
      const session = await badge(student)
      await save(
        session.drafts,
        session.target('lesson-studio', jsLessonId, studioId),
        studioId,
        0,
        JS1,
      )
      const v1Kids = await failure(
        database.connection
          .sql`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at) values(${randomUUID()},${student.profileId},${randomUUID()},'kids','studio',${randomUUID()},'QA','project',now(),now(),now())`,
      )
      expect(v1Kids === null ? 'aceito' : 'recusado').toBe('recusado')
      await database.connection
        .sql`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at) values(${randomUUID()},${student.profileId},${student.profileId},'adult','studio',${randomUUID()},'QA','project',now(),now(),now())`
      const [adult] = await db.execute<{ total: number }>(
        sql`select count(*)::int as total from members.creations where user_id = ${student.profileId}::uuid and audience = 'adult'`,
      )
      expect(adult?.total).toBe(1)
      // O rascunho canônico do aluno não mudou com a escrita adulta.
      expect(
        (await session.drafts.read(session.target('lesson-studio', jsLessonId, studioId))).item,
      ).toMatchObject({ revision: 1, contentFingerprint: JS1 })
    }, 120_000)
  },
)
