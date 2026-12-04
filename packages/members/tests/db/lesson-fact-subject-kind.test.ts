import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { and, eq } from 'drizzle-orm'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import {
  readLessonCompletion,
  readLessonVideoPosition,
  recordLessonCompletion,
  saveLessonVideoPosition,
} from '../../src/infrastructure/persistence/drizzle/lesson-state-store'
import {
  courses,
  lessonBlocks,
  lessonCompletions,
  lessonProgress,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { writeSectionProgress } from '../../src/infrastructure/persistence/drizzle/section-progress-store'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Jornada única (J2, expansão) no PostgreSQL real, com as migrations oficiais 0241-0244.
 * - Os gravadores gravam o tipo do sujeito e os leitores leem por ele.
 * - A versão anterior, que ainda grava durante o deploy sem o tipo, recebe o tipo do gatilho da
 *   0243 pela mesma regra do preenchimento.
 * - O preenchimento histórico (0243) classifica fatos antigos pelo vínculo da aula, pelo público
 *   do curso e, no fato órfão, pela conta registrada; e deixa recibo.
 * A prova de adulto e perfil com o MESMO UUID na mesma aula é do contrato (J2b-2), que tira as
 * chaves antigas; com as duas valendo (J2b-1), o outro tipo vira conflito sem misturar.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Fatos de aula por sujeito (Jornada única)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const now = new Date('2026-12-04T12:00:00.000Z')

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  async function lesson(audience: 'kids' | 'adult' = 'kids') {
    const courseId = randomUUID()
    const moduleId = randomUUID()
    const lessonId = randomUUID()
    const blockId = randomUUID()
    const db = database.connection.db
    await db.insert(courses).values({
      id: courseId,
      slug: `fatos-por-sujeito-${courseId}`,
      title: 'Curso da Jornada',
      audience,
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Módulo', createdAt: now, updatedAt: now })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: `aula-${lessonId}`,
      title: 'Aula',
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'studio',
      content: { kind: 'studio', level: 'iniciante' } as never,
      contentRevision: 'rev-1',
    })
    return { courseId, lessonId, blockId }
  }

  test('o gravador grava o tipo do sujeito e o leitor do outro tipo não vê o fato', async () => {
    const { courseId, lessonId, blockId } = await lesson()
    const uuid = randomUUID()
    const adult = { userId: uuid, subjectKind: 'adult_account' as const }
    const profile = { userId: uuid, subjectKind: 'learner_profile' as const }
    const db = database.connection.db

    expect(await recordLessonCompletion(db, profile, lessonId, courseId, now)).toBe(true)
    expect(await recordLessonCompletion(db, profile, lessonId, courseId, now)).toBe(false)
    expect(await readLessonCompletion(db, profile, lessonId)).toEqual(now)
    expect(await readLessonCompletion(db, adult, lessonId)).toBeNull()

    await saveLessonVideoPosition(db, profile, lessonId, courseId, 30, now)
    await saveLessonVideoPosition(db, profile, lessonId, courseId, 45, now)
    expect(await readLessonVideoPosition(db, profile, lessonId)).toBe(45)
    expect(await readLessonVideoPosition(db, adult, lessonId)).toBeNull()

    await db.insert(studioSubmissions).values({
      id: randomUUID(),
      userId: uuid,
      subjectKind: 'learner_profile',
      accountId: randomUUID(),
      blockId,
      lessonId,
      courseId,
      project: { name: 'perfil' },
      submittedAt: now,
    })
    const kinds = await db
      .select({ kind: lessonCompletions.subjectKind })
      .from(lessonCompletions)
      .where(eq(lessonCompletions.userId, uuid))
    expect(kinds.map((row) => row.kind)).toEqual(['learner_profile'])
    const submissions = await db
      .select({ kind: studioSubmissions.subjectKind })
      .from(studioSubmissions)
      .where(and(eq(studioSubmissions.userId, uuid), eq(studioSubmissions.blockId, blockId)))
    expect(submissions.map((row) => row.kind)).toEqual(['learner_profile'])
  })

  test('gravação da versão anterior, sem o tipo, recebe o tipo pela regra do preenchimento', async () => {
    const kids = await lesson('kids')
    const adultCourse = await lesson('adult')
    const child = randomUUID()
    const bound = randomUUID()
    const grown = randomUUID()
    const orphanOwner = randomUUID()
    const { sql } = database.connection
    await sql`insert into members.learning_lesson_subjects
      (subject_id, lesson_id, subject_kind, creator_account_snapshot_id, created_at)
      values (${bound}, ${kids.lessonId}, 'adult_account', ${bound}, now())`
    for (const [user, target] of [
      [child, kids],
      [bound, kids],
      [grown, adultCourse],
    ] as const)
      await sql`insert into members.lesson_progress
        (id, user_id, lesson_id, course_id, position_seconds, updated_at)
        values (${randomUUID()}, ${user}, ${target.lessonId}, ${target.courseId}, 10, now())`
    // Fato sem aula (learning_attempts não tem FK para a aula): a conta registrada decide.
    await sql`insert into members.learning_attempts
      (id, user_id, account_id, lesson_id, block_id, revision, answers, hints_used, result, created_at)
      values (${randomUUID()}, ${orphanOwner}, ${randomUUID()}, ${randomUUID()}, ${randomUUID()},
        'r', '{}'::jsonb, 0, '{}'::jsonb, now())`
    const progress = await sql<{ user_id: string; subject_kind: string }[]>`
      select user_id, subject_kind from members.lesson_progress
      where user_id = any(${[child, bound, grown]}::uuid[])`
    const kindOf = (user: string) => progress.find((row) => row.user_id === user)?.subject_kind
    expect(kindOf(child)).toBe('learner_profile')
    expect(kindOf(bound)).toBe('adult_account')
    expect(kindOf(grown)).toBe('adult_account')
    const [orphan] = await sql<{ subject_kind: string }[]>`
      select subject_kind from members.learning_attempts where user_id = ${orphanOwner}`
    expect(orphan?.subject_kind).toBe('learner_profile')
  })

  test('a parte concluída por um não aparece para o outro', async () => {
    const { lessonId } = await lesson()
    const uuid = randomUUID()
    const sectionId = randomUUID()
    const revision = randomUUID()
    await database.connection.sql`
      insert into members.lesson_structures (lesson_id, revision, sections)
      values (${lessonId}, ${revision}, ${JSON.stringify([{ id: sectionId, title: 'Parte', blockIds: [] }])}::jsonb)`
    await database.connection.db.transaction((tx) =>
      writeSectionProgress(tx, { userId: uuid, accountId: uuid, subjectKind: 'learner_profile' }, {
        lessonId,
        structureRevision: revision,
        records: [
          { sectionId, revision: 'r1', projectPassed: false, completedAt: now.toISOString() },
        ],
        blockRevisions: [],
      } as never),
    )
    const rows = await database.connection.sql<{ subject_kind: string }[]>`
      select subject_kind from members.lesson_section_progress
      where user_id = ${uuid} and lesson_id = ${lessonId}`
    expect(rows.map((row) => row.subject_kind)).toEqual(['learner_profile'])
  })

  test('o preenchimento classifica pelo vínculo, pelo curso e, no órfão, pela conta', async () => {
    const kids = await lesson('kids')
    const adultCourse = await lesson('adult')
    const bound = randomUUID()
    const free = randomUUID()
    const adultOne = randomUUID()
    const orphanOwner = randomUUID()
    const orphanAccount = randomUUID()
    const { sql } = database.connection
    try {
      await sql`insert into members.learning_lesson_subjects
        (subject_id, lesson_id, subject_kind, creator_account_snapshot_id, created_at)
        values (${bound}, ${kids.lessonId}, 'adult_account', ${bound}, now())`
      for (const [user, target] of [
        [bound, kids],
        [free, kids],
        [adultOne, adultCourse],
      ] as const)
        await sql`insert into members.lesson_progress
          (id, user_id, lesson_id, course_id, position_seconds, updated_at)
          values (${randomUUID()}, ${user}, ${target.lessonId}, ${target.courseId}, 10, now())`
      // Fato órfão: aula que não existe mais (learning_attempts não tem FK para a aula).
      await sql`insert into members.learning_attempts
        (id, user_id, account_id, lesson_id, block_id, revision, answers, hints_used, result, created_at)
        values (${randomUUID()}, ${orphanOwner}, ${orphanAccount}, ${randomUUID()}, ${randomUUID()},
          'r', '{}'::jsonb, 0, '{}'::jsonb, now())`
      // Simula o banco antes da 0243: os fatos ainda sem tipo (o gatilho só age no INSERT).
      await sql`update members.lesson_progress set subject_kind = null
        where user_id = any(${[bound, free, adultOne]}::uuid[])`
      await sql`update members.learning_attempts set subject_kind = null
        where user_id = ${orphanOwner}`
      const migration = readFileSync(
        path.join(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations/0243_lesson_fact_subject_kind_backfill.sql',
        ),
        'utf8',
      )
      const statements = migration
        .split('--> statement-breakpoint')
        .map((statement) => statement.trim())
        .filter((statement) => /^(--[^\n]*\n)*\s*WITH/i.test(statement))
      for (const statement of statements) await sql.unsafe(statement)

      const progress = await sql<{ user_id: string; subject_kind: string }[]>`
        select user_id, subject_kind from members.lesson_progress
        where user_id = any(${[bound, free, adultOne]}::uuid[])`
      const kindOf = (user: string) => progress.find((row) => row.user_id === user)?.subject_kind
      expect(kindOf(bound)).toBe('adult_account')
      expect(kindOf(free)).toBe('learner_profile')
      expect(kindOf(adultOne)).toBe('adult_account')
      const [orphan] = await sql<{ subject_kind: string }[]>`
        select subject_kind from members.learning_attempts where user_id = ${orphanOwner}`
      expect(orphan?.subject_kind).toBe('learner_profile')
      const [receipt] = await sql<{ by_binding: string; by_course: string }[]>`
        select by_binding, by_course from members.subject_kind_backfill_receipts
        where table_name = 'lesson_progress'`
      expect(Number(receipt?.by_binding)).toBeGreaterThanOrEqual(1)
      expect(Number(receipt?.by_course)).toBeGreaterThanOrEqual(2)
    } finally {
      await sql.unsafe('delete from members.lesson_progress where subject_kind is null')
      await sql.unsafe('delete from members.learning_attempts where subject_kind is null')
    }
  })

  test('o banco recusa um tipo de sujeito inventado', async () => {
    const { courseId, lessonId } = await lesson()
    const error = await database.connection.sql`
      insert into members.lesson_progress (id, user_id, subject_kind, lesson_id, course_id, position_seconds, updated_at)
      values (${randomUUID()}, ${randomUUID()}, 'escola', ${lessonId}, ${courseId}, 1, now())`.then(
      () => null,
      (reason: unknown) => reason,
    )
    expect(error).not.toBeNull()
    expect(
      await database.connection.db
        .select()
        .from(lessonProgress)
        .where(eq(lessonProgress.lessonId, lessonId)),
    ).toHaveLength(0)
  })

  test('J2b-1: com as duas chaves, o outro tipo no mesmo UUID e aula é conflito, sem misturar', async () => {
    const { courseId, lessonId } = await lesson()
    const uuid = randomUUID()
    const adult = { userId: uuid, subjectKind: 'adult_account' as const }
    const profile = { userId: uuid, subjectKind: 'learner_profile' as const }
    const db = database.connection.db
    // O erro é capturado pelo `then` (o `expect(...).rejects` do Bun trava com a transação).
    const caught = (operation: Promise<unknown>) =>
      operation.then(
        () => null,
        (reason: unknown) => reason,
      )

    await saveLessonVideoPosition(db, profile, lessonId, courseId, 30, now)
    // A conclusão sem alvo devolve "já existe" em vez de erro, nas duas chaves.
    expect(await recordLessonCompletion(db, profile, lessonId, courseId, now)).toBe(true)
    expect(await recordLessonCompletion(db, adult, lessonId, courseId, now)).toBe(false)
    // O upsert do outro tipo esbarra na chave antiga duas vezes e vira conflito (409).
    expect(
      await caught(saveLessonVideoPosition(db, adult, lessonId, courseId, 90, now)),
    ).toBeInstanceOf(LearningConflictError)
    expect(await readLessonVideoPosition(db, profile, lessonId)).toBe(30)
    // Dentro de uma transação, o conflito não aborta a transação de quem chama.
    await db.transaction(async (tx) => {
      expect(
        await caught(saveLessonVideoPosition(tx, adult, lessonId, courseId, 90, now)),
      ).toBeInstanceOf(LearningConflictError)
      await saveLessonVideoPosition(tx, profile, lessonId, courseId, 60, now)
    })
    expect(await readLessonVideoPosition(db, profile, lessonId)).toBe(60)
  })

  test('J2b-1: duas primeiras gravações simultâneas do mesmo fato não dão erro', async () => {
    const { courseId, lessonId } = await lesson()
    const profile = { userId: randomUUID(), subjectKind: 'learner_profile' as const }
    const db = database.connection.db
    await Promise.all(
      [10, 20, 30, 40].map((seconds) =>
        saveLessonVideoPosition(db, profile, lessonId, courseId, seconds, now),
      ),
    )
    const position = await readLessonVideoPosition(db, profile, lessonId)
    expect(position !== null && [10, 20, 30, 40].includes(position)).toBe(true)
  })
})
