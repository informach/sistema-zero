import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useMuralFilters, useThreadPages } from '../src/components/kids/use-thread-pages'
import type { HubPage, HubThreadView } from '../src/lib/types'

const originalFetch = globalThis.fetch
const page = (id: string, audienceBand: 'visionario' | 'realizador'): HubPage<HubThreadView> => ({
  items: [{ id } as HubThreadView],
  nextCursor: 'next',
  hasMore: true,
  audienceBand,
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function reply(fetcher: () => Promise<Response>) {
  globalThis.fetch = Object.assign(mock(fetcher), { preconnect: originalFetch.preconnect })
}

test('aniversário entre páginas limpa a lista antiga e solicita novo contexto', async () => {
  const onChange = mock(() => {})
  reply(async () =>
    Response.json({ error: { code: 'MURAL_BAND_CHANGED', message: 'Mudou' } }, { status: 409 }),
  )
  const { result } = renderHook(() => useThreadPages('channel', 'recent', onChange))
  act(() => result.current.showFirstPage(page('old', 'visionario')))
  await act(async () => {
    await result.current.loadMore()
  })
  expect(result.current.threads).toEqual([])
  expect(result.current.hasMore).toBe(false)
  expect(onChange).toHaveBeenCalledTimes(1)
})

test('resposta atrasada de faixa anterior não se mistura à lista nova', async () => {
  let finish!: (response: Response) => void
  reply(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const { result } = renderHook(() => useThreadPages('channel', 'recent'))
  act(() => result.current.showFirstPage(page('old', 'visionario')))
  let pending!: Promise<void>
  act(() => {
    pending = result.current.loadMore()
  })
  act(() => {
    result.current.restart()
    result.current.showFirstPage(page('new', 'realizador'))
  })
  await act(async () => {
    finish(Response.json(page('late-old', 'visionario')))
    await pending
  })
  expect(result.current.threads.map((t) => t.id)).toEqual(['new'])
})

test('página com contexto diferente nunca é anexada mesmo se servidor responder 200', async () => {
  const onChange = mock(() => {})
  reply(async () => Response.json(page('wrong', 'realizador')))
  const { result } = renderHook(() => useThreadPages('channel', 'recent', onChange))
  act(() => result.current.showFirstPage(page('old', 'visionario')))
  await act(async () => {
    await result.current.loadMore()
  })
  expect(result.current.threads).toEqual([])
  expect(onChange).toHaveBeenCalledTimes(1)
})

test('equipe e turma não criam um filtro impossível e as ordens preservam a autoria', () => {
  const { result } = renderHook(() => useMuralFilters(true))
  expect(result.current.sort).toBe('turma')
  act(() => result.current.onOriginChange('team'))
  expect(result.current).toMatchObject({ sort: 'activity', origin: 'team' })
  act(() => result.current.onSortChange('plays'))
  expect(result.current).toMatchObject({ sort: 'plays', origin: 'team' })
  act(() => result.current.onSortChange('turma'))
  expect(result.current).toMatchObject({ sort: 'turma', origin: 'all' })
})
