import { afterEach, expect, mock, test } from 'bun:test'
import type { PublicPortfolioPage } from '@sistemazero/core/hub-access'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { PublicPortfolio } from '../src/components/kids/public-portfolio'

const originalFetch = globalThis.fetch
const profileId = '10000000-0000-4000-8000-000000000001'
const item = {
  publicationKey: 'a'.repeat(64),
  title: 'Minha primeira criação',
  playId: 'old-play',
  coverUrl: null,
  publishedAt: '2024-04-01T12:00:00Z',
  ageBand: 'construtor' as const,
}
const initial: PublicPortfolioPage = { profileId, items: [item], nextCursor: 'next-page' }
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function fetchReply(body: unknown, status = 200) {
  globalThis.fetch = Object.assign(
    mock(async () => Response.json(body, { status })),
    { preconnect: originalFetch.preconnect },
  )
}
test('portfólio mostra ano e faixa histórica e carrega publicações além da primeira página', async () => {
  const calls: { url: string; headers: HeadersInit | undefined }[] = []
  globalThis.fetch = Object.assign(
    mock(async (url: string | Request | URL, init?: RequestInit) => {
      calls.push({ url: url.toString(), headers: init?.headers })
      return Response.json({
        profileId,
        items: [
          {
            ...item,
            publicationKey: 'b'.repeat(64),
            title: 'Projeto recente',
            publishedAt: '2026-05-01T12:00:00Z',
            ageBand: 'inventor',
          },
        ],
        nextCursor: null,
      })
    }),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(<PublicPortfolio profileId={profileId} viewerId="viewer" initial={initial} />)
  expect(view.getByRole('heading', { name: '2024' }).textContent).toBe('2024')
  expect(view.getByText('Construtor').textContent).toBe('Construtor')
  fireEvent.click(view.getByRole('button', { name: 'Ver mais projetos' }))
  await waitFor(() => expect(view.queryByText('Projeto recente') !== null).toBe(true))
  expect(view.getByRole('heading', { name: '2026' }).textContent).toBe('2026')
  expect(view.queryByText('Minha primeira criação') !== null).toBe(true)
  expect(calls[0]?.url).toContain('cursor=next-page')
  expect(new Headers(calls[0]?.headers).get('x-sz-viewer')).toBe('viewer')
  expect(view.queryByRole('button', { name: 'Ver mais projetos' }) === null).toBe(true)
})
test('falha inicial oferece nova tentativa e não afirma portfólio vazio', async () => {
  fetchReply({}, 503)
  const view = render(<PublicPortfolio profileId={profileId} viewerId="viewer" initial={null} />)
  expect(view.queryByText(/Ainda não há/) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Tentar novamente' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toContain('Não conseguimos'))
})
test('retirada da visibilidade na próxima página encerra a apresentação do portfólio', async () => {
  fetchReply({}, 403)
  const view = render(<PublicPortfolio profileId={profileId} viewerId="viewer" initial={initial} />)
  fireEvent.click(view.getByRole('button', { name: 'Ver mais projetos' }))
  await waitFor(() =>
    expect(view.queryByText('Este portfólio não está disponível.') !== null).toBe(true),
  )
  expect(view.queryByText('Minha primeira criação') === null).toBe(true)
})
