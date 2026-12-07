import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CourseAdminService } from '../../src/application/content-admin/content-admin.service'
import {
  buildApp,
  grantAllCourses,
  grantAllKidsCourses,
  grantLifetime,
  seedSampleCourse,
} from '../helpers'

/**
 * Lote FC1 (07/12/2026): os cursos que vieram do seed da Jornada do Criador seguem como cursos
 * comuns. As aulas planejadas (`metadata.creatorSeed`) não são mais conferidas, e nenhuma resposta
 * traz o currículo da Jornada nem a trava.
 */
function setup(audience: 'kids' | 'adult') {
  const ctx = buildApp()
  const accountId = randomUUID()
  const userId = audience === 'kids' ? randomUUID() : accountId
  const suffix = audience === 'adult' ? '-adulto' : ''
  const extra = seedSampleCourse(ctx.courses, `cade-todo-mundo${suffix}`, 'published', audience)
  const headers: Record<string, string> =
    audience === 'kids'
      ? {
          'x-auth-user-id': userId,
          'x-auth-account-id': accountId,
          'x-auth-kids-context': 'student',
        }
      : { 'x-auth-user-id': userId }
  if (audience === 'kids') ctx.kidsJourneySnapshots.owners.set(userId, accountId)
  const request = (path: string) =>
    ctx.app.handle(
      new Request(
        `http://localhost/members/${path}${path.includes('?') ? '&' : '?'}audience=${audience}`,
        { headers },
      ),
    )
  return { ...ctx, accountId, userId, extra, request }
}

function seeded(ctx: ReturnType<typeof setup>) {
  const current = ctx.courses.courses.find((course) => course.id === ctx.extra.courseId)!
  const lessons = ctx.courses.lessons.filter((lesson) => lesson.courseId === current.id)
  current.metadata = {
    creatorSeed: {
      key: 'faisca-missao',
      version: '2026-10-25',
      outlineHash: 'a'.repeat(64),
      requiredLessonIds: lessons.map((lesson) => lesson.id),
    },
  }
  return { current, lessons }
}

test('as aulas planejadas do seed não travam mais a publicação nem a exclusão', async () => {
  const ctx = setup('kids')
  const { current, lessons } = seeded(ctx)
  current.status = 'draft'
  lessons[1]!.isPublished = false
  const service = new CourseAdminService(ctx.courses, ctx.courses)
  const published = await service.update(current.id, {
    ...current,
    status: 'published',
    salesPageUrl: null,
  })
  expect(published.status).toBe('published')
  // O marcador do seed fica no curso (a regra única do banco o lê para a distribuição).
  expect(ctx.courses.courses.find((course) => course.id === current.id)?.metadata).toEqual(
    current.metadata,
  )
  expect('creatorPlanning' in published).toBe(false)
  // A aula planejada (em rascunho) pode ser excluída.
  const removed = await ctx.app.handle(
    new Request(`http://localhost/members/admin/lessons/${lessons[1]!.id}`, { method: 'DELETE' }),
  )
  expect(removed.status).toBe(200)
  expect(ctx.courses.lessons.some((lesson) => lesson.id === lessons[1]!.id)).toBe(false)
})

for (const audience of ['kids', 'adult'] as const) {
  test(`${audience}: o curso do seed abre pela assinatura sem currículo nem trava`, async () => {
    const ctx = setup(audience)
    seeded(ctx)
    ;(audience === 'kids' ? grantAllKidsCourses : grantAllCourses)(ctx.entitlements, {
      userId: ctx.accountId,
    })
    const response = await ctx.request(`courses/${ctx.extra.slug}`)
    expect(response.status).toBe(200)
    const detail = (await response.json()) as Record<string, unknown>
    expect(detail.accessReason).toBe('journey')
    expect('curriculum' in detail).toBe(false)
    expect('careerLock' in detail).toBe(false)
    const catalog = await (await ctx.request('catalog')).json()
    const card = catalog.courses.find(
      (course: { courseSlug: string }) => course.courseSlug === ctx.extra.slug,
    )
    expect(card).toMatchObject({ hasAccess: true })
    expect('curriculum' in card).toBe(false)
    expect('careerLock' in card).toBe(false)
  })

  test(`${audience}: a compra do curso abre o Cadê com e sem chave-mestra; a da assinatura também`, async () => {
    const ctx = setup(audience)
    grantLifetime(ctx.entitlements, {
      userId: ctx.accountId,
      courseRef: ctx.extra.slug,
      subscriptionId: randomUUID(),
    })
    expect((await ctx.request(`courses/${ctx.extra.slug}`)).status).toBe(200)
    grantLifetime(ctx.entitlements, {
      userId: ctx.accountId,
      courseRef: ctx.extra.slug,
      key: `independent:${randomUUID()}`,
    })
    expect((await ctx.request(`courses/${ctx.extra.slug}`)).status).toBe(200)
    ;(audience === 'kids' ? grantAllKidsCourses : grantAllCourses)(ctx.entitlements, {
      userId: ctx.accountId,
    })
    expect((await ctx.request(`courses/${ctx.extra.slug}`)).status).toBe(200)
    const catalog = await (await ctx.request('catalog')).json()
    expect(
      catalog.courses.find(
        (course: { courseSlug: string }) => course.courseSlug === ctx.extra.slug,
      ),
    ).toMatchObject({ accessReason: 'manual-grant' })
  })
}
