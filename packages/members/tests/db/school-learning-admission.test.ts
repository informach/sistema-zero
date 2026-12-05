/** Real PostgreSQL, policy bootstrap and admission; Auth/seat transport are labelled fixtures. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { LearnerCourseService } from '../../src/application/learning/learner-course.service'
import { SchoolLearningAdmissionService } from '../../src/application/school-access/school-learning-admission.service'
import { SchoolLessonAuthorization } from '../../src/application/school-access/school-lesson-authorization'
import { SchoolSeatRequiredError } from '../../src/domain/school-access/school-access.errors'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLearningCourseRatingRepository } from '../../src/infrastructure/persistence/drizzle/learning-course-rating.repository'
import { DrizzleLearningCourseStateReader } from '../../src/infrastructure/persistence/drizzle/learning-course-state.reader'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  kidsJourneyEarned,
  lessons,
  modules,
  subjectDomainOrigins,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolLearningAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-admission.repository'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

/**
 * The error a promise rejects with, or `null`. Never `expect(promise).rejects` here: against
 * postgres.js under bun test it hangs past the timeout and ends the shared connection.
 */
async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'admissão explícita da sessão escolar no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase(accessRightsDatabaseUrl)
      await publishKidsSeedForTest(database.connection.db)
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    test('antes dos fatos: mesma geração, cinco recibos e Jornada idempotente, sem conta inventada', async () => {
      const f = schoolExecutionRequestFixture(),
        request = createSchoolLearningExecutionRequest(f.options),
        db = database.connection.db,
        service = new SchoolLearningAdmissionService({
          seats: { covers: async () => ({ grantIds: [randomUUID()], validUntil: null }) },
          store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
        })
      const first = await service.prepare(request),
        again = await service.prepare(request)
      expect(again).toEqual(first)
      expect(first).toMatchObject({ profileId: f.profileId, creationSource: 'canonical' })
      const [profile] = await db
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId))
      const [anchor] = await db
        .select()
        .from(creationSubjectGenerations)
        .where(
          and(
            eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
            eq(creationSubjectGenerations.subjectId, f.profileId),
          ),
        )
      const [journey] = await db
        .select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, f.profileId))
      const origins = await db
        .select()
        .from(subjectDomainOrigins)
        .where(eq(subjectDomainOrigins.subjectId, f.profileId))
      expect(profile?.creatorAccountSnapshotId).toBeNull()
      expect(anchor?.creatorAccountSnapshotId).toBeNull()
      expect(anchor?.institutionOriginSha256).toBe(profile?.institutionOriginSha256)
      expect(journey?.accountId).toBeNull()
      expect(journey?.institutionOriginSha256).toBe(profile?.institutionOriginSha256)
      expect(
        origins
          .map((row) => row.domain)
          .sort()
          .join(','),
      ).toBe('creations,curriculum,gamification,learning,persona')
      expect(
        origins.every(
          (row) =>
            row.creatorAccountSnapshotId === null &&
            row.institutionOriginSha256 === profile?.institutionOriginSha256,
        ),
      ).toBe(true)
    })
    test('projeção escolar usa o mesmo currículo e fatos SQL, sem consultar autorização de conta', async () => {
      const f = schoolExecutionRequestFixture(),
        request = createSchoolLearningExecutionRequest(f.options),
        db = database.connection.db
      let covered = true
      const seats = {
        covers: async () => (covered ? { grantIds: [randomUUID()], validUntil: null } : null),
      }
      await new SchoolLearningAdmissionService({
        seats,
        store: new DrizzleSchoolLearningAdmissionRepository(db, f.options.clock),
      }).prepare(request)
      const courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID()
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Jornada escolar SQL',
        audience: 'kids',
        origin: 'shared_journey',
        learner: 'child',
        modality: 'recorded',
        status: 'published',
        version: 1,
        createdAt: f.options.clock(),
        updatedAt: f.options.clock(),
      })
      await db.insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Unidade SQL',
        createdAt: f.options.clock(),
        updatedAt: f.options.clock(),
      })
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: lessonId,
        title: 'Aula SQL',
        isPublished: true,
        createdAt: f.options.clock(),
        updatedAt: f.options.clock(),
      })
      const catalogue = new DrizzleCourseRepository(db)
      const service = new LearnerCourseService({
        authorization: {
          course: async () => {
            throw new Error('Badge must never resolve an account license')
          },
        },
        schoolAuthorization: new SchoolLessonAuthorization({
          seats,
          courses: catalogue,
          clock: f.options.clock,
        }),
        state: new DrizzleLearningCourseStateReader(db, f.options.clock),
        catalogue,
        ratings: new DrizzleLearningCourseRatingRepository(db, f.options.clock),
      })
      const view = await service.schoolDetail(request, courseId)
      expect(view.viewMode).toBe('study')
      expect(view.access.accessType).toBe('institution_contract')
      expect(view.modules[0]?.lessons[0]?.id).toBe(lessonId)
      if (view.viewMode !== 'study') throw new Error('Expected actual School study projection')
      expect(view.progress.completedLessons).toBe(0)
      covered = false
      expect(await rejection(service.schoolDetail(request, courseId))).toBeInstanceOf(
        SchoolSeatRequiredError,
      )
      const [profile] = await db
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId))
      expect(profile?.creatorAccountSnapshotId).toBeNull()
    })
  },
)
