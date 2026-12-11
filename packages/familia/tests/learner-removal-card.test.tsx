import { afterEach, expect, setSystemTime, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { RequestLearnerRemovalSchema } from '@sistemazero/core/account-removal/learner'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  LearnerRemovalCard,
  PendingRemovals,
} from '../src/app/(app)/minha-familia/_components/learner-removal'

const profileId = randomUUID(),
  originalFetch = globalThis.fetch
type Call = { path: string; init?: RequestInit; body: unknown }
function serve(handler: (call: Call) => Response | Promise<Response>) {
  resetPageSessionIdForTests()
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        init,
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      calls.push(call)
      return handler(call)
    },
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
function removal(operationId: string = randomUUID(), target: string = profileId) {
  const now = Date.now()
  return {
    operationId,
    target: { kind: 'learner_profile', profileId: target },
    state: 'scheduled',
    requestedAt: new Date(now).toISOString(),
    eraseAfter: new Date(now + 7 * 86_400_000).toISOString(),
    cancelledAt: null,
    finalizedAt: null,
  }
}
afterEach(() => {
  setSystemTime()
  globalThis.fetch = originalFetch
  resetPageSessionIdForTests()
})

test('pedido confirmado permite desistir só depois do recibo cancelado da mesma operação', async () => {
  let current: ReturnType<typeof removal> | null = null
  const calls = serve((call) => {
    if (call.path.endsWith('/cancelar') && current)
      return Response.json({
        removal: { ...current, state: 'cancelled', cancelledAt: new Date().toISOString() },
      })
    if (call.init?.method === 'POST') {
      const body = RequestLearnerRemovalSchema.parse(call.body)
      current = removal(body.operationId)
    }
    return Response.json({ removal: current })
  })
  open()
  await act(async () => {})
  await confirm()
  fireEvent.click(await screen.findByRole('button', { name: 'Desistir da exclusão' }))
  await screen.findByText('Exclusão cancelada. O histórico do perfil foi preservado.')
  expect(calls.filter((call) => call.init?.method === 'POST')).toHaveLength(2)
  const command = RequestLearnerRemovalSchema.parse(
    calls.find((call) => call.init?.method === 'POST' && !call.path.endsWith('/cancelar'))?.body,
  )
  expect(calls.at(-1)?.path.endsWith(`/${command.operationId}/cancelar`)).toBe(true)
})

test('fila conserva o pedido após cancelamento incerto e só libera ação depois de conferir', async () => {
  const row = removal()
  let loadFailed = false
  const calls = serve((call) => {
    if (call.init?.method === 'POST') return Response.json({ removal: null })
    if (loadFailed)
      return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    return Response.json({ removals: [{ name: 'Bia', removal: row }] })
  })
  render(<PendingRemovals />)
  fireEvent.click(await screen.findByRole('button', { name: 'Desistir' }))
  await screen.findByRole('alert')
  const cancel = screen.getByRole('button', { name: 'Desistir' })
  expect(cancel instanceof HTMLButtonElement && cancel.disabled).toBe(true)
  loadFailed = true
  fireEvent.click(screen.getByRole('button', { name: 'Conferir exclusões' }))
  await waitFor(() => expect(calls).toHaveLength(3))
  expect(screen.queryByRole('button', { name: 'Desistir' }) !== null).toBe(true)
  expect(
    screen.queryByText('Exclusão cancelada. O histórico do perfil foi preservado.') === null,
  ).toBe(true)
})

test('aniversário do prazo impede desistir na tela sem pedir uma escrita vencida', async () => {
  const row = removal()
  const calls = serve(() => Response.json({ removal: row }))
  open()
  await screen.findByRole('button', { name: 'Desistir da exclusão' })
  setSystemTime(new Date(Date.parse(row.eraseAfter)))
  fireEvent.click(screen.getByRole('button', { name: 'Desistir da exclusão' }))
  await screen.findByRole('alert')
  expect(calls).toHaveLength(1)
})
function open() {
  return render(<LearnerRemovalCard profileId={profileId} name="Bia" />)
}
async function confirm() {
  fireEvent.click(await screen.findByRole('button', { name: 'Excluir o perfil' }))
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Pedir a exclusão' }))
}

test('outro responsável confirma o mesmo pedido pendente após conferir as consequências', async () => {
  const scheduled = removal()
  const pending = {
    ...scheduled,
    state: 'awaiting_consents',
    eraseAfter: null,
    consent: { required: 2, confirmed: 1, canConfirm: true },
  }
  const calls = serve((call) =>
    Response.json({ removal: call.init?.method === 'POST' ? scheduled : pending }),
  )
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Conferir e confirmar a exclusão' }))
  const button = screen.getByRole('button', { name: 'Confirmar minha concordância' })
  expect(button instanceof HTMLButtonElement && button.disabled).toBe(true)
  expect(screen.queryByText(/só então ele é bloqueado e começam os sete dias/) !== null).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button)
  await screen.findByRole('button', { name: 'Desistir da exclusão' })
  const command = RequestLearnerRemovalSchema.parse(
    calls.find((call) => call.init?.method === 'POST')?.body,
  )
  expect(command.operationId).toBe(scheduled.operationId)
  expect(calls.filter((call) => call.init?.method === 'POST')).toHaveLength(1)
})

test('quem já confirmou aguarda os outros e não recebe um botão para criar outro pedido', async () => {
  serve(() =>
    Response.json({
      removal: {
        ...removal(),
        state: 'awaiting_consents',
        eraseAfter: null,
        consent: { required: 2, confirmed: 1, canConfirm: false },
      },
    }),
  )
  open()
  await screen.findByText('Você já confirmou este pedido.')
  expect(screen.queryByRole('button', { name: 'Excluir o perfil', exact: true }) === null).toBe(
    true,
  )
  expect(screen.queryByRole('button', { name: 'Conferir e confirmar a exclusão' }) === null).toBe(
    true,
  )
  expect(screen.queryByText(/Os sete dias começam após a última confirmação/) !== null).toBe(true)
})

test('falha de consulta não libera uma nova exclusão nem vira ausência de pedido', async () => {
  const calls = serve(() =>
    Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 }),
  )
  open()
  await waitFor(() => expect(calls).toHaveLength(1))
  await act(async () => {})
  const button = screen.queryByRole('button', { name: 'Excluir o perfil' })
  expect(button === null || (button instanceof HTMLButtonElement && button.disabled)).toBe(true)
  expect(screen.queryByRole('alert') !== null).toBe(true)
})

test('resposta de outro perfil não oferece desistir de sua operação', async () => {
  serve(() => Response.json({ removal: removal(randomUUID(), randomUUID()) }))
  open()
  await act(async () => {})
  expect(screen.queryByRole('button', { name: 'Desistir da exclusão' }) === null).toBe(true)
  expect(screen.queryByRole('alert') !== null).toBe(true)
})

test('resposta perdida conserva o mesmo pedido para repetição explícita', async () => {
  const commands: unknown[] = []
  serve((call) => {
    if (call.init?.method === 'POST') {
      commands.push(call.body)
      throw new TypeError('Resposta perdida')
    }
    return Response.json({ removal: null })
  })
  open()
  await act(async () => {})
  await confirm()
  await waitFor(() => expect(commands).toHaveLength(1))
  await waitFor(() => {
    const button = screen.getByRole('button', { name: 'Pedir a exclusão' })
    expect(button instanceof HTMLButtonElement && !button.disabled).toBe(true)
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pedir a exclusão' }))
  await waitFor(() => expect(commands).toHaveLength(2))
  expect(commands[0]).toEqual(commands[1])
})

test('troca de sessão cancela a consulta e não instala o pedido anterior', async () => {
  const deferred = Promise.withResolvers<Response>()
  const calls = serve(() => deferred.promise)
  open()
  await waitFor(() => expect(calls).toHaveLength(1))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
  })
  expect(calls[0]?.init?.signal?.aborted).toBe(true)
  await act(async () => {
    deferred.resolve(Response.json({ removal: removal() }))
  })
  expect(screen.queryByRole('button', { name: 'Desistir da exclusão' }) === null).toBe(true)
})

test('lista de exclusões indisponível mostra falha e permite nova conferência', async () => {
  serve(() => Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 }))
  render(<PendingRemovals />)
  await act(async () => {})
  expect(screen.queryByRole('alert') !== null).toBe(true)
  expect(screen.queryByRole('button', { name: 'Conferir exclusões' }) !== null).toBe(true)
})
