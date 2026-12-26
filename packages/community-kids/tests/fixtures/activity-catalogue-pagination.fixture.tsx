import { afterEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityCatalogueCursor } from '@sistemazero/core/activity-attempts'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { type ReactNode, useLayoutEffect } from 'react'
import { PLAYER_IDS, playerView } from './activity-player-view'

// HTTP doubles exercise the production navigation and state; no Auth/rights claims.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('explorador')
const { LibrariesHome } = await import('../../src/app/(app)/bibliotecas/libraries-home')
const { LibraryActivities } = await import(
  '../../src/app/(app)/bibliotecas/[libraryId]/library-activities'
)
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const { PairsClient } = await import('../../../familia/src/components/familia/minha-familia/duplas')
const originalFetch = globalThis.fetch
// O "Para fazer" da página Atividades é uma leitura própria: responde à parte, fora das contagens.
function replaceFetch(
  handler: (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>,
  pairs: () => Promise<Response> = async () =>
    Response.json({ sessions: [], hasMore: false, nextCursor: null }),
) {
  const routed: typeof handler = (input, init) =>
    String(input).startsWith('/api/bibliotecas/duplas?')
      ? pairs()
      : String(input).startsWith('/api/bibliotecas/para-fazer')
        ? Promise.resolve(Response.json({ hasMore: false, nextCursor: null, suggestions: [] }))
        : handler(input, init)
  globalThis.fetch = Object.assign(routed, { preconnect: originalFetch.preconnect })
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
})

test('89: convites percorrem51duplas sem depender da página de bibliotecas', async () => {
  const all = Array.from({ length: 51 }, (_, index) => ({
    ...invitation(),
    id: `89000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    activityTitle: `Convite ${index + 1}`,
  }))
  let reads = 0
  replaceFetch(async () => Response.json(home([], true)))
  const defaultTransport = globalThis.fetch
  const routed = (
    input: Parameters<typeof fetch>[0],
    init?: RequestInit,
  ): ReturnType<typeof fetch> => {
    if (!String(input).startsWith('/api/bibliotecas/duplas?')) return defaultTransport(input, init)
    reads++
    const after = new URL(String(input), 'http://fixture').searchParams.get('after')
    const start = after ? all.findIndex((item) => item.id === JSON.parse(after).id) + 1 : 0
    const sessions = all.slice(start, start + 20),
      last = sessions.at(-1),
      hasMore = start + 20 < all.length
    return Promise.resolve(
      Response.json({
        sessions,
        hasMore,
        nextCursor:
          hasMore && last
            ? {
                kind: 'learner_sessions',
                profileId: PLAYER_IDS.profile,
                createdAt: '2026-12-05T00:00:00.000001Z',
                id: last.id,
              }
            : null,
      }),
    )
  }
  globalThis.fetch = Object.assign(routed, { preconnect: originalFetch.preconnect })
  render(<LibrariesHome subjectKey="A" />)
  await screen.findByText('Convite 20')
  expect(reads).toBe(1)
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais duplas' }))
  await screen.findByText('Convite 40')
  expect(reads).toBe(2)
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais duplas' }))
  await screen.findByText('Convite 51')
  expect(reads).toBe(3)
})

test('89: página vazia de convites com continuação não vira ausência', async () => {
  let reads = 0
  const pair = invitation()
  replaceFetch(
    async () => Response.json(home([], true)),
    async () =>
      Response.json(
        ++reads === 1
          ? {
              sessions: [],
              hasMore: true,
              nextCursor: {
                kind: 'learner_sessions',
                profileId: PLAYER_IDS.profile,
                createdAt: '2026-12-05T00:00:00.000001Z',
                id: pair.id,
              },
            }
          : { sessions: [pair], hasMore: false, nextCursor: null },
      ),
  )
  render(<LibrariesHome subjectKey="A" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver mais duplas' }))
  expect(screen.queryByText('Nenhum convite de dupla por aqui.') === null).toBe(true)
  await screen.findByRole('button', { name: 'Fazer em dupla' })
  expect(reads).toBe(2)
})

test('89: resposta de convites da primeira vida A não aparece depois de A→B→A', async () => {
  const late = Promise.withResolvers<Response>(),
    pair = { ...invitation(), activityTitle: 'Convite privado da primeira vida' }
  let reads = 0
  replaceFetch(
    async () => Response.json(home([], true)),
    async () =>
      ++reads === 1
        ? late.promise
        : Response.json({ sessions: [], hasMore: false, nextCursor: null }),
  )
  const view = render(<LibrariesHome subjectKey="A" />)
  await waitFor(() => expect(reads).toBe(1))
  view.rerender(<LibrariesHome subjectKey="B" />)
  await waitFor(() => expect(reads).toBe(2))
  view.rerender(<LibrariesHome subjectKey="A" />)
  await waitFor(() => expect(reads).toBe(3))
  await act(async () =>
    late.resolve(Response.json({ sessions: [pair], hasMore: false, nextCursor: null })),
  )
  expect(screen.queryByText('Convite privado da primeira vida') === null).toBe(true)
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
  replaceFetch(
    async (input, init) => {
      const url = String(input)
      seen.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (url.includes('/acesso/'))
        return Response.json({ ...library, libraryLicenseId: licenseId })
      if (url.endsWith('/entrar')) return Response.json({ attempt: { id: 'joined' } })
      return Response.json(home([], true))
    },
    async () => Response.json({ sessions: [pair], hasMore: false, nextCursor: null }),
  )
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
    levels: null,
  }
  replaceFetch(async (input) =>
    String(input).startsWith('/api/bibliotecas/acervo/') && ++calls === 1
      ? Response.json({
          ...page([activity], true),
          nextCursor: { ...cursor, kind: 'activities', libraryId: PLAYER_IDS.library },
        })
      : new Response('', { status: 503 }),
  )
  render(<LibraryActivities subjectKey="child" libraryId={PLAYER_IDS.library} />)
  await screen.findByText('Atividade 201')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
  await screen.findByRole('alert')
  expect(screen.getByText('Atividade 201')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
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
  expect(seen).toContain(
    `/api/bibliotecas/tentativas?activityId=${PLAYER_IDS.activity}&history=true`,
  )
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
          levels: null,
        },
      ]),
    })
  })
  render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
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

const invitation = () => ({
  id: randomUUID(),
  libraryId: library.libraryId,
  activityId: PLAYER_IDS.activity,
  activityTitle: 'Dupla',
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
})
function MutationScreen({
  kind,
  subject,
  committed,
}: {
  kind: 'join' | 'start'
  subject: string
  committed?: () => void
}) {
  useLayoutEffect(() => {
    committed?.()
  }, [committed])
  return kind === 'join' ? (
    <LibrariesHome subjectKey={subject} />
  ) : (
    <ActivitySheet
      subjectKey={subject}
      activityId={PLAYER_IDS.activity}
      revisionId={PLAYER_IDS.revision}
      libraryId={PLAYER_IDS.library}
    />
  )
}
for (const kind of ['join', 'start'] as const) {
  for (const outcome of ['accepted', 'refused'] as const) {
    for (const transition of ['subject', 'unmount'] as const) {
      test(`${kind}: late ${outcome} cannot affect UI after ${transition}, including before passive effects`, async () => {
        const pending = Promise.withResolvers<Response>()
        const entered = Promise.withResolvers<void>()
        const pair = invitation()
        let reads = 0,
          releasedBeforeNextRead = false,
          mutationSignal: AbortSignal | null | undefined
        replaceFetch(
          async (input, init) => {
            const url = String(input)
            if (init?.method === 'POST') {
              mutationSignal = init.signal
              entered.resolve()
              return pending.promise
            }
            if (url.includes('/acesso/')) return Response.json(library)
            if (url.includes('/tentativas?')) return Response.json([])
            reads++
            return Response.json(
              kind === 'join'
                ? home([], true)
                : {
                    activityId: PLAYER_IDS.activity,
                    revisionId: PLAYER_IDS.revision,
                    libraryId: library.libraryId,
                    libraryAccess: library,
                    withdrawn: false,
                    variants: [],
                    content: playerView().content,
                  },
            )
          },
          async () =>
            Response.json({
              sessions: kind === 'join' ? [pair] : [],
              hasMore: false,
              nextCursor: null,
            }),
        )
        const view = render(<MutationScreen kind={kind} subject="A" />)
        fireEvent.click(
          await screen.findByRole('button', {
            name: kind === 'join' ? 'Fazer em dupla' : /Começar/,
          }),
        )
        await entered.promise
        const settle = () =>
          pending.resolve(
            outcome === 'accepted'
              ? Response.json({ attempt: { id: 'A-private-attempt' } })
              : Response.json({ error: { message: 'Private refusal A' } }, { status: 403 }),
          )
        if (transition === 'unmount') {
          view.unmount()
          settle()
        } else
          view.rerender(
            <MutationScreen
              kind={kind}
              subject="B"
              committed={() => {
                releasedBeforeNextRead = reads === 1
                settle()
              }}
            />,
          )
        await act(async () => {
          await pending.promise
        })
        expect(mutationSignal?.aborted).toBe(true)
        if (transition === 'subject') {
          await screen.findByRole('button', {
            name: kind === 'join' ? 'Fazer em dupla' : /Começar/,
          })
          expect(releasedBeforeNextRead).toBe(true)
          expect(screen.queryByText('Private refusal A') === null).toBe(true)
          expect(
            screen
              .getByRole('button', { name: kind === 'join' ? 'Fazer em dupla' : /Começar/ })
              .hasAttribute('disabled'),
          ).toBe(false)
        }
        expect(pushes).toEqual([])
      })
    }
  }
}

test('join does not POST after its point admission belongs to a previous subject', async () => {
  const pending = Promise.withResolvers<Response>(),
    entered = Promise.withResolvers<void>()
  const pair = invitation(),
    writes: string[] = []
  replaceFetch(
    async (input, init) => {
      const url = String(input)
      if (url.includes('/acesso/')) {
        entered.resolve()
        return pending.promise
      }
      if (init?.method === 'POST') {
        writes.push(url)
        return Response.json({ attempt: { id: 'wrong' } })
      }
      return Response.json(home([], true))
    },
    async () => Response.json({ sessions: [pair], hasMore: false, nextCursor: null }),
  )
  const view = render(<LibrariesHome subjectKey="A" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Fazer em dupla' }))
  await entered.promise
  view.rerender(<LibrariesHome subjectKey="B" />)
  await act(async () => {
    pending.resolve(Response.json(library))
    await pending.promise
  })
  expect(writes).toEqual([])
  expect(pushes).toEqual([])
})

test('start from B stays busy when an older A refusal finishes', async () => {
  const old = Promise.withResolvers<Response>(),
    current = Promise.withResolvers<Response>()
  let writes = 0
  replaceFetch(async (input, init) => {
    if (init?.method === 'POST') return ++writes === 1 ? old.promise : current.promise
    if (String(input).includes('/tentativas?')) return Response.json([])
    return Response.json({
      activityId: PLAYER_IDS.activity,
      revisionId: PLAYER_IDS.revision,
      libraryId: library.libraryId,
      libraryAccess: library,
      withdrawn: false,
      variants: [],
      content: playerView().content,
    })
  })
  const view = render(<MutationScreen kind="start" subject="A" />)
  fireEvent.click(await screen.findByRole('button', { name: /Começar/ }))
  await waitFor(() => expect(writes).toBe(1))
  view.rerender(<MutationScreen kind="start" subject="B" />)
  await waitFor(() =>
    expect(screen.getByRole('button', { name: /Começar/ }).hasAttribute('disabled')).toBe(false),
  )
  fireEvent.click(screen.getByRole('button', { name: /Começar/ }))
  await waitFor(() => expect(writes).toBe(2))
  await act(async () => {
    old.resolve(Response.json({ error: { message: 'Private refusal A' } }, { status: 403 }))
    await old.promise
  })
  expect(screen.queryByText('Private refusal A') === null).toBe(true)
  // Começando, o botão fica parado e diz "Abrindo".
  expect(screen.getByRole('button', { name: 'Abrindo' }).getAttribute('aria-disabled')).toBe('true')
  await act(async () => {
    current.resolve(Response.json({ attempt: { id: 'B-current-attempt' } }))
    await current.promise
  })
  expect(pushes).toEqual(['/bibliotecas/tentativa/B-current-attempt'])
})

for (const kind of ['join', 'start'] as const) {
  test(`${kind}: A→B→A does not adopt the first A operation or clear the new pending mutation`, async () => {
    const old = Promise.withResolvers<Response>(),
      latest = Promise.withResolvers<Response>(),
      pair = invitation()
    let writes = 0
    replaceFetch(
      async (input, init) => {
        const url = String(input)
        if (init?.method === 'POST') return ++writes === 1 ? old.promise : latest.promise
        if (url.includes('/acesso/')) return Response.json(library)
        if (url.includes('/tentativas?')) return Response.json([])
        return Response.json(
          kind === 'join'
            ? home([], true)
            : {
                activityId: PLAYER_IDS.activity,
                revisionId: PLAYER_IDS.revision,
                libraryId: library.libraryId,
                libraryAccess: library,
                withdrawn: false,
                variants: [],
                content: playerView().content,
              },
        )
      },
      async () =>
        Response.json({
          sessions: kind === 'join' ? [pair] : [],
          hasMore: false,
          nextCursor: null,
        }),
    )
    const button = () =>
      screen.getByRole('button', { name: kind === 'join' ? 'Fazer em dupla' : /Começar/ })
    const view = render(<MutationScreen kind={kind} subject="A" />)
    await screen.findByRole('button', { name: kind === 'join' ? 'Fazer em dupla' : /Começar/ })
    fireEvent.click(button())
    await waitFor(() => expect(writes).toBe(1))
    view.rerender(<MutationScreen kind={kind} subject="B" />)
    await screen.findByRole('button', { name: kind === 'join' ? 'Fazer em dupla' : /Começar/ })
    view.rerender(<MutationScreen kind={kind} subject="A" />)
    await screen.findByRole('button', { name: kind === 'join' ? 'Fazer em dupla' : /Começar/ })
    fireEvent.click(button())
    await waitFor(() => expect(writes).toBe(2))
    await act(async () => {
      old.resolve(Response.json({ attempt: { id: 'old-A' } }))
      await old.promise
    })
    expect(pushes).toEqual([])
    const ocupado =
      kind === 'join'
        ? button().hasAttribute('disabled')
        : screen.queryByRole('button', { name: 'Abrindo' }) !== null
    expect(ocupado).toBe(true)
    await act(async () => {
      latest.resolve(Response.json({ attempt: { id: 'latest-A' } }))
      await latest.promise
    })
    expect(pushes).toEqual(['/bibliotecas/tentativa/latest-A'])
  })
}
