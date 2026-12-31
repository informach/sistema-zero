import { expect, mock, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')

test.each([
  'adult',
  'kids',
] as const)('acompanhamento dos filhos usa o público kids também na experiência %s', async (audience) => {
  const ids = [crypto.randomUUID(), crypto.randomUUID()]
  const calls: unknown[] = []
  const stopped = new Error('Transporte observado, sem resposta fictícia.')
  const read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push([path, options])
    throw stopped
  }
  const members = createMembersClient(
    { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
    { audience },
  )

  await expect(members.getChildrenStats(ids)).rejects.toBe(stopped)
  expect(calls).toEqual([
    ['/members/parents/children-stats', { query: { audience: 'kids', profileIds: ids.join(',') } }],
  ])
})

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

test('consultas auxiliares Kids têm prazo no transporte e conservam readonly', async () => {
  const calls: { path: string; options?: CallOpts }[] = []
  const read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push({ path, options })
    return { status: 503, body: null as T }
  }
  const members = createMembersClient(
    { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
    { audience: 'kids' },
  )
  await Promise.all([
    members.bandTracksReadonly(),
    members.getGamificationReadonly(),
    members.checkCreativeToolsAccessReadonly(),
    members.getStudioUnlocksReadonly(),
  ])
  expect(calls).toHaveLength(4)
  expect(calls.every((call) => call.options?.timeoutMs === 1500)).toBe(true)
  expect(calls.every((call) => !call.options?.method || call.options.method === 'GET')).toBe(true)
})

test('em Aprender e Desafios o pedido principal de trilhas tolera 1,5 s sem repetir a leitura', async () => {
  const calls: { path: string; options?: CallOpts }[] = []
  const read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push({ path, options })
    return { status: 503, body: null as T }
  }
  const members = createMembersClient(
    { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
    { audience: 'kids' },
  )
  expect(await members.bandTracksReadonly('required')).toBeNull()
  expect(calls).toEqual([{ path: '/members/band-tracks', options: { timeoutMs: 5000 } }])
})

test('Meu Computador aguarda a faixa obrigatória sem pedir ranking nem repetir a consulta', async () => {
  const calls: { path: string; options?: CallOpts }[] = []
  const read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push({ path, options })
    return { status: 503, body: null as T }
  }
  const members = createMembersClient(
    { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
    { audience: 'kids' },
  )
  expect((await members.getGamificationReadonly({ purpose: 'required' })).status).toBe(503)
  expect(calls).toEqual([
    { path: '/members/gamification/me', options: { timeoutMs: 5000, query: { audience: 'kids' } } },
  ])
})
