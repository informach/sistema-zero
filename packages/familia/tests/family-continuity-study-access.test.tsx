import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultLearnerPreferencesSchema } from '@sistemazero/core/family-continuity'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContinuityStudyAccess } from '../src/components/familia/continuity/continuity-study-access'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'

const userId = randomUUID(),
  profileId = randomUUID()
function view(stage: 'adult_dependent' | 'independent' = 'adult_dependent') {
  const now = Date.now()
  return AdultLearnerPreferencesSchema.parse({
    ownership: { userId, profileId, version: 1, confirmedAt: '2026-01-01T03:00:00Z' },
    label: 'Meu perfil',
    stage,
    dependentUntil: stage === 'independent' ? '2025-01-01T03:00:00Z' : '2030-01-01T03:00:00Z',
    guardians: [],
    nextCursor: null,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
  })
}
function receipt(changes: Record<string, unknown> = {}) {
  const now = Date.now()
  return {
    profileId,
    code: 'ABCDE-FGHJK',
    issuedAt: new Date(now).toISOString(),
    codeExpiresAt: new Date(now + 600_000).toISOString(),
    durationDays: 30,
    ...changes,
  }
}
const originalFetch = globalThis.fetch
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
type Call = { path: string; body: unknown; signal?: AbortSignal | null }
let calls: Call[]
let reply: (call: Call) => Response | Promise<Response>
beforeEach(() => {
  happy?.setURL('https://familia.example.invalid/minha-familia/continuidade')
  resetPageSessionIdForTests()
  calls = []
  reply = () => Response.json(receipt())
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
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
  setSystemTime()
  globalThis.fetch = originalFetch
  happy?.setURL(previousHref)
  resetPageSessionIdForTests()
})
function open(own = view()) {
  render(
    <KidsOriginProvider origin="https://kids.example.invalid">
      <ContinuityStudyAccess userId={userId} view={own} />
    </KidsOriginProvider>,
  )
}
function issue() {
  fireEvent.click(screen.getByRole('button', { name: 'Gerar meu código de estudo' }))
}

test('só o comando explícito gera código próprio e não entrega a sessão adulta ao Kids', async () => {
  open()
  expect(calls).toHaveLength(0)
  issue()
  await waitFor(() => expect(screen.queryByLabelText('Seu código de estudo') !== null).toBe(true))
  const code = screen.getByLabelText('Seu código de estudo')
  expect(code instanceof HTMLInputElement && code.value).toBe('ABCDE-FGHJK')
  expect(calls.map(({ path, body }) => ({ path, body }))).toEqual([
    { path: '/api/familia/continuidade/codigo-estudo', body: { profileId } },
  ])
  expect(screen.getByRole('link', { name: 'Abrir Sistema Zero Kids' }).getAttribute('href')).toBe(
    'https://kids.example.invalid',
  )
  expect(sessionStorage.getItem('sz:family-continuity:v1')).toBeNull()
})

test.each([
  { profileId: randomUUID() },
  { issuedAt: '2031-01-01T00:00:00Z', codeExpiresAt: '2031-01-01T00:10:00Z' },
  { issuedAt: '2025-01-01T00:00:00Z', codeExpiresAt: '2025-01-01T00:10:00Z' },
  { codeExpiresAt: '2040-01-01T00:00:00Z' },
])('resposta fora do próprio perfil ou prazo não mostra um código utilizável: %j', async (changes) => {
  reply = () => Response.json(receipt(changes))
  open()
  issue()
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(screen.queryByLabelText('Seu código de estudo') === null).toBe(true)
  expect(calls).toHaveLength(1)
})

test('ao voltar para a aba, código vencido sai da tela sem nova emissão automática', async () => {
  const expires = Date.now() + 10_000
  reply = () => Response.json(receipt({ codeExpiresAt: new Date(expires).toISOString() }))
  open()
  issue()
  await waitFor(() => expect(screen.queryByLabelText('Seu código de estudo') !== null).toBe(true))
  await act(async () => {
    setSystemTime(new Date(expires + 1))
    window.dispatchEvent(new Event('focus'))
  })
  expect(screen.queryByLabelText('Seu código de estudo') === null).toBe(true)
  expect(screen.queryByText(/Esse código venceu/) !== null).toBe(true)
  expect(calls).toHaveLength(1)
})

test('trocar a sessão aborta emissão e descarta resposta atrasada', async () => {
  const pending = Promise.withResolvers<Response>()
  reply = () => pending.promise
  open()
  issue()
  await waitFor(() => expect(calls).toHaveLength(1))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
    pending.resolve(Response.json(receipt()))
  })
  expect(screen.queryByLabelText('Seu código de estudo') === null).toBe(true)
  expect(screen.queryByText(/A conta mudou em outra aba/) !== null).toBe(true)
  expect(calls[0]?.signal?.aborted).toBe(true)
})

test('aos25 não existe comando de geração nem retorno ao Kids', () => {
  open(view('independent'))
  expect(screen.queryByRole('button', { name: 'Gerar meu código de estudo' }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: 'Conferir meus aparelhos' }) !== null).toBe(true)
  expect(screen.queryByRole('link') === null).toBe(true)
  expect(screen.queryByText(/preservando seu perfil e seu histórico/) !== null).toBe(true)
  expect(calls).toHaveLength(0)
})
