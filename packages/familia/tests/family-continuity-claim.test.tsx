import { afterEach, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_CONTINUITY_ACKNOWLEDGEMENT,
  FAMILY_CONTINUITY_POLICY_VERSION,
} from '@sistemazero/core/family-continuity'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContinuityClaim } from '../src/components/familia/continuity/continuity-claim'
import { continuityInvitation } from '../src/lib/continuity-invitation'

const userId = randomUUID()
const profileId = randomUUID()
const token = 'a'.repeat(64)
const ownership = { profileId, userId, confirmedAt: new Date().toISOString(), version: 1 }
const preview = {
  state: 'pending',
  profileId,
  label: 'Apelido próprio',
  confirmedBy: 'Ana',
  expiresAt: '2099-01-01T03:00:00Z',
}
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
const originalFetch = globalThis.fetch
type Call = { path: string; body: unknown }
let calls: Call[]
let answer: (call: Call) => Response | Promise<Response>
beforeEach(() => {
  resetPageSessionIdForTests()
  happy?.setURL('https://familia.example.invalid/minha-familia/continuidade/confirmar')
  continuityInvitation.capture(window.sessionStorage, `#convite=${token}`)
  calls = []
  answer = (call) =>
    Response.json(
      call.path.endsWith('/previa')
        ? preview
        : call.path.endsWith('/codigo')
          ? { sent: true }
          : ownership,
    )
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      calls.push(call)
      return answer(call)
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  window.sessionStorage.clear()
  happy?.setURL(previousHref)
  resetPageSessionIdForTests()
})
async function ready() {
  await waitFor(() => expect(screen.queryByText(preview.label) !== null).toBe(true))
}
function acknowledge() {
  fireEvent.click(screen.getByRole('checkbox', { name: FAMILY_CONTINUITY_ACKNOWLEDGEMENT }))
  fireEvent.change(screen.getByLabelText('Código recebido no seu e-mail'), {
    target: { value: '012345' },
  })
}

test('só a confirmação explícita consome o código, junto do vínculo na própria conta', async () => {
  render(<ContinuityClaim userId={userId} />)
  await ready()
  expect(calls).toEqual([{ path: '/api/familia/continuidade/previa', body: { token } }])
  expect(
    (screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Enviar código para meu e-mail' }))
  await waitFor(() =>
    expect(screen.queryByText('Código enviado ao e-mail da sua conta.') !== null).toBe(true),
  )
  expect(calls.at(-1)).toEqual({ path: '/api/familia/continuidade/codigo', body: {} })
  expect(calls.some((call) => call.path === '/api/familia/confirmar')).toBe(false)
  acknowledge()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }))
  await waitFor(() =>
    expect(screen.queryByText('Seu acesso próprio está confirmado') !== null).toBe(true),
  )
  expect(calls.at(-1)).toEqual({
    path: '/api/familia/continuidade/confirmar',
    body: {
      token,
      code: '012345',
      policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
      acknowledgeOwnProfile: true,
    },
  })
  expect(continuityInvitation.read(window.sessionStorage)).toBeNull()
})

test('resposta perdida conserva o comando e permite reconhecer o mesmo aceite sem novo código', async () => {
  let attempts = 0
  answer = (call) => {
    if (call.path.endsWith('/previa')) return Response.json(preview)
    if (++attempts === 1) throw new TypeError('offline')
    return Response.json(ownership)
  }
  render(<ContinuityClaim userId={userId} />)
  await ready()
  acknowledge()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(continuityInvitation.read(window.sessionStorage)).toBe(token)
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }))
  await waitFor(() =>
    expect(screen.queryByText('Seu acesso próprio está confirmado') !== null).toBe(true),
  )
  expect(calls[1]).toEqual(calls[2])
  expect(attempts).toBe(2)
})

test('resposta de outro titular não confirma nem apaga o convite', async () => {
  answer = (call) =>
    Response.json(call.path.endsWith('/previa') ? preview : { ...ownership, userId: randomUUID() })
  render(<ContinuityClaim userId={userId} />)
  await ready()
  acknowledge()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(screen.queryByText('Seu acesso próprio está confirmado') === null).toBe(true)
  expect(continuityInvitation.read(window.sessionStorage)).toBe(token)
})

test('prévia atrasada é descartada quando outra aba muda a conta', async () => {
  const pending: { resolve?: (value: Response) => void } = {}
  answer = () =>
    new Promise<Response>((resolve) => {
      pending.resolve = resolve
    })
  render(<ContinuityClaim userId={userId} />)
  await waitFor(() => expect(typeof pending.resolve).toBe('function'))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
    pending.resolve?.(Response.json(preview))
  })
  expect(screen.queryByText(preview.label) === null).toBe(true)
  expect(screen.queryByText(/A conta mudou em outra aba/) !== null).toBe(true)
  expect(calls).toHaveLength(1)
})

test('replay concluído mostra titularidade existente sem emitir ou consumir outro OTP', async () => {
  answer = () => Response.json({ state: 'completed', ownership })
  render(<ContinuityClaim userId={userId} />)
  await waitFor(() =>
    expect(screen.queryByText('Seu acesso próprio está confirmado') !== null).toBe(true),
  )
  expect(calls).toHaveLength(1)
  expect(screen.queryByLabelText('Código recebido no seu e-mail') === null).toBe(true)
  expect(continuityInvitation.read(window.sessionStorage)).toBeNull()
})

test('cooldown não anuncia envio de código; uma prévia vencida não oferece confirmar', async () => {
  answer = (call) => Response.json(call.path.endsWith('/previa') ? preview : { sent: false })
  const mounted = render(<ContinuityClaim userId={userId} />)
  await ready()
  fireEvent.click(screen.getByRole('button', { name: 'Enviar código para meu e-mail' }))
  await waitFor(() =>
    expect(screen.queryByText(/Não foi enviado um novo código agora/) !== null).toBe(true),
  )
  expect(screen.queryByText('Código enviado ao e-mail da sua conta.') === null).toBe(true)
  mounted.unmount()
  answer = () => Response.json({ ...preview, expiresAt: '2020-01-01T03:00:00Z' })
  render(<ContinuityClaim userId={userId} />)
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Conferir de novo' }) !== null).toBe(true),
  )
  expect(screen.queryByRole('checkbox') === null).toBe(true)
})

test('trocar a conta recebida pelo componente apaga a prévia e descarta a resposta anterior', async () => {
  const pending: { resolve?: (value: Response) => void } = {}
  answer = () =>
    calls.length === 1
      ? Response.json(preview)
      : new Promise<Response>((resolve) => {
          pending.resolve = resolve
        })
  const mounted = render(<ContinuityClaim userId={userId} />)
  await ready()
  acknowledge()
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar meu acesso próprio' }))
  await waitFor(() => expect(typeof pending.resolve).toBe('function'))
  const acknowledgeOld = pending.resolve
  if (!acknowledgeOld) throw new Error('Resposta anterior ausente.')
  mounted.rerender(<ContinuityClaim userId={randomUUID()} />)
  expect(screen.queryByText(preview.label) === null).toBe(true)
  await act(async () => acknowledgeOld(Response.json(ownership)))
  expect(screen.queryByText('Seu acesso próprio está confirmado') === null).toBe(true)
})
