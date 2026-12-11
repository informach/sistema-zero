import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'

const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    push: () => {},
    refresh: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))
const { EscolhaDoTema } = await import('../src/components/kids/inventor/escolha-do-tema')

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

test('o tema escolhido vai para as preferências e dá nome e partes ao primeiro projeto', async () => {
  const corpos: unknown[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    corpos.push(JSON.parse(String(init?.body)))
    return Response.json({ platform: { version: 1 } })
  }) as unknown as typeof fetch
  const view = render(<EscolhaDoTema viewerId="v" tema={undefined} />)
  expect(view.queryByText(/Seu primeiro projeto/) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Fundo do mar' }))
  await waitFor(() => expect(corpos.length).toBe(1))
  expect(JSON.stringify(corpos[0])).toContain('"projectTheme":"fundo-do-mar"')
  expect(view.getByText('Seu primeiro projeto: Base Submarina')).toBeTruthy()
  expect(view.getByText(/Controle do submarino/)).toBeTruthy()
})
