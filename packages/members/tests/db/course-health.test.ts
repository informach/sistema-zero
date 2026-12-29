import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleCourseHealthRepository } from '../../src/infrastructure/persistence/drizzle/course-health.repository'
import {
  courses,
  learningConversationMessages,
  learningConversations,
  learningLessonSubjects,
  lessonCompletions,
  lessonProgress,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Saúde do curso (melhoria do admin, Lote 11) no PostgreSQL real, com as migrations oficiais:
 * chegaram e terminaram por aula, quem terminou o curso, a volta depois de 30 dias, as dúvidas
 * com o minuto mais citado e o piso de 10 pessoas.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Saúde do curso no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleCourseHealthRepository
  const now = new Date()
  const longAgo = new Date(now.getTime() - 40 * 86_400_000)

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleCourseHealthRepository(database.connection.db)
    // A fonte precisa aceitar um relógio que avança entre leituras. Dois samples para montar
    // a mesma prova produziam uma janela de 2001 ms e falhavam intermitentemente no CI.
    let proofAt = Date.now()
    await activateEmptyConversationSourceFixture(database.connection.db, () => new Date(proofAt++))
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('lê o funil por aula, a volta, as dúvidas e esconde grupos pequenos', async () => {
    const db = database.connection.db
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      first = randomUUID(),
      second = randomUUID()
    await db.insert(courses).values({
      id: courseId,
      slug: `saude-${courseId}`,
      title: 'Vilão em aliado',
      status: 'published',
      audience: 'adult',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessons).values([
      {
        id: first,
        moduleId,
        courseId,
        slug: 'primeira',
        title: 'Primeira',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: second,
        moduleId,
        courseId,
        slug: 'segunda',
        title: 'Segunda',
        sortOrder: 1,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ])
    const people = Array.from({ length: 12 }, () => randomUUID())
    await db.insert(learningLessonSubjects).values([
      ...people.map((subjectId) => ({
        subjectId,
        lessonId: first,
        subjectKind: 'adult_account' as const,
        creatorAccountSnapshotId: subjectId,
        createdAt: longAgo,
      })),
      ...people.slice(0, 11).map((subjectId) => ({
        subjectId,
        lessonId: second,
        subjectKind: 'adult_account' as const,
        creatorAccountSnapshotId: subjectId,
        createdAt: longAgo,
      })),
    ])
    await db.insert(lessonProgress).values(
      people.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'learner_profile' as const,
        lessonId: first,
        courseId,
        positionSeconds: 30,
        updatedAt: longAgo,
      })),
    )
    await db.insert(lessonCompletions).values([
      ...people.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'learner_profile' as const,
        lessonId: first,
        courseId,
        completedAt: longAgo,
      })),
      // Onze voltaram e terminaram a segunda aula hoje, 40 dias depois.
      ...people.slice(0, 11).map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'learner_profile' as const,
        lessonId: second,
        courseId,
        completedAt: now,
      })),
    ])
    const conversationId = randomUUID()
    await db.insert(learningConversations).values({
      id: conversationId,
      subjectKind: 'adult_account' as const,
      subjectId: people[0]!,
      creatorAccountSnapshotId: people[0]!,
      audience: 'adult',
      scopeKey: 'profile',
      contextType: 'lesson_section',
      contextRef: `${second}:${randomUUID()}`,
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 2,
      studentReadSequence: 0,
      courseId,
      lessonId: second,
      title: 'Segunda',
      lastMessageAt: now,
      createdAt: now,
    })
    const helpContext = {
      courseSlug: `saude-${courseId}`,
      lessonId: second,
      sectionId: randomUUID(),
      sectionTitle: 'Parte',
      revision: null,
      pending: [],
    }
    await db.insert(learningConversationMessages).values(
      [185, 190].map((videoSecond, index) => ({
        id: randomUUID(),
        sequence: index + 1,
        conversationId,
        authorRole: 'student' as const,
        authorId: people[0]!,
        body: 'Não entendi.',
        spoken: false,
        helpContext,
        videoSecond,
        createdAt: now,
      })),
    )

    const health = await repository.read(courseId, now)
    expect(health).toMatchObject({
      starters: 12,
      finishers: null,
      eligibleForReturn: 12,
      returned: null,
    })
    expect(health?.lessons.map((item) => [item.title, item.reached, item.completed])).toEqual([
      ['Primeira', 12, 12],
      ['Segunda', null, null],
    ])
    expect(health?.lessons[1]).toMatchObject({
      // Two questions from one person remain under the ten-person privacy floor.
      questions: null,
      busiestMinute: null,
      hasMaterials: false,
      downloaded: null,
    })
    expect(await repository.read(randomUUID(), now)).toBeNull()
  })
})
