import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { EditorialService } from '../../src/application/editorial/editorial.service'
import { LessonQuestionService } from '../../src/application/editorial/lesson-question.service'
import { DrizzleEditorialRepository } from '../../src/infrastructure/persistence/drizzle/editorial.repository'
import { DrizzleLessonQuestionRepository } from '../../src/infrastructure/persistence/drizzle/lesson-question.repository'
import {
  courses,
  learningConversationMessages,
  learningConversations,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** Actual PG/controller-independent application protocol. Staff/subject rows are explicit
 * fixtures, not an Auth authorization claim. Source activation uses the real frozen workflow. */
describe.skipIf(!accessRightsDatabaseUrl)('question pagination PostgreSQL', () => {
  test('grouped first500 do not hide501; null minute and microsecond ties traverse without loss', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        now = new Date(),
        courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID(),
        sectionId = randomUUID(),
        accountId = randomUUID(),
        conversationId = randomUUID(),
        repository = new DrizzleLessonQuestionRepository(db),
        service = new LessonQuestionService(
          repository,
          new EditorialService(new DrizzleEditorialRepository(db)),
        ),
        actor = { userId: randomUUID(), name: 'Reviewer fixture', role: 'staff' },
        since = new Date(now.getTime() - 30 * 86400000)
      expect(
        await repository.questions(lessonId, since, { after: null, limit: 100 }).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'CONVERSATION_SOURCE_UNAVAILABLE' })
      await activateEmptyConversationSourceFixture(db, () => new Date())
      await db.insert(courses).values({
        id: courseId,
        slug: `questions-${courseId}`,
        title: 'Questions fixture',
        status: 'published',
        audience: 'adult',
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
      await db.insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        title: 'Lesson',
        slug: 'lesson',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(learningConversations).values({
        id: conversationId,
        subjectKind: 'adult_account',
        subjectId: accountId,
        creatorAccountSnapshotId: accountId,
        audience: 'adult',
        scopeKey: 'profile',
        contextType: 'lesson_section',
        contextRef: `${lessonId}:${sectionId}`,
        workflowStatus: 'waiting_teacher',
        lastMessageSequence: 505,
        studentReadSequence: 0,
        courseId,
        lessonId,
        title: 'Lesson',
        lastMessageAt: now,
        createdAt: now,
      })
      const stamp = new Date(now.getTime() - 86400000).toISOString().slice(0, 19),
        ids = Array.from({ length: 505 }, () => randomUUID())
      await db.insert(learningConversationMessages).values(
        ids.map((id, index) => ({
          id,
          conversationId,
          sequence: index + 1,
          authorRole: 'student' as const,
          authorId: accountId,
          body: `Question ${index + 1}`,
          spoken: false,
          helpContext: {
            courseSlug: `questions-${courseId}`,
            lessonId,
            sectionId,
            sectionTitle: 'Section',
            revision: null,
            pending: [],
          },
          videoSecond: index < 500 ? 185 : null,
          createdAt: sql`${stamp + (index < 250 ? '.000001Z' : index < 500 ? '.000002Z' : '.000003Z')}::timestamptz`,
        })),
      )
      const first = await service.detail(lessonId, { limit: 500 })
      expect(first.questions).toHaveLength(500)
      if (!first.nextCursor) throw new Error('Missing cursor')
      expect(first.nextCursor.createdAt).toBe(`${stamp}.000002Z`)
      for (let index = 0; index < 500; index += 100)
        await service.create(actor, {
          lessonId,
          subject: `Group ${index}`,
          messageIds: first.questions.slice(index, index + 100).map((q) => q.messageId),
        })
      const reread = await service.detail(lessonId, { limit: 500 })
      expect(reread.questions.every((q) => q.groupId !== null)).toBe(true)
      expect(reread.nextCursor).toEqual(first.nextCursor)
      const seen = first.questions.map((q) => q.messageId)
      let cursor = first.nextCursor
      for (let page = 0; page < 3; page++) {
        const next = await service.detail(lessonId, { limit: 2, after: JSON.stringify(cursor) })
        seen.push(...next.questions.map((q) => q.messageId))
        expect(next.questions.every((q) => q.groupId === null && q.videoSecond === null)).toBe(true)
        expect(next.lesson.open).toBe(5)
        if (next.nextCursor) {
          expect(next.nextCursor.createdAt).toBe(`${stamp}.000003Z`)
          cursor = next.nextCursor
        } else {
          expect(page).toBe(2)
          break
        }
      }
      expect(new Set(seen).size).toBe(505)
      expect(new Set(seen)).toEqual(new Set(ids))
    } finally {
      await database.close()
    }
  }, 30000)
})
