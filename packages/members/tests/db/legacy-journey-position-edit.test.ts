import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Course } from '../../src/domain/course/course'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Lote FC1 (07/12/2026) no PostgreSQL real, com todas as migrations: a posição na Jornada saiu do
 * código, mas as colunas `career_slot`/`journey_role` e os CHECKs ficam (expandir e contrair).
 * Nada grava posição: o curso novo nasce neutro e o curso antigo com posição sai dela ao ser salvo,
 * então a edição nunca esbarra em `courses_career_slot_check`, `courses_journey_role_slot_check`,
 * `courses_live_off_journey_check`, `courses_parents_off_journey_check` nem no índice único
 * `courses_career_slot_uq`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('curso antigo com posição na Jornada (lote FC1)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let content: DrizzleContentAdminRepository
  let courses: DrizzleCourseRepository
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    content = new DrizzleContentAdminRepository(database.connection.db)
    courses = new DrizzleCourseRepository(database.connection.db)
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  /** Como a versão anterior gravou: Kids, gravado, criança, com posição e papel. */
  async function positioned(level: string, track: string, slot: number): Promise<Course> {
    const id = randomUUID()
    await database.connection.sql`insert into members.courses
      (id, slug, title, audience, learner, modality, status, level, track, career_slot,
        journey_role, created_at, updated_at)
      values (${id}, ${`posicao-${id}`}, 'Curso antigo', 'kids', 'child', 'recorded', 'draft',
        ${level}::members.course_level, ${track}::members.course_track, ${slot}, 'positioned',
        now(), now())`
    const course = await courses.findCourseById(id)
    if (!course) throw new Error('curso antigo não semeado')
    return course
  }
  async function position(id: string) {
    const [row] = await database.connection.sql<
      { career_slot: number | null; journey_role: string }[]
    >`select career_slot, journey_role from members.courses where id = ${id}`
    return row
  }
  const neutral = { career_slot: null, journey_role: 'reward' }

  test('o domínio não expõe a posição do curso antigo', async () => {
    const course = await positioned('iniciante', '2d', 3)
    expect('careerSlot' in course).toBe(false)
    expect('journeyRole' in course).toBe(false)
    expect(await position(course.id)).toEqual({ career_slot: 3, journey_role: 'positioned' })
  })

  test('mudar o título sai da posição; mudar nível e eixo não colide com a posição de outro', async () => {
    const titled = await positioned('avancado', '2d', 4)
    expect(await content.updateCourse({ ...titled, title: 'Só o título' })).toBe(true)
    expect(await position(titled.id)).toEqual(neutral)

    // Outro curso antigo ocupa a posição 1 do Intermediário 2D: o índice único recusaria a troca.
    await positioned('intermediario', '2d', 1)
    const moving = await positioned('iniciante', '2d', 1)
    expect(await content.updateCourse({ ...moving, level: 'intermediario' })).toBe(true)
    expect(await position(moving.id)).toEqual(neutral)

    // Lenda e Primeiros Passos (teto 1) com a posição antiga recusariam pelo CHECK da posição.
    const lenda = await positioned('iniciante', '2d', 5)
    expect(await content.updateCourse({ ...lenda, level: 'lenda' })).toBe(true)
    const entrada = await positioned('iniciante', '2d', 6)
    expect(await content.updateCourse({ ...entrada, level: 'primeiros-passos' })).toBe(true)
    expect(await position(entrada.id)).toEqual(neutral)
  })

  test('virar ao vivo, curso para pais ou curso adulto não esbarra nos CHECKs da posição', async () => {
    const live = await positioned('intermediario', '3d', 2)
    expect(await content.updateCourse({ ...live, modality: 'live' })).toBe(true)
    expect(await position(live.id)).toEqual(neutral)

    const parents = await positioned('intermediario', '3d', 3)
    expect(await content.updateCourse({ ...parents, learner: 'parents' })).toBe(true)
    expect(await position(parents.id)).toEqual(neutral)

    const adult = await positioned('intermediario', '3d', 4)
    expect(await content.updateCourse({ ...adult, audience: 'adult' })).toBe(true)
    expect(await position(adult.id)).toEqual(neutral)
  })

  test('o curso novo nasce sem posição e com o papel neutro', async () => {
    const created = await content.createCourse({
      slug: `novo-${randomUUID()}`,
      title: 'Novo',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft',
      audience: 'kids',
      sequentialLock: true,
      videoBeforeActivity: false,
      workloadHours: null,
      level: 'iniciante',
      track: '2d',
      modality: null,
      learner: null,
    })
    expect(await position(created.id)).toEqual(neutral)
  })
})
