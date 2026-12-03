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
    () => members.getMyCourse('curso nome'),
    () => members.getMyCourseReadonly('curso nome'),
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
    ['/members/courses', { query: { audience: 'adult', learner: 'parents' } }],
    ['/members/courses/curso%20nome', { query: { audience: 'adult' } }],
    ['/members/courses/curso%20nome', { query: { audience: 'adult' } }],
    ['/members/courses/curso%20nome/progress', undefined],
    ['/members/courses/curso%20nome/rating', undefined],
    [
      '/members/courses/curso%20nome/rating',
      { method: 'PUT', body: { rating: 4, comment: 'Minha opinião' } },
    ],
  ])
})
