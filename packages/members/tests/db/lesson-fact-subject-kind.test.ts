import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { and, eq } from 'drizzle-orm'
import { HistoryClassificationConflictError } from '../../src/domain/conversations/conversation-history-classification'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import {
  grantPastCompletions,
  resolveGrants,
} from '../../src/infrastructure/persistence/drizzle/course-tool-grants'
import { relabelLessonFactsSubjectKind } from '../../src/infrastructure/persistence/drizzle/lesson-fact-subject-kind-store'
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
 * - O contrato (J2b-2, 0255): adulto e perfil com o MESMO UUID na mesma aula e no mesmo bloco,
 *   cada um com os próprios fatos.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Fatos de aula por sujeito (Jornada única)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const now = new Date('2026-12-04T12:00:00.000Z')
  const later = new Date('2026-12-04T13:00:00.000Z')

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

  test('Bônus por conta e curso, inclusive retroativo, repetido, desligado e reconfigurado', async () => {
    const { courseId, lessonId, blockId } = await lesson('adult')
    const db = database.connection.db
    const owner = { subjectKind: 'adult_account' as const, userId: randomUUID() }
    const other = randomUUID()
    const grants = (who: string) => db.transaction((tx) => resolveGrants(tx, who, courseId, now))
    const config = { title: 'Bônus', enabled: ['jogo'], release: { jogo: lessonId } }
    const configure = async (choice: string | null) =>
      db
        .update(courses)
        .set({ courseTools: { ...config, release: { jogo: choice } } })
        .where(eq(courses.id, courseId))
    await recordLessonCompletion(db, { ...owner, userId: other }, lessonId, courseId, now)
    const absent = randomUUID()
    await recordLessonCompletion(db, { ...owner, userId: absent }, lessonId, courseId, now)
    await configure(lessonId)
    await grantPastCompletions(db, courseId, null, config, now)
    await grantPastCompletions(db, courseId, null, config, now)
    expect(await grants(owner.userId)).toEqual([])
    expect(await grants(other)).toEqual(['jogo'])
    for (const first of [true, false])
      expect(
        await db.transaction((tx) => recordLessonCompletion(tx, owner, lessonId, courseId, now)),
      ).toBe(first)
    await db.update(courses).set({ courseTools: null }).where(eq(courses.id, courseId))
    expect(await grants(other)).toEqual([])
    const [original] = await db.select().from(lessons).where(eq(lessons.id, lessonId))
    const next = randomUUID()
    await db.insert(lessons).values({ ...original!, id: next, slug: 'nova-' + next, sortOrder: 2 })
    await configure(next)
    expect(await grants(absent)).toEqual(['jogo'])
    expect(await grants(owner.userId)).toEqual(['jogo'])
    expect(await grants(other)).toEqual(['jogo'])
    expect(await grants(randomUUID())).toEqual([])
    await db.delete(lessonBlocks).where(eq(lessonBlocks.id, blockId))
    const [source] = await db.select().from(courses).where(eq(courses.id, courseId))
    const copy = await new DrizzleContentAdminRepository(db).cloneCourseTree(courseId, {
      expectedSourceAudience: 'adult',
      expectedSourceVersion: source!.version,
      slug: 'copia-' + next,
      title: 'Cópia',
      audience: 'kids',
      learner: 'child',
      modality: 'recorded',
    })
    const cloned = await db.select().from(lessons).where(eq(lessons.courseId, copy!.id))
    expect(cloned.some((l) => l.id === copy!.courseTools?.release.jogo && l.id !== next)).toBe(true)
    await db.update(lessons).set({ isPublished: false }).where(eq(lessons.id, next))
    expect(await grants(randomUUID())).toEqual(['jogo'])
    await db
      .update(lessons)
      .set({ isPublished: true, archivedAt: later })
      .where(eq(lessons.id, next))
    expect(await grants(randomUUID())).toEqual(['jogo'])
    await configure(null)
    expect(await grants(randomUUID())).toEqual(['jogo'])
  })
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
    // O contrato (J2b-2) tornou o tipo obrigatório. O banco de antes da 0243 é simulado numa
    // transação que é desfeita no fim, com o nulo reaberto só nela.
    const rollback = new Error('desfaz a simulação')
    const outcome = await sql
      .begin(async (tx) => {
        await tx`alter table members.lesson_progress alter column subject_kind drop not null`
        await tx`alter table members.learning_attempts alter column subject_kind drop not null`
        await tx`insert into members.learning_lesson_subjects
          (subject_id, lesson_id, subject_kind, creator_account_snapshot_id, created_at)
          values (${bound}, ${kids.lessonId}, 'adult_account', ${bound}, now())`
        for (const [user, target] of [
          [bound, kids],
          [free, kids],
          [adultOne, adultCourse],
        ] as const)
          await tx`insert into members.lesson_progress
            (id, user_id, lesson_id, course_id, position_seconds, updated_at)
            values (${randomUUID()}, ${user}, ${target.lessonId}, ${target.courseId}, 10, now())`
        // Fato órfão: aula que não existe mais (learning_attempts não tem FK para a aula).
        await tx`insert into members.learning_attempts
          (id, user_id, account_id, lesson_id, block_id, revision, answers, hints_used, result, created_at)
          values (${randomUUID()}, ${orphanOwner}, ${orphanAccount}, ${randomUUID()}, ${randomUUID()},
            'r', '{}'::jsonb, 0, '{}'::jsonb, now())`
        // Simula o banco antes da 0243: os fatos ainda sem tipo (o gatilho só age no INSERT).
        await tx`update members.lesson_progress set subject_kind = null
          where user_id = any(${[bound, free, adultOne]}::uuid[])`
        await tx`update members.learning_attempts set subject_kind = null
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
        for (const statement of statements) await tx.unsafe(statement)

        const progress = await tx<{ user_id: string; subject_kind: string }[]>`
          select user_id, subject_kind from members.lesson_progress
          where user_id = any(${[bound, free, adultOne]}::uuid[])`
        const kindOf = (user: string) => progress.find((row) => row.user_id === user)?.subject_kind
        expect(kindOf(bound)).toBe('adult_account')
        expect(kindOf(free)).toBe('learner_profile')
        expect(kindOf(adultOne)).toBe('adult_account')
        const [orphan] = await tx<{ subject_kind: string }[]>`
          select subject_kind from members.learning_attempts where user_id = ${orphanOwner}`
        expect(orphan?.subject_kind).toBe('learner_profile')
        const [receipt] = await tx<{ by_binding: string; by_course: string }[]>`
          select by_binding, by_course from members.subject_kind_backfill_receipts
          where table_name = 'lesson_progress'`
        expect(Number(receipt?.by_binding)).toBeGreaterThanOrEqual(1)
        expect(Number(receipt?.by_course)).toBeGreaterThanOrEqual(2)
        throw rollback
      })
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(outcome).toBe(rollback)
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

  test('J2b-2: adulto e perfil com o mesmo UUID na mesma aula e bloco, cada um com os seus fatos', async () => {
    const { courseId, lessonId, blockId } = await lesson()
    const uuid = randomUUID()
    const adult = { userId: uuid, subjectKind: 'adult_account' as const }
    const profile = { userId: uuid, subjectKind: 'learner_profile' as const }
    const db = database.connection.db
    const { sql } = database.connection
    const attachmentId = randomUUID()

    // Conclusão e posição do vídeo.
    expect(await recordLessonCompletion(db, profile, lessonId, courseId, now)).toBe(true)
    expect(await recordLessonCompletion(db, adult, lessonId, courseId, later)).toBe(true)
    await saveLessonVideoPosition(db, profile, lessonId, courseId, 30, now)
    await saveLessonVideoPosition(db, adult, lessonId, courseId, 90, now)
    expect(await readLessonCompletion(db, profile, lessonId)).toEqual(now)
    expect(await readLessonCompletion(db, adult, lessonId)).toEqual(later)
    expect(await readLessonVideoPosition(db, profile, lessonId)).toBe(30)
    expect(await readLessonVideoPosition(db, adult, lessonId)).toBe(90)

    // Entrega do mesmo bloco, navegação, bloco, parte e download: uma linha por tipo.
    for (const [kind, name] of [
      ['learner_profile', 'perfil'],
      ['adult_account', 'adulto'],
    ] as const) {
      await db.insert(studioSubmissions).values({
        id: randomUUID(),
        userId: uuid,
        subjectKind: kind,
        accountId: uuid,
        blockId,
        lessonId,
        courseId,
        project: { name },
        submittedAt: now,
      })
      await sql`insert into members.lesson_navigation
        (user_id, subject_kind, account_id, lesson_id, section_id, updated_at)
        values (${uuid}, ${kind}, ${uuid}, ${lessonId}, ${randomUUID()}, now())`
      await sql`insert into members.lesson_block_progress
        (user_id, subject_kind, account_id, block_id, lesson_id, revision, answers, hints_used,
          attempts_count, updated_at)
        values (${uuid}, ${kind}, ${uuid}, ${blockId}, ${lessonId}, 'r1', '{}'::jsonb, 0, 1, now())`
      await sql`insert into members.lesson_material_downloads
        (lesson_id, attachment_id, user_id, subject_kind, course_id, first_at, last_at, downloads)
        values (${lessonId}, ${attachmentId}, ${uuid}, ${kind}, ${courseId}, now(), now(), 1)`
    }
    const projects = await db
      .select({ kind: studioSubmissions.subjectKind, project: studioSubmissions.project })
      .from(studioSubmissions)
      .where(and(eq(studioSubmissions.userId, uuid), eq(studioSubmissions.blockId, blockId)))
    expect(
      Object.fromEntries(projects.map((row) => [row.kind, (row.project as { name: string }).name])),
    ).toEqual({ learner_profile: 'perfil', adult_account: 'adulto' })
    // Classificar o histórico de um tipo onde o outro também tem fatos juntaria os dois: recusa.
    const relabel = await db
      .transaction((tx) => relabelLessonFactsSubjectKind(tx, uuid, [lessonId], 'adult_account'))
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(relabel).toBeInstanceOf(HistoryClassificationConflictError)
    expect(await readLessonVideoPosition(db, profile, lessonId)).toBe(30)

    // Com fatos gravados, o curso não muda de público (a trava do cadastro lê isto).
    const content = new DrizzleContentAdminRepository(db)
    expect(await content.courseHasLearnerFacts(courseId)).toBe(true)
    expect(await content.courseHasLearnerFacts((await lesson()).courseId)).toBe(false)
    for (const table of [
      'lesson_navigation',
      'lesson_block_progress',
      'lesson_material_downloads',
      'lesson_completions',
      'lesson_progress',
    ]) {
      const kinds = await sql<{ subject_kind: string }[]>`
        select subject_kind from ${sql('members')}.${sql(table)}
        where user_id = ${uuid} order by subject_kind`
      expect(kinds.map((row) => row.subject_kind)).toEqual(['adult_account', 'learner_profile'])
    }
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
