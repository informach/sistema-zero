import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readLessonLabels } from '../../src/infrastructure/persistence/drizzle/conversation-lesson-context'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Mesa da família, lote 6 (16/12/2026): o "aula N" das conversas no PostgreSQL real. A posição
 * conta só as aulas publicadas, fora do arquivo, em módulo fora do arquivo, pela ordem dos módulos
 * e das aulas; a aula fora do ar fica sem rótulo (o título continua).
 */
describe.skipIf(!accessRightsDatabaseUrl)('Rótulo da aula nas conversas (lote 6)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('aula N pela ordem publicada; rascunho, arquivada e módulo arquivado ficam sem rótulo', async () => {
    const { db, sql } = database.connection
    const course = randomUUID()
    await sql`insert into members.courses (id, slug, title, audience, status, created_at, updated_at)
      values (${course}, ${`rotulo-${course}`}, 'Curso', 'adult', 'published', now(), now())`
    const moduleOf = async (sortOrder: number, archived = false) => {
      const id = randomUUID()
      await sql`insert into members.modules (id, course_id, title, sort_order, archived_at, created_at, updated_at)
        values (${id}, ${course}, ${`M${sortOrder}`}, ${sortOrder}, ${archived ? new Date().toISOString() : null}, now(), now())`
      return id
    }
    const lessonOf = async (
      moduleId: string,
      sortOrder: number,
      title: string,
      { published = true, archived = false } = {},
    ) => {
      const id = randomUUID()
      await sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, archived_at, created_at, updated_at)
        values (${id}, ${moduleId}, ${course}, ${`aula-${id}`}, ${title}, ${sortOrder}, ${published}, ${archived ? new Date().toISOString() : null}, now(), now())`
      return id
    }
    // Inseridos fora de ordem: quem decide é a ordem do módulo e da aula.
    const second = await moduleOf(1)
    const first = await moduleOf(0)
    const gone = await moduleOf(2, true)
    const third = await lessonOf(second, 0, 'Terceira')
    const draft = await lessonOf(first, 1, 'Rascunho', { published: false })
    const one = await lessonOf(first, 0, 'Primeira')
    const two = await lessonOf(first, 2, 'Segunda')
    const archived = await lessonOf(first, 3, 'Arquivada', { archived: true })
    const inGone = await lessonOf(gone, 0, 'No módulo arquivado')

    const labels = await db.transaction((tx) =>
      readLessonLabels(tx, [one, two, third, draft, archived, inGone, null, one, randomUUID()]),
    )
    expect(labels.size).toBe(6)
    expect(labels.get(one)).toEqual({ label: 'aula 1', title: 'Primeira' })
    expect(labels.get(two)).toEqual({ label: 'aula 2', title: 'Segunda' })
    expect(labels.get(third)).toEqual({ label: 'aula 3', title: 'Terceira' })
    expect(labels.get(draft)).toEqual({ label: null, title: 'Rascunho' })
    expect(labels.get(archived)).toEqual({ label: null, title: 'Arquivada' })
    expect(labels.get(inGone)).toEqual({ label: null, title: 'No módulo arquivado' })
    expect((await db.transaction((tx) => readLessonLabels(tx, [null, undefined]))).size).toBe(0)
  })
})
