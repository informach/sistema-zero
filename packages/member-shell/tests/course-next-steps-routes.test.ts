import { expect, mock, test } from 'bun:test'
import { PutCourseNextStepBodySchema } from '@sistemazero/core/learning-identity'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')
const { createShellRoutes } = await import('../src/routes')

/** Onde parei e ideia para casa (Mesa da família, lote 4). */
const USER = {
  id: 'user-1',
  email: 'adulto@example.com',
  firstName: 'Adulto',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const READONLY = {
  ...USER,
  act: { sub: 'admin-1', email: 'admin@example.com', mode: 'readonly' as const },
}
const AT = '2026-12-16T12:00:00.000Z'
const params = (slug: string) => ({ params: Promise.resolve({ slug }) })
const patch = (body: unknown) =>
  new Request('https://familia.test/api', {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

test('cliente: lista sem refresh no SSR, lista com refresh e PATCH da ideia', async () => {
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
      { audience: 'adult' },
    )
  for (const operation of [
    () => members.listCourseNextStepsReadonly(),
    () => members.listCourseNextSteps(),
    () => members.markCourseIdeaDone('curso nome', { done: true }),
    () =>
      members.putCourseNextStep('curso-a', {
        text: 'Uma ideia',
        lessonId: null,
        spoken: false,
        kind: 'ideia',
      }),
  ])
    expect(
      await operation().then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBe(stopped)
  expect(calls).toEqual([
    ['readonly', '/members/courses/next-steps', undefined],
    ['fetch', '/members/courses/next-steps', undefined],
    [
      'fetch',
      '/members/courses/curso%20nome/next-step/idea',
      { method: 'PATCH', body: { done: true } },
    ],
    [
      'fetch',
      '/members/courses/curso-a/next-step',
      { method: 'PUT', body: { text: 'Uma ideia', lessonId: null, spoken: false, kind: 'ideia' } },
    ],
  ])
})

test('rotas: a lista e o marcar repassam status e corpo do members, sem cache', async () => {
  const seen: unknown[] = []
  const entry = {
    kind: 'ideia',
    courseId: '11111111-1111-4111-8111-111111111111',
    courseSlug: 'curso-a',
    courseTitle: 'Curso A',
    lessonId: null,
    lessonNumber: null,
    lessonTitle: null,
    text: 'Uma ideia',
    spoken: false,
    updatedAt: AT,
    doneAt: null,
  }
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members: {
      listCourseNextSteps: async () => {
        seen.push('list')
        return { status: 200, body: { nextSteps: [entry] } }
      },
      markCourseIdeaDone: async (slug: string, body: { done: boolean }) => {
        seen.push([slug, body])
        return slug === 'sem-ideia'
          ? { status: 404, body: { error: { code: 'COURSE_IDEA_NOT_FOUND' } } }
          : {
              status: 200,
              body: {
                nextStep: {
                  text: 'Uma ideia',
                  lessonId: null,
                  spoken: false,
                  updatedAt: AT,
                  kind: 'ideia',
                  doneAt: body.done ? AT : null,
                },
              },
            }
      },
      putCourseNextStep: async (slug: string, body: unknown) => {
        seen.push(['put', slug, body])
        return { status: 200, body: { nextStep: null } }
      },
    },
  } as never)

  const list = await routes.courseNextSteps.GET()
  expect(list.status).toBe(200)
  expect(list.headers.get('cache-control')).toBe('private, no-store')
  expect(await list.json()).toEqual({ nextSteps: [entry] })

  const done = await routes.courseIdeaDone.PATCH(patch({ done: true }), params('curso-a'))
  expect(done.status).toBe(200)
  expect(done.headers.get('cache-control')).toBe('private, no-store')
  expect((await done.json()).nextStep.doneAt).toBe(AT)
  const missing = await routes.courseIdeaDone.PATCH(patch({ done: false }), params('sem-ideia'))
  expect(missing.status).toBe(404)

  // A ideia é gravada pelo PUT de sempre, com o tipo.
  const put = await routes.courseNextStep.PUT(
    new Request('https://familia.test/api', {
      method: 'PUT',
      body: JSON.stringify({ text: 'Uma ideia', lessonId: null, kind: 'ideia' }),
    }),
    params('curso-a'),
  )
  expect(put.status).toBe(200)
  expect(seen).toEqual([
    'list',
    ['curso-a', { done: true }],
    ['sem-ideia', { done: false }],
    ['put', 'curso-a', { text: 'Uma ideia', lessonId: null, spoken: false, kind: 'ideia' }],
  ])
})

test('rotas: corpo inválido é 400 e o suporte somente-leitura não marca (403 antes do members)', async () => {
  let writes = 0
  const members = {
    markCourseIdeaDone: async () => {
      writes++
      return { status: 200, body: { nextStep: null } }
    },
  }
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members,
  } as never)
  for (const body of [{}, { done: 'sim' }, { done: true, extra: 1 }])
    expect((await routes.courseIdeaDone.PATCH(patch(body), params('curso-a'))).status).toBe(400)
  const readonly = createShellRoutes({
    session: { getSession: async () => READONLY },
    members,
  } as never)
  expect(
    (await readonly.courseIdeaDone.PATCH(patch({ done: true }), params('curso-a'))).status,
  ).toBe(403)
  expect(writes).toBe(0)
})

test('apagar pelo Família preserva a string vazia entre as duas validações HTTP', async () => {
  const bodies: unknown[] = []
  const send = async <T>(_path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    bodies.push(options?.body)
    return { status: 200, body: { nextStep: null } as T }
  }
  const members = createMembersClient(
    { gatewayFetch: send, gatewayFetchReadonly: send, gatewayFetchHmac: send },
    { audience: 'adult' },
  )
  const routes = createShellRoutes({ session: { getSession: async () => USER }, members } as never)
  for (const extra of [{}, { kind: 'ideia' }] as const) {
    const response = await routes.courseNextStep.PUT(
      new Request('https://familia.test/api', {
        method: 'PUT',
        body: JSON.stringify({ text: '   ', lessonId: null, ...extra }),
      }),
      params('curso-a'),
    )
    expect(response.status).toBe(200)
    const sent = bodies.at(-1)
    expect(sent).toEqual({ text: '', lessonId: null, spoken: false, ...extra })
    expect(PutCourseNextStepBodySchema.parse(sent)).toEqual({
      text: null,
      lessonId: null,
      spoken: false,
      ...extra,
    })
  }
})
