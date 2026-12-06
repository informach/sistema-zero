import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { QUALIFICATION_CHECKS } from '@sistemazero/core/editorial'
import { EditorialService } from '../../src/application/editorial/editorial.service'
import {
  DrizzleEditorialRepository,
  DrizzleEditorialTargetStatus,
} from '../../src/infrastructure/persistence/drizzle/editorial.repository'
import { DrizzleLessonDraftRepository } from '../../src/infrastructure/persistence/drizzle/lesson-draft.repository'
import { readLiveQualificationMatrix } from '../../src/infrastructure/persistence/drizzle/live-qualification.reader'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { parsePublishedLessonBlock } from '../../src/interfaces/http/lesson-draft.dtos'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const rejection = (operation: PromiseLike<unknown>) =>
  operation.then(
    () => null,
    (error: unknown) => error,
  )

/**
 * Esteira de publicação (melhoria do admin, Lote 8) no PostgreSQL real, com a migration oficial:
 * versão, item publicado travado, conferências por item e quem faz cada conteúdo.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Publicação no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleEditorialRepository
  const helena = { userId: randomUUID(), name: 'Helena' }
  const julio = { userId: randomUUID(), name: 'Júlio' }
  const now = new Date('2026-12-03T12:00:00.000Z')

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleEditorialRepository(database.connection.db)
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('cria, muda com versão, marca conferências e trava depois de publicado', async () => {
    const courseId = randomUUID()
    await database.connection.db.insert(courses).values({
      id: courseId,
      slug: `editorial-board-${courseId}`,
      title: 'Curso publicado para fechamento no quadro',
      audience: 'adult',
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    const item = await repository.create(
      {
        kind: 'curso',
        title: 'Vilão em aliado',
        audience: 'adult',
        target: { kind: 'course', id: courseId, parentId: null },
        author: helena,
        reviewer: julio,
        dueOn: '2026-12-20',
        origin: 'Pauta da semana',
        notes: null,
      },
      helena,
      now,
    )
    expect(item.stage).toBe('pauta')
    expect(item.dueOn).toBe('2026-12-20')
    const moved = await repository.update(
      item.id,
      { version: item.version, stage: 'qualificacao' },
      { now },
    )
    expect(moved?.version).toBe(2)
    expect(
      await repository.update(item.id, { version: item.version, title: 'Versão velha' }, { now }),
    ).toBeNull()
    const checked = await repository.setCheck(
      item.id,
      'revisao_final',
      { done: true, by: julio, note: 'Conferido' },
      now,
    )
    expect(checked?.checks.map((check) => check.key)).toEqual(['revisao_final'])
    const again = await repository.setCheck(
      item.id,
      'revisao_final',
      { done: true, by: julio, note: 'De novo' },
      now,
    )
    expect(again?.checks).toHaveLength(1)
    expect(again?.checks[0]?.note).toBe('De novo')
    expect(await repository.openByTarget('course', courseId)).toHaveLength(1)
    // O fechamento real pelo quadro recusa a lista incompleta.
    expect(
      await rejection(repository.update(item.id, { version: 2, stage: 'publicado' }, { now })),
    ).toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
    for (const check of QUALIFICATION_CHECKS.curso)
      if (check.key !== 'revisao_final')
        await repository.setCheck(item.id, check.key, { done: true, by: helena, note: null }, now)
    expect(
      (await repository.update(item.id, { version: 2, stage: 'publicado' }, { now }))?.stage,
    ).toBe('publicado')
    expect(await repository.openByTarget('course', courseId)).toHaveLength(0)
    expect(
      await repository.setCheck(item.id, 'materiais', { done: true, by: julio, note: null }, now),
    ).toBeNull()
    const published = await repository.get(item.id)
    expect(published?.stage).toBe('publicado')
    expect(published?.publishedAt).toBe(now.toISOString())
    const { items } = await repository.list({
      publishedSince: new Date(now.getTime() - 86_400_000),
      limit: 50,
    })
    expect(items.some((candidate) => candidate.id === item.id)).toBe(true)
  })

  test('aparelho depois de publicado e a matriz da oficina presencial (Etapa 4)', async () => {
    const db = database.connection.db
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID()
    await db.insert(courses).values({
      id: courseId,
      slug: `oficina-tablet-${courseId}`,
      title: 'Oficina no tablet',
      audience: 'kids',
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessons).values({
      id: lessonId,
      courseId,
      moduleId,
      slug: `aula-${lessonId}`,
      title: 'Aula com Estúdio',
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessonBlocks).values({
      id: randomUUID(),
      lessonId,
      kind: 'studio',
      sortOrder: 0,
      content: { kind: 'studio', initialProject: null } as never,
    })
    const item = await repository.create(
      {
        kind: 'curso',
        title: 'Oficina no tablet',
        audience: 'kids',
        target: { kind: 'course', id: courseId, parentId: null },
        author: helena,
        reviewer: julio,
        dueOn: null,
        origin: null,
        notes: null,
      },
      helena,
      now,
    )
    expect((await readLiveQualificationMatrix(db, courseId)).studio).toEqual({
      used: true,
      tablet: false,
    })
    for (const check of QUALIFICATION_CHECKS.curso)
      await repository.setCheck(
        item.id,
        check.key,
        { done: true, by: check.key === 'revisao_final' ? julio : helena, note: null },
        now,
      )
    await repository.update(item.id, { version: item.version, stage: 'publicado' }, { now })
    // Publicado: a lista trava, a conferência de aparelho ainda entra.
    expect(await repository.setCheck(item.id, 'materiais', { done: false }, now)).toBeNull()
    expect(
      (
        await repository.setCheck(
          item.id,
          'tablet_estudio',
          { done: true, by: helena, note: null },
          now,
          { allowPublished: true },
        )
      )?.checks.some((check) => check.key === 'tablet_estudio'),
    ).toBe(true)
    const matrix = await readLiveQualificationMatrix(db, courseId)
    expect(matrix.studio).toEqual({ used: true, tablet: true })
    expect(matrix.pinta).toEqual({ used: false, tablet: false })
  })

  test('o banco recusa alvo sem pai, autor sem nome e publicado sem data', async () => {
    const sql = database.connection.sql
    expect(
      await rejection(sql`insert into members.editorial_items (kind, title, target_kind, target_id, created_by_user_id, created_by_name)
          values ('aula', 'Aula sem curso', 'lesson', ${randomUUID()}, ${helena.userId}, 'Helena')`),
    ).toBeInstanceOf(Error)
    expect(
      await rejection(sql`insert into members.editorial_items (kind, title, author_user_id, created_by_user_id, created_by_name)
          values ('aula', 'Aula sem nome', ${helena.userId}, ${helena.userId}, 'Helena')`),
    ).toBeInstanceOf(Error)
    expect(
      await rejection(sql`insert into members.editorial_items (kind, title, stage, created_by_user_id, created_by_name)
          values ('aula', 'Aula publicada', 'publicado', ${helena.userId}, 'Helena')`),
    ).toBeInstanceOf(Error)
  })

  test('quem faz e quem revisa troca o conjunto inteiro', async () => {
    const targetId = randomUUID()
    await repository.replaceContentRoles(
      {
        targetKind: 'course',
        targetId,
        roles: [
          { person: helena, role: 'autor' },
          { person: julio, role: 'revisor' },
        ],
      },
      helena.userId,
      now,
    )
    const replaced = await repository.replaceContentRoles(
      { targetKind: 'course', targetId, roles: [{ person: julio, role: 'autor' }] },
      helena.userId,
      now,
    )
    expect(replaced.roles).toEqual([{ person: julio, role: 'autor' }])
    expect((await repository.contentRoles('course', targetId)).roles).toHaveLength(1)
  })

  test('trocar quem fez para quem revisou apaga a revisão final, sob a trava do item', async () => {
    const item = await repository.create(
      {
        kind: 'aula',
        title: 'Aula do farol',
        audience: null,
        target: null,
        author: helena,
        reviewer: null,
        dueOn: null,
        origin: null,
        notes: null,
      },
      helena,
      now,
    )
    expect(
      await rejection(
        repository.setCheck(item.id, 'revisao_final', { done: true, by: helena, note: null }, now),
      ),
    ).toMatchObject({ code: 'EDITORIAL_SAME_REVIEWER' })
    await repository.setCheck(item.id, 'revisao_final', { done: true, by: julio, note: null }, now)
    const swapped = await repository.update(
      item.id,
      { version: item.version, author: julio },
      { now },
    )
    expect(swapped?.checks).toEqual([])
  })

  test('o rascunho da aula publica só qualificado, fecha o item e a repetição não confere de novo', async () => {
    const db = database.connection.db
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID()
    await db.insert(courses).values({
      id: courseId,
      slug: `publicacao-${courseId}`,
      title: 'Curso da Publicação',
      audience: 'kids',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'aula',
      title: 'Aula nova',
      sortOrder: 0,
      isPublished: false,
      createdAt: now,
      updatedAt: now,
    })
    const targets = new DrizzleEditorialTargetStatus(db)
    const service = new EditorialService(repository, { targets })
    const drafts = new DrizzleLessonDraftRepository(db, parsePublishedLessonBlock)
    const actor = { userId: helena.userId, name: helena.name, role: 'admin' }
    const item = await service.create(actor, {
      kind: 'aula',
      title: 'Aula nova',
      target: { kind: 'lesson', id: lessonId, parentId: courseId },
      author: helena,
    })
    expect(await targets.isLive('lesson', lessonId)).toBe(false)
    const draft = await drafts.read(lessonId)
    expect(
      await rejection(drafts.publish(lessonId, helena.userId, draft.revision, randomUUID(), [])),
    ).toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
    for (const check of QUALIFICATION_CHECKS.aula)
      await service.setCheck(
        check.key === 'revisao_final' ? { ...julio, role: 'staff' } : actor,
        item.id,
        check.key,
        { done: true },
      )
    const operationId = randomUUID()
    await drafts.publish(lessonId, helena.userId, draft.revision, operationId, [])
    expect(await targets.isLive('lesson', lessonId)).toBe(true)
    expect((await service.get(item.id)).stage).toBe('publicado')
    // A repetição do mesmo pedido devolve o guardado, mesmo com um item novo e aberto na aula.
    await service.create(actor, {
      kind: 'correcao',
      title: 'Correção que chegou depois',
      target: { kind: 'lesson', id: lessonId, parentId: courseId },
    })
    await drafts.publish(lessonId, helena.userId, draft.revision, operationId, [])
  })

  test('a lista só dos cursos do professor filtra na consulta, antes do teto (Lote 16)', async () => {
    const mine = randomUUID()
    const other = randomUUID()
    const base = {
      audience: 'adult' as const,
      author: helena,
      reviewer: julio,
      dueOn: null,
      origin: null,
      notes: null,
    }
    const course = await repository.create(
      {
        ...base,
        kind: 'curso',
        title: 'Do meu curso',
        target: { kind: 'course', id: mine, parentId: null },
      },
      helena,
      now,
    )
    const lesson = await repository.create(
      {
        ...base,
        kind: 'aula',
        title: 'Aula do meu curso',
        target: { kind: 'lesson', id: randomUUID(), parentId: mine },
      },
      helena,
      now,
    )
    await repository.create(
      {
        ...base,
        kind: 'curso',
        title: 'De outro curso',
        target: { kind: 'course', id: other, parentId: null },
      },
      helena,
      now,
    )
    const scoped = await repository.list({
      publishedSince: new Date(now.getTime() - 30 * 86_400_000),
      limit: 1,
      courseIds: [mine],
    })
    // Com teto 1, o item que aparece é do curso dele (o de outro curso não ocupa a vaga).
    expect(scoped.items.map((item) => item.id)).toHaveLength(1)
    expect([course.id, lesson.id].includes(scoped.items[0]?.id ?? '')).toBe(true)
    expect(scoped.capped).toBe(true)
    const all = await repository.list({
      publishedSince: new Date(now.getTime() - 30 * 86_400_000),
      limit: 500,
      courseIds: [mine],
    })
    expect(all.items.map((item) => item.title).sort()).toEqual([
      'Aula do meu curso',
      'Do meu curso',
    ])
    expect(
      (await repository.list({ publishedSince: now, limit: 500, courseIds: [] })).items,
    ).toEqual([])
  })
})
