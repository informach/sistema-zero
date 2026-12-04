import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { and, eq } from 'drizzle-orm'
import { DrizzleCourseHealthRepository } from '../../src/infrastructure/persistence/drizzle/course-health.repository'
import {
  courses,
  learningLessonSubjects,
  lessonBlockProgress,
  lessonBlocks,
  lessonCompletions,
  lessonStructures,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** Persisted factual fixtures are explicitly assigned namespaces; no Auth permission or
 * automatic historical classification is claimed. Native writer/HTTP has separate tests. */
describe.skipIf(!accessRightsDatabaseUrl)('native material health projection', () => {
  test('counts required native downloads only within the same qualified completed cohort', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        now = new Date(),
        courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonIds = [randomUUID(), randomUUID(), randomUUID()],
        blockIds = [randomUUID(), randomUUID(), randomUUID()],
        required = randomUUID(),
        optional = randomUUID(),
        people = Array.from({ length: 20 }, () => randomUUID()),
        others = Array.from({ length: 20 }, () => randomUUID()),
        revision = 'a'.repeat(32)
      await db.insert(courses).values({
        id: courseId,
        slug: `health-native-${courseId}`,
        title: 'Native health',
        status: 'published',
        audience: 'kids',
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Module',
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      for (const [index, lessonId] of lessonIds.entries()) {
        const blockId = blockIds[index]
        if (!blockId) throw new Error('Missing fixture block')
        await db.insert(lessons).values({
          id: lessonId,
          moduleId,
          courseId,
          slug: `lesson-${index}`,
          title: `Lesson ${index}`,
          sortOrder: index,
          isPublished: true,
          createdAt: now,
          updatedAt: now,
        })
        await db.insert(lessonBlocks).values({
          id: blockId,
          lessonId,
          kind: 'materials',
          sortOrder: 0,
          contentRevision: revision,
          content: {
            kind: 'materials',
            items: [
              { id: required, kind: 'file', attachmentId: randomUUID() },
              { id: optional, kind: 'file', attachmentId: randomUUID() },
            ],
          },
        })
        const section = defaultLessonSection(lessonId, 'Materials', [blockId])
        section.completion = {
          version: 1,
          blockIds: [blockId],
          materialItems: [{ blockId, itemIds: [required] }],
        }
        await db
          .insert(lessonStructures)
          .values({ lessonId, revision: randomUUID(), sections: [section] })
        const cohort = index === 2 ? people.slice(0, 12) : people
        for (const userId of [...cohort, ...(index === 0 ? others : [])]) {
          const creator = index !== 1 ? userId : randomUUID()
          await db.insert(learningLessonSubjects).values({
            subjectId: userId,
            lessonId,
            subjectKind: index !== 1 ? 'adult_account' : 'learner_profile',
            creatorAccountSnapshotId: creator,
            createdAt: now,
          })
          if (people.includes(userId))
            await db.insert(lessonCompletions).values({
              id: randomUUID(),
              userId,
              subjectKind: 'learner_profile' as const,
              lessonId,
              courseId,
              completedAt: now,
            })
          await db.insert(lessonBlockProgress).values({
            userId,
            subjectKind: 'learner_profile' as const,
            accountId: creator,
            lessonId,
            blockId,
            revision,
            answers: {
              downloadedMaterialItemIds:
                index !== 1 && (others.includes(userId) || people.indexOf(userId) < 10)
                  ? [required]
                  : [optional],
            },
            updatedAt: now,
          })
        }
      }
      const health = await new DrizzleCourseHealthRepository(db).read(courseId, now)
      expect(health?.lessons[0]?.downloaded).toBe(10)
      expect(health?.lessons[0]?.completedForMaterials).toBe(20)
      expect(health?.lessons[1]?.downloaded).toBeNull()
      expect(health?.lessons[1]?.completedForMaterials).toBe(20)
      expect(health?.starters).toBe(40)
      expect(health?.lessons[2]?.completedForMaterials).toBe(12)
      expect(health?.lessons[2]?.downloaded).toBeNull()
      expect(health?.finishers).toBeNull()
      expect(health?.questionsState).toBe('unavailable')
      await activateEmptyConversationSourceFixture(db, () => new Date())
      expect(
        (await new DrizzleCourseHealthRepository(db).read(courseId, now))?.questionsState,
      ).toBe('available')
      expect(health?.downloadsSince).toBeNull()
      // Neither archived lessons nor archived modules enlarge the current cohort or demand
      // classification for facts that this current-outline indicator does not consume.
      const archivedModule = randomUUID(),
        archivedLesson = randomUUID(),
        moduleLesson = randomUUID()
      await db.insert(modules).values({
        id: archivedModule,
        courseId,
        title: 'Archived module',
        sortOrder: 1,
        archivedAt: now,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(lessons).values([
        {
          id: archivedLesson,
          moduleId,
          courseId,
          slug: 'archived-lesson',
          title: 'Archived lesson',
          sortOrder: 3,
          isPublished: true,
          archivedAt: now,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: moduleLesson,
          moduleId: archivedModule,
          courseId,
          slug: 'archived-module-lesson',
          title: 'Archived module lesson',
          sortOrder: 0,
          isPublished: true,
          createdAt: now,
          updatedAt: now,
        },
      ])
      await db.insert(lessonCompletions).values(
        [archivedLesson, moduleLesson].map((lessonId) => ({
          id: randomUUID(),
          userId: randomUUID(),
          subjectKind: 'learner_profile' as const,
          lessonId,
          courseId,
          completedAt: now,
        })),
      )
      const current = await new DrizzleCourseHealthRepository(db).read(courseId, now)
      expect(current?.lessons).toHaveLength(3)
      expect(current?.starters).toBe(40)
      const firstPerson = people[0],
        firstBlock = blockIds[0]
      if (!firstPerson || !firstBlock) throw new Error('Missing provenance fixture')
      await db
        .update(lessonBlockProgress)
        .set({ accountId: randomUUID() })
        .where(
          and(
            eq(lessonBlockProgress.userId, firstPerson),
            eq(lessonBlockProgress.blockId, firstBlock),
          ),
        )
      expect(
        await new DrizzleCourseHealthRepository(db).read(courseId, now).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'LEARNING_CONFLICT' })
      await db
        .update(lessonBlockProgress)
        .set({ accountId: firstPerson })
        .where(
          and(
            eq(lessonBlockProgress.userId, firstPerson),
            eq(lessonBlockProgress.blockId, firstBlock),
          ),
        )
      const unbound = randomUUID(),
        lessonId = lessonIds[0]
      if (!lessonId) throw new Error('Missing fixture lesson')
      await db.insert(lessonCompletions).values({
        id: randomUUID(),
        userId: unbound,
        subjectKind: 'learner_profile' as const,
        lessonId,
        courseId,
        completedAt: now,
      })
      expect(
        await new DrizzleCourseHealthRepository(db).read(courseId, now).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
    } finally {
      await database.close()
    }
  }, 30000)
})
