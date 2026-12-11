import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { contentRoles } from '../../src/infrastructure/persistence/drizzle/editorial.schema'
import { learnerBandSnapshots } from '../../src/infrastructure/persistence/drizzle/learner-band.schema'
import { DrizzleLearningIndicatorsRepository } from '../../src/infrastructure/persistence/drizzle/learning-indicators.repository'
import {
  canonicalLearnerProfiles,
  courses,
  entitlements,
  learningConversationMessages,
  learningConversations,
  learningCourseRatings,
  learningLessonSubjects,
  lessonCompletions,
  lessonEvidence,
  lessonProgress,
  lessonQuestionGroupMessages,
  lessonQuestionGroups,
  lessons,
  modules,
  usageTimeDays,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleTeachingCourses } from '../../src/infrastructure/persistence/drizzle/teaching-courses.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const DAY = 86_400_000

/**
 * Indicadores de aprendizagem (melhoria do admin, Lote 13) no PostgreSQL real, com as migrations
 * oficiais e um banco novo por bateria: ativação dos pais pelo primeiro acesso, uso semanal com o
 * piso, crianças por faixa, notas, a maior queda por curso, os assuntos das dúvidas e as contas de
 * teste fora.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Indicadores de aprendizagem no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleLearningIndicatorsRepository
  const now = new Date()
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleLearningIndicatorsRepository(database.connection.db)
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  async function qualifyLessonFixtures() {
    const db = database.connection.db
    const facts = [
      ...(await db.select().from(lessonProgress)),
      ...(await db.select().from(lessonCompletions)),
    ]
    for (const fact of facts) {
      let creator = fact.userId
      if (fact.subjectKind === 'learner_profile') {
        const [existing] = await db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, fact.userId))
        creator = existing?.creatorAccountSnapshotId ?? randomUUID()
        if (!existing)
          await db
            .insert(canonicalLearnerProfiles)
            .values({ profileId: fact.userId, creatorAccountSnapshotId: creator, createdAt: now })
      }
      await db
        .insert(learningLessonSubjects)
        .values({
          subjectKind: fact.subjectKind,
          subjectId: fact.userId,
          creatorAccountSnapshotId: creator,
          lessonId: fact.lessonId,
          createdAt: now,
        })
        .onConflictDoNothing()
    }
  }
  async function qualifiedRead(input: Parameters<DrizzleLearningIndicatorsRepository['read']>[0]) {
    await qualifyLessonFixtures()
    return repository.read(input)
  }
  test('lê os números agregados, esconde grupos pequenos e deixa as contas de teste fora', async () => {
    const db = database.connection.db
    const courseId = randomUUID()
    const moduleId = randomUUID()
    const [first, second, third] = [randomUUID(), randomUUID(), randomUUID()]
    await db.insert(courses).values({
      id: courseId,
      slug: `indicadores-${courseId}`,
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
    await db.insert(lessons).values(
      [first, second, third].map((id, index) => ({
        id,
        moduleId,
        courseId,
        slug: `aula-${index}`,
        title: ['Primeira', 'Segunda', 'Terceira'][index] ?? '',
        sortOrder: index,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })),
    )

    // Doze pais ganharam o primeiro acesso há 20 dias; dez abriram uma aula dois dias depois. Um
    // pai antigo ganhou acesso de novo agora e não conta como novo.
    const parents = Array.from({ length: 12 }, () => randomUUID())
    const oldParent = randomUUID()
    const grantedAt = new Date(now.getTime() - 20 * DAY)
    const grant = (userId: string, at: Date) => ({
      id: randomUUID(),
      version: 0,
      userId,
      productId: randomUUID(),
      productKind: 'course',
      accessType: 'all_courses' as const,
      snapshot: {},
      status: 'active' as const,
      sourceKind: 'payment' as const,
      sourceId: `p:${randomUUID()}`,
      idempotencyKey: randomUUID(),
      grantedAt: at,
      createdAt: at,
      updatedAt: at,
    })
    await db
      .insert(entitlements)
      .values([
        ...parents.map((userId) => grant(userId, grantedAt)),
        grant(oldParent, new Date(now.getTime() - 200 * DAY)),
        grant(oldParent, now),
      ] as never)
    await db.insert(lessonProgress).values(
      parents.slice(0, 10).map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'adult_account' as const,
        lessonId: first,
        courseId,
        positionSeconds: 30,
        updatedAt: new Date(grantedAt.getTime() + 2 * DAY),
      })),
    )
    // Todos concluem a primeira aula ontem (fora dos 7 dias); dez seguem nas outras duas.
    await db.insert(lessonCompletions).values([
      ...parents.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'adult_account' as const,
        lessonId: first,
        courseId,
        completedAt: new Date(now.getTime() - DAY),
      })),
      ...parents.slice(0, 10).flatMap((userId) =>
        [second, third].map((lessonId) => ({
          id: randomUUID(),
          userId,
          subjectKind: 'adult_account' as const,
          lessonId,
          courseId,
          completedAt: new Date(now.getTime() - DAY),
        })),
      ),
    ])

    // Uso desta semana: dez crianças com 10 minutos cada, mais uma de uma conta de teste.
    const testAccount = randomUUID()
    const kids = Array.from({ length: 10 }, () => ({
      userId: randomUUID(),
      subjectKind: 'learner_profile' as const,
      accountId: randomUUID(),
    }))
    await db.insert(usageTimeDays).values([
      ...kids.map((kid) => ({ ...kid, day: today, seconds: 600, updatedAt: now })),
      {
        userId: randomUUID(),
        accountId: testAccount,
        day: today,
        seconds: 3_000,
        updatedAt: now,
      },
    ])
    // Faixas (Trilhas por faixa): as dez no Construtor, a da conta de teste fora (o elo perfil →
    // conta vem do uso), e a sem data de nascimento (sem faixa) não entra.
    const testKid = randomUUID()
    await db.insert(canonicalLearnerProfiles).values([
      ...kids.map((kid) => ({
        profileId: kid.userId,
        creatorAccountSnapshotId: kid.accountId,
        createdAt: now,
      })),
      { profileId: testKid, creatorAccountSnapshotId: testAccount, createdAt: now },
    ])
    await db.insert(learnerBandSnapshots).values([
      ...[...kids.map((kid) => kid.userId), testKid].map((profileId) => ({
        profileId,
        band: 'construtor' as const,
        source: 'age' as const,
        ageBand: 'construtor' as const,
        computedOn: today,
      })),
      { profileId: randomUUID(), band: null, source: 'none' as const, computedOn: today },
    ])
    await db.insert(usageTimeDays).values({
      userId: testKid,
      accountId: testAccount,
      day: today,
      seconds: 60,
      updatedAt: now,
    })
    await db.insert(learningCourseRatings).values([
      ...parents.slice(0, 10).map((userId) => ({
        id: randomUUID(),
        subjectKind: 'adult_account' as const,
        subjectId: userId,
        creatorAccountSnapshotId: userId,
        courseId,
        ratingHalf: 8,
        createdAt: now,
        updatedAt: now,
      })),
      {
        id: randomUUID(),
        subjectKind: 'adult_account' as const,
        subjectId: testAccount,
        creatorAccountSnapshotId: testAccount,
        courseId,
        ratingHalf: 2,
        createdAt: now,
        updatedAt: now,
      },
    ])

    const conversationId = randomUUID()
    await db.insert(learningConversations).values({
      id: conversationId,
      subjectKind: 'adult_account' as const,
      subjectId: parents[0]!,
      creatorAccountSnapshotId: parents[0]!,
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
    const messageIds = [randomUUID(), randomUUID()]
    await db.insert(learningConversationMessages).values(
      messageIds.map((id, index) => ({
        id,
        sequence: index + 1,
        conversationId,
        authorRole: 'student' as const,
        authorId: parents[0]!,
        body: 'Não entendi.',
        spoken: false,
        helpContext: {
          courseSlug: `indicadores-${courseId}`,
          lessonId: second,
          sectionId: randomUUID(),
          sectionTitle: 'Parte',
          revision: null,
          pending: [],
        },
        videoSecond: 60,
        createdAt: now,
      })),
    )
    const groupId = randomUUID()
    await db.insert(lessonQuestionGroups).values({
      id: groupId,
      courseId,
      lessonId: second,
      subject: 'Por que repete',
      createdByUserId: randomUUID(),
      createdByName: 'Júlio',
    })
    await db
      .insert(lessonQuestionGroupMessages)
      .values(messageIds.map((messageId) => ({ groupId, messageId })))

    const indicators = await qualifiedRead({
      from: new Date(now.getTime() - 30 * DAY),
      to: now,
      now,
      excludeAccountIds: [testAccount],
    })
    expect(indicators.scope).toBe('tudo')
    expect(indicators.parentActivation).toEqual({
      newParents: 12,
      activated: null,
      rate: null,
    })
    expect(indicators.weeklyUsage).toHaveLength(8)
    expect(indicators.weeklyUsage.at(-1)).toMatchObject({ activeChildren: 10, minutes: 100 })
    expect(indicators.weeklyUsage[0]).toMatchObject({ activeChildren: null, minutes: null })
    expect(indicators.bandCounts).toEqual([{ band: 'construtor', children: 10 }])
    expect(indicators.activitySteps).toEqual([])
    expect(indicators.courseRatings).toEqual([
      { courseId, title: 'Vilão em aliado', average: 4, ratings: 10 },
    ])
    expect(indicators.biggestDrops).toEqual([
      {
        courseId,
        courseTitle: 'Vilão em aliado',
        lessonId: second,
        lessonTitle: 'Segunda',
        drop: 0.17,
        atLeast: false,
      },
    ])
    expect(indicators.questionsAsked).toBeNull()
    expect(indicators.questionTopics).toEqual([])

    // Com a conta de teste dentro, a semana soma os 50 minutos dela; sem ela, a leitura acima.
    const withTest = await qualifiedRead({
      from: new Date(now.getTime() - 30 * DAY),
      to: now,
      now,
      excludeAccountIds: [],
    })
    expect(withTest.weeklyUsage.at(-1)).toMatchObject({ activeChildren: 12, minutes: 151 })
    expect(withTest.courseRatings[0]?.ratings).toBe(11)

    // O professor (Lote 16): só os cursos dele, e os números da plataforma vêm vazios.
    const mine = await qualifiedRead({
      from: new Date(now.getTime() - 30 * DAY),
      to: now,
      now,
      excludeAccountIds: [testAccount],
      courseIds: [courseId],
    })
    expect(mine.scope).toBe('meus_cursos')
    expect(mine.courseRatings).toHaveLength(1)
    expect(mine.biggestDrops).toHaveLength(1)
    expect(mine.questionsAsked).toBeNull()
    expect(mine.parentActivation).toEqual({ newParents: null, activated: null, rate: null })
    expect(mine.weeklyUsage).toEqual([])
    expect(mine.bandCounts).toEqual([])
    const elsewhere = await qualifiedRead({
      from: new Date(now.getTime() - 30 * DAY),
      to: now,
      now,
      excludeAccountIds: [],
      courseIds: [randomUUID()],
    })
    expect(elsewhere.courseRatings).toEqual([])
    expect(elsewhere.questionTopics).toEqual([])
    expect(elsewhere.questionsAsked).toBe(0)

    // "Meus cursos": os cursos em que a pessoa é autora ou revisora.
    await db.insert(contentRoles).values([
      {
        targetKind: 'course',
        targetId: courseId,
        userId: parents[0]!,
        userName: 'Júlio',
        role: 'autor',
        assignedByUserId: randomUUID(),
      },
      {
        targetKind: 'course',
        targetId: courseId,
        userId: parents[0]!,
        userName: 'Júlio',
        role: 'revisor',
        assignedByUserId: randomUUID(),
      },
    ])
    expect(await new DrizzleTeachingCourses(db).coursesOf(parents[0]!)).toEqual([
      {
        courseId,
        title: 'Vilão em aliado',
        audience: 'adult',
        status: 'published',
        roles: ['autor', 'revisor'],
      },
    ])
    expect(await new DrizzleTeachingCourses(db).coursesOf(randomUUID())).toEqual([])
  })
  test('namespace adulto não usa atividade da criança; origem não qualificada não vira zero', async () => {
    const db = database.connection.db,
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      otherLesson = randomUUID(),
      at = new Date(now.getTime() - 90 * DAY)
    await db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Origem e identidade',
      status: 'published',
      audience: 'adult',
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(lessons).values(
      [lessonId, otherLesson].map((id, index) => ({
        id,
        courseId,
        moduleId,
        slug: id,
        title: 'Aula',
        sortOrder: index,
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })),
    )
    const parents = Array.from({ length: 20 }, () => randomUUID()),
      creator = randomUUID()
    await db.insert(entitlements).values(
      parents.map((userId) => ({
        id: randomUUID(),
        version: 0,
        userId,
        productId: randomUUID(),
        productKind: 'course',
        accessType: 'all_courses',
        snapshot: {},
        status: 'active',
        sourceKind: 'payment',
        sourceId: `p:${randomUUID()}`,
        idempotencyKey: randomUUID(),
        grantedAt: at,
        createdAt: at,
        updatedAt: at,
      })) as never,
    )
    await db.insert(canonicalLearnerProfiles).values(
      parents.map((profileId) => ({
        profileId,
        creatorAccountSnapshotId: creator,
        createdAt: at,
      })),
    )
    await db.insert(learningLessonSubjects).values(
      parents.map((subjectId) => ({
        subjectKind: 'learner_profile' as const,
        subjectId,
        creatorAccountSnapshotId: creator,
        lessonId,
        createdAt: at,
      })),
    )
    await db.insert(lessonProgress).values(
      parents.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'learner_profile' as const,
        lessonId,
        courseId,
        positionSeconds: 10,
        updatedAt: new Date(at.getTime() + DAY),
      })),
    )
    const input = {
      from: new Date(now.getTime() - 100 * DAY),
      to: new Date(now.getTime() - 80 * DAY),
      now,
      excludeAccountIds: [],
    }
    expect((await repository.read(input)).parentActivation).toEqual({
      newParents: 20,
      activated: 0,
      rate: 0,
    })
    await db.insert(lessonProgress).values(
      parents.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'adult_account' as const,
        lessonId,
        courseId,
        positionSeconds: 10,
        updatedAt: new Date(at.getTime() + DAY),
      })),
    )
    const pending = await repository.read(input)
    expect(pending.parentActivation).toEqual({ newParents: 20, activated: null, rate: null })
    expect(pending.coverage).toMatchObject({
      unqualifiedLessonFacts: 20,
      unqualifiedLessonPeople: 20,
    })
    // An immutable, qualified learner action remains evidence even after the latest bookmark moved.
    await db.insert(learningLessonSubjects).values(
      parents.map((subjectId) => ({
        subjectKind: 'adult_account' as const,
        subjectId,
        creatorAccountSnapshotId: subjectId,
        lessonId: otherLesson,
        createdAt: at,
      })),
    )
    await db.insert(lessonEvidence).values(
      parents.map((userId) => ({
        id: randomUUID(),
        userId,
        subjectKind: 'adult_account' as const,
        accountId: userId,
        lessonId: otherLesson,
        kind: 'platform_action' as const,
        blockId: null,
        sectionId: null,
        revision: 'c'.repeat(32),
        payload: {},
        createdAt: new Date(at.getTime() + 2 * DAY),
      })),
    )
    expect((await repository.read(input)).parentActivation).toEqual({
      newParents: 20,
      activated: 20,
      rate: 1,
    })
  })
})
