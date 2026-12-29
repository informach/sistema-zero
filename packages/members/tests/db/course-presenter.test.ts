import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CourseFields } from '../../src/domain/ports/content-admin-repository.port'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Quem apresenta o curso no PostgreSQL real (16/12/2026, Mesa da família, lote 4, migration
 * 0336_course_presenter): as duas colunas nulas, o curso de antes (sem elas no INSERT) lê `null`,
 * o salvamento sem o campo preserva, `null` apaga e o clone leva junto.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Quem apresenta o curso (0336)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  const PHOTO = 'https://media.sistemazero.com.br/admin/courses/helena.webp'
  const fields = (slug: string, extra: Partial<CourseFields> = {}): CourseFields => ({
    slug,
    title: 'Curso',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    salesPageUrl: null,
    status: 'draft',
    audience: 'adult',
    sequentialLock: null,
    videoBeforeActivity: null,
    workloadHours: null,
    level: null,
    track: null,
    modality: null,
    learner: null,
    ...extra,
  })

  test('as colunas são nulas e o curso gravado sem elas lê null', async () => {
    const { db, sql } = database.connection
    const columns = await sql<{ column_name: string; is_nullable: string; data_type: string }[]>`
      select column_name, is_nullable, data_type from information_schema.columns
      where table_schema = 'members' and table_name = 'courses'
        and column_name in ('presenter_name', 'presenter_photo_url') order by column_name`
    expect(columns.map((c) => [c.column_name, c.is_nullable, c.data_type])).toEqual([
      ['presenter_name', 'YES', 'character varying'],
      ['presenter_photo_url', 'YES', 'text'],
    ])
    const id = randomUUID()
    await sql`insert into members.courses (id, slug, title, audience, status, created_at, updated_at)
      values (${id}, ${`apresenta-${id}`}, 'Curso', 'adult', 'draft', now(), now())`
    const course = await new DrizzleCourseRepository(db).findCourseById(id)
    expect([course?.presenterName, course?.presenterPhotoUrl]).toEqual([null, null])
  })

  test('grava, preserva sem o campo, apaga com null e o clone leva junto', async () => {
    const { db } = database.connection
    const content = new DrizzleContentAdminRepository(db)
    const courses = new DrizzleCourseRepository(db)
    const created = await content.createCourse(
      fields(`apresenta-${randomUUID()}`, { presenterName: 'Helena', presenterPhotoUrl: PHOTO }),
    )
    expect([created.presenterName, created.presenterPhotoUrl]).toEqual(['Helena', PHOTO])
    const read = async () => {
      const course = await courses.findCourseById(created.id)
      if (!course) throw new Error('Curso ausente')
      return course
    }

    const before = await read()
    const { presenterName: _n, presenterPhotoUrl: _p, ...withoutPresenter } = before
    expect(await content.updateCourse({ ...withoutPresenter, title: 'Outro' })).toBe(true)
    expect([(await read()).presenterName, (await read()).presenterPhotoUrl]).toEqual([
      'Helena',
      PHOTO,
    ])

    const clone = await content.cloneCourseTree(created.id, {
      expectedSourceVersion: (await read()).version,
      expectedSourceAudience: 'adult',
      slug: `apresenta-clone-${randomUUID()}`,
      title: 'Clone',
      audience: 'kids',
      modality: 'recorded',
      learner: 'child',
    })
    expect([clone?.presenterName, clone?.presenterPhotoUrl]).toEqual(['Helena', PHOTO])

    expect(
      await content.updateCourse({
        ...(await read()),
        presenterName: null,
        presenterPhotoUrl: null,
      }),
    ).toBe(true)
    expect([(await read()).presenterName, (await read()).presenterPhotoUrl]).toEqual([null, null])
  })

  test('o banco recusa nome com mais de 80 caracteres', async () => {
    const { sql } = database.connection
    const id = randomUUID()
    const refused = await sql`insert into members.courses
      (id, slug, title, audience, status, presenter_name, created_at, updated_at)
      values (${id}, ${`apresenta-${id}`}, 'Curso', 'adult', 'draft', ${'a'.repeat(81)}, now(), now())`.then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused instanceof Error).toBe(true)
  })
})
