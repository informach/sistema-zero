import { afterEach, beforeEach, expect, test } from 'bun:test'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ConfirmIdentityForm } from '../src/app/(app)/minha-familia/confirmar/confirm-form'

const sessionId = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
let calls: { path: string; session: string | null; signal?: AbortSignal | null }[]
let reply: (path: string) => Response | Promise<Response>
let meta: HTMLMetaElement
beforeEach(() => {
  happy?.setURL('https://familia.example.invalid/minha-familia/confirmar')
  resetPageSessionIdForTests()
  meta = document.createElement('meta')
  meta.name = 'sz-session'
  meta.content = sessionId
  document.head.append(meta)
  calls = []
  reply = () => Response.json({ ok: true, sent: false })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      calls.push({
        path,
        session: new Headers(init?.headers).get('x-sz-session'),
        signal: init?.signal,
      })
      return reply(path)
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  meta.remove()
  resetPageSessionIdForTests()
  happy?.setURL(previousHref)
})

test('cooldown permite usar um código já recebido sem anunciar um novo envio', async () => {
  render(<ConfirmIdentityForm next="/minha-familia" />)
  fireEvent.click(screen.getByRole('button', { name: 'Com código por e-mail' }))
  fireEvent.click(screen.getByRole('button', { name: 'Enviar o código' }))
  await waitFor(() =>
    expect(screen.queryByText(/Nenhum novo código foi enviado agora/) !== null).toBe(true),
  )
  expect(screen.queryByLabelText('Código enviado ao seu e-mail') !== null).toBe(true)
  expect(screen.queryByText(/Enviamos um código/) === null).toBe(true)
  expect(calls[0]?.session).toBe(sessionId)
})

test('envio e confirmação usam a mesma sessão do documento e não giram a conta', async () => {
  reply = (path) =>
    Response.json(path.endsWith('/codigo') ? { ok: true, sent: true } : { ok: true })
  let confirmed = 0
  render(
    <ConfirmIdentityForm
      next="/minha-familia"
      onConfirmed={() => {
        confirmed++
      }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Com código por e-mail' }))
  fireEvent.click(screen.getByRole('button', { name: 'Enviar o código' }))
  await waitFor(() =>
    expect(screen.queryByLabelText('Código enviado ao seu e-mail') !== null).toBe(true),
  )
  fireEvent.change(screen.getByLabelText('Código enviado ao seu e-mail'), {
    target: { value: '012345' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
  await waitFor(() => expect(confirmed).toBe(1))
  expect(calls.map((call) => call.session)).toEqual([sessionId, sessionId])
  expect(calls.map((call) => call.path.endsWith('/codigo'))).toEqual([true, false])
})

test('resposta atrasada não confirma após a conta mudar e a requisição é cancelada', async () => {
  const pending: { resolve?: (response: Response) => void } = {}
  reply = () =>
    new Promise<Response>((resolve) => {
      pending.resolve = resolve
    })
  let confirmed = 0
  render(
    <ConfirmIdentityForm
      next="/minha-familia"
      onConfirmed={() => {
        confirmed++
      }}
    />,
  )
  fireEvent.change(screen.getByLabelText('Sua senha'), { target: { value: 'senha-sintetica' } })
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
  await waitFor(() => expect(typeof pending.resolve).toBe('function'))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
    pending.resolve?.(Response.json({ ok: true }))
  })
  expect(calls[0]?.signal?.aborted).toBe(true)
  expect(confirmed).toBe(0)
  expect(screen.queryByText(/A conta mudou em outra aba/) !== null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
  expect(calls).toHaveLength(1)
})

test('resposta de confirmação fora do contrato não aciona a ação seguinte', async () => {
  reply = () => Response.json({})
  let confirmed = 0
  render(
    <ConfirmIdentityForm
      next="/minha-familia"
      onConfirmed={() => {
        confirmed++
      }}
    />,
  )
  fireEvent.change(screen.getByLabelText('Sua senha'), { target: { value: 'senha-sintetica' } })
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e continuar' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(confirmed).toBe(0)
})
