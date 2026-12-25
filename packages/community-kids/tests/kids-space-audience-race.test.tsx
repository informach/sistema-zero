import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { HubThreadView } from '../src/lib/types'
import { convivio } from './support/convivio'
import { naFaixa } from './support/plataforma'

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
}))
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')
const originalFetch = globalThis.fetch
const channelId = 'review-channel'

function deferred() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}
function thread(id: string, title: string): HubThreadView {
  return {
    id,
    title,
    channelId,
    version: 1,
    authorId: 'author',
    slug: id,
    body: 'Um projeto.',
    isPinned: false,
    isLocked: false,
    status: 'visible',
    pending: false,
    commentCount: 0,
    isShowcase: true,
    authorDisplayName: 'Bia',
    authorPublic: false,
    coverImageUrl: null,
    playId: null,
    challengeKey: null,
    reactions: [],
    attachments: [],
    lastActivityAt: '2026-12-10T12:00:00Z',
    createdAt: '2026-12-10T12:00:00Z',
    editedAt: null,
  } as HubThreadView
}
const page = (items: HubThreadView[], audienceBand: 'visionario' | 'realizador') =>
  Response.json({ items, audienceBand, nextCursor: null, hasMore: false })

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

for (const initialBand of ['realizador', 'visionario'] as const) {
  for (const first of ['feed', 'shelf'] as const) {
    test(`Mural ${initialBand}: respostas de faixas diferentes não se misturam; ${first} primeiro`, async () => {
      const feed = deferred(),
        shelf = deferred()
      let feedCalls = 0,
        shelfCalls = 0,
        spaceCalls = 0
      globalThis.fetch = Object.assign(
        mock(async (input: RequestInfo | URL, init?: RequestInit) => {
          const path = String(input)
          if (init?.method === 'POST') return Response.json({ ok: true })
          if (path === '/api/hub/spaces/mural')
            return Response.json({
              id: 'review-space',
              slug: 'mural',
              name: 'Mural',
              description: 'Projetos',
              iconUrl: null,
              audience: 'kids',
              audienceBand: ++spaceCalls === 1 ? initialBand : 'realizador',
              locked: false,
              canInteract: true,
            })
          if (path === '/api/hub/spaces/mural/channels')
            return Response.json({
              items: [
                {
                  id: channelId,
                  spaceId: 'review-space',
                  slug: 'parede',
                  name: 'Parede',
                  topic: null,
                  postingPolicy: 'staff_only',
                  requiresApproval: false,
                  hasUnread: false,
                },
              ],
            })
          if (path.includes('challenge='))
            return ++shelfCalls === 1 ? shelf.promise : page([], 'realizador')
          if (path.includes('/threads'))
            return ++feedCalls === 1
              ? feed.promise
              : page([thread('new', 'Projeto da faixa atual')], 'realizador')
          throw new Error(`Unexpected request: ${path}`)
        }),
        { preconnect: originalFetch.preconnect },
      )
      render(
        <KidsSpaceViewClient
          slug="mural"
          viewerId="viewer"
          mode="wall"
          lockedView={null}
          convivio={convivio()}
          challenge={{ key: 'm:2026-12', title: 'Tema' }}
        />,
        { wrapper: naFaixa('construtor') },
      )
      await waitFor(() => expect([feedCalls, shelfCalls]).toEqual([1, 1]))
      await act(async () => {
        if (first === 'feed')
          feed.resolve(page([thread('new', 'Projeto da faixa atual')], 'realizador'))
        else shelf.resolve(page([thread('old', 'Projeto da faixa anterior')], 'visionario'))
      })
      await act(async () => {
        if (first === 'feed')
          shelf.resolve(page([thread('old', 'Projeto da faixa anterior')], 'visionario'))
        else feed.resolve(page([thread('new', 'Projeto da faixa atual')], 'realizador'))
      })
      await screen.findByText('Projeto da faixa atual')
      expect(screen.queryByText('Projeto da faixa anterior')).toBeNull()
    })
  }
}
