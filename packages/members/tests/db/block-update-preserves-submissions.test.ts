import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { prepareContentReadinessTables } from './content-readiness-fixture'
import { prepareTestDatabase } from './test-database'

/**
 * Editar um bloco NUNCA pode apagar `studio_submissions`: a entrega é o trabalho
 * do aluno — o "save na nuvem" que restaura o editor num navegador novo, a fonte
 * do carryover da cadeia e o registro da fila do professor. A regra antiga
 * ("qualquer mudança de conteúdo apaga as entregas do bloco") destruiu entregas
 * reais em produção (08/2026): o snapshot do `initialProject` re-serializado pelo
 * admin quase nunca é byte-igual ao salvo, então TODO salvar de bloco Estúdio
 * descartava os projetos enviados de todos os alunos daquele bloco.
 *
 * Editar initialProject/allowBlocks/vitrine não toca a entrega nem os campos de
 * correção históricos. Exemplos por parte são editados pelo rascunho da aula;
 * o writer legado recusa o antigo gabarito global sem alterar a entrega. Quiz
 * segue apagando as TENTATIVAS quando as questões/nota mudam.
 *
 * O fake in-memory reimplementa o updateBlock em JS (fingerprints espelhados),
 * então nenhum teste de integração alcança este SQL — mesma régua do
 * `gating-block-sql.test.ts`.
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn(
    '[tests/db] Postgres indisponível (porta 5433?) — teste de preservação de entregas PULADO.',
  )
}

describe.skipIf(!testDatabaseUrl)('updateBlock preserva as entregas (Postgres real)', () => {
  let conn: DbConnection
  let repo: DrizzleContentAdminRepository

  const lessonId = randomUUID()
  const aluno = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await prepareContentReadinessTables(conn)
    await conn.sql`create schema if not exists members`
    // ⚠️ Banco COMPARTILHADO entre os arquivos da pasta: o `create` de quem chega
    // primeiro vence, então TODA coluna usada aqui entra também num `alter table
    // … add column if not exists` (nullable — as tabelas podem já ter linhas de
    // outra suíte). E colunas extras deste create ficam NULLABLE para não quebrar
    // os INSERTs mínimos das outras suítes (regra da pasta).
    // ⚠️ `content_revision` NOT NULL + default, IGUAL ao DDL do pinta-chain-sql:
    // o `createBlock` real não manda a coluna (confia no default do banco), e um
    // create daqui SEM default deixaria o alter de lá como no-op — os testes de
    // criação concorrente do pinta quebravam conforme a ORDEM dos arquivos.
    await conn.sql.unsafe(`create table if not exists members.lesson_blocks (
      id uuid primary key,
      lesson_id uuid not null,
      kind text not null,
      sort_order integer not null default 0,
      content jsonb not null,
      content_revision varchar(32) not null default 'x'
    )`)
    await conn.sql.unsafe(
      "alter table members.lesson_blocks add column if not exists content_revision varchar(32) not null default 'x'",
    )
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
      'content_fingerprint varchar(70)',
      // Voz para texto (0107): o insert do Drizzle nomeia a coluna; NOT NULL pede o default.
      'message_spoken boolean not null default false',
    ]) {
      await conn.sql.unsafe(
        `alter table members.studio_submissions add column if not exists ${col}`,
      )
    }
    await conn.sql.unsafe(`create table if not exists members.quiz_attempts (
      user_id uuid not null,
      block_id uuid,
      subject_kind text
    )`)
    await conn.sql.unsafe(
      'alter table members.quiz_attempts add column if not exists block_id uuid, add column if not exists subject_kind text',
    )
    repo = new DrizzleContentAdminRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close?.()
  })

  beforeEach(async () => {
    // cascade: outra suíte pode ter criado FK apontando para estas tabelas.
    await conn.sql.unsafe(
      'truncate table members.lesson_blocks, members.studio_submissions, members.quiz_attempts cascade',
    )
  })

  const blocoEstudio = () => ({
    kind: 'studio',
    level: 'iniciante',
    initialProject: {
      formatVersion: 2,
      name: 'x',
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    },
  })

  const insereBloco = async (content: unknown, kind = 'studio') => {
    const id = randomUUID()
    await conn.sql.unsafe(
      'insert into members.lesson_blocks (id, lesson_id, kind, content, content_revision) values ($1, $2, $3, $4, $5)',
      [id, lessonId, kind, JSON.stringify(content), 'rev0'],
    )
    return id
  }

  const insereEntrega = async (blockId: string) => {
    await conn.sql.unsafe(
      `insert into members.studio_submissions
        (id, user_id, block_id, lesson_id, course_id, project, submitted_at, score, results, checked_at, passed_at, message, subject_kind)
       values ($1, $2, $3, $4, $5, $6, now(), 100, $7, now(), now(), $8, 'learner_profile')`,
      [
        randomUUID(),
        aluno,
        blockId,
        lessonId,
        randomUUID(),
        JSON.stringify({ name: 'meu jogo', files: {} }),
        JSON.stringify([{ checkId: 'loop', passed: true }]),
        'terminei!',
      ],
    )
  }

  const leEntrega = async (blockId: string) => {
    const rows = await conn.sql.unsafe(
      `select project, message, score, results, checked_at, passed_at
         from members.studio_submissions where block_id = $1 and user_id = $2`,
      [blockId, aluno],
    )
    return rows[0] ?? null
  }

  test('🚨 salvar o bloco com OUTRO initialProject/curadoria não toca a entrega', async () => {
    const blockId = await insereBloco(blocoEstudio())
    await insereEntrega(blockId)

    // O caso real do incidente: a professora retoca o projeto inicial, liga a
    // vitrine, muda a lista de blocos.
    const updated = await repo.updateBlock(blockId, 'studio', {
      ...blocoEstudio(),
      initialProject: {
        formatVersion: 2,
        name: 'retocado',
        files: { 'index.html': '<h1>novo</h1>' },
      },
      allowBlocks: ['sz_js_var_create'],
      showcase: { enabled: true, title: 'Meu jogo' },
    } as never)
    expect(updated).not.toBeNull()

    const entrega = await leEntrega(blockId)
    expect(entrega).not.toBeNull()
    expect(entrega?.project).toMatchObject({ name: 'meu jogo' })
    expect(entrega?.message).toBe('terminei!')
    expect(entrega?.score).toBe(100)
    expect(entrega?.passed_at).not.toBeNull()
  })

  test('recusar o gabarito global no writer legado não toca o bloco nem a entrega', async () => {
    const original = blocoEstudio()
    const blockId = await insereBloco(original)
    await insereEntrega(blockId)
    const before = await leEntrega(blockId)
    expect(before).not.toBeNull()

    let failure: unknown
    try {
      await repo.updateBlock(blockId, 'studio', {
        ...original,
        solutionProject: { formatVersion: 2, name: 'gabarito global antigo' },
      } as never)
    } catch (error) {
      failure = error
    }
    expect(failure).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('gabarito global'),
    })

    const entrega = await leEntrega(blockId)
    expect(entrega).toEqual(before)
    const [block] =
      await conn.sql`select content, content_revision from members.lesson_blocks where id = ${blockId}`
    expect(block).toMatchObject({ content: original, content_revision: 'rev0' })
  })

  test('quiz: mudar as questões apaga as TENTATIVAS (histórico, não trabalho)', async () => {
    const quizV1 = {
      kind: 'quiz',
      questions: [{ id: 'q1', prompt: 'a?', choices: [], correctChoiceIds: [] }],
      passingScore: 70,
    }
    const blockId = await insereBloco(quizV1, 'quiz')
    await conn.sql.unsafe(
      'insert into members.quiz_attempts (user_id, block_id, subject_kind) values ($1, $2, $3)',
      [aluno, blockId, 'learner_profile'],
    )

    await repo.updateBlock(blockId, 'quiz', {
      ...quizV1,
      questions: [{ id: 'q2', prompt: 'b?', choices: [], correctChoiceIds: [] }],
    } as never)

    const attempts = await conn.sql.unsafe(
      'select 1 from members.quiz_attempts where block_id = $1',
      [blockId],
    )
    expect(attempts.length).toBe(0)
  })

  test('pinta: editar o bloco não toca a entrega do desenho', async () => {
    const pintaV1 = {
      kind: 'pinta',
      initialAsset: { id: 'a', name: 'heroi', kind: 'pixel-sprite' },
    }
    const blockId = await insereBloco(pintaV1, 'pinta')
    await insereEntrega(blockId)

    await repo.updateBlock(blockId, 'pinta', {
      ...pintaV1,
      allowTools: ['pencil'],
    } as never)

    const entrega = await leEntrega(blockId)
    expect(entrega).not.toBeNull()
    expect(entrega?.project).toMatchObject({ name: 'meu jogo' })
  })

  test('molda: trocar o começo, a faixa ou o teto não toca a entrega do modelo', async () => {
    const moldaV1 = { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' }
    const blockId = await insereBloco(moldaV1, 'molda')
    await insereEntrega(blockId)

    await repo.updateBlock(blockId, 'molda', {
      ...moldaV1,
      start: { kind: 'template', templateId: 'nave' },
      allowTools: 'basic',
      maxTriangles: 100,
    } as never)

    const entrega = await leEntrega(blockId)
    expect(entrega).not.toBeNull()
    expect(entrega?.project).toMatchObject({ name: 'meu jogo' })
    expect(entrega?.message).toBe('terminei!')
  })
})
