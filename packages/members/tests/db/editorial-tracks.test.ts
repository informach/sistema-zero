import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { DrizzleEditorialTrackRepository } from '../../src/infrastructure/persistence/drizzle/editorial-track.repository'
import {
  courses,
  editorialTracks,
  learningLessonSubjects,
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
    const other = randomUUID()
    await db.insert(learningLessonSubjects).values([
      {
        subjectId: both,
        lessonId: vilao.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: both,
        createdAt: now,
      },
      {
        subjectId: other,
        lessonId: vilao.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: other,
        createdAt: now,
      },
      {
        subjectId: both,
        lessonId: telas.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: both,
        createdAt: now,
      },
    ])
    await db.insert(lessonProgress).values([
      {
        id: randomUUID(),
        userId: both,
        subjectKind: 'learner_profile',
        lessonId: vilao.lessonId,
        courseId: vilao.id,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        userId: other,
        subjectKind: 'learner_profile',
        lessonId: vilao.lessonId,
        courseId: vilao.id,
        updatedAt: now,
      },
    ])
    await db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: both,
      subjectKind: 'learner_profile',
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

  test('curso parental permanece no registro original e aparece somente em trilhas da Família', async () => {
    const parents = await course('Apoios parentais da família', 'published')
    await database.connection.db
      .update(courses)
      .set({ audience: 'kids', learner: 'parents' })
      .where(eq(courses.id, parents.id))
    const adult = await repository.create(
      {
        name: 'Apoios para a família',
        objective: 'Orientação aos responsáveis.',
        audience: 'adult',
        featured: false,
        courseIds: [parents.id],
      },
      randomUUID(),
      now,
    )
    const kids = await repository.create(
      {
        name: 'Ligação incorreta de teste',
        objective: 'A projeção infantil também protege o público.',
        audience: 'kids',
        featured: false,
        courseIds: [parents.id],
      },
      randomUUID(),
      now,
    )
    expect(
      (await repository.published('adult'))
        .find((track) => track.id === adult.id)
        ?.courses.map((item) => item.courseId),
    ).toEqual([parents.id])
    expect((await repository.published('kids')).some((track) => track.id === kids.id)).toBe(false)
    const [original] = await database.connection.db
      .select()
      .from(courses)
      .where(eq(courses.id, parents.id))
    expect(original?.audience).toBe('kids')
    expect(original?.learner).toBe('parents')
    await database.connection.db.delete(editorialTracks).where(eq(editorialTracks.id, adult.id))
    await database.connection.db.delete(editorialTracks).where(eq(editorialTracks.id, kids.id))
  })

  test('os números da trilha distinguem os sujeitos e recusam fatos ainda sem classificação', async () => {
    const first = await course('Percurso um', 'published')
    const second = await course('Percurso dois', 'published')
    const shared = randomUUID()
    const db = database.connection.db
    await db.insert(lessonProgress).values([
      {
        id: randomUUID(),
        userId: shared,
        subjectKind: 'learner_profile',
        lessonId: first.lessonId,
        courseId: first.id,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        userId: shared,
        subjectKind: 'learner_profile',
        lessonId: second.lessonId,
        courseId: second.id,
        updatedAt: now,
      },
    ])
    await db.insert(learningLessonSubjects).values([
      {
        subjectId: shared,
        lessonId: first.lessonId,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: shared,
        createdAt: now,
      },
      {
        subjectId: shared,
        lessonId: second.lessonId,
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: randomUUID(),
        createdAt: now,
      },
    ])
    expect(await repository.startCounts([first.id, second.id])).toMatchObject({
      started: 2,
      continued: 0,
    })
    await db.insert(lessonProgress).values({
      id: randomUUID(),
      userId: randomUUID(),
      subjectKind: 'learner_profile',
      lessonId: first.lessonId,
      courseId: first.id,
      updatedAt: now,
    })
    const failure = await repository.startCounts([first.id]).then(
      () => null,
      (error: unknown) => error,
    )
    expect(failure).toMatchObject({ code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' })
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
