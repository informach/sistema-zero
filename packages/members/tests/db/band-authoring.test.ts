import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_LEARNING_AREAS } from '@sistemazero/core/band-authoring'
import { DrizzleBandAuthoringRepository } from '../../src/infrastructure/persistence/drizzle/band-authoring.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (T5): faixas, áreas e marcações dos cursos no Postgres, num banco novo com as
 * migrations reais (a 0292). Opt-in por `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('a autoria das faixas no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let repository: DrizzleBandAuthoringRepository

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repository = new DrizzleBandAuthoringRepository(connection.db)
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  })

  async function curso(title: string): Promise<string> {
    const id = randomUUID()
    await connection.sql.unsafe(
      `insert into members.courses (id, slug, title, audience, destination, created_at, updated_at)
       values ($1, $2, $3, 'kids', 'kids', now(), now())`,
      [id, `curso-${id}`, title],
    )
    return id
  }

  test('a migração grava as áreas padrão; criar repetido não grava; arquivar e desarquivar', async () => {
    const areas = await repository.listAreas()
    expect(areas.map((area) => area.slug)).toEqual(DEFAULT_LEARNING_AREAS.map((area) => area.slug))
    const robotica = {
      slug: 'robotica',
      name: 'Robótica',
      fromBand: 'construtor' as const,
      toBand: 'visionario' as const,
      audience: 'learners' as const,
      sortOrder: 80,
      archived: false,
    }
    const quem = randomUUID()
    expect(await repository.createArea(robotica, quem)).toBe(true)
    expect(await repository.createArea({ ...robotica, name: 'Outra' }, quem)).toBe(false)
    await repository.updateArea({ ...robotica, archived: true }, quem)
    expect((await repository.findArea('robotica'))?.archived).toBe(true)
    await repository.updateArea({ ...robotica, archived: false }, quem)
    expect(await repository.findArea('robotica')).toEqual(robotica)
    // O banco também recusa a área dos pais fora do Realizador e as faixas fora de ordem.
    for (const statement of [
      `insert into members.learning_areas (slug, name, from_band, to_band, audience) values ('x-pais', 'Pais', 'faisca', 'realizador', 'parents')`,
      `insert into members.learning_areas (slug, name, from_band, to_band, audience) values ('x-ordem', 'Ordem', 'visionario', 'faisca', 'learners')`,
    ])
      expect(
        await connection.sql.unsafe(statement).then(
          () => null,
          (error: { code?: string }) => error.code,
        ),
      ).toBe('23514')
  })

  test('as faixas guardam só o que mudou', async () => {
    const guia = await curso('Guia do Explorador')
    const quem = randomUUID()
    await repository.saveBandOverride(
      'explorador',
      {
        displayName: null,
        color: '#123456',
        phrase: null,
        suggestedGrades: ['ef2'],
        guideCourseId: guia,
      },
      quem,
    )
    await repository.saveBandOverride(
      'explorador',
      {
        displayName: 'Exploradores',
        color: '#123456',
        phrase: null,
        suggestedGrades: ['ef2'],
        guideCourseId: guia,
      },
      quem,
    )
    expect((await repository.bandOverrides()).get('explorador')).toEqual({
      displayName: 'Exploradores',
      color: '#123456',
      phrase: null,
      suggestedGrades: ['ef2'],
      guideCourseId: guia,
    })
  })

  test('as marcações do curso e a posição das aulas (também as sem habilidade)', async () => {
    const farol = await curso('A Chave do Farol')
    const moedas = await curso('Moedas no caminho')
    const [m1, m2] = [randomUUID(), randomUUID()]
    await connection.sql.unsafe(
      `insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
       values ($1, $3, 'Um', 0, now(), now()), ($2, $3, 'Dois', 1, now(), now())`,
      [m1, m2, farol],
    )
    const aulas = [randomUUID(), randomUUID(), randomUUID()]
    for (const [index, [id, mod, order]] of [
      [aulas[0], m1, 0],
      [aulas[1], m1, 1],
      [aulas[2], m2, 0],
    ].entries())
      await connection.sql.unsafe(
        `insert into members.lessons (id, module_id, course_id, slug, title, sort_order, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, now(), now())`,
        [id, mod, farol, `aula-${index}`, `Aula ${index + 1}`, order],
      )
    // A aula 1 não tem habilidade; a 2 e a 3 têm.
    for (const [lesson, code] of [
      [aulas[1], 'EF03CO02'],
      [aulas[2], 'EF03CO02'],
      [aulas[2], 'EF03CO01'],
    ])
      await connection.sql.unsafe(
        `insert into members.lesson_curriculum_refs (id, lesson_id, code, text, position, updated_by, created_at, updated_at)
         values ($1, $2, $3, 'Habilidade', (select count(*) from members.lesson_curriculum_refs where lesson_id = $2), $4, now(), now())`,
        [randomUUID(), lesson, code, randomUUID()],
      )
    await repository.saveCourseMarkings(farol, {
      ageBand: 'explorador',
      allAges: true,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: moedas,
      bnccCodes: ['EF03CI02', 'EF03CO01'],
      socioSkills: ['pedir-ajuda', 'considerar-o-outro'],
    })
    const stored = await repository.courseMarkings(farol)
    expect(stored).toMatchObject({
      course: { id: farol, title: 'A Chave do Farol', ageBand: 'explorador', learner: 'child' },
      allAges: true,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: moedas,
      courseCodes: ['EF03CI02', 'EF03CO01'],
      socioSkills: ['considerar-o-outro', 'pedir-ajuda'],
    })
    expect(stored?.lessonRefs.map((ref) => [ref.code, ref.lessonPosition])).toEqual([
      ['EF03CO02', 2],
      ['EF03CO02', 3],
      ['EF03CO01', 3],
    ])
    // Trocar tudo de uma vez: o que saiu some.
    await repository.saveCourseMarkings(farol, {
      ageBand: null,
      allAges: false,
      primaryArea: null,
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
    })
    expect(await repository.courseMarkings(farol)).toMatchObject({
      course: { ageBand: null },
      courseCodes: [],
      socioSkills: [],
      supportCourseId: null,
    })
    // A área em uso por um curso não se apaga (só arquiva).
    await repository.saveCourseMarkings(moedas, {
      ageBand: 'faisca',
      allAges: false,
      primaryArea: 'arte',
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
    })
    expect(
      await connection.sql`delete from members.learning_areas where slug = 'arte'`.then(
        () => null,
        (error: { code?: string }) => error.code,
      ),
    ).toBe('23503')
  })
})
