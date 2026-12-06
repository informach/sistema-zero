/**
 * C1: real PostgreSQL, real composition of the school lesson drafts (access, canonical writer,
 * admission, catalogue and section reader). Auth and the seat are labelled fixtures, and the byte
 * proof is built from the accepted ticket (the BFF owns the byte checks; see member-shell).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import { and, eq } from 'drizzle-orm'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import type { SchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { CourseNotFoundError, LessonNotFoundError } from '../../src/domain/course/course.errors'
import { lessonCreationHash } from '../../src/domain/creations/lesson-creation-protocol'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { lessonCreationIntents } from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  lessonBlocks,
  lessons,
  modules,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { createSchoolLessonCreations } from '../../src/school-lesson-creations.composition'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!accessRightsDatabaseUrl)(
  'C1: rascunhos da aula da escola no PostgreSQL real, pela composição de produção',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      // Curso só do Kids (fora da Jornada compartilhada): fora da licença da escola.
      outsideCourseId = randomUUID(),
      outsideLessonId = randomUUID(),
      outsideBlockId = randomUUID()
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      const db = database.connection.db,
        at = new Date('2026-12-05T10:00:00Z')
      await publishKidsSeedForTest(db)
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Jornada escolar C1',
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
        .values({ id: moduleId, courseId, title: 'Unidade C1', createdAt: at, updatedAt: at })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: lessonId,
        title: 'Aula C1',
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
      const outsideModuleId = randomUUID()
      await db.insert(courses).values({
        id: outsideCourseId,
        slug: outsideCourseId,
        title: 'Curso só do Kids C1',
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
      await db.insert(lessonBlocks).values({
        id: outsideBlockId,
        lessonId: outsideLessonId,
        kind: 'molda',
        sortOrder: 0,
        content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
        contentRevision: randomUUID().replaceAll('-', ''),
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
        school = new SchoolLessonAuthorization({ seats, courses: catalogue, clock })
      const service = createSchoolLessonCreations({
        db,
        clock,
        school: f.options.authority,
        seats,
        courses: catalogue,
        lessons: {
          authorizeLesson: (request, id, action) =>
            school.lesson(request as SchoolLearningExecutionRequest, id, action),
        },
        sections: new LearnerSectionProgressionService({
          facts: new DrizzleLearningSectionFactsReader(db, clock),
          sections: new DrizzleLearningSectionProgressRepository(db, clock),
          actions: new DrizzleLearningPlatformActionRepository(db, clock),
          appearance: new DrizzleLearningAppearanceReader(db, clock),
          preferences: new DrizzleLearningPreferencesRepository(db, clock),
          clock,
        }),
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
      const target = { actor, tool: 'lesson-molda' as const, blockId, lessonId }
      const request = {
        operationId: randomUUID(),
        tool: 'lesson-molda',
        blockId,
        baseRevision: 0,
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
      return { f, db, service, target, request }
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
      }
    }

    test('ler e baixar antes da admissão: vazio, sem materializar perfil, âncora ou recibo', async () => {
      const { f, service, target } = compose()
      expect(await service.read(target)).toEqual({ item: null })
      const download = await service.download(target)
      expect(download.item).toBeNull()
      expect(download.storageRef).toBeNull()
      expect(download.source.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.origins).toEqual([])
      expect(state.intents).toEqual([])
    })

    test('sem vaga da escola: a admissão recusa e nada é gravado', async () => {
      const { f, service, target, request } = compose({ seat: () => false })
      expect(await failure(service.reserve(target, request))).toBeInstanceOf(
        SchoolSeatRequiredError,
      )
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.intents).toEqual([])
    })

    test('pedido torto ou bloco fora da licença: recusa antes da admissão, sem perfil, âncora ou recibo', async () => {
      const { f, service, target, request } = compose()
      for (const malformed of [{}, { ...request, gzipSha256: 'nope' }, { ...request, name: ' x ' }])
        expect(await failure(service.reserve(target, malformed))).not.toBeNull()
      // A aula de um curso fora da Jornada compartilhada.
      const outside = { ...target, lessonId: outsideLessonId, blockId: outsideBlockId }
      expect(
        await failure(service.reserve(outside, { ...request, blockId: outsideBlockId })),
      ).toBeInstanceOf(CourseNotFoundError)
      // O bloco da aula licenciada pedido com a aula de outro curso.
      expect(
        await failure(service.reserve({ ...target, lessonId: outsideLessonId }, request)),
      ).toBeInstanceOf(LessonNotFoundError)
      const state = await rows(f.profileId)
      expect(state.profiles).toEqual([])
      expect(state.anchors).toEqual([])
      expect(state.origins).toEqual([])
      expect(state.intents).toEqual([])
    })

    test('reservar admite antes; confirmar com fonte nova; ler, baixar e apagar o mesmo rascunho', async () => {
      const { f, service, target, request } = compose()
      const reserved = await service.reserve(target, request)
      expect(reserved.reservation.ok).toBe(true)
      if (reserved.intent?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      const { ticket, ticketHash } = reserved.intent
      expect(ticket.identity).toMatchObject({
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: null,
      })
      expect(ticket.requestHash).toBe(lessonCreationHash(request))
      expect(ticket.curriculum).toMatchObject({ courseId, lessonId, blockId })
      expect(ticket.storageKey.startsWith('subject-lesson-creations/v1/learner_profile/')).toBe(
        true,
      )
      expect(ticket.storageKey.includes(`/creations/${f.profileId}/lesson-molda/${blockId}/`)).toBe(
        true,
      )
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
      expect(admitted.intents.length).toBe(1)

      const inspected = await service.intent(target, request.operationId)
      expect(inspected).toEqual({ state: 'pending', ticket, ticketHash })
      // Antes da confirmação, nada aparece na leitura.
      expect((await service.read(target)).item).toBeNull()

      const proof = {
        operationId: ticket.operationId,
        ticketHash,
        gzipSha256: ticket.gzipSha256,
        jsonSha256: 'd'.repeat(64),
        manifestBytes: ticket.manifestBytes,
        verifiedFormatVersion: request.formatVersion,
        parts: [],
      }
      const confirmed = await service.confirm(target, proof)
      expect(confirmed.result.ok).toBe(true)
      expect(confirmed.intent?.state).toBe('committed')
      // Repetir a confirmação (resposta perdida) é idempotente.
      const again = await service.confirm(target, proof)
      expect(again.result).toMatchObject({ ok: true, alreadyCommitted: true })

      const read = await service.read(target)
      expect(read.item).toMatchObject({
        tool: 'lesson-molda',
        itemId: blockId,
        revision: ticket.revision,
        name: 'Meu modelo',
        contentFingerprint: request.contentFingerprint,
      })
      const download = await service.download(target)
      expect(download.storageRef).toBe(ticket.storageKey)
      expect(download.parts).toEqual([])
      expect(download.source.generationCreatedAt).toBe(ticket.generationCreatedAt)

      // Admissão repetida na próxima reserva reaproveita os mesmos recibos.
      const second = { ...request, operationId: randomUUID(), baseRevision: ticket.revision }
      const stale = await service.reserve(target, { ...second, baseRevision: 0 })
      expect(stale.reservation).toMatchObject({ ok: false, reason: 'stale-base' })
      expect((await rows(f.profileId)).origins.length).toBe(5)

      const removed = await service.remove(target, {
        baseRevision: ticket.revision,
        maxFormatVersion: 2,
      })
      expect(removed.result).toMatchObject({ ok: true, deleted: true })
      const after = await service.download(target)
      expect(after.item).toBeNull()
      expect(after.storageRef).toBeNull()
    })

    test('outro aluno não alcança o rascunho do colega no mesmo bloco', async () => {
      const first = compose()
      const reserved = await first.service.reserve(first.target, first.request)
      if (reserved.intent?.state !== 'pending') throw new Error('Intenção pendente esperada.')
      const { ticket, ticketHash } = reserved.intent
      await first.service.confirm(first.target, {
        operationId: ticket.operationId,
        ticketHash,
        gzipSha256: ticket.gzipSha256,
        jsonSha256: 'e'.repeat(64),
        manifestBytes: ticket.manifestBytes,
        verifiedFormatVersion: 2,
        parts: [],
      })
      const other = compose()
      expect(await other.service.read(other.target)).toEqual({ item: null })
      const inspected = await failure(other.service.intent(other.target, ticket.operationId))
      expect(inspected === null ? 'visible' : 'refused').toBe('refused')
      expect((await first.service.read(first.target)).item?.revision).toBe(ticket.revision)
    })
  },
)
