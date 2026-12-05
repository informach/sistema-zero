import { afterEach, expect, test } from 'bun:test'
import type {
  OwnedActivityDemoCursor,
  OwnedActivityDemoPage,
} from '@sistemazero/core/activity-demos-list'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { OwnedDemos } from '../src/components/familia/learn/libraries/owned-demos'

const viewer = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const child = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: 'Theo' }
const original = globalThis.fetch
const stamp = '2026-12-05T12:00:00.123456Z'
const id = (n: number) => `${n.toString(16).padStart(8, '0')}-1111-4111-8111-111111111111`
const item = (n: number): OwnedActivityDemoPage['items'][number] => ({
  demoId: id(n),
  libraryId: id(100),
  activityId: id(n + 1000),
  revisionId: id(n + 2000),
  variantId: id(n + 3000),
  title: `Meu experimento ${n}`,
  createdAt: stamp,
  originState: 'recorded',
})
const cursor: OwnedActivityDemoCursor = {
  purpose: 'activity_demo_owned_v1',
  scopeHash: 'a'.repeat(64),
  createdAt: stamp,
  id: id(2),
}
const first: OwnedActivityDemoPage = {
  items: Array.from({ length: 20 }, (_, n) => item(21 - n)),
  nextCursor: cursor,
  hasMore: true,
}
const last: OwnedActivityDemoPage = { items: [item(1)], nextCursor: null, hasMore: false }
const empty: OwnedActivityDemoPage = { items: [], nextCursor: null, hasMore: false }
function install(respond: (url: URL, init?: RequestInit) => Response) {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) =>
      respond(new URL(String(input), 'http://familia.test'), init),
    { preconnect: original.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = original
})

test('own works reach the21st item by a precise cursor independently of the licensed catalogue', async () => {
  const paths: string[] = []
  install((url, init) => {
    paths.push(url.pathname)
    expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(viewer)
    expect(url.searchParams.get('limit')).toBe('20')
    if (url.searchParams.has('after')) {
      expect(JSON.parse(url.searchParams.get('after')!)).toEqual(cursor)
      return Response.json(last)
    }
    return Response.json(first)
  })
  render(<OwnedDemos viewerId={viewer} child={child} />)
  await screen.findByText('Meu experimento 2')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais experimentos' }))
  await screen.findByText('Meu experimento 1')
  expect(screen.getAllByRole('link', { name: 'Abrir meu experimento' })).toHaveLength(21)
  expect(paths).toEqual(
    Array(2).fill(`/api/familia/children/${child.id}/bibliotecas/demonstracoes`),
  )
  const href = screen
    .getAllByRole('link', { name: 'Abrir meu experimento' })
    .at(-1)!
    .getAttribute('href')!
  expect(new URL(href, 'http://familia.test').searchParams.get('revisao')).toBe(item(1).revisionId)
})

test('a failed continuation retains20 works and retries the same continuation rather than hiding the list', async () => {
  let continuations = 0
  install((url) => {
    if (!url.searchParams.has('after')) return Response.json(first)
    return ++continuations === 1
      ? Response.json({ error: { message: 'Sem conexão com seus experimentos.' } }, { status: 503 })
      : Response.json(last)
  })
  render(<OwnedDemos viewerId={viewer} child={child} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver mais experimentos' }))
  await screen.findByText('Não deu para falar com a plataforma agora. Tente de novo.')
  expect(screen.getAllByRole('link', { name: 'Abrir meu experimento' })).toHaveLength(20)
  fireEvent.click(screen.getByRole('button', { name: 'Tentar carregar os experimentos de novo' }))
  await screen.findByText('Meu experimento 1')
  expect(continuations).toBe(2)
})

for (const change of ['viewer', 'session'] as const)
  test(`late own-work JSON never crosses a ${change} change`, async () => {
    const gate = Promise.withResolvers<OwnedActivityDemoPage>()
    let parsing = false
    install((_url, init) => {
      if (new Headers(init?.headers).get('x-sz-viewer') !== viewer) return Response.json(empty)
      const response = Response.json(first)
      response.json = () => {
        parsing = true
        return gate.promise
      }
      return response
    })
    const view = render(<OwnedDemos viewerId={viewer} child={child} />)
    await waitFor(() => expect(parsing).toBe(true))
    if (change === 'viewer') view.rerender(<OwnedDemos viewerId={id(500)} child={child} />)
    else act(() => window.dispatchEvent(new Event('sz:session-changed')))
    await act(async () => {
      gate.resolve(first)
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(screen.queryByText('Meu experimento 21') === null).toBe(true)
    expect(screen.queryByRole('link', { name: 'Abrir meu experimento' }) === null).toBe(true)
  })
