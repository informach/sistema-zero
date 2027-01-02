import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { CourseNotFoundError, LessonNotFoundError } from '../../src/domain/course/course.errors'
import { DrizzleAdultCourseNextStepRepository } from '../../src/infrastructure/persistence/drizzle/adult-course-next-step.repository'
import { DrizzleAnalyticsRepository } from '../../src/infrastructure/persistence/drizzle/analytics.repository'
import { CourseToolsRepository } from '../../src/infrastructure/persistence/drizzle/course-tools.repository'
import { recordInput } from '../../src/infrastructure/persistence/drizzle/crisis-inputs.repository'
import { DrizzleLearningSavedCourseRepository } from '../../src/infrastructure/persistence/drizzle/learning-saved-course.repository'
import {
  adultCourseHomeIdeas,
  adultCoursePlans,
  adultCourseTools,
  adultCrisisEntries,
  adultCrisisPhotos,
  adultCrisisProfiles,
  adultCrisisReminders,
  adultPlanDays,
  courses,
  entitlements,
  learningSavedCourses,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('Minha lista: curso guardado por sujeito', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z')
  let now = base
  const clock = () => new Date(now),
    sharedId = randomUUID(),
    creator = randomUUID(),
    adultCourse = randomUUID(),
    kidsCourse = randomUUID(),
    otherCourse = randomUUID(),
    adult: LearningStorageContext = { kind: 'adult_account', accountId: sharedId }
  const actor = { userId: creator, profileId: sharedId, sessionId: randomUUID() }
  const learner: LearningStorageContext = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor,
      identity: { kind: 'learner_profile', profileId: sharedId, creatorAccountSnapshotId: creator },
      verifiedActor: {
        kind: 'learner',
        actorId: creator,
        sessionId: actor.sessionId,
        effectiveProfileId: sharedId,
        familyId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      },
      authorizationVersion: 1,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  const course = (id: string, audience: 'adult' | 'kids') => ({
    id,
    slug: id,
    title: 'Curso',
    audience,
    status: 'published' as const,
    createdAt: clock(),
    updatedAt: clock(),
  })
  beforeAll(async () => {
    database = await openAccessRightsDatabase(undefined, {
      beforeTag: '0363_adult_course_plans',
      run: async ({ sql }) => {
        // Este caminho precisa começar com a 0362 já confirmada no Postgres.
        const [base] = await sql`select max(created_at)::text as stamp,
      to_regclass('members.cenario_espacos_oficial_uq') is not null as cenario,
      to_regclass('members.cenario_aventura') is not null as aventura,
      to_regclass('members.adult_course_plans') is null as before_plan,
      to_regclass('members.adult_plan_days') is null as before_days
      from drizzle.members_migrations`
        expect(base).toMatchObject({
          stamp: '1798851000000',
          cenario: true,
          aventura: true,
          before_plan: true,
          before_days: true,
        })
        console.log(
          'Antes do plano: 0362_cenarios_aventura, when',
          base?.stamp,
          'sem as tabelas do plano.',
        )
      },
    })
    await database.connection.db
      .insert(courses)
      .values([
        course(adultCourse, 'adult'),
        course(kidsCourse, 'kids'),
        course(otherCourse, 'adult'),
      ])
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })

  test('0361 e 0362 aplicadas recebem a 0363 do plano uma única vez', async () => {
    const [proof] = await database.connection.sql`
     select count(*)::int as copies,
       to_regclass('members.cenario_espacos_oficial_uq') is not null as cenario,
      to_regclass('members.cenario_aventura') is not null as aventura,
       to_regclass('members.adult_course_plans') is not null as plans,
       to_regclass('members.adult_plan_days') is not null as days,
       to_regclass('members.adult_course_plan_reminders') is not null as reminder
       from drizzle.members_migrations where created_at=1798851000001`
    expect(proof).toMatchObject({
      copies: 1,
      cenario: true,
      aventura: true,
      plans: true,
      days: true,
      reminder: true,
    })
    console.log(
      'Depois de duas passagens pelo Drizzle: 0363_adult_course_plans, when 1798851000001.',
      proof,
    )
  })

  test('atividades preservam a primeira anotação, a revisão, a exclusão e o isolamento por ficha', async () => {
    const db = database.connection.db
    const repo = new CourseToolsRepository(db, clock)
    const childId = (
      await repo.access(adult, otherCourse, {
        action: 'add',
        data: { nome: { first: 'Theo', pronoun: 'ele' }, idade: 8 },
      })
    ).active
    if (!childId) throw Error('Ficha ausente')
    const owner = { accountId: sharedId, courseId: otherCourse, childId }
    const save = (cmd: Parameters<typeof recordInput>[2]) =>
      db.transaction((tx) => recordInput(tx, owner, cmd, clock()))
    const activity = (time: string) =>
      save({
        kind: 'activity',
        lessonId: randomUUID(),
        answer: {
          kind: 'firstEntry',
          date: '2027-01-01',
          time,
          before: ['dor'],
          action: ['grito'],
          after: ['igual'],
        },
      })
    const read = () =>
      db.select().from(adultCrisisEntries).where(eq(adultCrisisEntries.childId, childId))
    const first = await activity('12:00')
    const [initial] = await read()
    const revision = await activity('12:15')
    const [row] = await read()
    if (!initial || !row || !first || !revision) throw Error('Anotação ausente')
    expect(row.id).toBe(initial.id)
    expect(row.entry).toMatchObject({ time: '12:15', body: ['dor'], after: ['nada'] })
    await expect(
      save({ kind: 'entry', id: row.id, replacement: null, revision: first }),
    ).rejects.toThrow()
    const replacement = { ...row.entry, note: 'Depois do almoço' }
    const edited = await save({ kind: 'entry', id: row.id, replacement, revision })
    if (!edited) throw Error('Revisão ausente')
    await activity('12:20')
    expect((await read()).map((r) => r.entry)).toEqual([replacement])
    await save({ kind: 'entry', id: row.id, replacement: null, revision: edited })
    await activity('12:30')
    expect(await read()).toHaveLength(0)
    await db
      .insert(adultCrisisPhotos)
      .values({ ...owner, id: randomUUID(), name: 'Casa', webp: Buffer.from([1]) })
    await db.insert(adultCrisisReminders).values({ ...owner, kind: 'evening', sendAt: clock() })
    await repo.access(adult, otherCourse, { action: 'remove', child: childId })
    for (const table of [adultCrisisProfiles, adultCrisisReminders, adultCrisisPhotos]) {
      expect(
        await db.select({ child: table.childId }).from(table).where(eq(table.childId, childId)),
      ).toHaveLength(0)
    }
    await expect(activity('13:00')).rejects.toThrow()
  })
  test('ferramentas isolam conta, curso e ficha, inclusive na exclusão', async () => {
    const repo = new CourseToolsRepository(database.connection.db, clock)
    const add = {
      action: 'add',
      data: { nome: { first: 'Lara', pronoun: 'ela' }, idade: 8 },
    } as const
    const id = (await repo.access(adult, adultCourse, add)).active!
    const second = (await repo.access(adult, adultCourse, add)).active!
    const lastWrite = async () => {
      const [row] = await database.connection.db
        .select({ at: adultCourseTools.updatedAt })
        .from(adultCourseTools)
        .where(eq(adultCourseTools.courseId, adultCourse))
      return row!.at.getTime()
    }
    try {
      now = base + 100
      await repo.access(adult, adultCourse, { action: 'select', child: second })
      expect(await lastWrite()).toBe(base)
      now = base + 200
      await repo.access(adult, adultCourse, { action: 'select', child: id })
      expect(await lastWrite()).toBe(now)
      now = base + 300
      await repo.access(adult, adultCourse, {
        action: 'first',
        child: id,
        data: { exercitar: ['memoria'] },
      })
      expect(await lastWrite()).toBe(now)
      now = base + 400
      await repo.access(adult, adultCourse, {
        action: 'first',
        child: id,
        data: { exercitar: ['freio'] },
      })
      expect(await lastWrite()).toBe(base + 300)
    } finally {
      now = base
    }
    expect(second).not.toBe(id)
    const other = { kind: 'adult_account', accountId: creator } as const
    expect((await repo.access(other, adultCourse)).children).toHaveLength(0)
    expect((await repo.access(adult, otherCourse)).children).toHaveLength(0)
    await expect(repo.access(learner, adultCourse)).rejects.toThrow()
    await expect(repo.access(other, adultCourse, { action: 'remove', child: id })).rejects.toThrow()
    const save = () =>
      repo.access(adult, adultCourse, {
        action: 'save',
        child: id,
        game: { game: 'lista', version: 1, seed: 1, topic: 0, age: 8, answer: 1 },
      })
    await expect(save()).rejects.toBeInstanceOf(CourseNotFoundError)
    await database.connection.db
      .update(courses)
      .set({ courseTools: { title: 'Bônus', enabled: ['jogo'], release: { jogo: null } } })
      .where(eq(courses.id, adultCourse))
    const saved = await save()
    expect(saved.children.find((c) => c.id === id)?.games).toHaveLength(1)
    const read = { action: 'plan', operation: 'read', child: id } as const
    await expect(repo.plan(adult, adultCourse, read, false)).rejects.toBeInstanceOf(
      CourseNotFoundError,
    )
    // Catálogo temporário no banco descartável, antes da inclusão no registro público.
    const db = database.connection.db
    await db
      .update(courses)
      .set({
        courseTools: {
          title: 'Bônus',
          enabled: ['jogo', 'plano'],
          release: { jogo: null, plano: null },
        },
      })
      .where(eq(courses.id, adultCourse))
    await expect(repo.plan(other, adultCourse, read, false)).rejects.toThrow()
    await expect(repo.plan(adult, otherCourse, read, false)).rejects.toThrow()
    await expect(repo.plan(learner, adultCourse, read, false)).rejects.toThrow()
    const preview = await repo.plan(
      adult,
      adultCourse,
      {
        ...read,
        operation: 'preview',
        revision: null,
        topics: [1, 2, 3, 4],
        skills: [],
        days: [{ weekday: 1 }],
      },
      false,
    )
    expect(preview.days).toHaveLength(1)
    const confirm = () =>
      repo.plan(
        adult,
        adultCourse,
        { ...read, operation: 'saveWeek', revision: preview.revision },
        false,
      )
    const writes = await Promise.allSettled([confirm(), confirm()])
    expect(writes.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const restored = await repo.plan(adult, adultCourse, read, false)
    expect(restored.days).toEqual(preview.days)
    expect(restored.settings.saved).toBe(true)
    const end = await repo.access(adult, adultCourse, { action: 'remove', child: id })
    expect(
      await db.select().from(adultCoursePlans).where(eq(adultCoursePlans.childId, id)),
    ).toHaveLength(0)
    expect(await db.select().from(adultPlanDays).where(eq(adultPlanDays.childId, id))).toHaveLength(
      0,
    )
    expect(end.children.map((c) => [c.id, c.games.length])).toEqual([[second, 0]])
    const analytics = new DrizzleAnalyticsRepository(database.connection.db)
    const response = () => ({
      accountId: randomUUID(),
      courseId: adultCourse,
      state: { children: [], reflection: { start: { belief: 1, idea: 'segredo' } } },
      updatedAt: clock(),
    })
    await database.connection.db
      .insert(adultCourseTools)
      .values(Array.from({ length: 4 }, response))
    expect(await analytics.reflectionCounts(adultCourse)).toEqual({})
    const fifth = response()
    await database.connection.db.insert(adultCourseTools).values(fifth)
    expect(await analytics.reflectionCounts(adultCourse)).toEqual({ 'start.belief': [0, 5, 0, 0] })
    const purgedChild = randomUUID()
    const purgedOwner = { accountId: fifth.accountId, courseId: adultCourse, childId: purgedChild }
    await db.insert(adultCrisisProfiles).values({
      ...purgedOwner,
      settings: {},
      revision: randomUUID(),
      updatedAt: clock(),
      shareDigest: randomUUID(),
    })
    await db.insert(adultCrisisReminders).values({ ...purgedOwner, kind: 'trial', sendAt: clock() })
    await new DrizzleUserDataPurgeRepository(db).purgeForUser({
      userIds: [fifth.accountId],
      accountId: fifth.accountId,
      cleanup: { id: randomUUID(), prefixes: [], createdAt: clock(), notBefore: clock() },
    })
    expect(
      await db
        .select()
        .from(adultCrisisProfiles)
        .where(eq(adultCrisisProfiles.childId, purgedChild)),
    ).toHaveLength(0)
    expect(
      await db
        .select()
        .from(adultCrisisReminders)
        .where(eq(adultCrisisReminders.childId, purgedChild)),
    ).toHaveLength(0)
    expect(
      await db
        .select()
        .from(adultCourseTools)
        .where(eq(adultCourseTools.accountId, fifth.accountId)),
    ).toHaveLength(0)
    expect(await analytics.reflectionCounts(adultCourse)).toEqual({})
  })
  test('idempotente com o primeiro saved_at; ordem mais novo primeiro; não cria matrícula', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    const first = await repo.save(adult, adultCourse)
    now = base + 500
    expect(await repo.save(adult, adultCourse)).toEqual(first)
    now = base + 1000
    await repo.save(adult, otherCourse)
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([
      otherCourse,
      adultCourse,
    ])
    expect((await repo.list(adult, 1)).map((row) => row.courseId)).toEqual([otherCourse])
    expect(await db.select().from(entitlements).where(eq(entitlements.userId, sharedId))).toEqual(
      [],
    )
    await repo.remove(adult, otherCourse)
    await repo.remove(adult, otherCourse)
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([adultCourse])
    now = base
  })

  test('UUID igual entre adulto e perfil: namespaces separados; espaço errado e rascunho recusados', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    expect(await repo.list(learner, 10)).toEqual([])
    const refused = await repo.save(learner, adultCourse).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused).toBeInstanceOf(CourseNotFoundError)
    await repo.save(learner, kidsCourse)
    expect((await repo.list(learner, 10)).map((row) => row.courseId)).toEqual([kidsCourse])
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([adultCourse])
    await db.update(courses).set({ status: 'draft' }).where(eq(courses.id, otherCourse))
    const draft = await repo.save(adult, otherCourse).then(
      () => null,
      (error: unknown) => error,
    )
    expect(draft).toBeInstanceOf(CourseNotFoundError)
    const rows = await db.select().from(learningSavedCourses)
    expect(rows.map((row) => `${row.subjectKind}:${row.creatorAccountSnapshotId}`).sort()).toEqual(
      [`adult_account:${sharedId}`, `learner_profile:${creator}`].sort(),
    )
  })

  test('banco recusa adulto com criador diferente; curso apagado leva a linha', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    const failure = await db
      .insert(learningSavedCourses)
      .values({
        subjectKind: 'adult_account',
        subjectId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        courseId: adultCourse,
        savedAt: clock(),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(failure === null).toBe(false)
    await db.delete(courses).where(eq(courses.id, kidsCourse))
    expect(await repo.list(learner, 10)).toEqual([])
  })

  test('próximo passo reconfere aula, curso e publicação na transação; recusa conserva a anotação', async () => {
    const db = database.connection.db
    const repo = new DrizzleAdultCourseNextStepRepository(db, clock)
    const moduleId = randomUUID()
    const otherModuleId = randomUUID()
    const lessonId = randomUUID()
    const otherLessonId = randomUUID()
    const timestamps = { createdAt: clock(), updatedAt: clock() }
    await db.insert(modules).values([
      { id: moduleId, courseId: adultCourse, title: 'Anotação', sortOrder: 0, ...timestamps },
      {
        id: otherModuleId,
        courseId: otherCourse,
        title: 'Outro curso',
        sortOrder: 0,
        ...timestamps,
      },
    ])
    await db.insert(lessons).values([
      {
        id: lessonId,
        moduleId,
        courseId: adultCourse,
        slug: lessonId,
        title: 'Aula',
        sortOrder: 0,
        isPublished: true,
        ...timestamps,
      },
      {
        id: otherLessonId,
        moduleId: otherModuleId,
        courseId: otherCourse,
        slug: otherLessonId,
        title: 'Outra aula',
        sortOrder: 0,
        isPublished: true,
        ...timestamps,
      },
    ])
    const note = { courseId: adultCourse, lessonId, text: 'Retomar daqui', spoken: false }
    const saved = await repo.put(adult, note)
    for (const invalid of [randomUUID(), otherLessonId]) {
      const error = await repo
        .put(adult, { ...note, lessonId: invalid, text: 'Não deve substituir' })
        .then(
          () => null,
          (cause: unknown) => cause,
        )
      expect(error).toBeInstanceOf(LessonNotFoundError)
      expect(await repo.get(adult, adultCourse)).toEqual(saved)
    }
    await db.update(lessons).set({ isPublished: false }).where(eq(lessons.id, lessonId))
    const unpublished = await repo.put(adult, note).then(
      () => null,
      (cause: unknown) => cause,
    )
    expect(unpublished).toBeInstanceOf(LessonNotFoundError)
    expect(await repo.get(adult, adultCourse)).toEqual(saved)
    expect(
      await repo.get({ kind: 'adult_account', accountId: randomUUID() }, adultCourse),
    ).toBeNull()
    expect((await repo.put(adult, { ...note, lessonId: null })).lessonId).toBeNull()
    await repo.remove(adult, adultCourse)
    expect(await repo.get(adult, adultCourse)).toBeNull()
  })

  test('ideia para casa (lote 4): tabela própria, uma por curso, feita com a primeira data, lista dos dois tipos', async () => {
    const db = database.connection.db
    const repo = new DrizzleAdultCourseNextStepRepository(db, clock)
    now = base + 10_000
    const where = await repo.put(adult, {
      courseId: adultCourse,
      lessonId: null,
      text: 'Onde parei',
      spoken: false,
    })
    expect(where).toMatchObject({ kind: 'onde_parei', doneAt: null })
    now = base + 11_000
    const idea = await repo.put(adult, {
      kind: 'ideia',
      courseId: adultCourse,
      lessonId: null,
      text: 'Uma ideia',
      spoken: true,
    })
    expect(idea).toMatchObject({ kind: 'ideia', text: 'Uma ideia', doneAt: null })
    // A ideia não troca o onde parei, e o onde parei não lê a ideia.
    expect(await repo.get(adult, adultCourse)).toEqual(where)
    expect(await repo.get(adult, adultCourse, 'ideia')).toEqual(idea)
    now = base + 12_000
    const done = await repo.setIdeaDone(adult, adultCourse, true)
    expect(done?.doneAt?.toISOString()).toBe(new Date(base + 12_000).toISOString())
    now = base + 13_000
    expect((await repo.setIdeaDone(adult, adultCourse, true))?.doneAt).toEqual(done?.doneAt ?? null)
    expect((await repo.setIdeaDone(adult, adultCourse, false))?.doneAt).toBeNull()
    await repo.setIdeaDone(adult, adultCourse, true)
    // Guardar de novo troca a frase e volta a "por fazer".
    now = base + 14_000
    const again = await repo.put(adult, {
      kind: 'ideia',
      courseId: adultCourse,
      lessonId: null,
      text: 'Outra ideia',
      spoken: false,
    })
    expect(again).toMatchObject({ text: 'Outra ideia', doneAt: null })
    expect(await repo.setIdeaDone(adult, otherCourse, true)).toBeNull()
    expect(
      await repo.setIdeaDone({ kind: 'adult_account', accountId: randomUUID() }, adultCourse, true),
    ).toBeNull()
    expect((await repo.list(adult, 10)).map((row) => `${row.kind}:${row.text}`)).toEqual([
      'ideia:Outra ideia',
      'onde_parei:Onde parei',
    ])
    expect(await repo.list({ kind: 'adult_account', accountId: randomUUID() }, 10)).toEqual([])
    const refusal = await db
      .insert(adultCourseHomeIdeas)
      .values({ accountId: sharedId, courseId: otherCourse, text: '   ', updatedAt: clock() })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(refusal === null).toBe(false)
    await repo.remove(adult, adultCourse, 'ideia')
    expect(await repo.get(adult, adultCourse, 'ideia')).toBeNull()
    expect(await repo.get(adult, adultCourse)).toEqual(where)
    await repo.remove(adult, adultCourse)
    now = base
  })
})
