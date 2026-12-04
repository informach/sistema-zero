import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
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

/**
 * Dúvidas das aulas (melhoria do admin, Lote 10) no PostgreSQL real, com a migration oficial: o
 * minuto guardado na mensagem, a contagem por aula, o grupo com a janela de minutos, uma pergunta
 * num grupo só, a decisão única e o item da Publicação ligado.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Dúvidas das aulas no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleLessonQuestionRepository
  const now = new Date()
  const since = new Date(now.getTime() - 30 * 86_400_000)
  const julio = { userId: randomUUID(), name: 'Júlio' }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleLessonQuestionRepository(database.connection.db, () => now)
    await activateEmptyConversationSourceFixture(database.connection.db, () => new Date())
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('conta, agrupa pelo minuto, decide uma vez e liga o item da Publicação', async () => {
    const db = database.connection.db
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      sectionId = randomUUID(),
      accountId = randomUUID(),
      conversationId = randomUUID()
    await db.insert(courses).values({
      id: courseId,
      slug: `duvidas-${courseId}`,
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
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'laco',
      title: 'O laço de repetição',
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
      workflowStatus: 'waiting_student',
      lastMessageSequence: 4,
      studentReadSequence: 0,
      courseId,
      lessonId,
      title: 'O laço de repetição · Repetir',
      lastMessageAt: now,
      createdAt: now,
    })
    const helpContext = {
      courseSlug: `duvidas-${courseId}`,
      lessonId,
      sectionId,
      sectionTitle: 'Repetir sem cansar',
      revision: null,
      pending: [],
    }
    const first = randomUUID(),
      second = randomUUID()
    await db.insert(learningConversationMessages).values([
      {
        id: first,
        sequence: 1,
        conversationId,
        authorRole: 'student',
        authorId: accountId,
        body: 'Por que ele repete?',
        spoken: false,
        helpContext,
        videoSecond: 185,
        createdAt: now,
      },
      {
        id: second,
        sequence: 2,
        conversationId,
        authorRole: 'student',
        authorId: accountId,
        body: 'E no minuto 3:21?',
        spoken: false,
        helpContext,
        videoSecond: 201,
        createdAt: now,
      },
      {
        // A resposta da pessoa numa conversa ("valeu!") não abre pergunta: sem contexto da aula.
        id: randomUUID(),
        sequence: 4,
        conversationId,
        authorRole: 'student',
        authorId: accountId,
        body: 'Valeu!',
        spoken: false,
        createdAt: now,
      },
      {
        id: randomUUID(),
        sequence: 3,
        conversationId,
        authorRole: 'teacher',
        authorId: julio.userId,
        authorName: 'Júlio',
        body: 'Ele repete porque…',
        spoken: false,
        createdAt: now,
      },
    ])

    const [lesson] = (await repository.lessons({ since, audience: 'adult' })).filter(
      (item) => item.lessonId === lessonId,
    )
    expect(lesson).toMatchObject({ total: 2, open: 2, lessonTitle: 'O laço de repetição' })
    const questions = await repository.questions(lessonId, since, { after: null, limit: 100 })
    expect(questions.items.map((q) => [q.videoSecond, q.answered, q.sectionTitle])).toEqual([
      [185, true, 'Repetir sem cansar'],
      [201, true, 'Repetir sem cansar'],
    ])

    const groupId = await repository.createGroup(
      { lessonId, courseId, subject: 'Por que o laço repete', messageIds: [first, second] },
      julio,
      now,
    )
    expect(groupId).not.toBeNull()
    expect(
      await repository.createGroup(
        { lessonId, courseId, subject: 'De novo', messageIds: [first] },
        julio,
        now,
      ),
    ).toBeNull()
    expect((await repository.lesson(lessonId, since))?.open).toBe(0)
    const group = await repository.group(groupId ?? '')
    expect(group).toMatchObject({ startSecond: 185, endSecond: 201, questionCount: 2 })
    expect(group?.weekly).toHaveLength(12)
    expect(group?.weekly.at(-1)?.count).toBe(2)

    expect(await repository.decide(groupId ?? '', 99, 'explicacao', julio, now)).toBe(false)
    expect(
      await repository.decide(groupId ?? '', group?.version ?? 0, 'explicacao', julio, now),
    ).toBe(true)
    expect(
      await repository.decide(groupId ?? '', (group?.version ?? 0) + 1, 'correcao', julio, now),
    ).toBe(false)
    const item = await new DrizzleEditorialRepository(db).create(
      {
        kind: 'explicacao',
        title: 'Por que o laço repete',
        audience: 'adult',
        target: { kind: 'lesson', id: lessonId, parentId: courseId },
        author: null,
        reviewer: null,
        dueOn: null,
        origin: 'Dúvidas da aula',
        notes: null,
      },
      julio,
      now,
    )
    expect(await repository.linkItem(groupId ?? '', item.id, now)).toBe(true)
    // Repeating the same binding is a successful confirmation, as the port specifies.
    expect(await repository.linkItem(groupId ?? '', item.id, now)).toBe(true)
    const other = await new DrizzleEditorialRepository(db).create(
      {
        kind: 'correcao',
        title: 'Outro item',
        audience: 'adult',
        target: null,
        author: null,
        reviewer: null,
        dueOn: null,
        origin: null,
        notes: null,
      },
      julio,
      now,
    )
    expect(await repository.linkItem(groupId ?? '', other.id, now)).toBe(false)
    expect((await repository.group(groupId ?? ''))?.editorialItemId).toBe(item.id)
  })
})
