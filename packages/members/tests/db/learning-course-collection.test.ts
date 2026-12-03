import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleLearningCourseCollectionReader } from '../../src/infrastructure/persistence/drizzle/learning-course-collection.reader'
import {
  courses,
  gamificationProfiles,
  learningLessonSubjects,
  lessonCompletions,
  lessonNavigation,
  lessons,
  modules,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-02 E6: coleção de fatos nativos na mesma janela',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const base = Date.parse('2027-01-10T15:00:00Z')
    let now = base
    const clock = () => new Date(now)
    const failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    async function fixture() {
      now = base
      const db = database.connection.db,
        profileId = randomUUID(),
        creator = randomUUID(),
        authorizer = randomUUID(),
        context: LearningStorageContext = {
          kind: 'learner_profile',
          scope: {
            state: 'resolved',
            actor: { userId: authorizer, profileId, sessionId: randomUUID() },
            identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
            verifiedActor: {
              kind: 'learner',
              actorId: authorizer,
              effectiveProfileId: profileId,
              sessionId: null,
              familyId: randomUUID(),
              authorizationVersion: 3,
              supportCaseId: null,
            },
            authorizationVersion: 3,
            checkedAt: clock().toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          },
        }
      // O verificador vincula a mesma sessão, sem inferir identidade pelo UUID da conta.
      context.scope.verifiedActor.sessionId = context.scope.actor.sessionId
      const courseIds = [randomUUID(), randomUUID()],
        lessonIds: string[][] = []
      for (const courseId of courseIds) {
        const moduleId = randomUUID(),
          ids = [randomUUID(), randomUUID()]
        lessonIds.push(ids)
        await db.insert(courses).values({
          id: courseId,
          slug: courseId,
          title: 'Curso sintético',
          audience: 'kids',
          status: 'published',
          createdAt: clock(),
          updatedAt: clock(),
        })
        await db.insert(modules).values({
          id: moduleId,
          courseId,
          title: 'Unidade',
          createdAt: clock(),
          updatedAt: clock(),
        })
        await db.insert(lessons).values(
          ids.map((id, sortOrder) => ({
            id,
            moduleId,
            courseId,
            slug: id,
            title: 'Aula',
            sortOrder,
            isPublished: true,
            createdAt: clock(),
            updatedAt: clock(),
          })),
        )
        await db.insert(learningLessonSubjects).values(
          ids.map((lessonId) => ({
            lessonId,
            subjectId: profileId,
            subjectKind: 'learner_profile' as const,
            creatorAccountSnapshotId: creator,
            createdAt: clock(),
          })),
        )
      }
      const first = lessonIds[0]?.[0],
        resume = lessonIds[0]?.[1],
        other = lessonIds[1]?.[0],
        courseId = courseIds[0]
      if (!first || !resume || !other || !courseId) throw new Error('Fixture incompleta.')
      await db.insert(lessonCompletions).values({
        id: randomUUID(),
        userId: profileId,
        courseId,
        lessonId: first,
        completedAt: clock(),
      })
      await db.insert(lessonNavigation).values({
        userId: profileId,
        accountId: creator,
        lessonId: resume,
        sectionId: randomUUID(),
        updatedAt: clock(),
      })
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: profileId,
        accountId: creator,
        audience: 'kids',
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db.insert(xpEvents).values({
        id: randomUUID(),
        userId: profileId,
        audience: 'kids',
        sourceType: 'course_showcased',
        sourceId: courseId,
        amount: 0,
        createdAt: clock(),
      })
      return {
        db,
        profileId,
        creator,
        context,
        courseIds,
        first,
        resume,
        other,
        courseId,
        reader: new DrizzleLearningCourseCollectionReader(db, clock),
      }
    }

    test('lote preserva conclusão, continuar e marco reais por curso e pelo criador A', async () => {
      const f = await fixture(),
        result = await f.reader.read(f.context, f.courseIds)
      expect(result.courses.size).toBe(2)
      expect(result.courses.get(f.courseId)).toMatchObject({
        totalLessons: 2,
        completedLessons: 1,
        completedLessonIds: [f.first],
        lastAccess: { lessonId: f.resume },
      })
      expect(result.milestones.get(f.courseId)).toEqual({ completed: false, showcased: true })
      const otherId = f.courseIds[1]
      if (!otherId) throw new Error('Segundo curso ausente.')
      expect(result.courses.get(otherId)).toMatchObject({
        totalLessons: 2,
        completedLessons: 0,
        lastAccess: null,
      })
      expect(result.milestones.has(otherId)).toBe(false)
      expect(
        await f.db
          .select()
          .from(learningLessonSubjects)
          .where(eq(learningLessonSubjects.subjectId, f.profileId)),
      ).toHaveLength(4)
    })

    test('UUID coincidente e fato sem classificação não são adotados nem convertidos em progresso zero', async () => {
      const f = await fixture()
      await f.db
        .update(learningLessonSubjects)
        .set({ subjectKind: 'adult_account', creatorAccountSnapshotId: f.profileId })
        .where(
          and(
            eq(learningLessonSubjects.subjectId, f.profileId),
            eq(learningLessonSubjects.lessonId, f.first),
          ),
        )
      expect(await failure(f.reader.read(f.context, f.courseIds))).toBeInstanceOf(
        LearningConflictError,
      )
      await f.db
        .delete(learningLessonSubjects)
        .where(
          and(
            eq(learningLessonSubjects.subjectId, f.profileId),
            eq(learningLessonSubjects.lessonId, f.first),
          ),
        )
      expect(await failure(f.reader.read(f.context, f.courseIds))).toBeInstanceOf(
        LearningSubjectClassificationRequiredError,
      )
      expect(
        await f.db
          .select()
          .from(learningLessonSubjects)
          .where(
            and(
              eq(learningLessonSubjects.subjectId, f.profileId),
              eq(learningLessonSubjects.lessonId, f.first),
            ),
          ),
      ).toHaveLength(0)
    })

    test('a janela original vence durante espera SQL e nenhum lote de fatos é devolvido', async () => {
      const f = await fixture()
      let release = () => {},
        locked = () => {}
      const held = new Promise<void>((resolve) => {
          release = resolve
        }),
        acquired = new Promise<void>((resolve) => {
          locked = resolve
        }),
        blocker = f.db.transaction(async (tx) => {
          await tx.execute(sql`lock table members.courses in access exclusive mode`)
          locked()
          await held
        })
      await acquired
      const pending = failure(f.reader.read(f.context, f.courseIds))
      try {
        let waiting = false
        for (let i = 0; i < 200; i++) {
          const rows = await f.db.execute(
            sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='relation'`,
          )
          if (rows.length) {
            waiting = true
            break
          }
          await new Promise((resolve) => setTimeout(resolve, 5))
        }
        expect(waiting).toBe(true)
        now = base + 2000
      } finally {
        release()
        await blocker
      }
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    })
  },
)
