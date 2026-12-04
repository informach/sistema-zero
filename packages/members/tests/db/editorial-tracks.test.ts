import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { DrizzleEditorialTrackRepository } from '../../src/infrastructure/persistence/drizzle/editorial-track.repository'
import {
  courses,
  lessonCompletions,
  lessonProgress,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas editoriais (melhoria do admin, Lote 9) no PostgreSQL real, com a migration oficial:
 * referência aos cursos, ordem, vitrine só com publicados, contagem de quem começou e o curso
 * apagado saindo da trilha.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Trilhas no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleEditorialTrackRepository
  const now = new Date('2026-12-04T12:00:00.000Z')

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleEditorialTrackRepository(database.connection.db)
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  async function course(
    title: string,
    status: 'draft' | 'published',
    modality: 'recorded' | 'live' = 'recorded',
  ) {
    const db = database.connection.db
    const id = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID()
    await db.insert(courses).values({
      id,
      slug: `trilha-${id}`,
      title,
      status,
      audience: 'adult',
      modality,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId: id,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId: id,
      slug: 'aula',
      title: 'Aula',
      sortOrder: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    return { id, lessonId }
  }

  test('cria, reordena, mostra só publicados e conta quem começou', async () => {
    const vilao = await course('Vilão em aliado', 'published')
    const telas = await course('Telas sem briga', 'draft')
    const track = await repository.create(
      {
        name: 'Primeiros passos',
        objective: 'Ajudar a família a começar com calma.',
        audience: 'adult',
        featured: true,
        courseIds: [vilao.id, telas.id],
      },
      randomUUID(),
      now,
    )
    expect(track.courses.map((item) => item.title)).toEqual(['Vilão em aliado', 'Telas sem briga'])
    const reordered = await repository.update(
      track.id,
      { version: track.version, courseIds: [telas.id, vilao.id] },
      now,
    )
    expect(reordered?.courses.map((item) => item.position)).toEqual([0, 1])
    expect(reordered?.courses[0]?.title).toBe('Telas sem briga')
    expect(
      await repository.update(track.id, { version: track.version, name: 'Velha' }, now),
    ).toBeNull()

    const published = await repository.published('adult')
    const mine = published.find((item) => item.id === track.id)
    expect(mine?.courses.map((item) => item.title)).toEqual(['Vilão em aliado'])

    const db = database.connection.db
    const both = randomUUID()
    await db.insert(lessonProgress).values([
      {
        id: randomUUID(),
        userId: both,
        lessonId: vilao.lessonId,
        courseId: vilao.id,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        userId: randomUUID(),
        lessonId: vilao.lessonId,
        courseId: vilao.id,
        updatedAt: now,
      },
    ])
    await db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: both,
      lessonId: telas.lessonId,
      courseId: telas.id,
      completedAt: now,
    })
    const counts = await repository.startCounts([telas.id, vilao.id])
    expect(counts).toEqual({
      started: 2,
      continued: 1,
      courses: [
        { courseId: telas.id, started: 1 },
        { courseId: vilao.id, started: 2 },
      ],
    })

    // Apagar o curso tira ele da trilha (a referência cai junto).
    await db.delete(courses).where(eq(courses.id, telas.id))
    expect((await repository.get(track.id))?.courses.map((item) => item.courseId)).toEqual([
      vilao.id,
    ])
  })

  test('a ordem muda inteira numa transação, e oficina ao vivo não aparece na vitrine', async () => {
    const oficina = await course('Oficina ao vivo', 'published', 'live')
    const gravado = await course('Curso gravado', 'published')
    const a = await repository.create(
      {
        name: 'Trilha A',
        objective: 'Uma trilha para conferir a ordem.',
        audience: 'kids',
        featured: false,
        courseIds: [],
      },
      randomUUID(),
      now,
    )
    const b = await repository.create(
      {
        name: 'Trilha B',
        objective: 'Outra trilha para conferir a ordem.',
        audience: 'kids',
        featured: false,
        courseIds: [],
      },
      randomUUID(),
      now,
    )
    expect(await repository.reorder('kids', [b.id], now)).toBe(false)
    expect(await repository.reorder('kids', [b.id, a.id], now)).toBe(true)
    const kids = (await repository.list()).filter((track) => track.audience === 'kids')
    expect(kids.map((track) => track.name)).toEqual(['Trilha B', 'Trilha A'])
    const mista = await repository.create(
      {
        name: 'Trilha mista',
        objective: 'Uma oficina ao vivo e um curso gravado.',
        audience: 'adult',
        featured: false,
        courseIds: [oficina.id, gravado.id],
      },
      randomUUID(),
      now,
    )
    const vitrine = (await repository.published('adult')).find((track) => track.id === mista.id)
    expect(vitrine?.courses.map((item) => item.title)).toEqual(['Curso gravado'])
  })
})
