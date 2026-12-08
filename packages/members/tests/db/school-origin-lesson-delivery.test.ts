/**
 * Revisão do C3b: a entrega do desenho do Pinta EM CASA do perfil que a família assumiu da escola,
 * pelas composições de produção (`createLearningExecution`, `createSchoolOriginLessonCreations`,
 * `createSchoolOriginLessonDeliveries`, `createLearningGalleryExecution`) no PostgreSQL real. O Auth
 * (a sessão do perfil e o crachá), a licença gravada da conta e os bytes da cópia são fixtures
 * rotuladas; a admissão, os objetos canônicos da aula, a reserva da cópia, a entrega, a conclusão e
 * as leituras do desenho entregue são os gravadores e leitores SQL reais.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  defaultLessonSection,
  type GallerySubmission,
  galleryCopyItemPrefix,
  type PintaLessonDelivery,
  pintaLessonDeliveryForOwner,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import type { SchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import type { PintaLessonSourceService } from '../../src/application/learning/pinta-lesson-source.service'
import { ResolveLearningDeliveryActorService } from '../../src/application/learning/resolve-learning-delivery-actor.service'
import { SectionProgressionService } from '../../src/application/learning/section-progression.service'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import type { SchoolOriginLessonCreationsService } from '../../src/application/school-access/school-origin-lesson-creations.service'
import {
  SchoolOriginCreationSourceRequiredError,
  SchoolOriginProfileNotAdmittedError,
} from '../../src/domain/creations/creation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { SchoolOriginGalleryDeliveryClosedError } from '../../src/domain/school-access/school-access.errors'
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
  lessonBlocks,
  lessonStructures,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { createLearningExecution } from '../../src/learning-execution.composition'
import { createLearningGalleryExecution } from '../../src/learning-gallery.composition'
import {
  createSchoolLessonCreations,
  createSchoolOriginLessonCreations,
  createSchoolOriginLessonDeliveries,
} from '../../src/school-lesson-creations.composition'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import {
  currentLearningActorFixture,
  institutionalLearningActorFixture,
} from '../support/learning-creation-context-fixture'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

type ProfileDeliveryActor = Extract<LearningDeliveryActor, { kind: 'learner_profile' }>

/** O erro de uma promessa, ou `null` (nunca `expect(promise).rejects` com o postgres.js). */
async function failure(work: PromiseLike<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}
const refuse = (what: string) => async () => {
  throw new Error(`A sessão do perfil em casa não consulta ${what}.`)
}
const code = (error: unknown) => (error as { code?: string } | null)?.code ?? null
const FIRST = `v1:${'a'.repeat(64)}`
type Badge = ReturnType<typeof schoolExecutionRequestFixture>

describe.skipIf(!accessRightsDatabaseUrl)(
  'Revisão do C3b: a entrega do desenho do Pinta em casa do perfil assumido da escola no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      pintaLessonId = randomUUID(),
      pintaId = randomUUID(),
      nextLessonId = randomUUID(),
      nextPintaId = randomUUID(),
      galleryLessonId = randomUUID(),
      galleryId = randomUUID(),
      // D3: a aula com um desenho e a galeria que escolhe entre os trabalhos dela.
      worksLessonId = randomUUID(),
      worksPintaId = randomUUID(),
      worksGalleryId = randomUUID(),
      worksGalleryRevision = '3'.repeat(32),
      pintaRevision = '7'.repeat(32),
      chain = 'farol-de-casa'
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      await activateEmptyConversationSourceFixture(db, () => at)
      await db.insert(courses).values({
        id: courseId,
        slug: `jornada-c3b-casa-${courseId}`,
        title: 'Jornada C3b em casa',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        sequentialLock: false,
        status: 'published',
        version: 1,
        createdAt: at,
        updatedAt: at,
      })
      await db
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Unidade C3b', createdAt: at, updatedAt: at })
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
          lesson(pintaLessonId, 'O farol em casa', 0),
          lesson(nextLessonId, 'O farol continua', 1),
          lesson(galleryLessonId, 'A galeria em casa', 2),
          lesson(worksLessonId, 'A galeria com os trabalhos da aula', 3),
        ])
      await db.insert(lessonBlocks).values([
        {
          id: pintaId,
          lessonId: pintaLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: pintaRevision,
          content: { kind: 'pinta', initialAsset: null, chain },
        },
        {
          id: nextPintaId,
          lessonId: nextLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: '6'.repeat(32),
          content: { kind: 'pinta', initialAsset: null, chain },
        },
        {
          id: galleryId,
          lessonId: galleryLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: '5'.repeat(32),
          content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 2 } },
        },
        {
          id: worksPintaId,
          lessonId: worksLessonId,
          kind: 'pinta',
          sortOrder: 0,
          contentRevision: '2'.repeat(32),
          content: { kind: 'pinta', initialAsset: null, purpose: 'experiment' },
        },
        {
          id: worksGalleryId,
          lessonId: worksLessonId,
          kind: 'pinta',
          sortOrder: 1,
          contentRevision: worksGalleryRevision,
          content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } },
        },
      ])
      // D3: uma parte de entrega com o desenho e a galeria; só a galeria é obrigatória.
      await db.insert(lessonStructures).values({
        lessonId: worksLessonId,
        revision: randomUUID(),
        sections: [
          {
            ...defaultLessonSection(randomUUID(), 'Desenhe e entregue', [
              worksPintaId,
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

    function sections(clock: () => Date) {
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

    /** O tablet (C1): admite o perfil e guarda o desenho da aula no objeto canônico. */
    async function drawOnTablet(
      f: Badge,
      at: { blockId: string; lessonId: string } = { blockId: pintaId, lessonId: pintaLessonId },
      draft: { baseRevision?: number; fingerprint?: string } = {},
    ) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        seats = { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
        school = new SchoolLessonAuthorization({ seats, courses: catalogue, clock })
      const drafts = createSchoolLessonCreations({
        db,
        clock,
        school: f.options.authority,
        seats,
        courses: catalogue,
        lessons: {
          authorizeLesson: (input, id, action) =>
            school.lesson(input as SchoolLearningExecutionRequest, id, action),
        },
        sections: sections(clock),
      })
      const target = {
        actor: {
          kind: 'school_student' as const,
          school: {
            purpose: 'school_learning_scope_v1' as const,
            profileId: f.profileId,
            sessionId: f.options.headers['x-auth-kids-session-id'],
            institutionId: f.options.headers['x-auth-kids-institution-id'],
          },
          sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
        },
        tool: 'lesson-pinta' as const,
        blockId: at.blockId,
        lessonId: at.lessonId,
      }
      const reserved = await drafts.reserve(target, {
        operationId: randomUUID(),
        tool: 'lesson-pinta',
        blockId: at.blockId,
        baseRevision: draft.baseRevision ?? 0,
        name: 'Meu farol',
        kind: 'pixel-sprite',
        itemUpdatedAt: '2026-12-05T12:30:00.000Z',
        bytes: 64,
        formatVersion: 8,
        maxReadFormatVersion: 8,
        thumb: null,
        contentFingerprint: draft.fingerprint ?? FIRST,
        gzipSha256: 'c'.repeat(64),
        encoding: {
          kind: 'pinta_lesson_document',
          envelopeVersion: 1,
          nativeVersion: 8,
          rootId: 'meu-farol',
        },
        parts: [],
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
      })
      if (reserved.intent?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      const { ticket, ticketHash } = reserved.intent
      const confirmed = await drafts.confirm(target, {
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

    /**
     * A casa: a sessão do perfil no aparelho da família. `origin: 'family'` é o perfil criado pela
     * conta (o V1 de sempre); sem ele, o perfil da escola que a família assumiu.
     */
    function home(
      f: Badge,
      options: {
        origin?: 'school' | 'family'
        /** Substituição rotulada da leitura do objeto canônico que a entrega faz. */
        download?: SchoolOriginLessonCreationsService['download']
      } = {},
    ) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        authorizerAccountId = randomUUID(),
        familyId = randomUUID(),
        origin = options.origin ?? 'school',
        learnerSections = sections(clock)
      const current = (actor: LearningDeliveryActor) =>
        origin === 'school'
          ? institutionalLearningActorFixture({
              clock,
              authCreatedAtUTC6: f.generationCreatedAt,
              profileId: f.profileId,
              institutionId: f.institutionId,
              registrationId: f.registrationId,
              authorizerAccountId,
              familyId,
              deliveryActor: actor,
            })
          : currentLearningActorFixture({
              kind: 'learner_profile',
              clock,
              authCreatedAtUTC6: f.generationCreatedAt,
              profileId: f.profileId,
              creatorAccountSnapshotId: authorizerAccountId,
              authorizerAccountId,
              familyId,
              financialOriginAccountId: authorizerAccountId,
              deliveryActor: actor,
            })
      const actor: ProfileDeliveryActor = {
        kind: 'learner_profile',
        actor: { userId: authorizerAccountId, profileId: f.profileId, sessionId: randomUUID() },
        sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
      }
      // Só a variante do perfil da sessão da conta tem o escopo (a do adulto não).
      const profileScope = () => {
        const storage = LearningCreationContext.capture(current(actor), clock).accountSessionStorage
        if (storage.kind !== 'learner_profile') throw new Error('Sessão do perfil esperada.')
        return storage.scope
      }
      // A licença gravada da conta não é o assunto desta prova: concede, rotulada.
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
        preview: { read: refuse('a prévia da equipe') },
        regular: { read: refuse('a sessão da conta') },
        sections: learnerSections,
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
      const drafts = createSchoolOriginLessonCreations({
        db,
        clock,
        actors: { resolve: async (input) => current(input) },
        courses: catalogue,
        lessons: execution,
        sections: learnerSections,
      })
      // A sessão do perfil como o Auth a resolve para a entrega (o mesmo quadro da fixture).
      const resolver = new ResolveLearningDeliveryActorService({
        learner: {
          resolve: async () => profileScope() as never,
        },
        regular: { read: refuse('a sessão da conta') },
        clock,
      })
      // Os bytes da cópia que o BFF fez: uma fixture rotulada com a impressão confirmada.
      const loads: string[] = []
      const source: Pick<PintaLessonSourceService, 'load'> = {
        load: async (raw, snapshot, owner) => {
          const delivery = pintaLessonDeliveryForOwner(snapshot, owner)
          const location = raw as { storageKey?: string }
          if (!delivery || location.storageKey !== delivery.source.storageKey)
            throw new Error('A cópia não é a desta entrega.')
          loads.push(location.storageKey)
          return { document: null as never, fingerprint: FIRST, sha256: 'd'.repeat(64), bytes: 64 }
        },
      }
      const deliveries = createSchoolOriginLessonDeliveries({
        db,
        clock,
        execution,
        drafts: options.download ? { download: options.download } : drafts,
        sections: learnerSections,
        source,
        resolveRequest: (input) => resolver.resolve(input),
      })
      const gallery = createLearningGalleryExecution({
        db,
        clock,
        courses: catalogue,
        execution,
        sections: learnerSections,
        learner: {
          resolve: async () => profileScope() as never,
        },
        regular: { read: refuse('a sessão da conta') },
        studioSource: { load: refuse('o projeto da galeria') },
        pintaSource: source,
      }).gallery
      return {
        execution,
        drafts,
        deliveries,
        gallery,
        actor,
        loads,
        authorizerAccountId,
        request: () => resolver.resolve(actor),
      }
    }

    async function factsOf(profileId: string) {
      const db = database.connection.db
      return {
        submissions: await db
          .select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.userId, profileId)),
        copies: await db
          .select()
          .from(galleryCopyAttempts)
          .where(eq(galleryCopyAttempts.userId, profileId)),
        profiles: await db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, profileId)),
      }
    }

    test('o perfil da escola entrega em casa do objeto canônico da aula; a conclusão aceita; o desenho entregue volta na leitura', async () => {
      const f = schoolExecutionRequestFixture(),
        ticket = await drawOnTablet(f),
        family = home(f)
      const target = { actor: family.actor, lessonId: pintaLessonId, blockId: pintaId }
      // Sem a entrega, a regra real do bloco recusa a conclusão.
      expect(
        code(await failure(family.execution.complete(await family.request(), pintaLessonId))),
      ).toBe('PINTA_GATE_NOT_SUBMITTED')
      const input = {
        requestId: randomUUID(),
        revision: pintaRevision,
        sourceRevision: ticket.revision,
        message: 'Fiz em casa.',
      }
      const plan = await family.deliveries.preparePinta(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      // A fonte é o objeto canônico confirmado (o mesmo que o tablet guardou), nunca a V1.
      expect(plan.copies).toEqual([
        {
          source: ticket.storageKey,
          destination: pintaLessonDeliveryKey(
            f.profileId,
            pintaId,
            input.requestId,
            plan.copyGeneration,
          ),
        },
      ])
      expect(plan.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      expect(plan.source.generationCreatedAt).toBe(f.generationCreatedAt)
      const location = { storageKey: plan.snapshot.source.storageKey, url: 'https://ugc.test/casa' }
      const receipt = await family.deliveries.commitPinta(target, input, location, {
        copyGeneration: plan.copyGeneration,
      })
      expect(typeof receipt.submittedAt).toBe('string')
      expect(family.loads).toEqual([plan.snapshot.source.storageKey])
      // Repetir devolve o mesmo recibo, sem outra cópia nem outra entrega.
      expect(
        await family.deliveries.commitPinta(target, input, location, {
          copyGeneration: plan.copyGeneration,
        }),
      ).toEqual(receipt)
      // O desenho entregue volta na leitura da casa (`pinta-submission` e a cadeia seguinte).
      const own = await family.execution.ownSubmission(
        await family.request(),
        pintaLessonId,
        pintaId,
        'pinta',
      )
      expect(
        pintaLessonDeliveryForOwner(own.project, { userId: f.profileId, blockId: pintaId }),
      ).toEqual(plan.snapshot)
      const carried = await family.execution.carryover(
        await family.request(),
        nextLessonId,
        nextPintaId,
        'pinta',
      )
      expect(
        pintaLessonDeliveryForOwner(carried.project, { userId: f.profileId, blockId: pintaId }),
      ).toEqual(plan.snapshot)
      // A regra real da aula agora aceita a conclusão.
      expect(
        (await family.execution.complete(await family.request(), pintaLessonId)).completedLessons,
      ).toBe(1)
      // O dono dos fatos é o perfil; a conta da família nunca entra.
      const facts = await factsOf(f.profileId)
      expect(facts.submissions.map((row) => [row.blockId, row.subjectKind, row.accountId])).toEqual(
        [[pintaId, 'learner_profile', null]],
      )
      expect(facts.copies.map((row) => [row.generation, row.accountId])).toEqual([
        [plan.copyGeneration, null],
      ])
      expect(JSON.stringify(facts).includes(family.authorizerAccountId)).toBe(false)
    }, 60_000)

    test('virada, lote V6: o "envio em dia" do perfil da escola lê o rascunho canônico dele (o "Enviar de novo"); a linha canônica não tem conta', async () => {
      const db = database.connection.db,
        upToDateLessonId = randomUUID(),
        upToDatePintaId = randomUUID(),
        at = new Date('2026-12-05T10:00:00Z')
      await db.insert(lessons).values({
        id: upToDateLessonId,
        moduleId,
        courseId,
        slug: upToDateLessonId,
        title: 'O farol em dia',
        sortOrder: 9,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values({
        id: upToDatePintaId,
        lessonId: upToDateLessonId,
        kind: 'pinta',
        sortOrder: 0,
        contentRevision: pintaRevision,
        content: { kind: 'pinta', initialAsset: null },
      })
      // A parte de entrega e a parte seguinte com o "envio em dia" do mesmo desenho.
      await db.insert(lessonStructures).values({
        lessonId: upToDateLessonId,
        revision: randomUUID(),
        sections: [
          {
            ...defaultLessonSection(randomUUID(), 'Desenhe e entregue', [upToDatePintaId]),
            intent: 'delivery',
            workspaceBlockId: upToDatePintaId,
            completion: { version: 1, blockIds: [upToDatePintaId] },
          },
          {
            ...defaultLessonSection(randomUUID(), 'Deixe com a sua cara', []),
            intent: 'closing',
            workspaceBlockId: upToDatePintaId,
            completion: { version: 1, blockIds: [], submissionUpToDate: true },
          },
        ],
      })
      const f = schoolExecutionRequestFixture(),
        where = { blockId: upToDatePintaId, lessonId: upToDateLessonId },
        ticket = await drawOnTablet(f, where),
        family = home(f)
      // A linha canônica do perfil da escola não tem conta (o que os leitores comparam). No
      // canônico, a conta é a coluna `creator_account_snapshot_id` (não há `account_id`).
      const [row] = await database.connection.sql<
        {
          creator_account_snapshot_id: string | null
          revision: number
          content_fingerprint: string | null
        }[]
      >`select creator_account_snapshot_id, revision, content_fingerprint
        from members.learning_creations
        where subject_kind='learner_profile' and subject_id=${f.profileId}::uuid
          and tool='lesson-pinta' and item_id=${upToDatePintaId}`
      expect(row).toEqual({
        creator_account_snapshot_id: null,
        revision: ticket.revision,
        content_fingerprint: FIRST,
      })
      // Entrega em casa o desenho guardado (FIRST).
      const target = { actor: family.actor, lessonId: upToDateLessonId, blockId: upToDatePintaId }
      const input = {
        requestId: randomUUID(),
        revision: pintaRevision,
        sourceRevision: ticket.revision,
      }
      const plan = await family.deliveries.preparePinta(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      await family.deliveries.commitPinta(
        target,
        input,
        { storageKey: plan.snapshot.source.storageKey, url: 'https://ugc.test/em-dia' },
        { copyGeneration: plan.copyGeneration },
      )
      const lesson = await new DrizzleCourseRepository(db).findLessonWithContent(upToDateLessonId)
      if (!lesson) throw new Error('Aula ausente.')
      // Cada leitura resolve a sessão de agora (o relógio da prova anda abaixo).
      const outdated = async () => {
        const context = await (await family.request()).storage.resolve()
        return JSON.stringify(await sections(f.options.clock).read(context, lesson)).includes(
          'submission-outdated',
        )
      }
      // O rascunho é o enviado: nada pede o envio de novo.
      expect(await outdated()).toBe(false)
      // O desenho muda no tablet DEPOIS do envio: o relógio da prova é fixo, e o "envio em dia" só
      // pede o envio de novo quando o rascunho é mais novo que o envio (`submissionFreshness`).
      f.advance(1000)
      await drawOnTablet(f, where, {
        baseRevision: ticket.revision,
        fingerprint: `v1:${'e'.repeat(64)}`,
      })
      // O "envio em dia" lê o canônico e pede o "Enviar de novo" (antes lia o V1, vazio).
      expect(await outdated()).toBe(true)
    }, 60_000)

    test('a entrega do objeto de outro perfil, sem desenho guardado ou sem admissão recusa antes da cópia', async () => {
      const a = schoolExecutionRequestFixture(),
        aTicket = await drawOnTablet(a)
      // B também foi admitido pelo crachá e guardou o próprio desenho.
      const b = schoolExecutionRequestFixture()
      await drawOnTablet(b)
      const bFacts = await factsOf(b.profileId)
      const target = (f: Badge, actor: ProfileDeliveryActor) => ({
        actor,
        lessonId: pintaLessonId,
        blockId: pintaId,
      })
      // O objeto de A, devolvido (substituição rotulada) à entrega de B: recusa pela identidade.
      const aHome = home(a)
      const aObject = await aHome.drafts.download({
        actor: aHome.actor,
        tool: 'lesson-pinta',
        blockId: pintaId,
        lessonId: pintaLessonId,
      })
      const bWithA = home(b, { download: async () => structuredClone(aObject) })
      expect(
        await failure(
          bWithA.deliveries.preparePinta(target(b, bWithA.actor), {
            requestId: randomUUID(),
            revision: pintaRevision,
            sourceRevision: aTicket.revision,
          }),
        ),
      ).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(await factsOf(b.profileId)).toEqual(bFacts)

      // Sem admissão (nem resgate nem crachá): recusa sem materializar o perfil nem reservar.
      const c = schoolExecutionRequestFixture(),
        cHome = home(c)
      expect(
        await failure(
          cHome.deliveries.preparePinta(target(c, cHome.actor), {
            requestId: randomUUID(),
            revision: pintaRevision,
            sourceRevision: 1,
          }),
        ),
      ).toBeInstanceOf(SchoolOriginProfileNotAdmittedError)
      const cFacts = await factsOf(c.profileId)
      expect(cFacts.profiles).toEqual([])
      expect(cFacts.copies).toEqual([])
      expect(cFacts.submissions).toEqual([])
    }, 60_000)

    test('a galeria segue fechada em casa para esse perfil, com a recusa explícita', async () => {
      const f = schoolExecutionRequestFixture()
      await drawOnTablet(f)
      const family = home(f)
      expect(
        await failure(
          family.gallery.prepare(await family.request(), galleryLessonId, galleryId, {
            requestId: randomUUID(),
            revision: '5'.repeat(32),
            items: [{ itemId: 'meu-desenho', revision: 1 }],
          }),
        ),
      ).toBeInstanceOf(SchoolOriginGalleryDeliveryClosedError)
      expect((await factsOf(f.profileId)).copies).toEqual([])
    }, 60_000)

    test('o perfil criado pela família recusa a entrega de casa do escritor canônico e segue na V1', async () => {
      const f = schoolExecutionRequestFixture(),
        family = home(f, { origin: 'family' })
      expect(
        await failure(
          family.deliveries.preparePinta(
            { actor: family.actor, lessonId: pintaLessonId, blockId: pintaId },
            { requestId: randomUUID(), revision: pintaRevision, sourceRevision: 1 },
          ),
        ),
      ).toBeInstanceOf(SchoolOriginCreationSourceRequiredError)
      expect((await factsOf(f.profileId)).copies).toEqual([])
      // A entrega V1 do mesmo perfil continua igual: a fonte é o desenho selado da nuvem de sempre.
      const db = database.connection.db,
        clock = f.options.clock,
        at = clock(),
        creator = family.authorizerAccountId,
        profileId = f.profileId
      await db.insert(creations).values({
        id: randomUUID(),
        audience: 'kids',
        userId: profileId,
        accountId: creator,
        tool: 'lesson-pinta',
        itemId: pintaId,
        name: 'Desenho de casa',
        kind: 'pixel-sprite',
        itemUpdatedAt: at,
        revision: 1,
        formatVersion: 8,
        contentFingerprint: FIRST,
        storageRef: pintaLessonDraftSealedKey(profileId, pintaId, 1, 'kids'),
        createdAt: at,
        syncedAt: at,
      })
      const request = await family.request(),
        context = await request.storage.resolve(),
        lesson = await new DrizzleCourseRepository(db).findLessonWithContent(pintaLessonId)
      if (!lesson) throw new Error('Aula ausente.')
      const { publication } = (await sections(clock).assertBlock(context, lesson, pintaId)).facts
      const requestId = randomUUID(),
        generation = randomUUID()
      const snapshot: PintaLessonDelivery = {
        kind: 'pinta-lesson-delivery',
        version: 1,
        requestId,
        copyGeneration: generation,
        blockRevision: pintaRevision,
        source: {
          itemId: pintaId,
          revision: 1,
          formatVersion: 8,
          storageKey: pintaLessonDeliveryKey(profileId, pintaId, requestId, generation),
        },
      }
      await new DrizzleLearningGalleryCopyRepository(db, clock).reserve(
        context,
        {
          lessonId: pintaLessonId,
          blockId: pintaId,
          revision: pintaRevision,
          generation,
          snapshot,
        },
        publication,
      )
      const receipt = await new DrizzleLearningSubmissionDeliveryRepository(db, clock).deliver(
        context,
        {
          id: requestId,
          lessonId: pintaLessonId,
          blockId: pintaId,
          kind: 'pinta',
          revision: pintaRevision,
          project: snapshot,
          message: null,
          messageSpoken: false,
          contentFingerprint: FIRST,
        },
        publication,
      )
      expect(receipt.submittedAt).toEqual(at)
      expect(
        (await factsOf(profileId)).submissions.map((row) => [row.blockId, row.accountId]),
      ).toEqual([[pintaId, creator]])
    }, 60_000)

    test('D3: em casa, o perfil da escola entrega pela galeria um trabalho da própria aula (o guardado no tablet); a conclusão aceita', async () => {
      const f = schoolExecutionRequestFixture(),
        ticket = await drawOnTablet(f, { blockId: worksPintaId, lessonId: worksLessonId }),
        family = home(f)
      const target = { actor: family.actor, lessonId: worksLessonId, blockId: worksGalleryId }
      // Sem a entrega, a galeria obrigatória recusa a conclusão.
      expect(
        code(await failure(family.execution.complete(await family.request(), worksLessonId))),
      ).not.toBeNull()
      // O desenho de outra aula (o farol) não é um trabalho desta aula.
      const elsewhere = await drawOnTablet(f)
      expect(
        code(
          await failure(
            family.deliveries.prepareGallery(target, {
              requestId: randomUUID(),
              revision: worksGalleryRevision,
              items: [{ itemId: pintaId, revision: elsewhere.revision }],
            }),
          ),
        ),
      ).toBe('VALIDATION_ERROR')
      const input = {
        requestId: randomUUID(),
        revision: worksGalleryRevision,
        items: [{ itemId: worksPintaId, revision: ticket.revision }],
      }
      const plan = await family.deliveries.prepareGallery(target, input)
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      // A fonte é o objeto canônico que o tablet confirmou (o mesmo item), nunca a V1.
      expect(plan.copies).toEqual([
        {
          source: ticket.storageKey,
          destination: `${galleryCopyItemPrefix({
            userId: f.profileId,
            blockId: worksGalleryId,
            requestId: input.requestId,
            generation: plan.copyGeneration,
            itemId: worksPintaId,
            revision: ticket.revision,
          })}/project.gz`,
        },
      ])
      expect(plan.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      const receipt = await family.deliveries.commitGallery(
        target,
        input,
        [{ itemId: worksPintaId, revision: ticket.revision, contentFingerprint: FIRST }],
        { copyGeneration: plan.copyGeneration },
      )
      expect(typeof receipt.submittedAt).toBe('string')
      expect(
        (await family.execution.complete(await family.request(), worksLessonId)).completedLessons,
      ).toBeGreaterThan(0)
      // O dono é o perfil, sem a conta da família em nenhuma linha (o Progresso conta esta entrega).
      const facts = await factsOf(f.profileId)
      expect(
        facts.submissions
          .filter((row) => row.blockId === worksGalleryId)
          .map((row) => [row.subjectKind, row.accountId]),
      ).toEqual([['learner_profile', null]])
      // A galeria de sempre (as criações livres) segue fechada para esse perfil.
      expect(
        await failure(
          family.gallery.prepare(await family.request(), worksLessonId, worksGalleryId, {
            requestId: randomUUID(),
            revision: worksGalleryRevision,
            items: [{ itemId: 'meu-desenho', revision: 1 }],
          }),
        ),
      ).toBeInstanceOf(SchoolOriginGalleryDeliveryClosedError)
    }, 60_000)

    test('D3: o perfil criado pela família recusa a galeria da escola e segue na galeria V1 de sempre', async () => {
      const f = schoolExecutionRequestFixture(),
        family = home(f, { origin: 'family' })
      const target = { actor: family.actor, lessonId: worksLessonId, blockId: worksGalleryId }
      expect(
        await failure(
          family.deliveries.prepareGallery(target, {
            requestId: randomUUID(),
            revision: worksGalleryRevision,
            items: [{ itemId: worksPintaId, revision: 1 }],
          }),
        ),
      ).toBeInstanceOf(SchoolOriginCreationSourceRequiredError)
      expect((await factsOf(f.profileId)).copies).toEqual([])
      // A galeria V1 do mesmo perfil continua igual: escolhe um desenho guardado na conta.
      const db = database.connection.db,
        at = f.options.clock(),
        creator = family.authorizerAccountId,
        profileId = f.profileId
      await db.insert(creations).values({
        id: randomUUID(),
        audience: 'kids',
        userId: profileId,
        accountId: creator,
        tool: 'pinta',
        itemId: 'meu-desenho',
        name: 'Desenho da galeria',
        kind: 'pixel-sprite',
        itemUpdatedAt: at,
        revision: 1,
        formatVersion: 1,
        storageRef: `creations/${profileId}/pinta/meu-desenho/1.json.gz`,
        createdAt: at,
        syncedAt: at,
      })
      const input = {
        requestId: randomUUID(),
        revision: worksGalleryRevision,
        items: [{ itemId: 'meu-desenho', revision: 1 }],
      }
      const plan = await family.gallery.prepare(
        await family.request(),
        worksLessonId,
        worksGalleryId,
        input,
      )
      if (plan.completed) throw new Error('Plano de cópia esperado.')
      expect(plan.copies.map((copy) => copy.source)).toEqual([
        `creations/${profileId}/pinta/meu-desenho/1.json.gz`,
      ])
      const receipt = await family.gallery.commit(
        family.actor,
        worksLessonId,
        worksGalleryId,
        input,
        null,
        { copyGeneration: plan.copyGeneration },
      )
      expect(typeof receipt.submittedAt).toBe('string')
      const submitted = (await factsOf(profileId)).submissions.filter(
        (row) => row.blockId === worksGalleryId,
      )
      expect(submitted.map((row) => row.accountId)).toEqual([creator])
      expect((submitted[0]?.project as GallerySubmission).items.map((item) => item.itemId)).toEqual(
        ['meu-desenho'],
      )
    }, 60_000)
  },
)
