import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { prepareTestDatabase } from './test-database'

/**
 * SQLs da proteção e dos agregados de entrega, contra Postgres real:
 *
 * 1. O upsert copia a versão SOBRESCRITA para `previous_*` no PRÓPRIO ON
 *    CONFLICT — a semântica "coluna da tabela no SET lê o valor ANTIGO" (≠
 *    `excluded.*`) é exatamente o que o fake não consegue provar.
 * 2. `restorePrevious` troca atual↔anterior num UPDATE atômico (todas as
 *    expressões do SET leem a linha antiga), zera a correção e preserva o
 *    sticky/carimbo/recado.
 * 3. `countByCourseGrouped` (GROUP BY do aviso dos confirms de exclusão).
 * 4. `countPendingByUsers` escopado pela audiência do curso.
 *
 * O fake in-memory reimplementa os quatro em JS — nenhum teste de integração
 * alcança este SQL (mesma régua do `gating-block-sql.test.ts`).
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — versão anterior PULADO.')
}

describe.skipIf(!testDatabaseUrl)('versão anterior da entrega (Postgres real)', () => {
  let conn: DbConnection
  let repo: DrizzleStudioSubmissionRepository

  const aluno = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    // ⚠️ Banco COMPARTILHADO entre os arquivos da pasta: o `create` de quem chega
    // primeiro vence, então TODA coluna usada aqui entra também num `alter table
    // … add column if not exists` (nullable — a tabela pode já ter linhas), e as
    // colunas extras deste create ficam NULLABLE para não quebrar os INSERTs
    // mínimos das outras suítes (regra da pasta).
    await conn.sql.unsafe(`create table if not exists members.studio_submissions (
      user_id uuid not null,
      subject_kind text,
      account_id uuid,
      id uuid,
      block_id uuid,
      lesson_id uuid,
      course_id uuid,
      project jsonb,
      submitted_at timestamptz,
      score integer,
      results jsonb,
      checked_at timestamptz,
      passed_at timestamptz,
      message varchar(1000),
      reviewed_at timestamptz,
      reviewed_by uuid,
      previous_project jsonb,
      previous_submitted_at timestamptz,
      content_fingerprint varchar(70),
      message_spoken boolean not null default false
    )`)
    for (const col of [
      'id uuid',
      // Jornada única (0241): o dono qualificado entra no insert e na chave.
      'subject_kind text',
      'block_id uuid',
      'lesson_id uuid',
      'course_id uuid',
      'project jsonb',
      'submitted_at timestamptz',
      'score integer',
      'results jsonb',
      'checked_at timestamptz',
      'passed_at timestamptz',
      'message varchar(1000)',
      'reviewed_at timestamptz',
      'reviewed_by uuid',
      'previous_project jsonb',
      'previous_submitted_at timestamptz',
      'content_fingerprint varchar(70)',
      // Voz para texto (0107): o insert do Drizzle nomeia a coluna; NOT NULL pede o default.
      'message_spoken boolean not null default false',
    ]) {
      await conn.sql.unsafe(
        `alter table members.studio_submissions add column if not exists ${col}`,
      )
    }
    // A chave única real desde o contrato (J2b-2, 0255): o tipo do sujeito com o usuário e o bloco.
    // Num banco compartilhado montado antes, as chaves antigas saem.
    await conn.sql.unsafe('drop index if exists members.studio_submissions_user_block_uq')
    await conn.sql.unsafe('drop index if exists members.studio_submissions_subject_key_uq')
    await conn.sql.unsafe(
      'create unique index if not exists studio_submissions_user_subject_block_uq on members.studio_submissions (user_id, subject_kind, block_id)',
    )
    await conn.sql.unsafe(
      'create table if not exists members.courses (id uuid primary key, slug text, title text, audience text)',
    )
    for (const col of [
      'slug text',
      'title text',
      "audience text not null default 'kids'",
      "learner text not null default 'child'",
    ]) {
      await conn.sql.unsafe(`alter table members.courses add column if not exists ${col}`)
    }
    // O `answeredSql` junta teacher_threads/messages — no banco COMPARTILHADO do
    // CI outro arquivo (user-data-purge) pode ter criado a teacher_threads SEM as
    // colunas de contexto ("quem chega primeiro vence"); regra do §tests/db:
    // toda coluna usada entra também num `alter ... add column if not exists`.
    await conn.sql.unsafe(
      'create table if not exists members.teacher_threads (id uuid primary key, user_id uuid not null, context_type text, context_ref text)',
    )
    // Jornada única (J2b-2b): a conversa do mesmo sujeito é achada também pelo público.
    for (const col of ['user_id uuid', 'context_type text', 'context_ref text', 'audience text']) {
      await conn.sql.unsafe(`alter table members.teacher_threads add column if not exists ${col}`)
    }
    await conn.sql.unsafe(
      'create table if not exists members.teacher_messages (id uuid primary key, thread_id uuid not null, author_role text, created_at timestamptz)',
    )
    for (const col of ['thread_id uuid', 'author_role text', 'created_at timestamptz']) {
      await conn.sql.unsafe(`alter table members.teacher_messages add column if not exists ${col}`)
    }
    // Lacuna "o envio da aula" (22/11/2026): cada envio grava uma evidência imutável. Regra da
    // pasta: create da forma real + alter de cada coluna usada (outra suíte pode ter criado antes).
    await conn.sql.unsafe(`create table if not exists members.lesson_evidence (
      id uuid primary key, user_id uuid not null, subject_kind text, account_id uuid, lesson_id uuid not null,
      block_id uuid, section_id uuid, kind text not null, revision text not null,
      payload jsonb not null, created_at timestamptz not null
    )`)
    for (const col of [
      'subject_kind text',
      'account_id uuid',
      'block_id uuid',
      'section_id uuid',
      'kind text',
      'revision text',
      'payload jsonb',
      'created_at timestamptz',
    ]) {
      await conn.sql.unsafe(`alter table members.lesson_evidence add column if not exists ${col}`)
    }
    await conn.sql.unsafe(
      'create table if not exists members.account_deletion_fences (account_id uuid primary key, created_at timestamptz not null)',
    )
    repo = new DrizzleStudioSubmissionRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close?.()
  })

  beforeEach(async () => {
    // cascade: outra suíte pode ter criado FK apontando para esta tabela.
    await conn.sql.unsafe('truncate table members.studio_submissions cascade')
  })

  const entrega = (blockId: string, project: unknown, submittedAt: Date, extra = {}) => ({
    id: randomUUID(),
    userId: aluno,
    subjectKind: 'learner_profile' as const,
    accountId: aluno,
    blockId,
    lessonId: randomUUID(),
    courseId: randomUUID(),
    project,
    submittedAt,
    ...extra,
  })

  test('🚨 o upsert copia a versão sobrescrita para previous_* (coluna antiga no SET)', async () => {
    const blockId = randomUUID()
    const t1 = new Date('2026-08-01T10:00:00.000Z')
    const t2 = new Date('2026-08-10T10:00:00.000Z')
    const t3 = new Date('2026-08-15T10:00:00.000Z')

    await repo.upsert(entrega(blockId, { name: 'v1' }, t1))
    // 1º envio: sem versão anterior.
    expect(await repo.getPrevious(aluno, blockId)).toBeNull()

    await repo.upsert(entrega(blockId, { name: 'v2' }, t2))
    const prev = await repo.getPrevious(aluno, blockId)
    expect(prev?.project).toEqual({ name: 'v1' })
    expect(prev?.submittedAt.toISOString()).toBe(t1.toISOString())

    await repo.upsert(entrega(blockId, { name: 'v3' }, t3))
    const prev2 = await repo.getPrevious(aluno, blockId)
    expect(prev2?.project).toEqual({ name: 'v2' })
    expect(prev2?.submittedAt.toISOString()).toBe(t2.toISOString())

    const detail = await repo.getOne(aluno, blockId)
    expect(detail?.project).toEqual({ name: 'v3' })
    expect(detail?.previousSubmittedAt?.toISOString()).toBe(t2.toISOString())
  })

  // O `studio_submissions` guarda só a versão atual e UMA anterior: depois de dois reenvios o
  // original some do "Trazer o que eu enviei". Cada envio, porém, grava uma linha IMUTÁVEL em
  // `lesson_evidence` na mesma transação, e é dali que a equipe vê todas as versões.
  test('três envios: previous_* guarda só o penúltimo, e lesson_evidence guarda os três', async () => {
    const blockId = randomUUID()
    const lessonId = randomUUID()
    await conn.sql`insert into members.lesson_blocks (id, lesson_id, kind, content, content_revision)
      values (${blockId}, ${lessonId}, 'studio', ${JSON.stringify({ kind: 'studio' })}::jsonb, ${'r1'})`
    const t1 = new Date('2026-08-01T10:00:00.000Z')
    const t2 = new Date('2026-08-10T10:00:00.000Z')
    const t3 = new Date('2026-08-15T10:00:00.000Z')

    await repo.upsert(entrega(blockId, { name: 'original' }, t1))
    await repo.upsert(entrega(blockId, { name: 'reenvio 1' }, t2))
    await repo.upsert(entrega(blockId, { name: 'reenvio 2' }, t3))

    expect((await repo.getPrevious(aluno, blockId))?.project).toEqual({ name: 'reenvio 1' })
    const evidence = await conn.sql<{ project: { name: string }; created_at: Date }[]>`
      select payload->'project' as project, created_at from members.lesson_evidence
      where user_id = ${aluno} and block_id = ${blockId} order by created_at`
    expect(evidence.map((row) => row.project.name)).toEqual(['original', 'reenvio 1', 'reenvio 2'])
    expect(evidence.map((row) => new Date(row.created_at).toISOString())).toEqual([
      t1.toISOString(),
      t2.toISOString(),
      t3.toISOString(),
    ])
  })

  test('uma falha depois da evidência desfaz o envio inteiro: nem evidência nem entrega', async () => {
    const blockId = randomUUID()
    const lessonId = randomUUID()
    await conn.sql`insert into members.lesson_blocks (id, lesson_id, kind, content, content_revision)
      values (${blockId}, ${lessonId}, 'studio', ${JSON.stringify({ kind: 'studio' })}::jsonb, ${'r1'})`
    // O recado acima do varchar(1000) faz o INSERT da entrega falhar DEPOIS do da evidência.
    let failed = false
    try {
      await repo.upsert(
        entrega(blockId, { name: 'não pode ficar' }, new Date('2026-08-01T10:00:00.000Z'), {
          message: 'x'.repeat(1001),
        }),
      )
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
    expect(await repo.getOne(aluno, blockId)).toBeNull()
    const evidence = await conn.sql`
      select id from members.lesson_evidence where user_id = ${aluno} and block_id = ${blockId}`
    expect(evidence).toHaveLength(0)
  })

  test('restaurar troca atual↔anterior num UPDATE só e preserva carimbo e recado', async () => {
    const blockId = randomUUID()
    const t1 = new Date('2026-08-01T10:00:00.000Z')
    const t2 = new Date('2026-08-10T10:00:00.000Z')

    await repo.upsert(entrega(blockId, { name: 'boa' }, t1, { message: 'terminei!' }))
    await repo.upsert(
      entrega(blockId, { name: 'template por engano' }, t2, { message: 'terminei!' }),
    )
    const staff = randomUUID()
    await repo.markReviewed({ userId: aluno, blockId, reviewed: true, staffId: staff, now: t2 })

    expect(await repo.restorePrevious({ userId: aluno, blockId })).toBe(true)
    const detail = await repo.getOne(aluno, blockId)
    expect(detail?.project).toEqual({ name: 'boa' })
    expect(detail?.submittedAt.toISOString()).toBe(t1.toISOString())
    expect(detail?.message).toBe('terminei!')
    expect(detail?.reviewedAt?.toISOString()).toBe(t2.toISOString()) // carimbo fica

    // Reversível: a versão descartada virou a anterior, e restaurar de novo volta.
    expect((await repo.getPrevious(aluno, blockId))?.project).toEqual({
      name: 'template por engano',
    })
    expect(await repo.restorePrevious({ userId: aluno, blockId })).toBe(true)
    expect((await repo.getOne(aluno, blockId))?.project).toEqual({ name: 'template por engano' })
  })

  test('voz para texto: `message_spoken` grava, volta nas leituras, o reenvio sobrescreve e restaurar preserva', async () => {
    const blockId = randomUUID()
    const t1 = new Date('2026-08-01T10:00:00.000Z')
    const t2 = new Date('2026-08-10T10:00:00.000Z')
    const t3 = new Date('2026-08-15T10:00:00.000Z')

    await repo.upsert(
      entrega(blockId, { name: 'v1' }, t1, { message: 'falei', messageSpoken: true }),
    )
    expect(await repo.getOne(aluno, blockId)).toMatchObject({
      message: 'falei',
      messageSpoken: true,
    })
    expect((await repo.listByBlock(blockId))[0]).toMatchObject({ messageSpoken: true })

    // Reenvio do app antigo (sem o campo): a marca cai junto com o recado novo.
    await repo.upsert(entrega(blockId, { name: 'v2' }, t2, { message: 'digitei' }))
    expect(await repo.getOne(aluno, blockId)).toMatchObject({
      message: 'digitei',
      messageSpoken: false,
    })

    // Restaurar troca só o projeto: recado e marca ficam (mesma régua do `message`).
    await repo.upsert(
      entrega(blockId, { name: 'v3' }, t3, { message: 'falei de novo', messageSpoken: true }),
    )
    expect(await repo.restorePrevious({ userId: aluno, blockId })).toBe(true)
    expect(await repo.getOne(aluno, blockId)).toMatchObject({
      project: { name: 'v2' },
      message: 'falei de novo',
      messageSpoken: true,
    })
  })

  test('restaurar sem versão anterior devolve false (linha nova ou inexistente)', async () => {
    const blockId = randomUUID()
    await repo.upsert(entrega(blockId, { name: 'única' }, new Date('2026-08-01T10:00:00.000Z')))
    expect(await repo.restorePrevious({ userId: aluno, blockId })).toBe(false)
    expect(await repo.restorePrevious({ userId: aluno, blockId: randomUUID() })).toBe(false)
  })

  test('countByCourseGrouped agrega por bloco/aula e ignora outros cursos', async () => {
    const courseId = randomUUID()
    const lesson1 = randomUUID()
    const lesson2 = randomUUID()
    const block1 = randomUUID()
    const block2 = randomUUID()
    const outroAluno = randomUUID()
    const t = new Date('2026-08-01T10:00:00.000Z')

    const linha = (userId: string, blockId: string, lessonId: string, cid = courseId) => ({
      id: randomUUID(),
      userId,
      subjectKind: 'learner_profile' as const,
      accountId: userId,
      blockId,
      lessonId,
      courseId: cid,
      project: {},
      submittedAt: t,
    })
    await repo.upsert(linha(aluno, block1, lesson1))
    await repo.upsert(linha(outroAluno, block1, lesson1))
    await repo.upsert(linha(aluno, block2, lesson2))
    await repo.upsert(linha(aluno, randomUUID(), randomUUID(), randomUUID())) // outro curso

    const rows = await repo.countByCourseGrouped(courseId)
    const byBlock = new Map(rows.map((r) => [r.blockId, r]))
    expect(rows.length).toBe(2)
    expect(byBlock.get(block1)).toEqual({ blockId: block1, lessonId: lesson1, count: 2 })
    expect(byBlock.get(block2)).toEqual({ blockId: block2, lessonId: lesson2, count: 1 })
    expect(await repo.countByCourseGrouped(randomUUID())).toEqual([])
  })

  test('countPendingByUsers filtra pela audiência do curso no próprio SQL', async () => {
    const kidsCourseId = randomUUID()
    const adultCourseId = randomUUID()
    await conn.sql`insert into members.courses (id, slug, title, audience)
      values
        (${kidsCourseId}, ${`kids-${kidsCourseId}`}, 'Kids', 'kids'),
        (${adultCourseId}, ${`adult-${adultCourseId}`}, 'Adulto', 'adult')`
    try {
      await repo.upsert(
        entrega(randomUUID(), {}, new Date('2026-08-01T10:00:00.000Z'), {
          courseId: kidsCourseId,
        }),
      )
      await repo.upsert(
        entrega(randomUUID(), {}, new Date('2026-08-01T10:01:00.000Z'), {
          courseId: adultCourseId,
        }),
      )

      expect(await repo.countPendingByUsers([aluno], 'kids')).toEqual(new Map([[aluno, 1]]))
      expect(await repo.countPendingByUsers([aluno], 'adult')).toEqual(new Map([[aluno, 1]]))
    } finally {
      await conn.sql`delete from members.studio_submissions where course_id in (${kidsCourseId}, ${adultCourseId})`
      await conn.sql`delete from members.courses where id in (${kidsCourseId}, ${adultCourseId})`
    }
  })
})
