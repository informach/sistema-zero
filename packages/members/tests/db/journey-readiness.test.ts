import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const url = accessRightsDatabaseUrl ?? process.env.TEST_DATABASE_URL
describe.skipIf(!url)('journey authoring readiness (Postgres)', () => {
  let conn: DbConnection
  let repo: DrizzleContentAdminRepository
  let fixture: Awaited<ReturnType<typeof openAccessRightsDatabase>> | undefined
  beforeAll(async () => {
    if (!url) throw new Error('Missing test database')
    fixture = await openAccessRightsDatabase(url)
    conn = fixture.connection
    repo = new DrizzleContentAdminRepository(conn.db)
  }, 60_000)
  afterAll(async () => {
    await fixture?.close()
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
