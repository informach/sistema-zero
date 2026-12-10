import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_LEARNING_AREAS } from '@sistemazero/core/band-authoring'
import { DrizzleBandAuthoringRepository } from '../../src/infrastructure/persistence/drizzle/band-authoring.repository'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { pedagogicalClassification } from '../support/pedagogical-classification'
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

  test('dificuldade por faixa preserva metadados e omissão, sem reescrever o nível legado', async () => {
    const id = await curso('Classificação relativa à faixa')
    await connection.sql.unsafe(
      `update members.courses set level='avancado', metadata=$2::jsonb where id=$1`,
      [id, JSON.stringify({ liveCohortEligible: true, future: { version: 2 } })],
    )
    const markings = {
      ageBand: 'explorador' as const,
      allAges: false,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
    }
    const entries = [pedagogicalClassification()]
    await Promise.all([
      repository.saveCourseMarkings(id, { ...markings, pedagogicalClassifications: entries }),
      connection.sql.unsafe(
        `update members.courses set metadata=jsonb_set(coalesce(metadata,'{}'::jsonb),'{parallel}', 'true'::jsonb) where id=$1`,
        [id],
      ),
    ])
    await repository.saveCourseMarkings(id, markings)
    const [row] = await connection.sql.unsafe(
      `select level,metadata from members.courses where id=$1`,
      [id],
    )
    expect(row?.level).toBe('avancado')
    expect(row?.metadata).toEqual({
      liveCohortEligible: true,
      future: { version: 2 },
      parallel: true,
      pedagogicalClassifications: entries,
    })
    expect((await repository.courseMarkings(id))?.pedagogicalClassifications).toEqual(entries)
    await repository.saveCourseMarkings(id, { ...markings, pedagogicalClassifications: [] })
    const [cleared] = await connection.sql.unsafe(
      `select metadata from members.courses where id=$1`,
      [id],
    )
    expect(cleared?.metadata).toEqual({
      liveCohortEligible: true,
      future: { version: 2 },
      parallel: true,
      pedagogicalClassifications: [],
    })
  })

  test('formulário anterior à classificação não a apaga e clone nasce sem a revisão de faixa', async () => {
    const id = await curso('Curso com revisão de faixa')
    const reader = new DrizzleCourseRepository(connection.db)
    const admin = new DrizzleContentAdminRepository(connection.db)
    const stale = await reader.findCourseById(id)
    if (!stale) throw new Error('Curso de teste ausente.')
    const entries = [pedagogicalClassification({ status: 'reviewed' })]
    await repository.saveCourseMarkings(id, {
      ageBand: 'explorador',
      allAges: false,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
      pedagogicalClassifications: entries,
    })
    expect(
      await admin.updateCourse({
        ...stale,
        title: 'Título novo',
        metadata: { salesPageUrl: 'https://example.test/curso' },
      }),
    ).toBe(true)
    const current = await reader.findCourseById(id)
    expect(current?.metadata).toEqual({
      salesPageUrl: 'https://example.test/curso',
      pedagogicalClassifications: entries,
    })
    if (!current) throw new Error('Curso de teste ausente.')
    const clone = await admin.cloneCourseTree(id, {
      expectedSourceVersion: current.version,
      expectedSourceAudience: 'kids',
      audience: 'adult',
      modality: 'recorded',
      learner: 'child',
      slug: `clone-${id}`,
      title: 'Clone sem marcação',
    })
    expect(clone?.metadata).toEqual({
      salesPageUrl: 'https://example.test/curso',
      clonedFrom: current.slug,
    })
    expect((await repository.courseMarkings(clone!.id))?.pedagogicalClassifications).toBeUndefined()
  })

  test('contrato futuro fica fora do editor e sobrevive a alterações em outras marcações', async () => {
    const id = await curso('Contrato de uma revisão futura')
    const future = [{ ...pedagogicalClassification(), rubricVersion: 2, future: true }]
    await connection.sql.unsafe(`update members.courses set metadata=$2::jsonb where id=$1`, [
      id,
      JSON.stringify({ pedagogicalClassifications: future, liveCohortEligible: true }),
    ])
    const viewed = await repository.courseMarkings(id)
    expect(viewed?.pedagogicalClassifications).toBeUndefined()
    await repository.saveCourseMarkings(id, {
      ageBand: 'explorador',
      allAges: false,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
      ...(viewed?.pedagogicalClassifications !== undefined
        ? { pedagogicalClassifications: viewed.pedagogicalClassifications }
        : {}),
    })
    const [row] = await connection.sql.unsafe(`select metadata from members.courses where id=$1`, [
      id,
    ])
    expect(row?.metadata).toEqual({
      pedagogicalClassifications: future,
      liveCohortEligible: true,
    })
  })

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

  test('as faixas guardam só o que mudou, campo por campo, e voltam ao padrão', async () => {
    const guia = await curso('Guia do Explorador')
    const quem = randomUUID()
    expect(
      await repository.patchBandOverride(
        'explorador',
        { color: '#123456', suggestedGrades: ['ef2'], guideCourseId: guia },
        quem,
      ),
    ).toBe('ok')
    await repository.patchBandOverride('explorador', { displayName: 'Exploradores' }, quem)
    await repository.patchBandOverride('explorador', { color: null }, quem)
    expect((await repository.bandOverrides()).get('explorador')).toEqual({
      displayName: 'Exploradores',
      color: null,
      phrase: null,
      suggestedGrades: ['ef2'],
      guideCourseId: guia,
    })
    expect(
      await repository.patchBandOverride('explorador', { guideCourseId: randomUUID() }, quem),
    ).toBe('missing-course')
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
    const aulas = [randomUUID(), randomUUID(), randomUUID()] as const
    const ordem: [string, string, number][] = [
      [aulas[0], m1, 0],
      [aulas[1], m1, 1],
      [aulas[2], m2, 0],
    ]
    for (const [index, [id, mod, order]] of ordem.entries())
      await connection.sql.unsafe(
        `insert into members.lessons (id, module_id, course_id, slug, title, sort_order, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, now(), now())`,
        [id, mod, farol, `aula-${index}`, `Aula ${index + 1}`, order],
      )
    // Uma aula arquivada e um rascunho no meio não contam na posição nem na BNCC.
    for (const [index, extra] of [
      [7, 'archived_at'],
      [8, 'is_published'],
    ] as const) {
      const id = randomUUID()
      await connection.sql.unsafe(
        `insert into members.lessons (id, module_id, course_id, slug, title, sort_order, created_at, updated_at, ${extra})
         values ($1, $2, $3, $4, 'Fora', $5, now(), now(), ${extra === 'archived_at' ? 'now()' : 'false'})`,
        [id, m1, farol, `fora-${index}`, index === 7 ? 5 : 6],
      )
      await connection.sql.unsafe(
        `insert into members.lesson_curriculum_refs (id, lesson_id, code, text, position, updated_by, created_at, updated_at)
         values ($1, $2, 'EF03MA01', 'Fora', 0, $3, now(), now())`,
        [randomUUID(), id, randomUUID()],
      )
    }
    // A aula 1 não tem habilidade; a 2 e a 3 têm.
    const habilidades: [string, string][] = [
      [aulas[1], 'EF03CO02'],
      [aulas[2], 'EF03CO02'],
      [aulas[2], 'EF03CO01'],
    ]
    for (const [lesson, code] of habilidades)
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
    expect((await repository.coursesSupportedBy(moedas)).map((course) => course.id)).toEqual([])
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
      await repository.coursesOutsideArea('arte', {
        fromBand: 'explorador',
        toBand: 'visionario',
        archived: false,
      }),
    ).toBe(1)
    expect(
      await repository.coursesOutsideArea('arte', {
        fromBand: 'faisca',
        toBand: 'visionario',
        archived: false,
      }),
    ).toBe(0)
    expect(
      await repository.coursesOutsideArea('arte', {
        fromBand: 'faisca',
        toBand: 'visionario',
        archived: true,
      }),
    ).toBe(1)
    expect(
      await connection.sql`delete from members.learning_areas where slug = 'arte'`.then(
        () => null,
        (error: { code?: string }) => error.code,
      ),
    ).toBe('23503')
  })
})
