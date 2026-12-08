/**
 * C3b: real PostgreSQL, real compositions of the lesson drafts on the tablet (C1) and at home for
 * the profile the family took from the school (C3b). Auth and the seat are labelled fixtures (the
 * same contract frames the real capturer validates); the byte proof is built from the accepted
 * ticket (the BFF owns the byte checks; see member-shell).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { LessonCreationAccessService } from '../../src/application/creations/lesson-creation-access.service'
import { NativeLessonCreationsService } from '../../src/application/creations/native-lesson-creations.service'
import { SchoolOriginLessonCreationAccess } from '../../src/application/creations/school-origin-lesson-creation-access'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import type {
  NativeLearningExecutionRequest,
  SchoolLearningExecutionRequest,
} from '../../src/application/learning/learning-execution-request'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { SchoolOriginLessonCreationsService } from '../../src/application/school-access/school-origin-lesson-creations.service'
import { createCanonicalLessonCreations } from '../../src/canonical-lesson-creations.composition'
import { CourseNotFoundError, LessonNotFoundError } from '../../src/domain/course/course.errors'
import {
  SchoolOriginCreationSourceRequiredError,
  SchoolOriginProfileNotAdmittedError,
} from '../../src/domain/creations/creation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningLessonCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { lessonCreationIntents } from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  learningCreations,
  lessonBlocks,
  lessons,
  modules,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolOriginAdmissionReader } from '../../src/infrastructure/persistence/drizzle/school-origin-admission.reader'
import {
  createSchoolLessonCreations,
  createSchoolOriginLessonCreations,
} from '../../src/school-lesson-creations.composition'
import {
  prepareCreationSourceActivation,
  withCreationSourceMode,
} from '../support/creation-source-mode-fixture'
import {
  currentLearningActorFixture,
  institutionalLearningActorFixture,
} from '../support/learning-creation-context-fixture'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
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

type Badge = ReturnType<typeof schoolExecutionRequestFixture>

describe.skipIf(!accessRightsDatabaseUrl)(
  'C3b: o rascunho da aula do perfil assumido da escola, em casa, no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID()
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      // Lote V7a: a ativação de verdade (o leitor V2) antes da semente.
      await prepareCreationSourceActivation(database.connection)
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Jornada C3b',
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
        .values({ id: moduleId, courseId, title: 'Unidade C3b', createdAt: at, updatedAt: at })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: lessonId,
        title: 'Aula C3b',
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(lessonBlocks).values({
        id: blockId,
        lessonId,
        kind: 'molda',
        sortOrder: 0,
        content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
        contentRevision: randomUUID().replaceAll('-', ''),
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
    function request(baseRevision: number) {
      return {
        operationId: randomUUID(),
        tool: 'lesson-molda',
        blockId,
        baseRevision,
        name: 'Meu modelo',
        kind: 'scene',
        itemUpdatedAt: '2026-12-05T12:30:00.000Z',
        bytes: 64,
        formatVersion: 2,
        maxReadFormatVersion: null,
        thumb: null,
        contentFingerprint: `v1:${'a'.repeat(64)}`,
        gzipSha256: 'c'.repeat(64),
        encoding: { kind: 'molda_document' },
        parts: [],
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
      }
    }
    type Pending = {
      state: 'pending'
      ticket: {
        operationId: string
        gzipSha256: string
        manifestBytes: number
        revision: number
        storageKey: string
        identity: unknown
        generationCreatedAt: string
      }
      ticketHash: string
    }
    /** A intenção pendente que a reserva devolve (o tíquete aceito). */
    function pending(intent: unknown): Pending {
      const view = intent as Pending | null
      if (view?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      return view
    }
    /** A prova que o BFF montaria depois de ler os bytes da intenção aceita. */
    function proofOf(intent: unknown, jsonSha256: string) {
      const view = pending(intent)
      return {
        operationId: view.ticket.operationId,
        ticketHash: view.ticketHash,
        gzipSha256: view.ticket.gzipSha256,
        jsonSha256,
        manifestBytes: view.ticket.manifestBytes,
        verifiedFormatVersion: 2,
        parts: [],
      }
    }

    /** O tablet da escola (C1): a sessão do crachá do perfil do fixture. */
    function tablet(f: Badge) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        seats = { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
        school = new SchoolLessonAuthorization({ seats, courses: catalogue, clock })
      const service = createSchoolLessonCreations({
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
      const actor = {
        kind: 'school_student' as const,
        school: {
          purpose: 'school_learning_scope_v1' as const,
          profileId: f.profileId,
          sessionId: f.options.headers['x-auth-kids-session-id'],
          institutionId: f.options.headers['x-auth-kids-institution-id'],
        },
        sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
      }
      return { service, target: { actor, tool: 'lesson-molda' as const, blockId, lessonId } }
    }

    /**
     * A casa (C3b): a sessão do perfil no aparelho da família. `origin: 'family'` é o perfil criado
     * pela conta (o V1 de sempre); sem ele, o perfil da escola que a família assumiu.
     */
    function home(
      f: Badge,
      origin: 'school' | 'family' = 'school',
      /**
       * Revisão do C3b: a leitura da admissão que a autorização usa (a real, embrulhada). Serve
       * para mudar o banco ENTRE a conferência e a escrita; sem ela, a composição de produção.
       */
      admission?: (
        real: DrizzleSchoolOriginAdmissionReader,
      ) => Pick<DrizzleSchoolOriginAdmissionReader, 'assertAdmitted'>,
    ) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        authorizerAccountId = randomUUID(),
        familyId = randomUUID()
      const resolve = async (actor: LearningDeliveryActor) =>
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
      // A aula da família pelo catálogo real; a licença da conta não é o assunto desta prova.
      const lessons = {
        authorizeLesson: async (input: NativeLearningExecutionRequest, id: string) => {
          const lesson = await catalogue.findLessonWithContent(id)
          if (!lesson?.isPublished) throw new LessonNotFoundError()
          const course = await catalogue.findCourseById(lesson.courseId)
          if (!course) throw new CourseNotFoundError()
          return {
            context: await input.storage.resolve(),
            course,
            lesson,
            commerceAccessSource: null,
            privileged: false,
            assertCurrent: () => clock().getTime(),
          }
        },
      }
      const service = admission
        ? new SchoolOriginLessonCreationsService({
            creations: new NativeLessonCreationsService({
              access: new SchoolOriginLessonCreationAccess({
                inner: new LessonCreationAccessService({
                  actors: { resolve },
                  courses: catalogue,
                  lessons,
                  sections: sections(clock),
                  clock,
                }),
                admission: admission(new DrizzleSchoolOriginAdmissionReader(db, clock)),
              }),
              creations: new DrizzleLearningLessonCreationsRepository(db, clock),
            }),
          })
        : createSchoolOriginLessonCreations({
            db,
            clock,
            actors: { resolve },
            courses: catalogue,
            lessons,
            sections: sections(clock),
          })
      const actor: LearningDeliveryActor = {
        kind: 'learner_profile',
        actor: { userId: authorizerAccountId, profileId: f.profileId, sessionId: randomUUID() },
        sessionExpiresAt: new Date(f.base + 10 * 60_000).toISOString(),
      }
      return {
        service,
        authorizerAccountId,
        familyId,
        /** A sessão do perfil como a autorização da aula captura (o contexto de armazenamento). */
        storage: async () =>
          LearningCreationContext.capture(await resolve(actor), clock).accountSessionStorage,
        target: { actor, tool: 'lesson-molda' as const, blockId, lessonId },
      }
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
      }
    }

    test('o rascunho do tablet abre em casa nos mesmos ids; a casa grava por cima e o tablet lê a mesma revisão', async () => {
      const f = schoolExecutionRequestFixture(),
        school = tablet(f),
        family = home(f)
      // No tablet: a primeira reserva admite o perfil; a confirmação guarda a revisão 1.
      const first = request(0),
        reserved = await school.service.reserve(school.target, first)
      const firstTicket = pending(reserved.intent).ticket
      await school.service.confirm(school.target, proofOf(reserved.intent, 'd'.repeat(64)))

      // Em casa: o mesmo item, na mesma revisão e no mesmo endereço, sem nova admissão.
      const read = await family.service.read(family.target)
      expect(read.item).toMatchObject({
        tool: 'lesson-molda',
        itemId: blockId,
        revision: firstTicket.revision,
        contentFingerprint: first.contentFingerprint,
      })
      const download = await family.service.download(family.target)
      expect(download.storageRef).toBe(firstTicket.storageKey)
      expect(download.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
        provenance: { institutionId: f.institutionId, registrationId: f.registrationId },
      })
      expect(download.source.generationCreatedAt).toBe(f.generationCreatedAt)

      // A casa grava a próxima revisão no mesmo escritor canônico.
      const next = request(firstTicket.revision),
        again = await family.service.reserve(family.target, next)
      expect(again.reservation.ok).toBe(true)
      if (!again.intent) throw new Error('Intenção esperada.')
      const ticket = pending(again.intent).ticket
      expect(ticket.identity).toMatchObject({
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      expect(ticket.generationCreatedAt).toBe(f.generationCreatedAt)
      expect(ticket.revision).toBe(firstTicket.revision + 1)
      expect(ticket.storageKey.includes(`/creations/${f.profileId}/lesson-molda/${blockId}/`)).toBe(
        true,
      )
      expect(await family.service.intent(family.target, next.operationId)).toEqual(again.intent)
      const confirmed = await family.service.confirm(
        family.target,
        proofOf(again.intent, 'e'.repeat(64)),
      )
      expect(confirmed.result.ok).toBe(true)
      expect(confirmed.intent?.state).toBe('committed')
      expect((await school.service.read(school.target)).item?.revision).toBe(ticket.revision)
      expect((await family.service.read(family.target)).item?.revision).toBe(ticket.revision)

      // A conta da família nunca entra nos fatos: o dono é o perfil, com a conta criadora nula.
      const state = await rows(f.profileId)
      expect(state.profiles.map((row) => row.creatorAccountSnapshotId)).toEqual([null])
      expect(state.anchors.map((row) => row.creatorAccountSnapshotId)).toEqual([null])
      expect(state.origins.length).toBe(5)
      expect(state.intents.length).toBe(2)
      expect(state.intents.every((row) => row.creatorAccountSnapshotId === null)).toBe(true)
      expect(state.creations.length).toBe(1)
      expect(state.creations[0]?.accountId).toBeNull()
      expect(JSON.stringify(state).includes(family.authorizerAccountId)).toBe(false)
      expect(JSON.stringify(state).includes(family.familyId)).toBe(false)

      // Apagar em casa vale para o tablet (o mesmo item).
      const removed = await family.service.remove(family.target, {
        baseRevision: ticket.revision,
        maxFormatVersion: 2,
      })
      expect(removed.result).toMatchObject({ ok: true, deleted: true })
      expect((await school.service.read(school.target)).item).toBeNull()
    })

    test('perfil da escola sem admissão: a casa recusa ler e gravar, sem materializar nada', async () => {
      const f = schoolExecutionRequestFixture(),
        family = home(f)
      expect(await failure(family.service.read(family.target))).toBeInstanceOf(
        SchoolOriginProfileNotAdmittedError,
      )
      expect(await failure(family.service.reserve(family.target, request(0)))).toBeInstanceOf(
        SchoolOriginProfileNotAdmittedError,
      )
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.origins).toEqual([])
      expect(state.intents).toEqual([])
      expect(state.creations).toEqual([])
    })

    /**
     * Virada, lote V5: o mesmo perfil da escola pelo transporte de todo sujeito
     * (`createCanonicalLessonCreations`: `CanonicalLessonCreationAccess` sobre o repositório real),
     * com a mesma sessão do perfil e a mesma aula do C3b.
     */
    function subjectHome(f: Badge) {
      const db = database.connection.db,
        clock = f.options.clock,
        catalogue = new DrizzleCourseRepository(db),
        c3b = home(f)
      const resolve = async (actor: LearningDeliveryActor) =>
        institutionalLearningActorFixture({
          clock,
          authCreatedAtUTC6: f.generationCreatedAt,
          profileId: f.profileId,
          institutionId: f.institutionId,
          registrationId: f.registrationId,
          authorizerAccountId: c3b.authorizerAccountId,
          familyId: c3b.familyId,
          deliveryActor: actor,
        })
      const lessons = {
        authorizeLesson: async (input: NativeLearningExecutionRequest, id: string) => {
          const lesson = await catalogue.findLessonWithContent(id)
          if (!lesson?.isPublished) throw new LessonNotFoundError()
          const course = await catalogue.findCourseById(lesson.courseId)
          if (!course) throw new CourseNotFoundError()
          return {
            context: await input.storage.resolve(),
            course,
            lesson,
            commerceAccessSource: null,
            privileged: false,
            assertCurrent: () => clock().getTime(),
          }
        },
      }
      const service = createCanonicalLessonCreations({
        db,
        clock,
        actors: { resolve },
        courses: catalogue,
        lessons,
        sections: sections(clock),
      })
      return { service, target: c3b.target }
    }

    test('virada, lotes V5 e V7a: o perfil da escola pelo transporte de todo sujeito é o C3b; em canonical o canário serve', async () => {
      const f = schoolExecutionRequestFixture(),
        school = tablet(f),
        subject = subjectHome(f),
        c3b = home(f)
      const first = request(0),
        reserved = await school.service.reserve(school.target, first)
      await school.service.confirm(school.target, proofOf(reserved.intent, 'd'.repeat(64)))
      const firstTicket = pending(reserved.intent).ticket

      // legacy: ler, baixar, gravar por cima, confirmar e apagar, como a casa do C3b.
      expect((await subject.service.read(subject.target)).item?.revision).toBe(firstTicket.revision)
      expect((await subject.service.download(subject.target)).storageRef).toBe(
        firstTicket.storageKey,
      )
      const next = request(firstTicket.revision),
        again = await subject.service.reserve(subject.target, next)
      expect(again.reservation.ok).toBe(true)
      const nextTicket = pending(again.intent).ticket
      expect(nextTicket.identity).toMatchObject({
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      expect(
        (await subject.service.confirm(subject.target, proofOf(again.intent, 'e'.repeat(64))))
          .result.ok,
      ).toBe(true)
      expect((await c3b.service.read(c3b.target)).item?.revision).toBe(nextTicket.revision)
      expect((await school.service.read(school.target)).item?.revision).toBe(nextTicket.revision)

      // canonical (lote V7a: uma ativação de verdade neste banco): o gravador da aula da escola lê
      // o registro da ativação (V2) pelo leitor versionado e serve. O transporte novo, a casa do
      // C3b e o tablet leem o mesmo item (o canário serve em canonical).
      await withCreationSourceMode(database.connection, 'canonical', async () => {
        expect((await subject.service.read(subject.target)).item?.revision).toBe(
          nextTicket.revision,
        )
        expect((await c3b.service.read(c3b.target)).item?.revision).toBe(nextTicket.revision)
        expect((await school.service.read(school.target)).item?.revision).toBe(nextTicket.revision)
      })
      expect((await subject.service.read(subject.target)).item?.revision).toBe(nextTicket.revision)

      // Apagar pelo transporte novo vale para o tablet (o mesmo item).
      expect(
        (
          await subject.service.remove(subject.target, {
            baseRevision: nextTicket.revision,
            maxFormatVersion: 2,
          })
        ).result,
      ).toMatchObject({ ok: true, deleted: true })
      expect((await school.service.read(school.target)).item).toBeNull()
    })

    test('outro perfil admitido não alcança o rascunho do colega no mesmo bloco', async () => {
      const a = schoolExecutionRequestFixture(),
        b = schoolExecutionRequestFixture(),
        schoolA = tablet(a),
        schoolB = tablet(b)
      const reserved = await schoolA.service.reserve(schoolA.target, request(0))
      await schoolA.service.confirm(schoolA.target, proofOf(reserved.intent, 'f'.repeat(64)))
      // B é admitido pelo próprio crachá (uma reserva), sem confirmar nada.
      await schoolB.service.reserve(schoolB.target, request(0))
      const familyB = home(b)
      expect(await familyB.service.read(familyB.target)).toEqual({ item: null })
      const operationId = pending(reserved.intent).ticket.operationId
      const peeked = await failure(familyB.service.intent(familyB.target, operationId))
      expect(peeked === null ? 'visible' : 'refused').toBe('refused')
      const familyA = home(a)
      expect((await familyA.service.read(familyA.target)).item?.revision).toBe(1)
    })

    test('perfil criado pela família: recusa tipada antes de gravar, e o V1 segue igual', async () => {
      const f = schoolExecutionRequestFixture(),
        family = home(f, 'family')
      expect(await failure(family.service.read(family.target))).toBeInstanceOf(
        SchoolOriginCreationSourceRequiredError,
      )
      expect(await failure(family.service.reserve(family.target, request(0)))).toBeInstanceOf(
        SchoolOriginCreationSourceRequiredError,
      )
      const state = await rows(f.profileId)
      expect(state.anchors).toEqual([])
      expect(state.intents).toEqual([])
      expect(state.creations).toEqual([])
      // O gravador V1 da família continua aceitando esse perfil, como antes.
      const legacy = new DrizzleCreationsRepository(database.connection.db)
      expect(
        await legacy.reserveUpload({
          userId: f.profileId,
          accountId: family.authorizerAccountId,
          tool: 'studio',
          formatVersion: 2,
          itemId: 'jogo-de-casa',
          name: 'Nave',
          kind: 'classic',
          itemUpdatedAt: new Date('2026-12-05T12:00:00.000Z'),
          bytes: 100,
          thumb: null,
          now: new Date('2026-12-05T12:00:00.000Z'),
          limits: { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 100_000, maxItemsPerTool: 3 },
        }),
      ).toMatchObject({ ok: true, revision: 1 })
    })

    /** O tablet admite o perfil e guarda a revisão 1; a casa vai gravar a próxima. */
    async function admittedWithRevision(f: Badge) {
      const school = tablet(f),
        reserved = await school.service.reserve(school.target, request(0))
      await school.service.confirm(school.target, proofOf(reserved.intent, '1'.repeat(64)))
      return rows(f.profileId)
    }

    test('revisão do C3b: o recibo das criações que some entre a conferência e a escrita recusa dentro do gravador', async () => {
      const f = schoolExecutionRequestFixture(),
        db = database.connection.db,
        before = await admittedWithRevision(f)
      expect(before.origins.some((row) => row.domain === 'creations')).toBe(true)
      const family = home(f, 'school', (real) => ({
        assertAdmitted: async (context) => {
          await real.assertAdmitted(context)
          // Entre a leitura da admissão (transação própria) e a escrita, o recibo some.
          await db.transaction(async (tx) => {
            await tx.execute(
              sql`alter table members.subject_domain_origins disable trigger subject_domain_origins_immutable`,
            )
            await tx.execute(
              sql`delete from members.subject_domain_origins where subject_kind = 'learner_profile' and subject_id = ${f.profileId}::uuid and domain = 'creations'`,
            )
            await tx.execute(
              sql`alter table members.subject_domain_origins enable always trigger subject_domain_origins_immutable`,
            )
          })
        },
      }))
      expect(await failure(family.service.reserve(family.target, request(1)))).toBeInstanceOf(
        SchoolOriginProfileNotAdmittedError,
      )
      const after = await rows(f.profileId)
      expect(after.anchors).toEqual(before.anchors)
      expect(after.intents).toEqual(before.intents)
      expect(after.creations).toEqual(before.creations)
      expect(after.origins.some((row) => row.domain === 'creations')).toBe(false)
    })

    test('revisão do C3b: o perfil apagado entre a conferência e a escrita recusa, sem intenção nem item', async () => {
      const f = schoolExecutionRequestFixture(),
        db = database.connection.db,
        before = await admittedWithRevision(f)
      const family = home(f, 'school', (real) => ({
        assertAdmitted: async (context) => {
          await real.assertAdmitted(context)
          await db.execute(
            sql`update members.canonical_learner_profiles set deleted_at = created_at + interval '1 second' where profile_id = ${f.profileId}::uuid`,
          )
        },
      }))
      const refused = await failure(family.service.reserve(family.target, request(1)))
      expect(
        refused instanceof SchoolOriginProfileNotAdmittedError ||
          refused instanceof LearnerProfileConflictError,
      ).toBe(true)
      const after = await rows(f.profileId)
      expect(after.anchors).toEqual(before.anchors)
      expect(after.intents).toEqual(before.intents)
      expect(after.creations).toEqual(before.creations)
    })

    test('revisão do C3b: com a conferência passada sem admissão de fato, o gravador recusa e não cria perfil, âncora ou recibo', async () => {
      const f = schoolExecutionRequestFixture(),
        // Uma leitura velha que deixou passar: o gravador é a última palavra.
        family = home(f, 'school', () => ({ assertAdmitted: async () => {} }))
      expect(await failure(family.service.reserve(family.target, request(0)))).toBeInstanceOf(
        SchoolOriginProfileNotAdmittedError,
      )
      expect(await failure(family.service.read(family.target))).toBeInstanceOf(
        SchoolOriginProfileNotAdmittedError,
      )
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.origins).toEqual([])
      expect(state.intents).toEqual([])
      expect(state.creations).toEqual([])
    })

    test('revisão do C3b: a leitura da aula diz preparando antes da admissão e canônico depois, sem materializar nada', async () => {
      const f = schoolExecutionRequestFixture(),
        db = database.connection.db,
        reader = new DrizzleSchoolOriginAdmissionReader(db, f.options.clock),
        family = home(f)
      expect(await reader.admitted(await family.storage())).toBe(false)
      const empty = await rows(f.profileId)
      expect(empty.profiles).toEqual([])
      expect(empty.anchors).toEqual([])
      expect(empty.origins).toEqual([])
      // O crachá admite o perfil (a primeira reserva do tablet); a mesma sessão de casa lê pronto.
      const school = tablet(f)
      await school.service.reserve(school.target, request(0))
      expect(await reader.admitted(await family.storage())).toBe(true)
      // O perfil criado pela família nunca é do escritor canônico de casa.
      const other = schoolExecutionRequestFixture(),
        own = home(other, 'family')
      expect(await reader.admitted(await own.storage())).toBe(false)
    })
  },
)
