import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { isCompletionGatingBlock } from '../../src/domain/course/lesson-block'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { prepareTestDatabase } from './test-database'

/**
 * `lessonHasGatingBlock` é o espelho SQL de `isCompletionGatingBlock` (domínio), e é o
 * que impede misturar bloco travante com certificado — a regra que existe porque a
 * emissão do certificado CONCLUI a aula direto, pulando os gates.
 *
 * Os testes de integração não alcançam este SQL: o fake in-memory implementa o método
 * chamando a função do DOMÍNIO, então os dois não podem divergir lá por construção. É
 * exatamente por isso que uma divergência do SQL passaria batida. Aqui roda o SQL de
 * verdade, contra Postgres, e compara com o domínio caso a caso.
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — teste do espelho SQL PULADO.')
}

describe.skipIf(!testDatabaseUrl)('lessonHasGatingBlock: espelho SQL × domínio', () => {
  let conn: DbConnection
  let repo: DrizzleContentAdminRepository
  const lessonId = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    // O `kind` é enum no schema real; aqui basta texto — o que se testa é o predicado.
    await conn.sql.unsafe(`create table if not exists members.lesson_blocks (
      id uuid primary key,
      lesson_id uuid not null,
      kind text not null,
      sort_order integer not null default 0,
      content jsonb not null
    )`)
    repo = new DrizzleContentAdminRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close?.()
  })

  beforeEach(async () => {
    await conn.sql.unsafe('truncate table members.lesson_blocks cascade')
  })

  const insert = async (kind: string, content: unknown) => {
    const id = randomUUID()
    await conn.sql.unsafe(
      'insert into members.lesson_blocks (id, lesson_id, kind, content) values ($1, $2, $3, $4)',
      [id, lessonId, kind, JSON.stringify(content)],
    )
    return id
  }

  // Cada caso roda nos DOIS lados. Se alguém mexer só num, o teste acusa.
  const casos = [
    {
      nome: 'experimento do Estúdio não exige entrega',
      kind: 'studio',
      content: { kind: 'studio', purpose: 'experiment', initialProject: { formatVersion: 2 } },
    },
    {
      nome: 'experimento do Pinta não exige entrega',
      kind: 'pinta',
      content: { kind: 'pinta', purpose: 'experiment', initialAsset: {} },
    },
    {
      nome: 'atividade essencial impede emissão antecipada do certificado',
      kind: 'interactive',
      content: { kind: 'interactive', required: true },
    },
    {
      nome: 'exploração opcional não bloqueia certificado',
      kind: 'interactive',
      content: { kind: 'interactive', required: false },
    },
    {
      nome: 'estúdio SEMPRE trava',
      kind: 'studio',
      content: { kind: 'studio', initialProject: { formatVersion: 2 } },
    },
    {
      nome: 'Pinta SEMPRE trava (a entrega do desenho é gate, como a do Estúdio)',
      kind: 'pinta',
      content: { kind: 'pinta', initialAsset: { id: 'a', name: 'n', kind: 'pixel-sprite' } },
    },
    {
      nome: 'Molda SEMPRE trava (a entrega do modelo 3D é gate)',
      kind: 'molda',
      content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
    },
    {
      nome: 'experimento do Molda não exige entrega',
      kind: 'molda',
      content: {
        kind: 'molda',
        purpose: 'experiment',
        start: { kind: 'empty' },
        modelName: 'peca',
      },
    },
    { nome: '"em breve" SEMPRE trava', kind: 'coming_soon', content: { kind: 'coming_soon' } },
    {
      nome: 'quiz COM nota de corte trava',
      kind: 'quiz',
      content: { kind: 'quiz', questions: [], passingScore: 70 },
    },
    {
      nome: 'quiz SEM nota de corte (fixação) não trava',
      kind: 'quiz',
      content: { kind: 'quiz', questions: [] },
    },
    { nome: 'texto não trava', kind: 'rich_text', content: { kind: 'rich_text', markdown: 'oi' } },
    {
      nome: 'vídeo não trava',
      kind: 'video',
      content: { kind: 'video', provider: 'vimeo', src: 'x' },
    },
  ] as const

  for (const caso of casos) {
    test(caso.nome, async () => {
      await insert(caso.kind, caso.content)
      const esperado = isCompletionGatingBlock(caso.content as never)
      expect(await repo.lessonHasGatingBlock(lessonId)).toBe(esperado)
    })
  }

  test('aula sem blocos não trava', async () => {
    expect(await repo.lessonHasGatingBlock(lessonId)).toBe(false)
  })

  test('excludeBlockId ignora o próprio bloco (o caso do PATCH que vira certificado)', async () => {
    const id = await insert('coming_soon', { kind: 'coming_soon' })
    expect(await repo.lessonHasGatingBlock(lessonId)).toBe(true)
    expect(await repo.lessonHasGatingBlock(lessonId, { excludeBlockId: id })).toBe(false)
  })

  test('só olha a PRÓPRIA aula', async () => {
    await insert('coming_soon', { kind: 'coming_soon' })
    expect(await repo.lessonHasGatingBlock(randomUUID())).toBe(false)
  })
})
