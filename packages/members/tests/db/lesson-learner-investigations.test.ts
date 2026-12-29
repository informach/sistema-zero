import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { DrizzleLessonInvestigationRepository } from '../../src/infrastructure/persistence/drizzle/lesson-learner-investigation.repository'
import {
  courses,
  lessonLearnerInvestigations,
  lessonStructures,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * O diário de testes do Inventor (members 0328) com as migrations reais: o id da tela troca só a
 * linha do mesmo perfil e aula, o teto por perfil, os números, as leituras com a aula, o curso e a
 * parte, e os CHECKs (rótulo, estado e tamanhos). Também os três "aprendi" do Inventor no CHECK de
 * `lesson_learner_notes`. Só roda com `ACCESS_RIGHTS_TEST_DATABASE_URL` local.
 */
describe.skipIf(!accessRightsDatabaseUrl)('o diário de testes do Inventor no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const perfil = randomUUID()
  const irmao = randomUUID()
  const curso = randomUUID()
  const modulo = randomUUID()
  const aula = randomUUID()
  const outraAula = randomUUID()
  const parte = randomUUID()
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 11, 12, minute))
  const db = () => database.connection.db
  const campos = {
    sectionId: null as string | null,
    caso: 'Drone com velocidade 6',
    esperava: 'Parar na parede',
    hipotese: 'Com 6 ele pula a parede',
    rotulo: 'vou-verificar' as const,
    mudanca: 'Conferi antes de andar',
    resultado: '',
    estado: 'aberta' as 'aberta' | 'confirmada' | 'ainda-nao',
    spoken: false,
  }

  // A preparação executa o histórico completo de migrations. Os testes mantêm o prazo padrão.
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const now = at(0)
    await db()
      .insert(courses)
      .values({
        id: curso,
        slug: `inventor-${curso}`,
        title: 'Inventor de Jogos',
        status: 'published',
        audience: 'kids',
        createdAt: now,
        updatedAt: now,
      })
    await db().insert(modules).values({
      id: modulo,
      courseId: curso,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    for (const [id, slug, sortOrder] of [
      [aula, 'o-drone-e-a-parede', 0],
      [outraAula, 'o-drone-e-a-porta', 1],
    ] as const)
      await db().insert(lessons).values({
        id,
        moduleId: modulo,
        courseId: curso,
        slug,
        title: 'O drone e a parede',
        sortOrder,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })
    await db()
      .insert(lessonStructures)
      .values({
        lessonId: aula,
        revision: randomUUID(),
        sections: [{ id: parte, title: 'Conferir antes de andar' }] as never,
      })
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })

  test('o id da tela troca só a linha do mesmo perfil e aula; as leituras e os números', async () => {
    const repository = new DrizzleLessonInvestigationRepository(db())
    const teste = randomUUID()
    const max = { maxPerProfile: 500 }
    const primeiro = await repository.upsert(perfil, aula, teste, {
      ...campos,
      sectionId: parte,
      createdAt: at(1),
      now: at(2),
      ...max,
    })
    expect(primeiro).toMatchObject({ id: teste, lessonId: aula, sectionId: parte })
    const trocado = await repository.upsert(perfil, aula, teste, {
      ...campos,
      sectionId: parte,
      resultado: 'Parou na parede.',
      estado: 'confirmada',
      createdAt: at(3),
      now: at(4),
      ...max,
    })
    // A data de início fica a da primeira gravação.
    expect(trocado).toMatchObject({
      resultado: 'Parou na parede.',
      estado: 'confirmada',
      createdAt: at(1),
      updatedAt: at(4),
    })
    // O mesmo id em outro perfil ou outra aula não é tocado.
    expect(
      await repository.upsert(irmao, aula, teste, {
        ...campos,
        createdAt: at(5),
        now: at(5),
        ...max,
      }),
    ).toBe(null)
    expect(
      await repository.upsert(perfil, outraAula, teste, {
        ...campos,
        createdAt: at(5),
        now: at(5),
        ...max,
      }),
    ).toBe(null)
    const segundo = randomUUID()
    await repository.upsert(perfil, aula, segundo, {
      ...campos,
      createdAt: at(6),
      now: at(6),
      ...max,
    })
    const linhas = await db()
      .select()
      .from(lessonLearnerInvestigations)
      .where(eq(lessonLearnerInvestigations.profileId, perfil))
    expect(linhas).toHaveLength(2)
    expect((await repository.listForLesson(perfil, aula)).map((row) => row.id)).toEqual([
      segundo,
      teste,
    ])
    expect(await repository.listForLesson(irmao, aula)).toEqual([])
    expect(await repository.totals(perfil)).toEqual({ testes: 2, confirmadas: 1 })
    expect(await repository.totals(irmao)).toEqual({ testes: 0, confirmadas: 0 })
    const recentes = await repository.recentForProfile(perfil, 60)
    expect(recentes.map((row) => [row.id, row.lessonTitle, row.courseSlug])).toEqual([
      [segundo, 'O drone e a parede', `inventor-${curso}`],
      [teste, 'O drone e a parede', `inventor-${curso}`],
    ])
    const doResponsavel = await repository.recentForGuardian(perfil, 12)
    expect(
      doResponsavel.map((row) => [row.id, row.courseTitle, row.sectionTitle, row.estado]),
    ).toEqual([
      [segundo, 'Inventor de Jogos', null, 'aberta'],
      [teste, 'Inventor de Jogos', 'Conferir antes de andar', 'confirmada'],
    ])
  })

  test('passou do teto, os testes mais antigos do perfil saem (e os do irmão ficam)', async () => {
    const repository = new DrizzleLessonInvestigationRepository(db())
    const dono = randomUUID()
    const outro = randomUUID()
    const ids = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
    await repository.upsert(outro, aula, randomUUID(), {
      ...campos,
      createdAt: at(0),
      now: at(0),
      maxPerProfile: 3,
    })
    for (const [index, id] of ids.entries())
      await repository.upsert(dono, aula, id, {
        ...campos,
        createdAt: at(10 + index),
        now: at(10 + index),
        maxPerProfile: 3,
      })
    expect((await repository.listForLesson(dono, aula)).map((row) => row.id)).toEqual(
      ids.slice(1).reverse(),
    )
    expect(await repository.listForLesson(outro, aula)).toHaveLength(1)
  })

  test('os CHECKs recusam rótulo e estado desconhecidos, a hipótese vazia e o texto longo', async () => {
    const insert = (values: Partial<Record<string, string>>) => {
      const row = {
        caso: '',
        esperava: '',
        hipotese: 'Com 6 ele pula',
        rotulo: 'sei',
        mudanca: '',
        resultado: '',
        estado: 'aberta',
        ...values,
      }
      return db().execute(
        sql`insert into members.lesson_learner_investigations (id, profile_id, lesson_id, caso, esperava, hipotese, rotulo, mudanca, resultado, estado, created_at, updated_at)
          values (${randomUUID()}, ${perfil}, ${aula}, ${row.caso}, ${row.esperava}, ${row.hipotese}, ${row.rotulo}, ${row.mudanca}, ${row.resultado}, ${row.estado}, now(), now())`,
      )
    }
    await insert({})
    // `execute` devolve a consulta (thenable), e o `rejects` pede uma Promise de verdade.
    for (const values of [
      { rotulo: 'acho' },
      { estado: 'fechada' },
      { hipotese: '' },
      { hipotese: 'x'.repeat(281) },
      { caso: 'x'.repeat(281) },
      { esperava: 'x'.repeat(281) },
      { mudanca: 'x'.repeat(281) },
      { resultado: 'x'.repeat(281) },
    ])
      await expect(Promise.resolve().then(() => insert(values))).rejects.toThrow()
  })

  test('os três "aprendi" do Inventor entram em `lesson_learner_notes`, sem parte', async () => {
    const insert = (kind: string, sectionId: string | null) =>
      db().execute(
        sql`insert into members.lesson_learner_notes (id, profile_id, lesson_id, section_id, kind, text, created_at, updated_at)
          values (${randomUUID()}, ${randomUUID()}, ${aula}, ${sectionId}, ${kind}, ${'Repetir com o laço'}, now(), now())`,
      )
    for (const kind of ['aprendi_sei', 'aprendi_suponho', 'aprendi_verificar']) {
      await insert(kind, null)
      await expect(Promise.resolve().then(() => insert(kind, parte))).rejects.toThrow()
    }
  })
})
