import { expect, mock, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')

test('descrição publicada é uma leitura independente da conta, sem selecionar o sujeito do estudo', async () => {
  const calls: { path: string; options?: CallOpts }[] = []
  const stopped = new Error('Published metadata transport observed')
  const read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push({ path, options })
    throw stopped
  }
  const members = createMembersClient(
    { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
    { audience: 'adult' },
  )
  await expect(members.listPublishedCatalogMetadataReadonly()).rejects.toBe(stopped)
  expect(calls).toEqual([
    {
      path: '/members/catalog/metadata',
      options: { learningScope: 'account', query: { audience: 'adult' } },
    },
  ])
})

test('a finalidade de histórico é explícita em produtores nativos, separada de conta e legado', async () => {
  const calls: { path: string; scope: CallOpts['learningScope'] }[] = [],
    stopped = new Error('Borda observada antes do transporte.'),
    read = async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
      calls.push({ path, scope: options?.learningScope })
      throw stopped
    },
    members = createMembersClient(
      { gatewayFetch: read, gatewayFetchReadonly: read, gatewayFetchHmac: read },
      { audience: 'adult' },
    )
  for (const operation of [
    () => members.listMyCourses(),
    () => members.getMyCourseReadonly('curso'),
    () => members.getLesson('curso', 'aula'),
    () => members.getCourseProgress('curso'),
    () => members.getCourseRating('curso'),
    () => members.getGamificationReadonly(),
    () => members.getAvatarReadonly(),
    () => members.getRoomReadonly(),
    () => members.bandTracksReadonly(),
    () => members.bandTrackReadonly('trilha'),
    () => members.ageBandsReadonly(),
    () => members.listParentCourses(),
    () => members.getLesson('curso', 'aula', { parents: true }),
    () => members.checkCreativeToolsAccessReadonly(),
    () => members.getStudioUnlocksReadonly(),
    () => members.getStudioUnlocksReadonly({ source: 'course' }),
    () => members.pensaBoardRequest(''),
  ])
    await expect(operation()).rejects.toBe(stopped)
  expect(calls.map((call) => call.scope)).toEqual([
    ...Array.from({ length: 10 }, (): CallOpts['learningScope'] => 'current_subject'),
    'account',
    'account',
    'account',
    'current_subject',
    'current_subject',
    'current_subject',
    'current_subject',
  ])
})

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
    ['/members/courses', { learningScope: 'current_subject', query: { audience: 'adult' } }],
    // Curso para pais é do catálogo Kids, também quando o Família (vitrine adulta) lê.
    [
      '/members/courses',
      { learningScope: 'account', query: { audience: 'kids', learner: 'parents' } },
    ],
    [
      '/members/catalog',
      { learningScope: 'account', query: { audience: 'kids', learner: 'parents' } },
    ],
    [
      '/members/courses/curso%20nome',
      { learningScope: 'current_subject', query: { audience: 'adult' } },
    ],
    [
      '/members/courses/curso%20nome',
      { learningScope: 'current_subject', query: { audience: 'adult' } },
    ],
    // O curso para pais vai sem `?audience=adult`: o Members só abre ali `learner: parents`.
    ['/members/courses/curso%20nome', { learningScope: 'account' }],
    ['/members/courses/curso%20nome', { learningScope: 'account' }],
    [
      '/members/courses/curso%20nome/lessons/aula%201',
      { learningScope: 'current_subject', query: { audience: 'adult' } },
    ],
    ['/members/courses/curso%20nome/lessons/aula%201', { learningScope: 'account' }],
    ['/members/courses/curso%20nome/progress', { learningScope: 'current_subject' }],
    ['/members/courses/curso%20nome/rating', { learningScope: 'current_subject' }],
    [
      '/members/courses/curso%20nome/rating',
      {
        learningScope: 'current_subject',
        method: 'PUT',
        body: { rating: 4, comment: 'Minha opinião' },
      },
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
