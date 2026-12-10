import { afterEach, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContinuityStudyDevices } from '../src/components/familia/continuity/continuity-study-devices'

const userId = randomUUID(),
  profileId = randomUUID()
const firstId = '11111111-1111-4111-8111-111111111111',
  secondId = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
type Call = { path: string; method: string; body: unknown; signal?: AbortSignal | null }
let calls: Call[], reply: (call: Call) => Response | Promise<Response>
function page(id = firstId, nextCursor: string | null = null) {
  const now = Date.now()
  return {
    profileId,
    grants: [
      {
        id,
        label: id === firstId ? 'Notebook' : 'Tablet',
        createdAt: new Date(now - 1000).toISOString(),
        expiresAt: new Date(now + 60_000).toISOString(),
        lastUsedAt: null,
      },
    ],
    nextCursor,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
}
beforeEach(() => {
  happy?.setURL('https://familia.example.invalid/minha-familia/continuidade')
  resetPageSessionIdForTests()
  calls = []
  reply = () => Response.json(page())
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        signal: init?.signal,
      }
      calls.push(call)
      return reply(call)
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  happy?.setURL(previousHref)
  resetPageSessionIdForTests()
})
function open() {
  return render(<ContinuityStudyDevices userId={userId} profileId={profileId} />)
}
function load() {
  fireEvent.click(screen.getByRole('button', { name: 'Conferir meus aparelhos' }))
}

test('consulta explícita pagina e encerra só o acesso escolhido depois do recibo', async () => {
  reply = (call) =>
    call.method === 'DELETE'
      ? Response.json({ profileId, grantId: firstId, revoked: true })
      : Response.json(call.path.includes('cursor=') ? page(secondId) : page(firstId, firstId))
  open()
  expect(calls).toHaveLength(0)
  load()
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Ver mais aparelhos' }) !== null).toBe(true),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais aparelhos' }))
  await waitFor(() => expect(screen.queryByText('Tablet') !== null).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar acesso de Notebook' }))
  await waitFor(() => expect(screen.queryByText('Notebook') === null).toBe(true))
  expect(screen.queryByText('Tablet') !== null).toBe(true)
  expect(calls.map((call) => call.method)).toEqual(['GET', 'GET', 'DELETE'])
  expect(calls[1]?.path.includes(`cursor=${firstId}`)).toBe(true)
  expect(calls[2]?.body).toEqual({ profileId, grantId: firstId })
})

test('resposta incerta bloqueia nova escrita até consulta explícita, sem repetir o encerramento', async () => {
  open()
  load()
  await waitFor(() => expect(screen.queryByText('Notebook') !== null).toBe(true))
  reply = () => {
    throw new TypeError('Resposta perdida')
  }
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar acesso de Notebook' }))
  await waitFor(() =>
    expect(
      screen.queryByText('Confira os acessos atuais antes de encerrar outro aparelho.') !== null,
    ).toBe(true),
  )
  const close = screen.getByRole('button', { name: 'Encerrar acesso de Notebook' })
  expect(close instanceof HTMLButtonElement && close.disabled).toBe(true)
  expect(calls.filter((call) => call.method === 'DELETE')).toHaveLength(1)
  reply = () => Response.json({ ...page(), grants: [] })
  load()
  await waitFor(() =>
    expect(screen.queryByText('Nenhum acesso de estudo aberto por você.') !== null).toBe(true),
  )
  expect(calls.filter((call) => call.method === 'DELETE')).toHaveLength(1)
})

test('trocar a sessão cancela a consulta e descarta a resposta atrasada com os dados do aparelho', async () => {
  let release: ((value: Response) => void) | undefined
  reply = () =>
    new Promise((resolve) => {
      release = resolve
    })
  open()
  load()
  await waitFor(() => expect(calls).toHaveLength(1))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
  })
  expect(calls[0]?.signal?.aborted).toBe(true)
  if (!release) throw new Error('Consulta de teste não começou.')
  await act(async () => {
    release?.(Response.json(page()))
  })
  expect(screen.queryByText('Notebook') === null).toBe(true)
  expect(
    screen.queryByText('A conta mudou em outra aba. Reabra esta página na sua própria conta.') !==
      null,
  ).toBe(true)
})

test('outro perfil ou recibo de outro acesso não esconde a autorização original', async () => {
  open()
  reply = () => Response.json({ ...page(), profileId: randomUUID() })
  load()
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(screen.queryByText('Notebook') === null).toBe(true)
  reply = () => Response.json(page())
  load()
  await waitFor(() => expect(screen.queryByText('Notebook') !== null).toBe(true))
  reply = () => Response.json({ profileId, grantId: secondId, revoked: true })
  fireEvent.click(screen.getByRole('button', { name: 'Encerrar acesso de Notebook' }))
  await waitFor(() =>
    expect(
      screen.queryByText('Confira os acessos atuais antes de encerrar outro aparelho.') !== null,
    ).toBe(true),
  )
  expect(screen.queryByText('Notebook') !== null).toBe(true)
})
