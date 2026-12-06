import { afterEach, expect, test } from 'bun:test'
import type {
  FamilyAccountLibraryOfferCursor,
  FamilyAccountLibraryOffersView,
} from '@sistemazero/core/commerce/family-order'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LibraryOffers } from '../../src/components/familia/learn/libraries/library-offers'

// Real component/hooks/sessionFetch, synthetic BFF responses; no module mocks or financial calls.
const original = globalThis.fetch
const viewer = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  other = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const sid = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
window.location.href = 'http://localhost/aprender/bibliotecas'
const meta = document.createElement('meta')
meta.name = 'sz-session'
meta.content = sid
document.head.append(meta)
const item = (n: number): FamilyAccountLibraryOffersView['items'][number] => ({
  libraryId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  slug: `library_${n}`,
  title: `Biblioteca ${n}`,
  mensal: { priceCents: 1990 },
  anual: { priceCents: 19900 },
})
const cursor = (n: number): FamilyAccountLibraryOfferCursor => ({
  purpose: 'family_account_library_offers_v1',
  scopeHash: 'a'.repeat(64),
  catalogue: {
    purpose: 'family_library_offers_v1',
    scopeHash: 'b'.repeat(64),
    libraryId: item(n).libraryId,
  },
})
const page = (
  items: FamilyAccountLibraryOffersView['items'],
  next: FamilyAccountLibraryOfferCursor | null = null,
): FamilyAccountLibraryOffersView => ({
  items,
  includedInSubscription: false,
  hasMore: next !== null,
  nextCursor: next,
})
function install(
  reply: (body: Record<string, unknown>, init: RequestInit) => Response | Promise<Response>,
) {
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (!init || typeof init.body !== 'string') throw new Error('Expected signed-in POST body')
      expect(new Headers(init.headers).get('x-sz-session')).toBe(sid)
      return reply(JSON.parse(init.body), init)
    },
    { preconnect: original.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = original
})
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

test('103 libraries remain reachable in six bounded pages with both condition links', async () => {
  const requests: Record<string, unknown>[] = []
  install((body) => {
    requests.push(body)
    expect(body.limit).toBe(20)
    const after =
      typeof body.after === 'string'
        ? (JSON.parse(body.after) as FamilyAccountLibraryOfferCursor)
        : null
    const start = after ? Number(after.catalogue.libraryId.slice(-12)) : 0
    const end = Math.min(start + 20, 103)
    return Response.json(
      page(
        Array.from({ length: end - start }, (_, index) => item(start + index + 1)),
        end < 103 ? cursor(end) : null,
      ),
    )
  })
  render(<LibraryOffers viewerId={viewer} />)
  await screen.findByText('Biblioteca 20')
  for (const end of [40, 60, 80, 100, 103]) {
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais bibliotecas' }))
    await screen.findByText(`Biblioteca ${end}`)
  }
  expect(requests).toHaveLength(6)
  expect(screen.getAllByRole('link')).toHaveLength(206)
  expect(screen.queryByRole('button', { name: 'Ver mais bibliotecas' })).toBeNull()
  const links = screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('href')?.includes(item(103).libraryId))
  expect(
    links.map((link) =>
      new URL(link.getAttribute('href') ?? '', 'http://familia.test').searchParams.get('plano'),
    ),
  ).toEqual(['anual', 'mensal'])
})

test('qualified-empty continuation and normalized search never imply an empty catalogue', async () => {
  const requests: Record<string, unknown>[] = []
  install((body) => {
    requests.push(body)
    return Response.json(body.q === 'robot' ? page([item(103)]) : page([], cursor(20)))
  })
  render(<LibraryOffers viewerId={viewer} />)
  await screen.findByText('Não há ofertas nesta página. Continue para conferir as próximas.')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais bibliotecas' }))
  await waitFor(() => expect(requests).toHaveLength(2))
  expect(JSON.parse(String(requests[1]?.after))).toEqual(cursor(20))
  fireEvent.change(screen.getByLabelText('Buscar biblioteca'), { target: { value: '  RoBot  ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
  await screen.findByText('Biblioteca 103')
  expect(requests.at(-1)).toEqual({ limit: 20, q: 'robot' })
})

test('continuation outage retains the first page and retries its cursor with an explicit error', async () => {
  const bodies: Record<string, unknown>[] = []
  let continuations = 0
  install((body) => {
    bodies.push(body)
    if (!body.after) return Response.json(page([item(1)], cursor(1)))
    return ++continuations === 1
      ? Response.json({ error: { message: 'As ofertas estão indisponíveis.' } }, { status: 503 })
      : Response.json(page([item(103)]))
  })
  render(<LibraryOffers viewerId={viewer} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver mais bibliotecas' }))
  await screen.findByText('As ofertas estão indisponíveis.')
  expect(screen.queryByText('Biblioteca 1') !== null).toBe(true)
  expect(screen.queryByText('Nenhuma biblioteca avulsa disponível nesta busca.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await screen.findByText('Biblioteca 103')
  expect(bodies[2]).toEqual(bodies[1])
})

test('A→B→A, document session invalidation and unmount discard already-reading old bodies', async () => {
  const old = deferred<FamilyAccountLibraryOffersView>(),
    last = deferred<FamilyAccountLibraryOffersView>()
  let calls = 0
  const observation: { signal?: AbortSignal | null } = {}
  install((_body, init) => {
    calls++
    if (calls === 1) {
      observation.signal = init.signal
      return Object.assign(Response.json({}), { json: () => old.promise })
    }
    if (calls === 4) return Object.assign(Response.json({}), { json: () => last.promise })
    return Response.json(page([item(calls === 2 ? 2 : 3)]))
  })
  const view = render(<LibraryOffers viewerId={viewer} />)
  await waitFor(() => expect(calls).toBe(1))
  view.rerender(<LibraryOffers viewerId={other} />)
  await screen.findByText('Biblioteca 2')
  view.rerender(<LibraryOffers viewerId={viewer} />)
  await screen.findByText('Biblioteca 3')
  await act(async () => {
    old.resolve(page([item(99)]))
    await Promise.resolve()
  })
  expect(observation.signal?.aborted).toBe(true)
  expect(screen.queryByText('Biblioteca 99')).toBeNull()
  expect(screen.queryByText('Biblioteca 2')).toBeNull()
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
  })
  expect(screen.queryByText('Biblioteca 3')).toBeNull()
  expect(screen.queryByRole('alert') !== null).toBe(true)
  view.unmount()
  const pending = render(<LibraryOffers viewerId={viewer} />)
  await waitFor(() => expect(calls).toBe(4))
  pending.unmount()
  await act(async () => {
    last.resolve(page([item(98)]))
    await Promise.resolve()
  })
  expect(screen.queryByText('Biblioteca 98')).toBeNull()
})
