import { afterEach, expect, test } from 'bun:test'
import type { FamilyShowcaseItem, FamilyShowcaseView } from '@sistemazero/core/family-membership'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { FamilyShowcaseFeed } from '../src/components/familia/criar/family-showcase-feed'
import type { FamilyShowcaseState } from '../src/lib/family-showcase'

// Real React components and sessionFetch; HTTP is explicitly doubled, not Auth/roster proof.
const viewer = crypto.randomUUID(),
  sid = crypto.randomUUID()
const item = (index: number, title = `Jogo ${index}`): FamilyShowcaseItem => ({
  threadId: `90000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  playId: `91000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
  title,
  coverImageUrl: null,
  createdAt: '2026-12-05T01:00:00.000Z',
  authorKind: 'child',
  authorId: viewer,
  displayName: 'Criador(a)',
  isViewer: false,
})
const initial = (titlePrefix = 'Jogo'): FamilyShowcaseView => ({
  items: Array.from({ length: 48 }, (_, i) => item(i + 1, `${titlePrefix} ${i + 1}`)),
  hasMore: true,
  nextCursor: {
    viewerId: viewer,
    rosterHash: 'a'.repeat(64),
    createdAt: '2026-12-05T01:00:00.000001Z',
    threadId: item(48).threadId,
  },
})
const end = (items: FamilyShowcaseItem[]): FamilyShowcaseView => ({
  items,
  hasMore: false,
  nextCursor: null,
})
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function transport(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  globalThis.fetch = Object.assign(
    (input: Parameters<typeof fetch>[0], init?: RequestInit) => handler(String(input), init),
    { preconnect: originalFetch.preconnect },
  )
}
const props = { viewerId: viewer, sessionId: sid, kidsBase: 'https://kids.example.invalid' }

test('FAM90: novo seed SSR idêntico encerra a vida anterior mesmo com o JSON já em leitura', async () => {
  const late = Promise.withResolvers<FamilyShowcaseView>()
  const observation: { signal?: AbortSignal | null; reading: boolean } = { reading: false }
  const response = Response.json({})
  response.json = async () => {
    observation.reading = true
    return late.promise
  }
  transport(async (_url, init) => {
    observation.signal = init?.signal
    return response
  })
  const seed: FamilyShowcaseState = { kind: 'ready', view: initial() }
  const view = render(<FamilyShowcaseFeed {...props} initialState={seed} />)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  })
  expect(observation.reading).toBe(true)
  view.rerender(<FamilyShowcaseFeed {...props} initialState={structuredClone(seed)} />)
  await act(async () => {
    late.resolve(end([item(96, 'Resposta anterior ao refresh SSR')]))
    await late.promise
  })
  expect(observation.signal?.aborted).toBe(true)
  expect(screen.queryByText('Resposta anterior ao refresh SSR') === null).toBe(true)
  expect(screen.getByRole('button', { name: 'Carregar mais jogos' }).hasAttribute('disabled')).toBe(
    false,
  )
})
test('FAM90: nova leitura SSR da mesma sessão substitui o seed e não adota ACK do roster anterior', async () => {
  const late = Promise.withResolvers<Response>()
  transport(async () => late.promise)
  const view = render(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: initial('Roster anterior') }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  view.rerender(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: end([item(98, 'Roster atual')]) }}
    />,
  )
  await act(async () => {
    late.resolve(Response.json(end([item(97, 'ACK do roster anterior')])))
    await late.promise
  })
  expect(screen.queryByText('Roster anterior 1') === null).toBe(true)
  expect(screen.queryByText('ACK do roster anterior') === null).toBe(true)
  expect(screen.queryByText('Roster atual') !== null).toBe(true)
})
test('FAM90: página parcial vazia conserva continuação sem afirmar ausência', async () => {
  transport(async () => Response.json(end([item(99, 'Jogo encontrado depois')])))
  render(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: { ...initial(), items: [] } }}
    />,
  )
  expect(screen.queryByText(/Ainda não há jogos/) === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  await screen.findByText('Jogo encontrado depois')
})
test('FAM90: alcança49 sem perder os48 e preserva cursor/itens quando a continuação falha', async () => {
  let calls = 0
  const queries: string[] = []
  transport(async (url, init) => {
    queries.push(url)
    expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(viewer)
    expect(new Headers(init?.headers).get('x-sz-session')).toBe(sid)
    return ++calls === 1
      ? Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 })
      : Response.json(end([item(49)]))
  })
  render(<FamilyShowcaseFeed {...props} initialState={{ kind: 'ready', view: initial() }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  await screen.findByRole('alert')
  expect(screen.queryByText('Jogo 48') !== null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await screen.findByText('Jogo 49')
  expect(screen.queryByText('Jogo 1') !== null).toBe(true)
  expect(queries[1]).toBe(queries[0])
  expect(screen.queryByRole('button', { name: 'Carregar mais jogos' }) === null).toBe(true)
})
test('FAM90: alteração da guarda limpa todas as páginas e retry não reaplica o seed SSR antigo', async () => {
  const urls: string[] = []
  transport(async (url) => {
    urls.push(url)
    return urls.length === 1
      ? Response.json({ error: { code: 'FAMILY_SHOWCASE_CHANGED' } }, { status: 409 })
      : Response.json(end([item(50, 'Jogo atual')]))
  })
  render(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: initial('Jogo da criança anterior') }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  await screen.findByRole('alert')
  expect(screen.queryByText('Jogo da criança anterior 1') === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await screen.findByText('Jogo atual')
  expect(new URL(urls[1] ?? '', 'http://fixture').searchParams.has('after')).toBe(false)
  expect(screen.queryByText('Jogo da criança anterior 1') === null).toBe(true)
})
test('FAM90: ACK da primeira vida não atravessa viewer/SID A→B→A', async () => {
  const late = Promise.withResolvers<Response>()
  const observation: { signal?: AbortSignal | null } = {}
  transport(async (_url, init) => {
    observation.signal = init?.signal
    return late.promise
  })
  const view = render(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: initial('Vida antiga') }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  view.rerender(
    <FamilyShowcaseFeed
      {...props}
      sessionId={crypto.randomUUID()}
      initialState={{ kind: 'ready', view: end([item(60, 'Vida B')]) }}
    />,
  )
  view.rerender(
    <FamilyShowcaseFeed
      {...props}
      initialState={{ kind: 'ready', view: end([item(61, 'Vida A atual')]) }}
    />,
  )
  await act(async () => {
    late.resolve(Response.json(end([item(62, 'ACK privado antigo')])))
    await late.promise
  })
  expect(observation.signal?.aborted).toBe(true)
  expect(screen.queryByText('ACK privado antigo') === null).toBe(true)
  expect(screen.queryByText('Vida A atual') !== null).toBe(true)
})
test('FAM90: desmontagem cancela a continuação no commit, antes do cleanup passivo', async () => {
  const late = Promise.withResolvers<Response>()
  const observation: { signal?: AbortSignal | null } = {}
  let abortedAtCommit = false
  transport(async (_url, init) => {
    observation.signal = init?.signal
    return late.promise
  })
  function Visible({ visible }: { visible: boolean }) {
    useLayoutEffect(() => {
      if (!visible) {
        abortedAtCommit = observation.signal?.aborted ?? false
        late.resolve(Response.json(end([item(70)])))
      }
    }, [visible])
    return visible ? (
      <FamilyShowcaseFeed {...props} initialState={{ kind: 'ready', view: initial() }} />
    ) : (
      <p>Outra tela</p>
    )
  }
  const view = render(<Visible visible />)
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  view.rerender(<Visible visible={false} />)
  await act(async () => {
    await late.promise
  })
  expect(abortedAtCommit).toBe(true)
})
test('FAM90: sinal de sessão fecha imediatamente os cartões e não aceita ACK posterior', async () => {
  const late = Promise.withResolvers<Response>()
  transport(async () => late.promise)
  render(<FamilyShowcaseFeed {...props} initialState={{ kind: 'ready', view: initial() }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Carregar mais jogos' }))
  act(() => window.dispatchEvent(new Event('sz:session-changed')))
  expect(screen.queryByText('Jogo 1') === null).toBe(true)
  await act(async () => {
    late.resolve(Response.json(end([item(80, 'ACK fechado')])))
    await late.promise
  })
  expect(screen.queryByText('ACK fechado') === null).toBe(true)
})
