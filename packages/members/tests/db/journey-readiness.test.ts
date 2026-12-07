import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { prepareContentReadinessTables } from './content-readiness-fixture'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase()
describe.skipIf(!url)('journey authoring readiness (Postgres)', () => {
  let conn: DbConnection
  let repo: DrizzleContentAdminRepository
  const ownedCourses: string[] = []
  beforeAll(async () => {
    if (!url) throw new Error('Missing test database')
    conn = createDbConnection(url)
    await prepareContentReadinessTables(conn)
    // O publisher qualifica a Publicação na mesma TX: o harness precisa do schema real dela.
    await conn.sql.begin(async (transaction) => {
      await transaction`select pg_advisory_xact_lock(20261204, 235)`
      const [existing] = await transaction`select
        to_regclass('members.content_roles') as roles,
        to_regclass('members.editorial_items') as items,
        to_regclass('members.editorial_checks') as checks`
      if (existing?.roles && existing.items && existing.checks) return
      if (existing?.roles || existing?.items || existing?.checks)
        throw new Error('Schema editorial parcial no banco de teste.')
      const migration = await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0235_editorial_pipeline.sql',
          import.meta.url,
        ),
      ).text()
      for (const statement of migration.split('--> statement-breakpoint'))
        if (statement.trim()) await transaction.unsafe(statement)
    })
    repo = new DrizzleContentAdminRepository(conn.db)
  })
  afterAll(async () => {
    if (!conn) return
    for (const id of ownedCourses) {
      await conn.sql`delete from members.lesson_blocks where lesson_id in (select id from members.lessons where course_id = ${id})`
      await conn.sql`delete from members.lessons where course_id = ${id}`
      await conn.sql`delete from members.modules where course_id = ${id}`
      await conn.sql`delete from members.courses where id = ${id}`
    }
    await conn.close()
  })
  async function seed() {
    const course = await repo.createCourse({
      slug: `ready-${randomUUID()}`,
      title: 'Criar',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft',
      audience: 'kids',
      sequentialLock: false,
      videoBeforeActivity: false,
      workloadHours: 1,
      level: 'iniciante',
      track: '2d',
      modality: null,
      learner: null,
    })
    ownedCourses.push(course.id)
    const mod = await repo.createModule(course.id, { title: 'Mundo', summary: null })
    const lesson = await repo.createLesson(mod.id, course.id, {
      slug: 'publicar',
      title: 'Publicar',
      estimatedMinutes: null,
      isPublished: true,
    })
    const block = await repo.createBlock(lesson.id, 'studio', {
      kind: 'studio',
      initialProject: null,
      showcase: { enabled: true, title: 'Jogo' },
    })
    const published = { ...course, status: 'published' as const }
    await repo.updateCourse(published)
    return { course: { ...published, version: published.version + 1 }, mod, lesson, block }
  }
  // ⚠️ O fake copia o curso inteiro, então só aqui uma linha esquecida no Drizzle aparece
  // (full review de 03/10/2026): a caixa marcada que o PATCH responde 200 e não guarda.
  test('a opção vídeo antes da atividade passa pelo SQL: criar, editar e clonar', async () => {
    const guardada = async (id: string) =>
      (await conn.sql`select video_before_activity as v from members.courses where id = ${id}`)[0]
        ?.v
    const course = await repo.createCourse({
      slug: `video-antes-${randomUUID()}`,
      title: 'Primeiros passos',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft',
      audience: 'kids',
      sequentialLock: false,
      videoBeforeActivity: true,
      workloadHours: 1,
      level: 'iniciante',
      track: '2d',
      modality: null,
      learner: null,
    })
    ownedCourses.push(course.id)
    expect(course.videoBeforeActivity).toBe(true)
    expect(await guardada(course.id)).toBe(true)
    expect(await repo.updateCourse({ ...course, videoBeforeActivity: false })).toBe(true)
    expect(await guardada(course.id)).toBe(false)
    expect(
      await repo.updateCourse({
        ...course,
        version: course.version + 1,
        videoBeforeActivity: true,
      }),
    ).toBe(true)
    expect(await guardada(course.id)).toBe(true)
    const clone = await repo.cloneCourseTree(course.id, {
      expectedSourceVersion: course.version + 2,
      expectedSourceAudience: 'kids',
      slug: `video-antes-clone-${randomUUID()}`,
      title: 'Primeiros passos (adulto)',
      audience: 'adult',
      modality: 'recorded',
      learner: 'child',
    })
    if (!clone) throw new Error('O clone não nasceu')
    ownedCourses.push(clone.id)
    expect(clone.videoBeforeActivity).toBe(true)
    expect(await guardada(clone.id)).toBe(true)
  })

  // A carga horária do certificado (30/11/2026) tem a mesma armadilha: o `updateCourse` do Drizzle
  // precisa da linha no `.set`, e o clone precisa copiar a coluna.
  test('a carga horária passa pelo SQL: criar, editar e clonar', async () => {
    const guardada = async (id: string) =>
      (await conn.sql`select workload_hours as h from members.courses where id = ${id}`)[0]?.h
    const course = await repo.createCourse({
      slug: `carga-horaria-${randomUUID()}`,
      title: 'Curso com carga horária',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft',
      audience: 'kids',
      sequentialLock: false,
      videoBeforeActivity: false,
      workloadHours: null,
      level: 'iniciante',
      track: '2d',
      modality: null,
      learner: null,
    })
    ownedCourses.push(course.id)
    expect(course.workloadHours).toBe(1)
    expect(await guardada(course.id)).toBe(1)
    expect(await repo.updateCourse({ ...course, workloadHours: 12 })).toBe(true)
    expect(await guardada(course.id)).toBe(12)
    const clone = await repo.cloneCourseTree(course.id, {
      expectedSourceVersion: course.version + 1,
      expectedSourceAudience: 'kids',
      slug: `carga-horaria-clone-${randomUUID()}`,
      title: 'Curso com carga horária (adulto)',
      audience: 'adult',
      modality: 'recorded',
      learner: 'child',
    })
    if (!clone) throw new Error('O clone não nasceu')
    ownedCourses.push(clone.id)
    expect(clone.workloadHours).toBe(12)
    expect(await guardada(clone.id)).toBe(12)
  })

  // Lote FC1: a trava do Mural saiu. A última atividade de publicação de um curso Kids publicado
  // pode sair, por qualquer caminho (bloco, aula despublicada, aula ou módulo apagado, em breve).
  test('a última atividade de publicação de um curso Kids publicado pode sair', async () => {
    const { lesson, block } = await seed()
    expect(await repo.updateBlock(block.id, 'coming_soon', { kind: 'coming_soon' })).not.toBeNull()
    expect(await repo.updateLesson(lesson.id, { ...lesson, isPublished: false })).not.toBeNull()
    expect(await repo.deleteLesson(lesson.id)).toBe(true)
    const other = await seed()
    expect(await repo.deleteBlock(other.block.id)).toBe(true)
    expect(await repo.deleteModule(other.mod.id)).toBe(true)
  })
})
