import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleSchoolTeachingReader } from '../../src/infrastructure/persistence/drizzle/school-teaching.reader'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Sistema Zero Escola, lote A3 (05/12/2026), no PostgreSQL real com as migrations oficiais: as
 * leituras de quem dá aula no app Escola. As conclusões são só as da conta adulta de quem pede
 * (o perfil com o mesmo UUID não entra: a chave tem o tipo do sujeito desde a J2), e a Biblioteca
 * Escolar traz só as atividades no ar (a retirada que bloqueia a execução tira; a correção não).
 */
describe.skipIf(!accessRightsDatabaseUrl)('as leituras de quem dá aula no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const CURSO = randomUUID()
  const MODULO = randomUUID()
  const [aula1, aula2] = [randomUUID(), randomUUID()]
  const PESSOA = randomUUID()
  const OUTRA = randomUUID()
  const BIBLIOTECA = randomUUID()
  const [noAr, corrigida, retirada] = [randomUUID(), randomUUID(), randomUUID()]
  const revisoes = new Map<string, string>()
  const sha = 'a'.repeat(64)

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const { sql } = database.connection
    await sql`insert into members.courses (id, slug, title, audience, learner, status, created_at, updated_at)
      values (${CURSO}, ${`escola-${CURSO}`}, 'A Chave do Farol', 'kids', 'child', 'published', now(), now())`
    await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
      values (${MODULO}, ${CURSO}, 'Unidade', 0, now(), now())`
    for (const [id, order] of [
      [aula1, 0],
      [aula2, 1],
    ] as const)
      await sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
        values (${id}, ${MODULO}, ${CURSO}, ${`aula-${id}`}, ${`Aula ${order + 1}`}, ${order}, true, now(), now())`
    // A conta adulta concluiu a aula 1; um perfil com o MESMO UUID concluiu a aula 2; outra conta,
    // a aula 2.
    for (const [user, kind, lesson, at] of [
      [PESSOA, 'adult_account', aula1, '2027-02-01T12:00:00.000Z'],
      [PESSOA, 'learner_profile', aula2, '2027-02-02T12:00:00.000Z'],
      [OUTRA, 'adult_account', aula2, '2027-02-03T12:00:00.000Z'],
    ] as const)
      await sql`insert into members.lesson_completions (id, user_id, subject_kind, lesson_id, course_id, completed_at)
        values (${randomUUID()}, ${user}, ${kind}, ${lesson}, ${CURSO}, ${at})`
    // A biblioteca publicada com três atividades (a cadeia da autoria de cada revisão).
    const autor = randomUUID()
    await sql`insert into members.activity_libraries (id, slug, title, description, state, version, published_at, created_by, updated_by, created_at, updated_at)
      values (${BIBLIOTECA}, 'biblioteca-escolar', 'Biblioteca Escolar', 'Atividades para a escola.', 'published', 1, now(), ${autor}, ${autor}, now(), now())`
    for (const [atividade, titulo] of [
      [noAr, 'Grupos que multiplicam'],
      [corrigida, 'Mercadinho do troco'],
      [retirada, 'Pizzaria das frações'],
    ] as const) {
      const [rascunho, previa, revisao, publicada] = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ]
      revisoes.set(atividade, publicada)
      await sql`insert into members.activities (id, library_id, created_by, created_at, updated_at)
        values (${atividade}, ${BIBLIOTECA}, ${autor}, now(), now())`
      await sql`insert into members.activity_drafts (id, activity_id, version, content, content_sha256, state, updated_by, created_at, updated_at)
        values (${rascunho}, ${atividade}, 1, '{}'::jsonb, ${sha}, 'active', ${autor}, now(), now())`
      await sql`insert into members.activity_previews (id, draft_id, draft_version, library_version, content, content_sha256, ready, issues, materials, created_by, created_at)
        values (${previa}, ${rascunho}, 1, 1, '{}'::jsonb, ${sha}, true, '[]'::jsonb, '[]'::jsonb, ${autor}, now())`
      await sql`insert into members.activity_editorial_reviews (id, preview_id, content_sha256, reviewer_id, decision, summary, criteria, qualification, created_at)
        values (${revisao}, ${previa}, ${sha}, ${randomUUID()}, 'approved', 'Aprovada.', '{}'::jsonb, '[]'::jsonb, now())`
      await sql`insert into members.activity_revisions (id, activity_id, library_id, number, title, content, content_sha256, materials, preview_id, review_id, published_by, approved_by, published_at)
        values (${publicada}, ${atividade}, ${BIBLIOTECA}, 1, ${titulo}, ${JSON.stringify({ title: titulo })}::jsonb, ${sha}, '[]'::jsonb, ${previa}, ${revisao}, ${autor}, ${autor}, now())`
      await sql`update members.activities set current_revision_id = ${publicada} where id = ${atividade}`
    }
    await sql`insert into members.activity_revision_withdrawals (revision_id, reason, impact, blocks_execution, withdrawn_by, withdrawn_at)
      values (${revisoes.get(corrigida) ?? ''}, 'correction', 'Corrigimos um enunciado da atividade.', false, ${randomUUID()}, now())`
    await sql`insert into members.activity_revision_withdrawals (revision_id, reason, impact, blocks_execution, withdrawn_by, withdrawn_at)
      values (${revisoes.get(retirada) ?? ''}, 'safety', 'Retirada por segurança até a revisão.', true, ${randomUUID()}, now())`
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('as conclusões: só as da conta adulta de quem pede, nas aulas pedidas', async () => {
    const reader = new DrizzleSchoolTeachingReader(database.connection.db)
    const mine = await reader.adultCompletions(PESSOA, [aula1, aula2])
    expect([...mine.keys()]).toEqual([aula1])
    expect(mine.get(aula1)?.toISOString()).toBe('2027-02-01T12:00:00.000Z')
    expect([...(await reader.adultCompletions(OUTRA, [aula1])).keys()]).toEqual([])
    expect((await reader.adultCompletions(PESSOA, [])).size).toBe(0)
  })

  test('a Biblioteca Escolar: as atividades no ar em ordem de título; outra biblioteca, nada', async () => {
    const reader = new DrizzleSchoolTeachingReader(database.connection.db)
    const row = await reader.libraryActivities('biblioteca-escolar')
    expect(row.library).toEqual({
      id: BIBLIOTECA,
      title: 'Biblioteca Escolar',
      description: 'Atividades para a escola.',
    })
    expect(row.activities.map((a) => [a.activityId, a.revisionId, a.title, a.content])).toEqual([
      [noAr, revisoes.get(noAr), 'Grupos que multiplicam', { title: 'Grupos que multiplicam' }],
      [corrigida, revisoes.get(corrigida), 'Mercadinho do troco', { title: 'Mercadinho do troco' }],
    ])
    expect(await reader.libraryActivities('biblioteca-da-familia')).toEqual({
      library: null,
      activities: [],
    })
  })
})
