import { afterEach, expect, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { GuardianGamesCard } from '../src/app/(app)/minha-familia/_components/guardian-games-card'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'

const originalFetch = globalThis.fetch
const first = '11111111-1111-4111-8111-111111111111'
const second = '22222222-2222-4222-8222-222222222222'
const gameId = '33333333-3333-4333-8333-333333333333'
const publishedAt = '2026-12-03T10:00:00.123456Z'
function install(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => handler(String(input), init),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = originalFetch
})

test('histórico pendente e indisponibilidade não são ausência comprovada de jogos', async () => {
  install(async () =>
    Response.json({
      profileId: first,
      state: 'classification_pending',
      games: [],
      nextCursor: null,
    }),
  )
  const view = render(<GuardianGamesCard profileId={first} />)
  expect(await screen.findByText(/Parte do histórico ainda precisa de conferência/)).toBeTruthy()
  expect(screen.queryByText('Nenhum jogo publicado nesta semana.')).toBeNull()
  view.unmount()
  install(async () =>
    Response.json({ profileId: first, state: 'unavailable', games: null, nextCursor: null }),
  )
  render(<GuardianGamesCard profileId={first} />)
  expect(await screen.findByText('Não foi possível consultar os jogos agora.')).toBeTruthy()
  expect(screen.queryByText('Nenhum jogo publicado nesta semana.')).toBeNull()
})

test('pagina jogos confirmados e revogação limpa também a página já exibida', async () => {
  const calls: string[] = []
  install(async (url, init) => {
    calls.push(url)
    expect(init?.cache).toBe('no-store')
    if (url.includes('?')) return Response.json({}, { status: 404 })
    return Response.json({
      profileId: first,
      state: 'available',
      games: [{ id: gameId, title: 'Nave confirmada', playId: 'nave', publishedAt }],
      nextCursor: { createdAt: publishedAt, id: gameId },
    })
  })
  // O jogo da criança toca no `/jogar` do Kids: o link usa a origem do Kids lida pelo layout.
  render(
    <KidsOriginProvider origin="https://kids.test">
      <GuardianGamesCard profileId={first} />
    </KidsOriginProvider>,
  )
  const link = await screen.findByRole('link', { name: /^Nave confirmada/ })
  expect(link.getAttribute('href')).toBe('https://kids.test/jogar/nave')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais jogos' }))
  expect(
    await screen.findByText(/Seu vínculo atual não permite consultar estes jogos/),
  ).toBeTruthy()
  expect(screen.queryByText('Nave confirmada')).toBeNull()
  expect(calls[1]).toContain(`afterId=${gameId}`)
  expect(calls[1]).toContain('afterAt=')
})

test('troca de perfil aborta a operação e ignora ACK tardio do perfil anterior', async () => {
  const deferred = Promise.withResolvers<Response>()
  const captured: { signal?: AbortSignal | null } = {}
  install(async (url, init) => {
    if (url.includes(first)) {
      captured.signal = init?.signal
      return deferred.promise
    }
    return Response.json({ profileId: second, state: 'available', games: [], nextCursor: null })
  })
  const view = render(<GuardianGamesCard profileId={first} />)
  await waitFor(() => expect(captured.signal).toBeDefined())
  view.rerender(<GuardianGamesCard profileId={second} />)
  expect(await screen.findByText('Nenhum jogo publicado nesta semana.')).toBeTruthy()
  expect(captured.signal?.aborted).toBe(true)
  await act(async () => {
    deferred.resolve(
      Response.json({
        profileId: first,
        state: 'available',
        games: [{ id: gameId, title: 'Não mostrar', playId: 'antigo', publishedAt }],
        nextCursor: null,
      }),
    )
    await deferred.promise
  })
  expect(screen.queryByText('Não mostrar')).toBeNull()
})
