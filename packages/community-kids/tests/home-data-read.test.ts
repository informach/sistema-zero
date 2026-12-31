import { expect, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { readHomeLearningData } from '../src/lib/home-data-read'
import { homeModel } from '../src/lib/home-model'

async function load(
  options: {
    failAttempts?: boolean
    tombstones?: boolean
    oldWork?: boolean
    board?: boolean
  } = {},
) {
  const calls: { path: string; opts?: CallOpts }[] = []
  const read = async <T>(path: string, opts?: CallOpts): Promise<GatewayResponse<T>> => {
    calls.push({ path, opts })
    if (options.failAttempts && path === '/members/activity-attempts') throw new Error('offline')
    let body: unknown =
      path === '/members/courses'
        ? { viewMode: 'study', courses: [] }
        : path === '/members/activity-attempts' || path === '/members/pensa/boards'
          ? []
          : {}
    if (path === '/members/pensa/boards' && options.board)
      body = [
        {
          id: '11111111-1111-4111-8111-111111111111',
          title: 'Minha ideia livre',
          revision: 1,
          updatedAt: '2026-12-10T12:00:00Z',
        },
      ]
    if (path.startsWith('/members/creations/'))
      body = {
        items:
          path.endsWith('/pinta') && options.oldWork
            ? [
                {
                  itemId: 'antigo',
                  name: 'Desenho guardado',
                  itemUpdatedAt: '2026-12-01T12:00:00Z',
                  bytes: 4321,
                },
              ]
            : options.tombstones
              ? [{ itemId: 'apagado', deletedAt: '2026-12-01' }]
              : [],
        nextCursor: options.tombstones ? 'proxima' : null,
      }
    return { status: 200, body: body as T }
  }
  const result = await readHomeLearningData({
    read,
    tracks: async () => null,
    creative: async () => ({
      learner: null,
      gamification: null,
      tools: [
        { id: 'pinta', state: 'not-included', owned: false, opensAt: null },
        { id: 'molda', state: 'available', owned: true, opensAt: null },
      ],
    }),
  })
  return { result, calls }
}

test('consulta o acervo próprio mesmo sem licença para uma nova criação', async () => {
  const { result, calls } = await load({ oldWork: true })
  const model = homeModel(result.sources)
  expect(model.state).toBe('resume')
  expect(model.primary?.title).toBe('Desenho guardado')
  expect(model.primary?.href).toBe('/criar#acervo')
  // O tamanho guardado chega à criação (o acervo do Inventor mostra).
  expect(
    result.sources.creations
      .flatMap((read) => read.items)
      .find((item) => item.title === 'Desenho guardado')?.bytes,
  ).toBe(4321)
  expect(result.sources.availableTools.map((tool) => tool.title)).toEqual(['Molda'])
  expect(calls.filter((call) => call.path.startsWith('/members/creations/'))).toHaveLength(4)
  expect(calls.filter((call) => call.path === '/members/courses')).toHaveLength(1)
  expect(
    calls.every(
      (call) => call.opts?.timeoutMs === (call.path === '/members/courses' ? 5000 : 1500),
    ),
  ).toBe(true)
  expect(calls.some((call) => /blob|download|reserve|open/.test(call.path))).toBe(false)
})
test('falha parcial e índice incompleto não comprovam estreia', async () => {
  expect(homeModel((await load({ failAttempts: true })).result.sources).state).toBe('unavailable')
  expect(homeModel((await load({ tombstones: true })).result.sources).state).toBe('unavailable')
  expect(homeModel((await load()).result.sources).state).toBe('start')
})

test('o quadro livre do Pensa entra no histórico sem depender do planejador com IA', async () => {
  const { result, calls } = await load({ board: true })
  const model = homeModel(result.sources)
  expect(model.state).toBe('resume')
  expect(model.primary?.title).toBe('Minha ideia livre')
  expect(calls.some((call) => call.path === '/members/pensa/projects')).toBe(false)
})

test('prévia confirma o modo antes de consultar qualquer fonte pessoal', async () => {
  const calls: string[] = []
  const read = async <T>(path: string): Promise<GatewayResponse<T>> => {
    calls.push(path)
    if (path !== '/members/courses') throw Error('Leitura pessoal inesperada')
    return { status: 200, body: { viewMode: 'content_preview', courses: [] } as T }
  }
  await readHomeLearningData({
    read,
    tracks: async () => {
      calls.push('tracks')
      return null
    },
    creative: async () => {
      calls.push('creative')
      throw Error('Leitura pessoal inesperada')
    },
  })
  expect(calls).toEqual(['/members/courses'])
})

test('200 sem discriminante válido não vira uma coleção pessoal vazia', async () => {
  for (const body of [
    null,
    {},
    { courses: [] },
    { viewMode: 'study' },
    { viewMode: 'future', courses: [] },
  ]) {
    const calls: string[] = []
    const read = async <T>(path: string): Promise<GatewayResponse<T>> => {
      calls.push(path)
      return { status: 200, body: body as T }
    }
    await expect(
      readHomeLearningData({
        read,
        tracks: async () => {
          calls.push('tracks')
          return null
        },
        creative: async () => {
          calls.push('creative')
          throw Error('Leitura pessoal inesperada')
        },
      }),
    ).rejects.toThrow()
    expect(calls).toEqual(['/members/courses'])
  }
})
