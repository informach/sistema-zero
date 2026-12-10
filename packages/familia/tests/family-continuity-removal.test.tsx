import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { z } from 'zod'
import { ContinuityRemoval } from '../src/components/familia/continuity/continuity-removal'

const userId = randomUUID(),
  profileId = randomUUID(),
  originalFetch = globalThis.fetch
function view(
  operationId: string,
  target = profileId,
  state: 'scheduled' | 'cancelled' = 'scheduled',
) {
  const now = Date.now()
  return {
    operationId,
    target: { kind: 'learner_profile', profileId: target },
    state,
    requestedAt: new Date(now).toISOString(),
    eraseAfter: new Date(now + 7 * 86_400_000).toISOString(),
    cancelledAt: state === 'cancelled' ? new Date(now).toISOString() : null,
    finalizedAt: null,
  }
}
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
afterEach(() => {
  globalThis.fetch = originalFetch
  resetPageSessionIdForTests()
})

test('o titular usa o protocolo comum com o próprio perfil e desiste sem informar ator parental', async () => {
  const calls = serve((call) => {
    if (call.init?.method !== 'POST') return Response.json({ removal: null })
    const body = z.record(z.string(), z.unknown()).parse(call.body)
    const operationId = IdentityUuidSchema.parse(body.operationId)
    return Response.json({
      removal: view(
        operationId,
        profileId,
        call.path.endsWith('/cancelar') ? 'cancelled' : 'scheduled',
      ),
    })
  })
  render(<ContinuityRemoval userId={userId} profileId={profileId} />)
  await act(async () => {})
  fireEvent.click(screen.getByRole('button', { name: 'Excluir o perfil' }))
  expect(screen.queryByRole('dialog', { name: 'Excluir meu perfil' }) !== null).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Pedir a exclusão' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Desistir da exclusão' }))
  await screen.findByText('Exclusão cancelada. O histórico do perfil foi preservado.')
  expect(calls).toHaveLength(3)
  expect(calls[0]?.path).toBe(`/api/familia/continuidade/exclusao?profileId=${profileId}`)
  const body = z.record(z.string(), z.unknown()).parse(calls[1]?.body)
  expect(body).toEqual({ profileId, operationId: body.operationId, acknowledged: true })
  expect(calls[2]?.body).toEqual({ profileId, operationId: body.operationId })
  expect(calls[2]?.path).toBe('/api/familia/continuidade/exclusao/cancelar')
})

test('recibo alheio deixa a leitura própria indisponível, sem oferecer outra exclusão', async () => {
  serve(() => Response.json({ removal: view(randomUUID(), randomUUID()) }))
  render(<ContinuityRemoval userId={userId} profileId={profileId} />)
  await screen.findByRole('alert')
  const request = screen.queryByRole('button', { name: 'Excluir o perfil' })
  expect(request === null || (request instanceof HTMLButtonElement && request.disabled)).toBe(true)
})

test('selecionar outra conta retira o contexto próprio e cancela a leitura anterior', async () => {
  const deferred = Promise.withResolvers<Response>()
  const calls = serve(() => deferred.promise)
  const mounted = render(<ContinuityRemoval userId={userId} profileId={profileId} />)
  await waitFor(() => expect(calls).toHaveLength(1))
  mounted.rerender(<ContinuityRemoval userId={randomUUID()} profileId={profileId} />)
  expect(calls[0]?.init?.signal?.aborted).toBe(true)
  await act(async () => {
    deferred.resolve(Response.json({ removal: null }))
  })
  expect(calls).toHaveLength(2)
})
