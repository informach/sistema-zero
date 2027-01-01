import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PedirAjuda } from '../src/components/kids/moldura/pedir-ajuda'
import { naFaixa } from './support/plataforma'

const original = globalThis.fetch
const hidden = Object.getOwnPropertyDescriptor(document, 'hidden')
afterEach(() => {
  cleanup()
  if (hidden) Object.defineProperty(document, 'hidden', hidden)
  else Reflect.deleteProperty(document, 'hidden')
  globalThis.fetch = original
})
test('a volta à aba não acumula verificações do mesmo pedido e a saída cancela a leitura', async () => {
  const signals: (AbortSignal | null | undefined)[] = []
  let finish!: (r: Response) => void
  const wait = new Promise<Response>((resolve) => {
    finish = resolve
  })
  globalThis.fetch = Object.assign(
    mock(async (url: RequestInfo | URL, init?: RequestInit) => {
      if (String(url) !== '/api/ajuda-acesso') return Response.json({})
      expect(init?.method ?? 'GET').toBe('GET')
      signals.push(init?.signal)
      if (signals.length === 1) return Response.json({ state: 'pending' })
      return wait
    }),
    { preconnect: original.preconnect },
  )
  const view = render(<PedirAjuda topic="molda" />, { wrapper: naFaixa('explorador') })
  expect(signals).toHaveLength(0)
  // A mensagem pode aparecer antes de o React instalar o listener do pedido.
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Pedir ajuda' }))
  })
  expect(await screen.findByText(/já recebeu seu pedido/)).toBeTruthy()
  Object.defineProperty(document, 'hidden', { configurable: true, value: true })
  fireEvent(document, new Event('visibilitychange'))
  expect(signals).toHaveLength(1)
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  fireEvent(document, new Event('visibilitychange'))
  fireEvent(document, new Event('visibilitychange'))
  expect(signals).toHaveLength(2)
  expect(signals[1]?.aborted).toBe(false)
  view.unmount()
  expect(signals[1]?.aborted).toBe(true)
  await act(async () => finish(Response.json({ state: 'checked' })))
})
