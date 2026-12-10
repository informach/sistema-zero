import { afterEach, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultLearnerPreferencesSchema } from '@sistemazero/core/family-continuity'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { ContinuityPreferences } from '../src/components/familia/continuity/continuity-preferences'

const userId = randomUUID(),
  profileId = randomUUID(),
  guardianId = randomUUID()
const guardian = {
  userId: guardianId,
  label: 'Ana',
  version: 0,
  permissions: [],
  canDelegate: true,
  canWithdraw: false,
  expiresAt: null,
}
function view(changes: Record<string, unknown> = {}) {
  const now = Date.now()
  return AdultLearnerPreferencesSchema.parse({
    ownership: { userId, profileId, version: 1, confirmedAt: '2026-01-01T03:00:00Z' },
    label: 'Meu perfil',
    stage: 'adult_dependent',
    dependentUntil: '2030-01-01T03:00:00Z',
    guardians: [guardian],
    nextCursor: null,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
    ...changes,
  })
}
const originalFetch = globalThis.fetch
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
type Call = { path: string; method: string; body: unknown; signal?: AbortSignal | null }
let calls: Call[]
let reply: (call: Call) => Response | Promise<Response>
beforeEach(() => {
  resetPageSessionIdForTests()
  happy?.setURL('https://familia.example.invalid/minha-familia/continuidade')
  calls = []
  reply = () => Response.json(view())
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

test('sem escolha inicial, autorizar uma permissão usa a própria versão e relê o resultado', async () => {
  reply = (call) =>
    Response.json(
      call.method === 'PUT'
        ? { version: 1 }
        : view({
            guardians: [
              {
                ...guardian,
                version: 1,
                permissions: ['read_progress'],
                canWithdraw: true,
                expiresAt: '2030-01-01T03:00:00Z',
              },
            ],
          }),
    )
  render(<ContinuityPreferences userId={userId} profileId={profileId} initial={view()} />)
  expect(calls).toHaveLength(0)
  expect(
    (screen.getByRole('button', { name: 'Salvar acompanhamento' }) as HTMLButtonElement).disabled,
  ).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Acompanhar minha aprendizagem' }))
  fireEvent.click(screen.getByRole('button', { name: 'Salvar acompanhamento' }))
  await waitFor(() => expect(screen.queryByText('Acompanhamento atualizado.') !== null).toBe(true))
  expect(calls[0]).toMatchObject({
    method: 'PUT',
    body: {
      profileId,
      guardianUserId: guardianId,
      expectedVersion: 0,
      permissions: ['read_progress'],
    },
  })
  expect(calls).toHaveLength(2)
  expect(calls[1]?.method).toBe('GET')
  expect(
    (screen.getByRole('button', { name: 'Salvar acompanhamento' }) as HTMLButtonElement).disabled,
  ).toBe(true)
})

test('resposta incerta exige conferir estado, sem repetir concessão nem criar compra', async () => {
  reply = (call) => {
    if (call.method === 'PUT') throw new TypeError('resposta perdida')
    return Response.json(view())
  }
  render(<ContinuityPreferences userId={userId} profileId={profileId} initial={view()} />)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Acompanhar minha aprendizagem' }))
  fireEvent.click(screen.getByRole('button', { name: 'Salvar acompanhamento' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(
    (screen.getByRole('button', { name: 'Salvar acompanhamento' }) as HTMLButtonElement).disabled,
  ).toBe(true)
  expect(calls).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Conferir estado atual' }))
  await waitFor(() => expect(calls.length).toBe(2))
  expect(calls[1]?.method).toBe('GET')
  expect(calls.every((call) => call.path.startsWith('/api/familia/continuidade/'))).toBe(true)
})

test('aos25 não concede acompanhamento e ainda permite retirar escolha anterior', async () => {
  const independent = (withdraw: boolean) =>
    view({
      stage: 'independent',
      dependentUntil: '2025-01-01T03:00:00Z',
      guardians: [
        {
          ...guardian,
          version: withdraw ? 1 : 2,
          canDelegate: false,
          canWithdraw: withdraw,
          expiresAt: '2030-01-01T03:00:00Z',
        },
      ],
    })
  reply = (call) => Response.json(call.method === 'PUT' ? { version: 2 } : independent(false))
  render(
    <ContinuityPreferences userId={userId} profileId={profileId} initial={independent(true)} />,
  )
  expect(screen.queryByRole('button', { name: 'Salvar acompanhamento' }) === null).toBe(true)
  const choices = screen.getByRole('group', { name: 'Ana' })
  expect(choices instanceof HTMLFieldSetElement && choices.disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Retirar acompanhamento' }))
  await waitFor(() => expect(screen.queryByText('Acompanhamento retirado.') !== null).toBe(true))
  expect(calls[0]?.body).toEqual({
    profileId,
    guardianUserId: guardianId,
    expectedVersion: 1,
    permissions: [],
  })
  expect(screen.queryByRole('button', { name: 'Retirar acompanhamento' }) === null).toBe(true)
})

test('ciclo de montagem estrito carrega sem loop ou estado de espera abandonado', async () => {
  render(
    <StrictMode>
      <ContinuityPreferences userId={userId} profileId={profileId} />
    </StrictMode>,
  )
  await waitFor(() => expect(screen.queryByRole('group', { name: 'Ana' }) !== null).toBe(true))
  expect(calls.length <= 2).toBe(true)
  expect(
    (screen.getByRole('button', { name: 'Conferir estado atual' }) as HTMLButtonElement).disabled,
  ).toBe(false)
})

test('troca de sessão limpa o acompanhamento e descarta a leitura anterior', async () => {
  const pending: { resolve?: (value: Response) => void } = {}
  reply = () =>
    new Promise<Response>((resolve) => {
      pending.resolve = resolve
    })
  render(<ContinuityPreferences userId={userId} profileId={profileId} initial={view()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Conferir estado atual' }))
  await waitFor(() => expect(typeof pending.resolve).toBe('function'))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
    pending.resolve?.(Response.json(view()))
  })
  expect(screen.queryByRole('group', { name: 'Ana' }) === null).toBe(true)
  expect(screen.queryByText(/A conta mudou em outra aba/) !== null).toBe(true)
  expect(calls[0]?.signal?.aborted).toBe(true)
})

test('falha de escrita após carga inicial não dispara leitura ou repetição automáticas', async () => {
  reply = (call) => {
    if (call.method === 'PUT') throw new TypeError('resposta perdida')
    return Response.json(view({ nextCursor: guardianId }))
  }
  render(<ContinuityPreferences userId={userId} profileId={profileId} />)
  await waitFor(() => expect(screen.queryByRole('group', { name: 'Ana' }) !== null).toBe(true))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Acompanhar minha aprendizagem' }))
  fireEvent.click(screen.getByRole('button', { name: 'Salvar acompanhamento' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(calls.map((call) => call.method)).toEqual(['GET', 'PUT'])
  const more = screen.getByRole('button', { name: 'Ver mais responsáveis' })
  expect(more instanceof HTMLButtonElement && more.disabled).toBe(true)
  fireEvent.click(more)
  expect(calls).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Conferir estado atual' }))
  await waitFor(() => expect(screen.queryByRole('alert') === null).toBe(true))
  expect(calls.map((call) => call.method)).toEqual(['GET', 'PUT', 'GET'])
})

test('paginação recusa responsáveis repetidos e conserva a lista anterior', async () => {
  reply = () => Response.json(view())
  render(
    <ContinuityPreferences
      userId={userId}
      profileId={profileId}
      initial={view({ nextCursor: guardianId })}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais responsáveis' }))
  await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
  expect(screen.getAllByRole('group', { name: 'Ana' })).toHaveLength(1)
  expect(calls[0]?.path).toContain(`cursor=${guardianId}`)
})
