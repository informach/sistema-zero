import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { PLAYER_IDS, playerView } from './activity-player-view'

const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('explorador')
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const VARIANT2 = '82000000-0000-4000-8000-000000000002'
const props = {
  subjectKey: 'child',
  activityId: PLAYER_IDS.activity,
  revisionId: PLAYER_IDS.revision,
  libraryId: PLAYER_IDS.library,
}
const originalFetch = globalThis.fetch
function sheet(variantId: string = PLAYER_IDS.variant, withdrawn = false) {
  return {
    ...props,
    libraryAccess: {
      libraryId: PLAYER_IDS.library,
      title: 'Biblioteca',
      description: '',
      libraryLicenseId: PLAYER_IDS.license,
    },
    withdrawn,
    variants: [
      { id: PLAYER_IDS.variant, title: 'No computador' },
      { id: VARIANT2, title: 'No tablet' },
    ],
    content: { ...playerView().content, variantId },
  }
}
function network(read: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => read(String(input), init),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
})
test('82: preferência pede ficha real dessa variante e começo usa só o conteúdo confirmado', async () => {
  const requests: { url: string; body: unknown }[] = []
  network((url, init) => {
    requests.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null })
    if (url.includes('/fichas/')) return Response.json(sheet(VARIANT2))
    if (url.includes('/tentativas?')) return Response.json([])
    return Response.json({ attempt: { id: PLAYER_IDS.attempt } })
  })
  render(<ActivitySheet {...props} initialVariantId={VARIANT2} />)
  const start = await screen.findByRole('button', { name: 'Começar' })
  expect(requests.some((r) => r.url.endsWith(`?variantId=${VARIANT2}`))).toBe(true)
  expect(screen.getByRole('button', { name: 'No tablet' }).getAttribute('aria-pressed')).toBe(
    'true',
  )
  fireEvent.click(start)
  await waitFor(() => expect(pushes.length).toBe(1))
  expect(requests.at(-1)?.body).toMatchObject({
    revisionId: PLAYER_IDS.revision,
    variantId: VARIANT2,
    origin: { kind: 'family_library', libraryLicenseId: PLAYER_IDS.license },
  })
})
test('83 RED: trocar a forma de fazer não permite começar a variante anterior enquanto a ficha nova está em voo', async () => {
  const late = Promise.withResolvers<Response>()
  let posts = 0,
    requested = false
  network((url, init) => {
    if (init?.method === 'POST') {
      posts++
      return Response.json({ attempt: { id: PLAYER_IDS.attempt } })
    }
    if (url.includes('/tentativas?')) return Response.json([])
    if (url.includes(`variantId=${VARIANT2}`)) {
      requested = true
      return late.promise
    }
    return Response.json(sheet())
  })
  render(<ActivitySheet {...props} />)
  const start = await screen.findByRole('button', { name: 'Começar' })
  fireEvent.click(screen.getByRole('button', { name: 'No tablet' }))
  await waitFor(() => expect(requested).toBe(true))
  fireEvent.click(start)
  expect(posts).toBe(0)
  expect(start.getAttribute('aria-disabled')).toBe('true')
  await act(async () => {
    late.resolve(Response.json(sheet(VARIANT2)))
    await late.promise
  })
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Começar' }) !== null).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }))
  await waitFor(() => expect(posts).toBe(1))
})
test('82: mudar preferência descarta ACK antigo sem trocar identidade nem renovar intenção', async () => {
  const late = Promise.withResolvers<Response>()
  let posts = 0
  network((url, init) => {
    if (init?.method === 'POST') {
      posts++
      return late.promise
    }
    if (url.includes('/tentativas?')) return Response.json([])
    return Response.json(
      sheet(url.includes(`variantId=${VARIANT2}`) ? VARIANT2 : PLAYER_IDS.variant),
    )
  })
  const view = render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Começar' }))
  await waitFor(() => expect(posts).toBe(1))
  view.rerender(<ActivitySheet {...props} initialVariantId={VARIANT2} />)
  await screen.findByRole('button', { name: 'No tablet' })
  await act(async () => {
    late.resolve(Response.json({ attempt: { id: PLAYER_IDS.attempt } }))
    await late.promise
  })
  expect(pushes.length).toBe(0)
})
test('ficha substituída não inicia trabalho novo; tentativa pausada mantém seu próprio link', async () => {
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([])
      : Response.json(sheet(PLAYER_IDS.variant, true)),
  )
  const view = render(<ActivitySheet {...props} />)
  await screen.findByText(/Esta atividade ganhou uma versão nova/)
  expect(screen.queryByRole('button', { name: 'Começar' }) === null).toBe(true)
  view.unmount()
  network((url) =>
    url.includes('/tentativas?')
      ? Response.json([
          {
            attemptId: PLAYER_IDS.attempt,
            activityId: PLAYER_IDS.activity,
            libraryId: PLAYER_IDS.library,
            activityTitle: 'Original',
            state: 'paused',
            sharedSessionId: null,
            updatedAt: '2026-12-04T00:00:00Z',
          },
        ])
      : Response.json(sheet(PLAYER_IDS.variant, true)),
  )
  render(<ActivitySheet {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Continuar de onde parei' }))
  expect(pushes).toEqual([`/bibliotecas/tentativa/${PLAYER_IDS.attempt}`])
})
