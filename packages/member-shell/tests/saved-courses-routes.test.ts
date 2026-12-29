import { expect, mock, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')
const { createShellRoutes } = await import('../src/routes')

const USER = {
  id: 'user-1',
  email: 'aluno@example.com',
  firstName: 'Aluno',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const READONLY = {
  ...USER,
  act: { sub: 'admin-1', email: 'admin@example.com', mode: 'readonly' as const },
}
const SAVED_AT = '2026-12-04T12:00:00.000Z'
const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

test('Minha lista: cliente usa leitura sem refresh no SSR e PUT/DELETE sem corpo', async () => {
  const calls: unknown[] = [],
    stopped = new Error('Transporte observado.'),
    record =
      (kind: string) =>
      async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
        calls.push([kind, path, options])
        throw stopped
      },
    members = createMembersClient(
      {
        gatewayFetch: record('fetch'),
        gatewayFetchReadonly: record('readonly'),
        gatewayFetchHmac: record('hmac'),
      },
      { audience: 'kids' },
    )
  for (const operation of [
    () => members.listSavedCoursesReadonly(),
    () => members.listSavedCourses(),
    () => members.saveCourse('curso nome'),
    () => members.unsaveCourse('curso nome'),
  ])
    expect(
      await operation().then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBe(stopped)
  expect(calls).toEqual([
    ['readonly', '/members/courses/saved', undefined],
    ['fetch', '/members/courses/saved', undefined],
    ['fetch', '/members/courses/curso%20nome/saved', { method: 'PUT' }],
    ['fetch', '/members/courses/curso%20nome/saved', { method: 'DELETE' }],
  ])
})

test('Minha lista: rotas repassam status e corpo do members', async () => {
  const seen: string[] = []
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members: {
      listSavedCourses: async () => {
        seen.push('list')
        return {
          status: 200,
          body: { courses: [{ courseId: 'c-1', courseSlug: 'curso-a', savedAt: SAVED_AT }] },
        }
      },
      saveCourse: async (slug: string) => {
        seen.push(`save:${slug}`)
        return slug === 'sumiu'
          ? { status: 404, body: { error: { code: 'COURSE_NOT_FOUND' } } }
          : { status: 200, body: { saved: true, savedAt: SAVED_AT } }
      },
      unsaveCourse: async (slug: string) => {
        seen.push(`unsave:${slug}`)
        return { status: 200, body: { saved: false } }
      },
    },
  } as never)

  const list = await routes.savedCourses.GET()
  expect(list.status).toBe(200)
  expect(await list.json()).toEqual({
    courses: [{ courseId: 'c-1', courseSlug: 'curso-a', savedAt: SAVED_AT }],
  })
  const saved = await routes.savedCourse.PUT(
    new Request('https://kids.test/api'),
    params('curso-a'),
  )
  expect(saved.status).toBe(200)
  expect(await saved.json()).toEqual({ saved: true, savedAt: SAVED_AT })
  const missing = await routes.savedCourse.PUT(
    new Request('https://kids.test/api'),
    params('sumiu'),
  )
  expect(missing.status).toBe(404)
  const removed = await routes.savedCourse.DELETE(
    new Request('https://kids.test/api'),
    params('curso-a'),
  )
  expect(removed.status).toBe(200)
  expect(await removed.json()).toEqual({ saved: false })
  expect(seen).toEqual(['list', 'save:curso-a', 'save:sumiu', 'unsave:curso-a'])
})

test('Minha lista: suporte somente-leitura não grava nem tira (403 antes do members)', async () => {
  let writes = 0
  const routes = createShellRoutes({
    session: { getSession: async () => READONLY },
    members: {
      saveCourse: async () => {
        writes++
        return { status: 200, body: { saved: true, savedAt: SAVED_AT } }
      },
      unsaveCourse: async () => {
        writes++
        return { status: 200, body: { saved: false } }
      },
    },
  } as never)
  for (const res of [
    await routes.savedCourse.PUT(new Request('https://kids.test/api'), params('curso-a')),
    await routes.savedCourse.DELETE(new Request('https://kids.test/api'), params('curso-a')),
  ]) {
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ error: { code: 'IMPERSONATION_READONLY' } })
  }
  expect(writes).toBe(0)
})

test('Próximo passo do adulto: o PUT valida a frase e repassa; suporte não grava', async () => {
  const seen: unknown[] = []
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members: {
      getCourseNextStep: async (slug: string) => {
        seen.push(['get', slug])
        return { status: 200, body: { nextStep: null } }
      },
      putCourseNextStep: async (slug: string, body: unknown) => {
        seen.push(['put', slug, body])
        return {
          status: 200,
          body: {
            nextStep: { text: 'Testar', lessonId: null, spoken: false, updatedAt: SAVED_AT },
          },
        }
      },
    },
  } as never)
  const read = await routes.courseNextStep.GET(
    new Request('https://familia.test/api'),
    params('vilao'),
  )
  expect(await read.json()).toEqual({ nextStep: null })
  const put = await routes.courseNextStep.PUT(
    new Request('https://familia.test/api', {
      method: 'PUT',
      body: JSON.stringify({ text: '  Testar  ', lessonId: null }),
    }),
    params('vilao'),
  )
  expect(put.status).toBe(200)
  const invalid = await routes.courseNextStep.PUT(
    new Request('https://familia.test/api', { method: 'PUT', body: '{"text":1}' }),
    params('vilao'),
  )
  expect(invalid.status).toBe(400)
  expect(seen).toEqual([
    ['get', 'vilao'],
    ['put', 'vilao', { text: 'Testar', lessonId: null, spoken: false }],
  ])

  const readonly = createShellRoutes({
    session: { getSession: async () => READONLY },
    members: {
      putCourseNextStep: async () => {
        throw new Error('não deveria gravar')
      },
    },
  } as never)
  const blocked = await readonly.courseNextStep.PUT(
    new Request('https://familia.test/api', {
      method: 'PUT',
      body: JSON.stringify({ text: 'x', lessonId: null }),
    }),
    params('vilao'),
  )
  expect(blocked.status).toBe(403)
})
