import { expect, mock, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')

test('clientes de curso preservam consulta/readonly e não mandam proprietário ou estado comercial', async () => {
  const calls: unknown[] = [],
    stopped = new Error('Transporte observado, sem resposta fictícia.'),
    read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
      calls.push([path, options])
      throw stopped
    },
    members = createMembersClient(
      { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
      { audience: 'adult' },
    )
  for (const operation of [
    () => members.listMyCourses(),
    () => members.listParentCourses(),
    () => members.listParentCatalog(),
    () => members.getMyCourse('curso nome'),
    () => members.getMyCourseReadonly('curso nome'),
    () => members.getMyCourse('curso nome', { parents: true }),
    () => members.getMyCourseReadonly('curso nome', { parents: true }),
    () => members.getLesson('curso nome', 'aula 1'),
    () => members.getLesson('curso nome', 'aula 1', { parents: true }),
    () => members.getCourseProgress('curso nome'),
    () => members.getCourseRating('curso nome'),
    () => members.saveCourseRating('curso nome', { rating: 4, comment: 'Minha opinião' }),
  ])
    expect(
      await operation().then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBe(stopped)
  expect(calls).toEqual([
    ['/members/courses', { query: { audience: 'adult' } }],
    // Curso para pais é do catálogo Kids, também quando o Família (vitrine adulta) lê.
    ['/members/courses', { query: { audience: 'kids', learner: 'parents' } }],
    ['/members/catalog', { query: { audience: 'kids', learner: 'parents' } }],
    ['/members/courses/curso%20nome', { query: { audience: 'adult' } }],
    ['/members/courses/curso%20nome', { query: { audience: 'adult' } }],
    // O curso para pais vai sem `?audience=adult`: o Members só abre ali `learner: parents`.
    ['/members/courses/curso%20nome', undefined],
    ['/members/courses/curso%20nome', undefined],
    ['/members/courses/curso%20nome/lessons/aula%201', { query: { audience: 'adult' } }],
    ['/members/courses/curso%20nome/lessons/aula%201', undefined],
    ['/members/courses/curso%20nome/progress', undefined],
    ['/members/courses/curso%20nome/rating', undefined],
    [
      '/members/courses/curso%20nome/rating',
      { method: 'PUT', body: { rating: 4, comment: 'Minha opinião' } },
    ],
  ])
})
