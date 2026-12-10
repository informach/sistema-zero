import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { ArchiveItems } from '../src/components/kids/archive-items'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
test('acervo sem edição conserva nomes e permite consultar o restante, inclusive após lápides', async () => {
  const requests: RequestInit[] = []
  globalThis.fetch = Object.assign(
    mock(async (_url: string | Request | URL, options?: RequestInit) => {
      requests.push(options ?? {})
      return Response.json({
        items: [{ itemId: 'old', name: 'Meu trabalho antigo' }],
        nextCursor: null,
      })
    }),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <ArchiveItems
      initialItems={[]}
      nextCursor="depois-das-lapides"
      tool="pinta"
      viewerId="perfil"
      editorHref={null}
      parameter="desenho"
    />,
  )
  expect(view.queryByText(/Ainda não há/)).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Ver mais trabalhos' }))
  await waitFor(() => expect(view.getByText('Meu trabalho antigo')).toBeTruthy())
  expect(view.queryByRole('link')).toBeNull()
  expect(requests[0]?.headers).toEqual({ 'x-sz-viewer': 'perfil' })
})
test('uma falha ao carregar a próxima página conserva o que já foi encontrado', async () => {
  globalThis.fetch = Object.assign(
    mock(async () => new Response('{}', { status: 503 })),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <ArchiveItems
      initialItems={[{ itemId: 'a', name: 'Meu desenho' }]}
      nextCursor="next"
      tool="pinta"
      viewerId="perfil"
      editorHref="/pinta"
      parameter="desenho"
    />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Ver mais trabalhos' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toContain('continuam aqui'))
  expect(view.getByRole('link', { name: 'Meu desenho' }).getAttribute('href')).toBe(
    '/pinta?desenho=a',
  )
})

test('reinício de época substitui os itens da página antiga', async () => {
  globalThis.fetch = Object.assign(
    mock(async () =>
      Response.json({
        items: [{ itemId: 'novo', name: 'Nova época' }],
        nextCursor: null,
        restarted: true,
      }),
    ),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <ArchiveItems
      initialItems={[{ itemId: 'antigo', name: 'Época anterior' }]}
      nextCursor="pinta-causal.cursor"
      tool="pinta"
      viewerId="perfil"
      editorHref="/pinta"
      parameter="desenho"
    />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Ver mais trabalhos' }))
  await waitFor(() => expect(view.getByText('Nova época')).toBeTruthy())
  expect(view.queryByText('Época anterior')).toBeNull()
})
