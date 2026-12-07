/**
 * C2b: Python and the Pinta delivery of the school badge, through the production compositions
 * (`createLearningExecution`, `createSchoolLessonCreations`, `createSchoolLessonDeliveries`) on real
 * PostgreSQL. Auth (the badge source), the seat, the runtime catalogue and the bytes of the copied
 * drawing are labelled fixtures; bindings, admission, canonical lesson objects, copy reservations,
 * submissions and completion are the real SQL writers and readers.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  defaultLessonSection,
  type GallerySubmission,
  galleryCopyItemPrefix,
  type PintaLessonDelivery,
  pintaLessonDeliveryForOwner,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import type { PintaLessonModel } from '@sistemazero/core/learning/pinta-lesson-model'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { studioProjectContinuityReference } from '@sistemazero/core/studio/project-continuity'
import { resolvePythonLearningLevel } from '@sistemazero/core/studio/python-learning'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { eq } from 'drizzle-orm'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import { SectionProgressionService } from '../../src/application/learning/section-progression.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import type { SchoolLessonCreationsService } from '../../src/application/school-access/school-lesson-creations.service'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import {
  SchoolPublicationClosedError,
  SchoolSeatRequiredError,
} from '../../src/domain/school-access/school-access.errors'
import { createStudioRuntimeHosts } from '../../src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../src/domain/studio/runtime-policy'
import { DrizzleCertificateRepository } from '../../src/infrastructure/persistence/drizzle/certificate.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningGalleryCopyRepository } from '../../src/infrastructure/persistence/drizzle/learning-gallery-copy.repository'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { DrizzleLearningSubmissionDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/learning-submission-delivery.repository'
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle/progress.repository'
import { DrizzleQuizAttemptRepository } from '../../src/infrastructure/persistence/drizzle/quiz-attempt.repository'
import {
  canonicalLearnerProfiles,
  courses,
  creations,
  galleryCopyAttempts,
  learningCreations,
  lessonBlocks,
  lessonStructures,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { showcasePublicationReceipts } from '../../src/infrastructure/persistence/drizzle/showcase-publication-delivery.schema'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { createLearningExecution } from '../../src/learning-execution.composition'
import {
  createSchoolLessonCreations,
  createSchoolLessonDeliveries,
} from '../../src/school-lesson-creations.composition'
import { authoringFixture } from '../fakes/studio-authoring-policy'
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
const code = (error: unknown) => (error as { code?: string } | null)?.code ?? null
const tablet = (view: object) => (view as { tabletCompletion?: unknown }).tabletCompletion
const modelSha = 'e'.repeat(64)
const pintaModel: PintaLessonModel = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  sha256: modelSha,
  bytes: 512,
  root: { id: 'modelo-da-professora', name: 'Modelo da professora', kind: 'pixel-sprite' },
  contentFingerprint: `v1:${'f'.repeat(64)}`,
  storageRef: `r2priv:admin/pinta-lesson-models/${modelSha}.pinta-lesson.gz`,
}
const FIRST = `v1:${'a'.repeat(64)}`,
  SECOND = `v1:${'b'.repeat(64)}`

describe.skipIf(!accessRightsDatabaseUrl)(
  'C2b: Python e a entrega do Pinta da sessão do crachá no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    let fixture: Awaited<ReturnType<typeof authoringFixture>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      pythonLessonId = randomUUID(),
      pythonBlockId = randomUUID(),
      pintaLessonId = randomUUID(),
      pintaId = randomUUID(),
      pintaRevision = '9'.repeat(32),
      galleryLessonId = randomUUID(),
      galleryId = randomUUID(),
      familyLessonId = randomUUID(),
      familyPintaId = randomUUID(),
      // D3: a aula com dois editores do Pinta e a galeria que escolhe entre os trabalhos dela.
      worksLessonId = randomUUID(),
      worksFirstId = randomUUID(),
      worksSecondId = randomUUID(),
      worksGalleryId = randomUUID(),
      worksSectionId = randomUUID(),
      worksGalleryRevision = '6'.repeat(32),
      slug = `jornada-c2b-${courseId}`
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      fixture = await authoringFixture('python', 'classic')
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      await activateEmptyConversationSourceFixture(db, () => at)
      await db.insert(courses).values({
        id: courseId,
        slug,
        title: 'Jornada escolar C2b',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        // As três aulas abrem sem a ordem (a trava de sequência tem prova própria no C2).
        sequentialLock: false,
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade C2b', createdAt: at, updatedAt: at })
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
          lesson(pythonLessonId, 'Aula C2b do Python', 0),
          lesson(pintaLessonId, 'Aula C2b do Pinta', 1),
          lesson(galleryLessonId, 'Aula C2b da galeria', 2),
          lesson(familyLessonId, 'Aula C2b do Pinta feita em casa', 3),
          lesson(worksLessonId, 'Aula D3 da galeria com os trabalhos dela', 4),
        ])
      await db.insert(lessonBlocks).values([
        {
          id: pythonBlockId,
          lessonId: pythonLessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: 'b'.repeat(32),
          content: {
            kind: 'studio',
            initialProject: fixture.project,
            pythonLevel: resolvePythonLearningLevel(2),
          },
        },
        {
          id: pintaId,
          lessonId: pintaLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: pintaRevision,
          content: { kind: 'pinta', initialAsset: pintaModel },
        },
        {
          id: galleryId,
          lessonId: galleryLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: '8'.repeat(32),
          // A entrega pela galeria: sem desenho inicial (`initialAsset: null`), a forma válida do bloco.
          content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 2 } },
        },
        {
          id: familyPintaId,
          lessonId: familyLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: pintaRevision,
          content: { kind: 'pinta', initialAsset: null },
        },
        {
          id: worksFirstId,
          lessonId: worksLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: '4'.repeat(32),
          content: { kind: 'pinta', initialAsset: null, purpose: 'experiment' },
        },
        {
          id: worksSecondId,
          lessonId: worksLessonId,
          kind: 'pinta',
          sortOrder: 1,
          contentRevision: '5'.repeat(32),
          content: { kind: 'pinta', initialAsset: null, purpose: 'experiment' },
        },
        {
          id: worksGalleryId,
          lessonId: worksLessonId,
          kind: 'pinta',
          sortOrder: 2,
          contentRevision: worksGalleryRevision,
          content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 2 } },
        },
      ])
      // D3: uma parte de entrega com os dois desenhos e a galeria; só a galeria é obrigatória.
      await db.insert(lessonStructures).values({
        lessonId: worksLessonId,
        revision: randomUUID(),
        sections: [
          {
            ...defaultLessonSection(worksSectionId, 'Desenhe e entregue', [
              worksFirstId,
              worksSecondId,
              worksGalleryId,
            ]),
            intent: 'delivery',
            completion: { version: 1, blockIds: [worksGalleryId] },
          },
        ],
      })
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })

    async function compose(
      options: {
        seat?: () => boolean
        /** The family account that created the profile (the family-linked badge). */
        creator?: string
        /** Labelled replacement of the C1 download that the delivery reads. */
        download?: SchoolLessonCreationsService['download']
      } = {},
    ) {
      const f = schoolExecutionRequestFixture(
          options.creator ? { creatorAccountSnapshotId: options.creator } : {},
        ),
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
        }),
        hosts = createStudioRuntimeHosts(fixture.configuration.catalog, [
          { runtime: fixture.project.runtime, origin: 'https://runtime.example.test' },
        ])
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
        runtimePolicy: await createStudioRuntimePolicy(fixture.configuration, hosts),
      })
      const drafts = createSchoolLessonCreations({
        db,
        clock,
        school: f.options.authority,
        seats,
        courses: catalogue,
        lessons: execution,
        sections,
      })
      // The bytes of the copy the BFF made: a labelled fixture with the confirmed fingerprint.
      const loads: string[] = []
      let fingerprint = FIRST
      const deliveries = createSchoolLessonDeliveries({
        db,
        clock,
        school: f.options.authority,
        seats,
        execution,
        drafts: options.download ? { download: options.download } : drafts,
        sections,
        source: {
          load: async (raw, snapshot, owner) => {
            const delivery = pintaLessonDeliveryForOwner(snapshot, owner)
            const location = raw as { storageKey?: string }
            if (!delivery || location.storageKey !== delivery.source.storageKey)
              throw new Error('A cópia não é a desta entrega.')
            loads.push(location.storageKey)
            return { document: null as never, fingerprint, sha256: 'd'.repeat(64), bytes: 64 }
          },
        },
      })
      const sessionId = f.options.headers['x-auth-kids-session-id'],
        institutionId = f.options.headers['x-auth-kids-institution-id']
      const actor = {
        kind: 'school_student' as const,
        school: {
          purpose: 'school_learning_scope_v1' as const,
          profileId: f.profileId,
          sessionId,
          institutionId,
        },
        sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
      }
      const request = () => createSchoolLearningExecutionRequest(f.options)
      return {
        f,
        db,
        seats,
        sections,
        execution,
        drafts,
        deliveries,
        actor,
        sessionId,
        institutionId,
        request,
        loads,
        setFingerprint: (value: string) => {
          fingerprint = value
        },
      }
    }

    /** Confirms a canonical Pinta lesson object (C1) for the badge, with the given fingerprint. */
    async function confirmDrawing(
      env: Awaited<ReturnType<typeof compose>>,
      baseRevision: number,
      contentFingerprint: string,
      at: { blockId: string; lessonId: string } = { blockId: pintaId, lessonId: pintaLessonId },
    ) {
      const target = {
        actor: env.actor,
        tool: 'lesson-pinta' as const,
        blockId: at.blockId,
        lessonId: at.lessonId,
      }
      const request = {
        operationId: randomUUID(),
        tool: 'lesson-pinta',
        blockId: at.blockId,
        baseRevision,
        name: 'Meu desenho',
        kind: 'pixel-sprite',
        itemUpdatedAt: '2026-12-05T12:30:00.000Z',
        bytes: 64,
        formatVersion: 8,
        maxReadFormatVersion: 8,
        thumb: null,
        contentFingerprint,
        gzipSha256: 'c'.repeat(64),
        encoding: {
          kind: 'pinta_lesson_document',
          envelopeVersion: 1,
          nativeVersion: 8,
          rootId: 'meu-desenho',
        },
        parts: [],
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
      }
      const reserved = await env.drafts.reserve(target, request)
      if (reserved.intent?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      const { ticket, ticketHash } = reserved.intent
      const confirmed = await env.drafts.confirm(target, {
        operationId: ticket.operationId,
        ticketHash,
        gzipSha256: ticket.gzipSha256,
        jsonSha256: 'd'.repeat(64),
        manifestBytes: ticket.manifestBytes,
        verifiedFormatVersion: 8,
        parts: [],
      })
      expect(confirmed.result.ok).toBe(true)
      return ticket
    }

    test('Python: o ambiente do crachá fica preso ao perfil e à sessão; sem vaga ou com outra sessão, recusa', async () => {
      const env = await compose()
      const { execution, request } = env
      // Abrir o bloco é leitura; confirmar o vínculo é a primeira escrita (admite o perfil).
      const opened = await execution.studioContext(request(), pythonLessonId, pythonBlockId, 'kids')
      const baselineId = (opened as { id: string }).id
      // O editor do tablet guarda o projeto pela sessão do crachá (a página não recebe o perfil).
      const project = {
        ...fixture.project,
        id: lessonStudioProjectId(pythonBlockId, env.sessionId),
      }
      await execution.studioContext(request(), pythonLessonId, pythonBlockId, 'kids', {
        baselineId,
        environment: studioProjectContinuityReference(project),
      })
      const ask = (subject: typeof project, operation: 'analyze' | 'execute' = 'analyze') =>
        execution.lessonRuntime(request(), pythonLessonId, pythonBlockId, 'kids', {
          baselineId,
          operation,
          subject: studioRuntimeSubject(subject),
          revision: 'a'.repeat(64),
        })
      const decision = await ask(project)
      expect(decision.actor).toEqual({
        userId: env.f.profileId,
        accountId: null,
        school: {
          purpose: 'school_learning_scope_v1',
          profileId: env.f.profileId,
          institutionId: env.institutionId,
          sessionId: env.sessionId,
        },
      })
      expect(decision.projectId).toBe(project.id)
      expect(decision.context).toEqual({
        kind: 'lesson',
        lessonId: pythonLessonId,
        blockId: pythonBlockId,
        baselineId,
      })
      expect(decision.frame.url).toBe(
        `https://runtime.example.test/v1/runtimes/${project.runtime.manifestSha256}/frame.html`,
      )
      expect((await ask(project, 'execute')).operation).toBe('execute')
      // O projeto guardado pelo perfil (ou por outra sessão) não é o deste tablet.
      for (const viewer of [env.f.profileId, randomUUID()])
        expect(
          code(
            await failure(ask({ ...project, id: lessonStudioProjectId(pythonBlockId, viewer) })),
          ),
        ).toBe('VALIDATION_ERROR')
      // A entrega Python passa pela mesma identidade do projeto.
      const wrong = await failure(
        execution.submit(request(), {
          operationId: randomUUID(),
          lessonId: pythonLessonId,
          blockId: pythonBlockId,
          revision: 'b'.repeat(32),
          kind: 'studio',
          project: { ...project, id: lessonStudioProjectId(pythonBlockId, env.f.profileId) },
        }),
      )
      expect(wrong).toBeInstanceOf(LearningConflictError)
      const sent = await execution.submit(request(), {
        operationId: randomUUID(),
        lessonId: pythonLessonId,
        blockId: pythonBlockId,
        revision: 'b'.repeat(32),
        kind: 'studio',
        project,
      })
      expect(typeof sent.submittedAt).toBe('string')
      expect((await execution.complete(request(), pythonLessonId)).completedLessons).toBe(1)
      // A aula com Python conclui no tablet pela régua do C2b.
      expect(tablet(await execution.open(request(), slug, pythonLessonId, 'kids'))).toBe(true)

      // Outro aluno, com o projeto deste tablet: sem o vínculo dele, nada.
      const other = await compose()
      expect(
        await failure(
          other.execution.lessonRuntime(other.request(), pythonLessonId, pythonBlockId, 'kids', {
            baselineId,
            operation: 'analyze',
            subject: studioRuntimeSubject(project),
            revision: 'a'.repeat(64),
          }),
        ),
      ).not.toBeNull()
      // Sem a vaga da escola, nem o ambiente.
      let covered = true
      const revoked = await compose({ seat: () => covered })
      covered = false
      expect(
        await failure(
          revoked.execution.lessonRuntime(
            revoked.request(),
            pythonLessonId,
            pythonBlockId,
            'kids',
            {
              baselineId,
              operation: 'analyze',
              subject: studioRuntimeSubject({
                ...project,
                id: lessonStudioProjectId(pythonBlockId, revoked.sessionId),
              }),
              revision: 'a'.repeat(64),
            },
          ),
        ),
      ).toBeInstanceOf(SchoolSeatRequiredError)
    }, 60_000)

    test('Pinta: o crachá entrega o desenho do objeto canônico do C1; a conclusão aceita; nada é publicado', async () => {
      const env = await compose()
      const { execution, deliveries, request, actor } = env
      const target = { actor, lessonId: pintaLessonId, blockId: pintaId }
      // Sem a entrega, a regra real do bloco recusa (já com a admissão: é uma escrita).
      expect(code(await failure(execution.complete(request(), pintaLessonId)))).toBe(
        'PINTA_GATE_NOT_SUBMITTED',
      )
      // Sem o desenho guardado na aula, não há o que entregar.
      const requestId = randomUUID()
      expect(
        code(
          await failure(
            deliveries.preparePinta(target, {
              requestId,
              revision: pintaRevision,
              sourceRevision: 1,
            }),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      const ticket = await confirmDrawing(env, 0, FIRST)
      // Revisão do C2b: a leitura do C1 diz que o desenho guardado é o selado (o tablet não supõe).
      expect(
        await env.drafts.read({
          actor,
          tool: 'lesson-pinta',
          blockId: pintaId,
          lessonId: pintaLessonId,
        }),
      ).toMatchObject({
        item: { revision: ticket.revision, contentFingerprint: FIRST },
        pintaLessonStorage: 'pinta-lesson-sealed-v1',
      })
      // A revisão que não é a confirmada (vencida ou futura) não entrega.
      expect(
        code(
          await failure(
            deliveries.preparePinta(target, {
              requestId,
              revision: pintaRevision,
              sourceRevision: ticket.revision + 1,
            }),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      const input = {
        requestId,
        revision: pintaRevision,
        sourceRevision: ticket.revision,
        message: 'Professora, olha a minha nave.',
      }
      const plan = await deliveries.preparePinta(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      // A fonte é o objeto canônico confirmado no C1; o destino, a cópia da entrega do perfil.
      expect(plan.copies).toEqual([
        {
          source: ticket.storageKey,
          destination: pintaLessonDeliveryKey(
            env.f.profileId,
            pintaId,
            requestId,
            plan.copyGeneration,
          ),
        },
      ])
      expect(plan.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: env.f.profileId,
        creatorAccountSnapshotId: null,
      })
      expect(plan.source.generationCreatedAt).toBe(ticket.generationCreatedAt)
      const location = { storageKey: plan.snapshot.source.storageKey, url: 'https://ugc.test/x' }
      const receipt = await deliveries.commitPinta(target, input, location, {
        copyGeneration: plan.copyGeneration,
      })
      expect(typeof receipt.submittedAt).toBe('string')
      expect(env.loads).toEqual([plan.snapshot.source.storageKey])
      // Repetir (resposta perdida) devolve o mesmo recibo, sem outra cópia nem outra entrega.
      expect(
        await deliveries.commitPinta(target, input, location, {
          copyGeneration: plan.copyGeneration,
        }),
      ).toEqual(receipt)
      expect(await deliveries.preparePinta(target, input)).toEqual({
        completed: true,
        result: receipt,
      })
      const own = await execution.ownSubmission(request(), pintaLessonId, pintaId, 'pinta')
      expect(
        pintaLessonDeliveryForOwner(own.project, { userId: env.f.profileId, blockId: pintaId }),
      ).toEqual(plan.snapshot)
      // A regra real da aula agora aceita a conclusão.
      expect((await execution.complete(request(), pintaLessonId)).completedLessons).toBe(1)
      const db = env.db
      const submissions = await db
        .select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.userId, env.f.profileId))
      expect(submissions.map((row) => [row.blockId, row.subjectKind, row.accountId])).toEqual([
        [pintaId, 'learner_profile', null],
      ])
      const copies = await db
        .select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.userId, env.f.profileId))
      expect(copies.map((row) => row.generation)).toEqual([plan.copyGeneration])
      // Nada vai para o mural: a origem da publicação recusa o crachá e nenhum recibo nasce.
      expect(await failure(execution.showcase(request(), pintaLessonId, pintaId))).toBeInstanceOf(
        SchoolPublicationClosedError,
      )
      expect(
        await db
          .select()
          .from(showcasePublicationReceipts)
          .where(eq(showcasePublicationReceipts.subjectId, env.f.profileId)),
      ).toEqual([])
      // Concluir no tablet: o Pinta abriu; a galeria obrigatória segue fechada.
      expect(tablet(await execution.open(request(), slug, pintaLessonId, 'kids'))).toBe(true)
      expect(tablet(await execution.open(request(), slug, galleryLessonId, 'kids'))).toBe(false)
    }, 60_000)

    test('Pinta: no crachá do perfil criado pela família, a fonte é o objeto do C1 (nunca a V1); a família do mesmo perfil segue na V1', async () => {
      // Revisão do C2b: a família resgatou o bilhete com `link_existing` e o crachá aponta para o
      // perfil dela (`creatorAccountSnapshotId` da conta). A fonte da entrega sai de quem entrega (a
      // sessão do crachá), nunca da origem do perfil.
      const creator = randomUUID()
      const objects = new Map<
        string,
        Awaited<ReturnType<SchoolLessonCreationsService['download']>>
      >()
      const env = await compose({
        creator,
        // A leitura do C1 que a entrega faz: hoje o C1 recusa este perfil (abaixo), então a prova
        // usa o retrato do que ele devolve depois da ativação da fonte canônica.
        download: async (target) => {
          const object = objects.get(target.blockId)
          if (!object) throw new Error('Objeto do C1 ausente na prova.')
          return structuredClone(object)
        },
      })
      const { db, execution, request, actor, deliveries } = env
      const clock = env.f.options.clock,
        profileId = env.f.profileId
      // Hoje a fonte global das criações é a V1: o C1 não guarda nem lê o desenho deste perfil
      // (só o perfil de origem institucional escreve na fonte canônica antes da ativação).
      expect(code(await failure(confirmDrawing(env, 0, FIRST)))).toBe(
        'CREATION_HISTORY_UNAVAILABLE',
      )
      const admitted = await new SchoolLearningAdmissionService({
        seats: env.seats,
        store: new DrizzleSchoolLearningAdmissionRepository(db, clock),
      }).prepare(request())
      expect(admitted).toMatchObject({ profileId, creationSource: 'legacy_bound' })
      const scope = await execution.authorizeLesson(request(), pintaLessonId, 'execute')
      if (scope.privileged || scope.context.kind !== 'learner_profile')
        throw new Error('Contexto do crachá esperado.')
      const identity = scope.context.scope.identity
      expect(identity).toEqual({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: creator,
      })
      const generation = '2026-12-05T12:00:00.123456Z',
        at = clock()
      // O objeto que o C1 grava para este perfil: a mesma tabela canônica, com a conta da família.
      const lessonObject = (blockId: string) => ({
        id: randomUUID(),
        audience: 'kids' as const,
        subjectKind: 'learner_profile' as const,
        userId: profileId,
        accountId: creator,
        tool: 'lesson-pinta' as const,
        itemId: blockId,
        name: 'Meu desenho',
        kind: 'pixel-sprite',
        itemUpdatedAt: at,
        revision: 1,
        lastReservedRevision: 1,
        formatVersion: 8,
        bytes: 64,
        contentFingerprint: FIRST,
        storageRef: canonicalLessonCreationObjectKey(
          identity,
          generation,
          creationStorageKey(profileId, 'lesson-pinta', blockId, 1, 'kids'),
        ),
        createdAt: at,
        syncedAt: at,
      })
      const downloaded = (row: ReturnType<typeof lessonObject>) => ({
        item: {
          tool: row.tool,
          itemId: row.itemId,
          name: row.name,
          kind: row.kind,
          itemUpdatedAt: at,
          revision: row.revision,
          formatVersion: row.formatVersion,
          bytes: row.bytes,
          thumb: null,
          syncedAt: at,
          contentFingerprint: row.contentFingerprint,
        },
        storageRef: row.storageRef,
        parts: [],
        source: { identity, generationCreatedAt: generation },
      })
      const badgeObject = lessonObject(pintaId)
      await db.insert(learningCreations).values(badgeObject)
      objects.set(pintaId, downloaded(badgeObject))
      // O desenho da família do mesmo perfil, guardado em casa: a fonte V1.
      await db.insert(creations).values({
        id: randomUUID(),
        audience: 'kids',
        userId: profileId,
        accountId: creator,
        tool: 'lesson-pinta',
        itemId: familyPintaId,
        name: 'Desenho de casa',
        kind: 'pixel-sprite',
        itemUpdatedAt: at,
        revision: 1,
        formatVersion: 8,
        contentFingerprint: FIRST,
        storageRef: pintaLessonDraftSealedKey(profileId, familyPintaId, 1, 'kids'),
        createdAt: at,
        syncedAt: at,
      })

      // O crachá entrega do objeto do C1, pelo gravador canônico.
      const target = { actor, lessonId: pintaLessonId, blockId: pintaId }
      const input = { requestId: randomUUID(), revision: pintaRevision, sourceRevision: 1 }
      const plan = await deliveries.preparePinta(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      expect(plan.copies).toEqual([
        {
          source: badgeObject.storageRef,
          destination: pintaLessonDeliveryKey(
            profileId,
            pintaId,
            input.requestId,
            plan.copyGeneration,
          ),
        },
      ])
      const receipt = await deliveries.commitPinta(
        target,
        input,
        { storageKey: plan.snapshot.source.storageKey, url: 'https://ugc.test/familia' },
        { copyGeneration: plan.copyGeneration },
      )
      expect(typeof receipt.submittedAt).toBe('string')
      expect(
        (
          await db.select().from(studioSubmissions).where(eq(studioSubmissions.userId, profileId))
        ).map((row) => [row.blockId, row.subjectKind, row.accountId]),
      ).toEqual([[pintaId, 'learner_profile', creator]])

      // O crachá nunca entrega da V1, nem do desenho de casa do mesmo perfil.
      objects.set(familyPintaId, downloaded(lessonObject(familyPintaId)))
      const fromHome = { actor, lessonId: familyLessonId, blockId: familyPintaId }
      const homeInput = { requestId: randomUUID(), revision: pintaRevision, sourceRevision: 1 }
      const homePlan = await deliveries.preparePinta(fromHome, homeInput)
      if (homePlan.completed) throw new Error('Plano de cópia esperado.')
      expect(
        await failure(
          deliveries.commitPinta(
            fromHome,
            homeInput,
            { storageKey: homePlan.snapshot.source.storageKey, url: 'https://ugc.test/casa' },
            { copyGeneration: homePlan.copyGeneration },
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)

      // A família do mesmo perfil entrega pela fonte V1, como sempre (o caminho da conta não muda).
      const familyUser = randomUUID(),
        familySession = randomUUID()
      const family = {
        kind: 'learner_profile' as const,
        scope: {
          state: 'resolved' as const,
          actor: { userId: familyUser, profileId, sessionId: familySession },
          verifiedActor: {
            kind: 'learner' as const,
            actorId: familyUser,
            sessionId: familySession,
            effectiveProfileId: profileId,
            familyId: randomUUID(),
            supportCaseId: null,
            authorizationVersion: 1,
          },
          identity: {
            kind: 'learner_profile' as const,
            profileId,
            creatorAccountSnapshotId: creator,
          },
          authorizationVersion: 1,
          checkedAt: at.toISOString(),
          validUntil: new Date(at.getTime() + 2000).toISOString(),
        },
      }
      const lesson = await new DrizzleCourseRepository(db).findLessonWithContent(familyLessonId)
      if (!lesson) throw new Error('Aula da família ausente.')
      const { publication } = (await env.sections.assertBlock(family, lesson, familyPintaId)).facts
      const familyRequest = randomUUID(),
        familyGeneration = randomUUID()
      const snapshot: PintaLessonDelivery = {
        kind: 'pinta-lesson-delivery',
        version: 1,
        requestId: familyRequest,
        copyGeneration: familyGeneration,
        blockRevision: pintaRevision,
        source: {
          itemId: familyPintaId,
          revision: 1,
          formatVersion: 8,
          storageKey: pintaLessonDeliveryKey(
            profileId,
            familyPintaId,
            familyRequest,
            familyGeneration,
          ),
        },
      }
      await new DrizzleLearningGalleryCopyRepository(db, clock).reserve(
        family,
        {
          lessonId: familyLessonId,
          blockId: familyPintaId,
          revision: pintaRevision,
          generation: familyGeneration,
          snapshot,
        },
        publication,
      )
      const familyReceipt = await new DrizzleLearningSubmissionDeliveryRepository(
        db,
        clock,
      ).deliver(
        family,
        {
          id: familyRequest,
          lessonId: familyLessonId,
          blockId: familyPintaId,
          kind: 'pinta',
          revision: pintaRevision,
          project: snapshot,
          message: null,
          messageSpoken: false,
          contentFingerprint: FIRST,
        },
        publication,
      )
      expect(familyReceipt.submittedAt).toEqual(at)
      expect(
        (await db.select().from(studioSubmissions).where(eq(studioSubmissions.userId, profileId)))
          .map((row) => `${row.blockId}:${row.accountId}`)
          .sort(),
      ).toEqual([`${familyPintaId}:${creator}`, `${pintaId}:${creator}`].sort())
    }, 60_000)

    test('Pinta: desenho vencido, outro aluno ou sem vaga não entregam, e nada é gravado', async () => {
      const env = await compose()
      const { deliveries, actor } = env
      const target = { actor, lessonId: pintaLessonId, blockId: pintaId }
      const first = await confirmDrawing(env, 0, FIRST)
      const input = {
        requestId: randomUUID(),
        revision: pintaRevision,
        sourceRevision: first.revision,
      }
      const plan = await deliveries.preparePinta(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      // O desenho mudou na aula depois da cópia: o plano antigo não grava.
      const second = await confirmDrawing(env, first.revision, SECOND)
      env.setFingerprint(SECOND)
      const stale = await failure(
        deliveries.commitPinta(
          target,
          input,
          { storageKey: plan.snapshot.source.storageKey, url: 'https://ugc.test/x' },
          { copyGeneration: plan.copyGeneration },
        ),
      )
      expect(stale === null ? 'delivered' : 'refused').toBe('refused')
      // Os bytes copiados precisam ser os da revisão confirmada.
      const next = {
        requestId: randomUUID(),
        revision: pintaRevision,
        sourceRevision: second.revision,
      }
      const fresh = await deliveries.preparePinta(target, next)
      if (fresh.completed) throw new Error('Plano de cópia esperado.')
      env.setFingerprint(FIRST)
      expect(
        await failure(
          deliveries.commitPinta(
            target,
            next,
            { storageKey: fresh.snapshot.source.storageKey, url: 'https://ugc.test/y' },
            { copyGeneration: fresh.copyGeneration },
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)
      expect(
        await env.db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.userId, env.f.profileId)),
      ).toEqual([])

      // Outro aluno: a fonte é sempre a do próprio perfil, e ele não tem desenho na aula.
      const other = await compose()
      expect(
        code(
          await failure(
            other.deliveries.preparePinta(
              { actor: other.actor, lessonId: pintaLessonId, blockId: pintaId },
              { requestId: randomUUID(), revision: pintaRevision, sourceRevision: second.revision },
            ),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      expect(
        await env.db
          .select()
          .from(galleryCopyAttempts)
          .where(eq(galleryCopyAttempts.userId, other.f.profileId)),
      ).toEqual([])
      // Sem a vaga da escola: recusa antes de admitir ou reservar.
      let covered = true
      const revoked = await compose({ seat: () => covered })
      covered = false
      expect(
        await failure(
          revoked.deliveries.preparePinta(
            { actor: revoked.actor, lessonId: pintaLessonId, blockId: pintaId },
            { requestId: randomUUID(), revision: pintaRevision, sourceRevision: 1 },
          ),
        ),
      ).toBeInstanceOf(SchoolSeatRequiredError)
      expect(
        await env.db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, revoked.f.profileId)),
      ).toEqual([])
    }, 60_000)

    test('D3: a galeria do tablet entrega um trabalho da própria aula do crachá; outra aula e outro aluno recusam; a conclusão aceita', async () => {
      const env = await compose()
      const { execution, deliveries, request, actor, db } = env
      const target = { actor, lessonId: worksLessonId, blockId: worksGalleryId }
      const copiesOf = (profileId: string) =>
        db.select().from(galleryCopyAttempts).where(eq(galleryCopyAttempts.userId, profileId))
      // A galeria é obrigatória: sem a entrega, a regra real da aula recusa a conclusão.
      expect(code(await failure(execution.complete(request(), worksLessonId)))).not.toBeNull()
      // A aula tem trabalhos para a galeria escolher: conclui no tablet (a régua do core).
      expect(tablet(await execution.open(request(), slug, worksLessonId, 'kids'))).toBe(true)
      const pick = (itemId: string, revision: number) => ({
        requestId: randomUUID(),
        revision: worksGalleryRevision,
        items: [{ itemId, revision }],
      })
      // Nada guardado no bloco ainda: não há o que entregar, e nada é reservado.
      expect(code(await failure(deliveries.prepareGallery(target, pick(worksFirstId, 1))))).toBe(
        'VALIDATION_ERROR',
      )
      expect(await copiesOf(env.f.profileId)).toEqual([])
      const drawing = await confirmDrawing(env, 0, FIRST, {
        blockId: worksFirstId,
        lessonId: worksLessonId,
      })
      // O desenho de OUTRA aula do mesmo perfil não é um trabalho desta aula.
      const elsewhere = await confirmDrawing(env, 0, SECOND)
      expect(
        code(await failure(deliveries.prepareGallery(target, pick(pintaId, elsewhere.revision)))),
      ).toBe('VALIDATION_ERROR')
      // A revisão que não é a confirmada não entrega.
      expect(
        code(
          await failure(
            deliveries.prepareGallery(target, pick(worksFirstId, drawing.revision + 1)),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      expect(await copiesOf(env.f.profileId)).toEqual([])
      const input = { ...pick(worksFirstId, drawing.revision), message: 'Escolhi este.' }
      const plan = await deliveries.prepareGallery(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      const prefix = galleryCopyItemPrefix({
        userId: env.f.profileId,
        blockId: worksGalleryId,
        requestId: input.requestId,
        generation: plan.copyGeneration,
        itemId: worksFirstId,
        revision: drawing.revision,
      })
      // A fonte é o objeto canônico confirmado no C1; o destino, a cópia da galeria do perfil.
      expect(plan.copies).toEqual([
        { source: drawing.storageKey, destination: `${prefix}/project.gz` },
      ])
      expect(plan.works).toEqual([
        { itemId: worksFirstId, revision: drawing.revision, contentFingerprint: FIRST, parts: [] },
      ])
      expect(plan.snapshot).toMatchObject({
        kind: 'gallery-delivery',
        tool: 'pinta',
        requestId: input.requestId,
        copyGeneration: plan.copyGeneration,
        items: [
          {
            itemId: worksFirstId,
            revision: drawing.revision,
            name: 'Meu desenho',
            kind: 'pixel-sprite',
            storageKey: `${prefix}/project.gz`,
            parts: [],
          },
        ],
      })
      expect(plan.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: env.f.profileId,
        creatorAccountSnapshotId: null,
      })
      // O BFF conferiu outra impressão: nada é gravado.
      expect(
        await failure(
          deliveries.commitGallery(
            target,
            input,
            [{ itemId: worksFirstId, revision: drawing.revision, contentFingerprint: SECOND }],
            { copyGeneration: plan.copyGeneration },
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)
      expect(
        await db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.blockId, worksGalleryId)),
      ).toEqual([])
      // Revisão do D3: a cópia guarda a impressão que o BFF conferiu, e o SQL compara com a linha
      // canônica do trabalho sob a trava, sem o serviço na frente. Mesmo com a cópia reservada, a
      // entrega com outra impressão (ou sem nenhuma) recusa sem gravar.
      expect(plan.snapshot.items.map((item) => item.contentFingerprint)).toEqual([FIRST])
      const sqlContext = await request().storage.resolve(),
        sqlLesson = await new DrizzleCourseRepository(db).findLessonWithContent(worksLessonId)
      if (!sqlLesson) throw new Error('Aula ausente.')
      const sqlPublication = (await env.sections.assertBlock(sqlContext, sqlLesson, worksGalleryId))
        .facts.publication
      for (const contentFingerprint of [SECOND, undefined]) {
        const requestId = randomUUID(),
          generation = randomUUID(),
          prefix = galleryCopyItemPrefix({
            userId: env.f.profileId,
            blockId: worksGalleryId,
            requestId,
            generation,
            itemId: worksFirstId,
            revision: drawing.revision,
          })
        const mismatched: GallerySubmission = {
          kind: 'gallery-delivery',
          version: 1,
          requestId,
          copyGeneration: generation,
          tool: 'pinta',
          items: [
            {
              itemId: worksFirstId,
              revision: drawing.revision,
              name: 'Meu desenho',
              kind: 'pixel-sprite',
              storageKey: `${prefix}/project.gz`,
              parts: [],
              ...(contentFingerprint ? { contentFingerprint } : {}),
            },
          ],
        }
        expect(
          await new DrizzleLearningGalleryCopyRepository(db, env.f.options.clock).reserve(
            sqlContext,
            {
              lessonId: worksLessonId,
              blockId: worksGalleryId,
              revision: worksGalleryRevision,
              generation,
              snapshot: mismatched,
            },
            sqlPublication,
          ),
        ).toBe('reserved')
        expect(
          await failure(
            new DrizzleLearningSubmissionDeliveryRepository(db, env.f.options.clock).deliver(
              sqlContext,
              {
                id: requestId,
                lessonId: worksLessonId,
                blockId: worksGalleryId,
                kind: 'pinta',
                revision: worksGalleryRevision,
                project: mismatched,
                message: null,
                messageSpoken: false,
                contentFingerprint: null,
              },
              sqlPublication,
            ),
          ),
        ).toBeInstanceOf(LearningConflictError)
      }
      expect(
        await db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.blockId, worksGalleryId)),
      ).toEqual([])
      const verified = [
        { itemId: worksFirstId, revision: drawing.revision, contentFingerprint: FIRST },
      ]
      const receipt = await deliveries.commitGallery(target, input, verified, {
        copyGeneration: plan.copyGeneration,
      })
      expect(typeof receipt.submittedAt).toBe('string')
      // Repetir (resposta perdida) devolve o mesmo recibo, sem outra cópia nem outra entrega.
      expect(
        await deliveries.commitGallery(target, input, verified, {
          copyGeneration: plan.copyGeneration,
        }),
      ).toEqual(receipt)
      expect(await deliveries.prepareGallery(target, input)).toEqual({
        completed: true,
        result: receipt,
      })
      // A entrega foi pelo gravador canônico: o perfil é o dono, sem conta.
      const submitted = await db
        .select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, worksGalleryId))
      expect(
        submitted.map((row) => [row.userId, row.subjectKind, row.accountId, row.lessonId]),
      ).toEqual([[env.f.profileId, 'learner_profile', null, worksLessonId]])
      expect((submitted[0]?.project as GallerySubmission).items.map((item) => item.itemId)).toEqual(
        [worksFirstId],
      )
      // A regra real da aula agora aceita a conclusão (a professora vê "Concluiu" no P7).
      expect((await execution.complete(request(), worksLessonId)).completedLessons).toBeGreaterThan(
        0,
      )
      expect(tablet(await execution.open(request(), slug, worksLessonId, 'kids'))).toBe(true)
      // Nada vai para o mural nem para a publicação.
      expect(
        await db
          .select()
          .from(showcasePublicationReceipts)
          .where(eq(showcasePublicationReceipts.subjectId, env.f.profileId)),
      ).toEqual([])

      // O SQL confere de novo pela origem de quem entrega: o desenho de outra aula recusa mesmo sem
      // o serviço na frente.
      const context = await request().storage.resolve(),
        lesson = await new DrizzleCourseRepository(db).findLessonWithContent(worksLessonId)
      if (!lesson) throw new Error('Aula ausente.')
      const { publication } = (await env.sections.assertBlock(context, lesson, worksGalleryId))
        .facts
      const forgedId = randomUUID(),
        forgedGeneration = randomUUID(),
        forgedPrefix = galleryCopyItemPrefix({
          userId: env.f.profileId,
          blockId: worksGalleryId,
          requestId: forgedId,
          generation: forgedGeneration,
          itemId: pintaId,
          revision: elsewhere.revision,
        })
      const forged: GallerySubmission = {
        kind: 'gallery-delivery',
        version: 1,
        requestId: forgedId,
        copyGeneration: forgedGeneration,
        tool: 'pinta',
        items: [
          {
            itemId: pintaId,
            revision: elsewhere.revision,
            name: 'Desenho de outra aula',
            kind: 'pixel-sprite',
            storageKey: `${forgedPrefix}/project.gz`,
            parts: [],
          },
        ],
      }
      expect(
        await failure(
          new DrizzleLearningSubmissionDeliveryRepository(db, env.f.options.clock).deliver(
            context,
            {
              id: forgedId,
              lessonId: worksLessonId,
              blockId: worksGalleryId,
              kind: 'pinta',
              revision: worksGalleryRevision,
              project: forged,
              message: null,
              messageSpoken: false,
              contentFingerprint: null,
            },
            publication,
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)

      // Outro aluno: a fonte é sempre a do próprio perfil, e ele não guardou nada nesta aula.
      const other = await compose()
      expect(
        code(
          await failure(
            other.deliveries.prepareGallery(
              { actor: other.actor, lessonId: worksLessonId, blockId: worksGalleryId },
              pick(worksFirstId, drawing.revision),
            ),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      expect(await copiesOf(other.f.profileId)).toEqual([])
    }, 60_000)

    test('D3: no crachá do perfil criado pela família a galeria não tem trabalho guardado e não conclui no tablet', async () => {
      const env = await compose({ creator: randomUUID() })
      expect(tablet(await env.execution.open(env.request(), slug, worksLessonId, 'kids'))).toBe(
        false,
      )
    }, 60_000)
  },
)
