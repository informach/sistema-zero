import { afterEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityCatalogueCursor } from '@sistemazero/core/activity-attempts'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'

// HTTP doubles exercise the production navigation and state; no Auth/rights claims.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
const { LibrariesHome } = await import('../src/app/(app)/bibliotecas/libraries-home')
const { LibraryActivities } = await import(
  '../src/app/(app)/bibliotecas/[libraryId]/library-activities'
)
const { ActivitySheet } = await import(
  '../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const { PairsClient } = await import(
  '../../familia/src/app/(app)/minha-familia/duplas/pairs-client'
)
const originalFetch = globalThis.fetch
function replaceFetch(handler: (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>) {
  globalThis.fetch = Object.assign(handler, { preconnect: originalFetch.preconnect })
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
})
const cursor: ActivityCatalogueCursor = {
  kind: 'libraries',
  libraryId: null,
  id: randomUUID(),
  createdAt: '2026-12-04T00:00:00.000001Z',
}
const library = {
  libraryId: PLAYER_IDS.library,
  title: 'Biblioteca 201',
  description: '',
  libraryLicenseId: randomUUID(),
}
const page = <T,>(items: T[], more = false) => ({
  items,
  hasMore: more,
  nextCursor: more ? cursor : null,
})
const home = (items: (typeof library)[], more = false) => ({
  libraries: page(items, more),
  attempts: [],
  pairs: [],
})

test('empty authorized page is continuation; the library after it remains reachable', async () => {
  const seen: string[] = []
  replaceFetch(async (input) => {
    const url = String(input)
    seen.push(url)
    return Response.json(url.includes('after=') ? home([library]) : home([], true))
  })
  render(<LibrariesHome subjectKey="child-a" />)
  await screen.findByText('Ainda há bibliotecas para conferir.')
  expect(screen.queryByText('Ainda não há biblioteca por aqui')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais bibliotecas' }))
  await screen.findByText(library.title)
  expect(
    JSON.parse(new URL(seen[1] ?? '', 'http://kids.test').searchParams.get('after') ?? 'null'),
  ).toEqual(cursor)
})

test('late page and metadata from another profile are discarded', async () => {
  const late = Promise.withResolvers<Response>()
  let calls = 0
  replaceFetch(async () => (++calls === 1 ? late.promise : Response.json(home([library]))))
  const view = render(<LibrariesHome subjectKey="old-child" />)
  await waitFor(() => expect(calls).toBe(1))
  view.rerender(<LibrariesHome subjectKey="new-child" />)
  await screen.findByText(library.title)
  await act(async () => {
    late.resolve(Response.json(home([{ ...library, title: 'Old private card' }])))
    await late.promise
  })
  expect(screen.queryByText('Old private card')).toBeNull()
  expect(screen.getByText(library.title)).toBeTruthy()
})

test('joining an invitation looks up its library even when the catalogue page is empty', async () => {
  const pairId = randomUUID(),
    licenseId = randomUUID(),
    seen: { url: string; body: unknown }[] = []
  const pair = {
    id: pairId,
    libraryId: library.libraryId,
    activityId: PLAYER_IDS.activity,
    activityTitle: 'Dupla fora da página',
    revisionId: PLAYER_IDS.revision,
    variantId: PLAYER_IDS.variant,
    owner: { kind: 'family', familyId: randomUUID() },
    operatorProfileId: null,
    version: 1,
    participants: [
      { profileId: randomUUID(), attemptId: null, status: 'invited' },
      { profileId: randomUUID(), attemptId: null, status: 'invited' },
    ],
    createdAt: '2026-12-04T00:00:00.000Z',
  }
  replaceFetch(async (input, init) => {
    const url = String(input)
    seen.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null })
    if (url.includes('/acesso/')) return Response.json({ ...library, libraryLicenseId: licenseId })
    if (url.endsWith('/entrar')) return Response.json({ attempt: { id: 'joined' } })
    return Response.json({ ...home([], true), pairs: [pair] })
  })
  render(<LibrariesHome subjectKey="child" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Fazer em dupla' }))
  await waitFor(() => expect(pushes).toEqual(['/bibliotecas/tentativa/joined']))
  expect(seen[1]?.url).toBe(`/api/bibliotecas/acesso/${library.libraryId}`)
  expect(seen[2]?.body).toMatchObject({ libraryLicenseId: licenseId })
})

test('activity pages continue independently and a failed next page preserves earlier cards', async () => {
  let calls = 0
  const activity = {
    activityId: PLAYER_IDS.activity,
    revisionId: PLAYER_IDS.revision,
    number: 201,
    title: 'Atividade 201',
    publishedAt: '2026-12-04T00:00:00.000Z',
    variants: [{ id: PLAYER_IDS.variant, title: 'Em casa' }],
  }
  replaceFetch(async () =>
    ++calls === 1
      ? Response.json({
          ...page([activity], true),
          nextCursor: { ...cursor, kind: 'activities', libraryId: PLAYER_IDS.library },
        })
      : new Response('', { status: 503 }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  await screen.findByText('Atividade 201')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais atividades' }))
  await screen.findByRole('alert')
  expect(screen.getByText('Atividade 201')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Ver mais atividades' })).toBeTruthy()
})

test('sheet uses its point access and exact activity attempt lookup, never the first catalogue page', async () => {
  const seen: string[] = []
  replaceFetch(async (input) => {
    const url = String(input)
    seen.push(url)
    if (url.includes('/fichas/'))
      return Response.json({
        activityId: PLAYER_IDS.activity,
        revisionId: PLAYER_IDS.revision,
        libraryId: PLAYER_IDS.library,
        libraryAccess: library,
        withdrawn: false,
        variants: [],
        content: playerView().content,
      })
    if (url.includes('/tentativas?')) return Response.json([])
    if (url === '/api/bibliotecas/tentativas') return Response.json({ attempt: { id: 'started' } })
    throw new Error(`Unexpected catalogue dependency: ${url}`)
  })
  render(
    <ActivitySheet
      subjectKey="child"
      activityId={PLAYER_IDS.activity}
      revisionId={PLAYER_IDS.revision}
      libraryId={PLAYER_IDS.library}
    />,
  )
  fireEvent.click(await screen.findByRole('button', { name: /Começar/ }))
  await waitFor(() => expect(pushes).toEqual(['/bibliotecas/tentativa/started']))
  expect(seen).toContain(`/api/bibliotecas/tentativas?activityId=${PLAYER_IDS.activity}`)
  expect(seen.some((url) => url === '/api/bibliotecas')).toBe(false)
})

test('guardian navigates library then activity pages and changing the pair clears its choice', async () => {
  const kids = [
    { id: randomUUID(), name: 'Lua' },
    { id: randomUUID(), name: 'Teo' },
    { id: randomUUID(), name: 'Sol' },
  ]
  replaceFetch(async (input) => {
    const url = new URL(String(input), 'http://familia.test')
    if (!url.pathname.endsWith('/opcoes')) return Response.json([])
    if (!url.searchParams.has('libraryId'))
      return Response.json({
        kind: 'libraries',
        page: page([{ libraryId: library.libraryId, title: library.title, description: '' }]),
      })
    return Response.json({
      kind: 'activities',
      libraryId: library.libraryId,
      page: page([
        {
          activityId: PLAYER_IDS.activity,
          revisionId: PLAYER_IDS.revision,
          number: 201,
          title: 'Atividade 201',
          publishedAt: '2026-12-04T00:00:00Z',
          variants: [{ id: PLAYER_IDS.variant, title: 'Em casa' }],
        },
      ]),
    })
  })
  render(<PairsClient kids={kids} />)
  fireEvent.click(screen.getByRole('button', { name: 'Ver atividades das duas' }))
  fireEvent.click(await screen.findByRole('button', { name: library.title }))
  fireEvent.click(await screen.findByRole('radio', { name: 'Atividade 201 (Em casa)' }))
  expect(screen.getByRole('button', { name: 'Criar a dupla' })).toHaveProperty('disabled', false)
  await act(async () => {
    fireEvent.change(screen.getByLabelText('Segunda criança'), { target: { value: kids[2]?.id } })
  })
  expect(screen.queryByRole('radio')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Criar a dupla' })).toBeNull()
})
