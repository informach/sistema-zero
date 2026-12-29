import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { lessonLearnerDrawingKey } from '@sistemazero/core/learning/lesson-learner-notes'
import { eq, sql } from 'drizzle-orm'
import { DrizzleLessonLearnerDrawingRepository } from '../../src/infrastructure/persistence/drizzle/lesson-learner-drawing.repository'
import { DrizzleLessonLearnerNoteRepository } from '../../src/infrastructure/persistence/drizzle/lesson-learner-note.repository'
import {
  courses,
  lessonLearnerNotes,
  lessonStructures,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * O que a criança conta na aula (members 0320) com as migrations reais: a chave `nulls not
 * distinct` (a reflexão sem parte também troca o texto), os CHECKs e a leitura do responsável com
 * a aula, o curso e o título da parte. Só roda com `ACCESS_RIGHTS_TEST_DATABASE_URL` local.
 */
describe.skipIf(!accessRightsDatabaseUrl)('os registros da aula no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const perfil = randomUUID()
  const curso = randomUUID()
  const modulo = randomUUID()
  const aula = randomUUID()
  const parte = randomUUID()
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 11, 12, minute))
  const db = () => database.connection.db

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const now = at(0)
    await db()
      .insert(courses)
      .values({
        id: curso,
        slug: `construtor-${curso}`,
        title: 'Construtor de Jogos',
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
    await db().insert(lessons).values({
      id: aula,
      moduleId: modulo,
      courseId: curso,
      slug: 'a-chave-e-a-porta',
      title: 'A chave e a porta',
      sortOrder: 0,
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    await db()
      .insert(lessonStructures)
      .values({
        lessonId: aula,
        revision: randomUUID(),
        sections: [{ id: parte, title: 'Duas condições' }] as never,
      })
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('gravar de novo troca o texto, com e sem parte; o responsável lê os recentes', async () => {
    const repository = new DrizzleLessonLearnerNoteRepository(db())
    const base = { profileId: perfil, lessonId: aula, spoken: false }
    await repository.upsert({
      ...base,
      sectionId: parte,
      kind: 'previsao',
      text: 'A porta abre.',
      now: at(1),
    })
    await repository.upsert({
      ...base,
      sectionId: null,
      kind: 'aprendi',
      text: 'Usar "e".',
      now: at(2),
    })
    const trocado = await repository.upsert({
      ...base,
      sectionId: null,
      kind: 'aprendi',
      text: 'Usar "e" quando as duas coisas precisam valer.',
      spoken: true,
      now: at(3),
    })
    expect(trocado).toEqual({
      kind: 'aprendi',
      sectionId: null,
      text: 'Usar "e" quando as duas coisas precisam valer.',
      spoken: true,
      updatedAt: at(3),
    })
    const linhas = await db()
      .select()
      .from(lessonLearnerNotes)
      .where(eq(lessonLearnerNotes.profileId, perfil))
    expect(linhas).toHaveLength(2)
    expect((await repository.listForLesson(perfil, aula)).map((note) => note.kind)).toEqual([
      'aprendi',
      'previsao',
    ])
    expect(await repository.recentForProfile(perfil, 12)).toEqual([
      {
        ...trocado,
        lessonId: aula,
        lessonTitle: 'A chave e a porta',
        courseTitle: 'Construtor de Jogos',
        sectionTitle: null,
      },
      {
        kind: 'previsao',
        sectionId: parte,
        text: 'A porta abre.',
        spoken: false,
        updatedAt: at(1),
        lessonId: aula,
        lessonTitle: 'A chave e a porta',
        courseTitle: 'Construtor de Jogos',
        sectionTitle: 'Duas condições',
      },
    ])
    expect(await repository.recentForProfile(randomUUID(), 12)).toEqual([])
  })

  test('os CHECKs recusam a previsão sem parte, o tipo desconhecido e o texto vazio ou longo', async () => {
    const insert = (values: { kind: string; sectionId: string | null; text: string }) =>
      db().execute(
        sql`insert into members.lesson_learner_notes (id, profile_id, lesson_id, section_id, kind, text, created_at, updated_at)
          values (${randomUUID()}, ${perfil}, ${aula}, ${values.sectionId}, ${values.kind}, ${values.text}, now(), now())`,
      )
    // `execute` devolve a consulta (thenable), e o `rejects` pede uma Promise de verdade.
    for (const values of [
      { kind: 'previsao', sectionId: null, text: 'Sem parte' },
      { kind: 'reflexao', sectionId: parte, text: 'Com parte' },
      { kind: 'outro', sectionId: null, text: 'Tipo' },
      { kind: 'reflexao', sectionId: null, text: '' },
      { kind: 'reflexao', sectionId: null, text: 'x'.repeat(281) },
    ])
      await expect(Promise.resolve().then(() => insert(values))).rejects.toThrow()
  })

  test('o desenho (members 0323): troca a chave e devolve a anterior; o responsável lê', async () => {
    const repository = new DrizzleLessonLearnerDrawingRepository(db())
    const chave = (objeto: string) => lessonLearnerDrawingKey(perfil, aula, objeto)
    const primeiro = randomUUID()
    const segundo = randomUUID()
    const base = { profileId: perfil, lessonId: aula, kind: 'reflexao' as const, width: 640 }
    expect(await repository.findForLesson(perfil, aula, 'reflexao')).toBeNull()
    expect(
      await repository.upsert({
        ...base,
        objectKey: chave(primeiro),
        height: 400,
        bytes: 900,
        now: at(4),
      }),
    ).toEqual({
      drawing: {
        kind: 'reflexao',
        objectKey: chave(primeiro),
        width: 640,
        height: 400,
        bytes: 900,
        updatedAt: at(4),
      },
      replacedKey: null,
    })
    const trocado = await repository.upsert({
      ...base,
      objectKey: chave(segundo),
      height: 300,
      bytes: 700,
      now: at(5),
    })
    expect(trocado.replacedKey).toBe(chave(primeiro))
    expect((await repository.findForLesson(perfil, aula, 'reflexao'))?.objectKey).toBe(
      chave(segundo),
    )
    expect(await repository.recentForProfile(perfil, 12)).toEqual([
      {
        ...trocado.drawing,
        lessonId: aula,
        lessonTitle: 'A chave e a porta',
        courseTitle: 'Construtor de Jogos',
      },
    ])
  })

  test('os CHECKs do desenho recusam a chave de outro perfil, o tipo e o tamanho fora', async () => {
    const insert = (values: { kind: string; key: string; width: number; bytes: number }) =>
      db().execute(
        sql`insert into members.lesson_learner_drawings (id, profile_id, lesson_id, kind, object_key, width, height, bytes, created_at, updated_at)
          values (${randomUUID()}, ${randomUUID()}, ${aula}, ${values.kind}, ${values.key}, ${values.width}, 400, ${values.bytes}, now(), now())`,
      )
    const ok = { kind: 'reflexao', key: lessonLearnerDrawingKey(perfil, aula, randomUUID()) }
    for (const values of [
      { ...ok, width: 640, bytes: 900 },
      { ...ok, kind: 'previsao', width: 640, bytes: 900 },
      { ...ok, width: 641, bytes: 900 },
      { ...ok, width: 640, bytes: 256 * 1024 + 1 },
    ])
      await expect(Promise.resolve().then(() => insert(values))).rejects.toThrow()
  })
})
