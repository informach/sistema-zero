import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SavedCoursesResponseSchema } from '@sistemazero/core/learning-identity'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

const USER = '11111111-1111-1111-1111-111111111111'
const adult = { 'x-auth-user-id': USER }

type App = ReturnType<typeof buildApp>['app']
const call = (app: App, method: string, path: string, headers: Record<string, string> = adult) =>
  app.handle(new Request(`http://localhost/members${path}`, { method, headers }))
const list = (app: App, headers?: Record<string, string>) =>
  call(app, 'GET', '/courses/saved', headers)
const save = (app: App, slug: string, headers?: Record<string, string>) =>
  call(app, 'PUT', `/courses/${slug}/saved`, headers)
const unsave = (app: App, slug: string, headers?: Record<string, string>) =>
  call(app, 'DELETE', `/courses/${slug}/saved`, headers)
const json = (res: Response): Promise<any> => res.json()

describe('Minha lista (proposta Família 1.8)', () => {
  test('guardar sem matrícula: 200, idempotente com o primeiro savedAt, não concede acesso', async () => {
    const { app, courses, savedCourses, entitlements, clockRef } = buildApp()
    const course = seedSampleCourse(courses)
    const first = await save(app, course.slug)
    expect(first.status).toBe(200)
    expect(first.headers.get('cache-control')).toBe('private, no-store')
    const firstBody = await json(first)
    expect(firstBody).toEqual({ saved: true, savedAt: clockRef.now.toISOString() })

    clockRef.now = new Date(clockRef.now.getTime() + 60_000)
    const again = await json(await save(app, course.slug))
    expect(again).toEqual(firstBody)
    expect(savedCourses.rows).toHaveLength(1)
    expect(savedCourses.rows[0]).toMatchObject({
      subjectKind: 'adult_account',
      subjectId: USER,
      creatorAccountSnapshotId: USER,
      courseId: course.courseId,
    })
    // Marcador não é matrícula: o curso continua fechado.
    expect(await entitlements.listActiveByUser(USER, clockRef.now)).toHaveLength(0)
    expect((await call(app, 'GET', `/courses/${course.slug}/progress`)).status).toBe(403)
  })

  test('tirar: 200 {saved:false}, idempotente, inclusive sem ter guardado', async () => {
    const { app, courses, savedCourses } = buildApp()
    const course = seedSampleCourse(courses)
    await save(app, course.slug)
    const removed = await unsave(app, course.slug)
    expect(removed.status).toBe(200)
    expect(await json(removed)).toEqual({ saved: false })
    expect(savedCourses.rows).toHaveLength(0)
    expect(await json(await unsave(app, course.slug))).toEqual({ saved: false })
  })

  test('lista: mais novo primeiro, formato do core, só do próprio sujeito', async () => {
    const { app, courses, clockRef } = buildApp()
    const a = seedSampleCourse(courses, 'curso-a')
    const b = seedSampleCourse(courses, 'curso-b')
    const c = seedSampleCourse(courses, 'curso-c')
    const t0 = clockRef.now.getTime()
    for (const [i, course] of [a, c, b].entries()) {
      clockRef.now = new Date(t0 + i * 1000)
      await save(app, course.slug)
    }
    const res = await list(app)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = SavedCoursesResponseSchema.parse(await json(res))
    expect(body.courses.map((item) => item.courseSlug)).toEqual(['curso-b', 'curso-c', 'curso-a'])
    expect(body.courses[0]).toEqual({
      courseId: b.courseId,
      courseSlug: 'curso-b',
      savedAt: new Date(t0 + 2000).toISOString(),
    })
    // Outra pessoa não vê a lista de ninguém.
    const other = { 'x-auth-user-id': randomUUID() }
    expect(await json(await list(app, other))).toEqual({ courses: [] })
  })

  test('curso invisível: 404 ao guardar e tirar; o que ficou invisível sai da lista (linha fica)', async () => {
    const { app, courses, savedCourses } = buildApp()
    const draft = seedSampleCourse(courses, 'curso-rascunho', 'draft')
    const visible = seedSampleCourse(courses, 'curso-visivel')
    const later = seedSampleCourse(courses, 'curso-depois')
    expect((await save(app, draft.slug)).status).toBe(404)
    expect((await save(app, 'nao-existe')).status).toBe(404)
    expect((await unsave(app, draft.slug)).status).toBe(404)
    expect(savedCourses.rows).toHaveLength(0)

    await save(app, visible.slug)
    await save(app, later.slug)
    const row = courses.courses.find((course) => course.id === later.courseId)
    if (!row) throw new Error('curso sumiu da fixture')
    row.status = 'draft'
    const body = await json(await list(app))
    expect(body.courses.map((item: { courseSlug: string }) => item.courseSlug)).toEqual([
      'curso-visivel',
    ])
    expect(savedCourses.rows).toHaveLength(2)
  })

  test('espaço do sujeito: adulto não guarda curso infantil; perfil de estudo só os infantis', async () => {
    const { app, courses } = buildApp()
    const kids = seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    const grown = seedSampleCourse(courses, 'curso-adulto')
    expect((await save(app, kids.slug)).status).toBe(404)

    const profile = randomUUID()
    const child = { 'x-auth-user-id': profile, 'x-auth-account-id': USER }
    expect((await save(app, grown.slug, child)).status).toBe(404)
    const saved = await save(app, kids.slug, child)
    expect(saved.status).toBe(200)
    expect((await json(await list(app, child))).courses).toEqual([
      expect.objectContaining({ courseId: kids.courseId, courseSlug: 'curso-kids' }),
    ])
    // A lista da criança não aparece para a conta responsável (namespace próprio).
    expect(await json(await list(app))).toEqual({ courses: [] })
  })

  test('recusas da classificação: suporte e prévia da equipe nunca leem nem gravam', async () => {
    const { app, courses, savedCourses, entitlements } = buildApp()
    const course = seedSampleCourse(courses)
    grantLifetime(entitlements, { userId: USER, courseRef: course.slug })
    const support = { ...adult, 'x-auth-impersonator-id': randomUUID() }
    const readonlySupport = { ...adult, 'x-auth-impersonation-mode': 'readonly' }
    const staff = { ...adult, 'x-auth-user-role': 'admin', 'x-consumer-id': 'admin-bff' }
    for (const headers of [support, readonlySupport, staff]) {
      expect((await save(app, course.slug, headers)).status).toBe(403)
      expect((await unsave(app, course.slug, headers)).status).toBe(403)
      expect((await list(app, headers)).status).toBe(403)
    }
    expect(savedCourses.rows).toHaveLength(0)
    // Sem identidade autenticada: 401, como a classificação.
    expect((await list(app, {})).status).toBe(401)
  })
})
