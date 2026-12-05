import { afterEach, expect, mock, test } from 'bun:test'
import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
const { ContinueActivityCard } = await import('../../src/app/(app)/bibliotecas/libraries-entry')
const originalFetch = globalThis.fetch
const card = (
  title: string,
  state: ActivityAttemptCard['state'] = 'paused',
): ActivityAttemptCard => ({
  attemptId: '79000000-0000-4000-8000-000000000001',
  activityId: '79000000-0000-4000-8000-000000000002',
  libraryId: '79000000-0000-4000-8000-000000000003',
  activityTitle: title,
  state,
  sharedSessionId: null,
  updatedAt: '2026-12-04T00:00:00.000Z',
})
const network = (read: (url: string) => Response | Promise<Response>) => {
  globalThis.fetch = Object.assign(async (input: RequestInfo | URL) => read(String(input)), {
    preconnect: originalFetch.preconnect,
  })
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
test('Continuar é privado por sujeito: A→B→A não aceita resposta antiga', async () => {
  const late = Promise.withResolvers<Response>()
  let calls = 0
  network(() =>
    ++calls === 1
      ? late.promise
      : Response.json({ attempts: [card(calls === 2 ? 'Trabalho B' : 'Trabalho A atual')] }),
  )
  const view = render(<ContinueActivityCard subjectKey="A" />)
  await waitFor(() => expect(calls).toBe(1))
  view.rerender(<ContinueActivityCard subjectKey="B" />)
  await screen.findByText('Trabalho B')
  view.rerender(<ContinueActivityCard subjectKey="A" />)
  await screen.findByText('Trabalho A atual')
  await act(async () => {
    late.resolve(Response.json({ attempts: [card('Trabalho A antigo')] }))
    await late.promise
  })
  expect(screen.queryByText('Trabalho A antigo') === null).toBe(true)
  expect(screen.queryByText('Trabalho B') === null).toBe(true)
})
test('falha e resposta inválida são indisponibilidade; conclusão não vira trabalho aberto', async () => {
  for (const response of [
    new Response('fora', { status: 503 }),
    Response.json({ attempts: [{ state: 'paused' }] }),
  ]) {
    network(() => response)
    const view = render(<ContinueActivityCard subjectKey="A" />)
    await screen.findByText(/Não deu para conferir suas atividades agora/)
    expect(screen.getByRole('link', { name: 'Ver atividades' }).getAttribute('href')).toBe(
      '/bibliotecas',
    )
    view.unmount()
  }
  network(() =>
    Response.json({
      attempts: [
        card('Concluído', 'completed'),
        card('Validação', 'closed_pending_validation'),
        card('Em pausa'),
      ],
    }),
  )
  render(<ContinueActivityCard subjectKey="A" />)
  await screen.findByText('Em pausa')
  expect(screen.queryByText('Concluído') === null).toBe(true)
  expect(screen.queryByText('Validação') === null).toBe(true)
})
test('cancelamento da sessão e unmount descartam o trabalho e a resposta', async () => {
  const late = Promise.withResolvers<Response>()
  network(() => late.promise)
  const view = render(<ContinueActivityCard subjectKey="A" />)
  act(() => window.dispatchEvent(new Event('sz:session-changed')))
  await screen.findByText(/Sua sessão mudou/)
  await act(async () => {
    late.resolve(Response.json({ attempts: [card('Privado antigo')] }))
    await late.promise
  })
  expect(screen.queryByText('Privado antigo') === null).toBe(true)
  view.unmount()
})
test('unmount aborta RPC ainda pendente; nenhum cartão privado aparece depois', async () => {
  const late = Promise.withResolvers<Response>()
  let signal: AbortSignal | undefined
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      signal = init?.signal ?? undefined
      return late.promise
    },
    { preconnect: originalFetch.preconnect },
  )
  const view = render(<ContinueActivityCard subjectKey="A" />)
  await waitFor(() => expect(signal !== undefined).toBe(true))
  view.unmount()
  expect(signal?.aborted).toBe(true)
  await act(async () => {
    late.resolve(Response.json({ attempts: [card('Privado desmontado')] }))
    await late.promise
  })
  expect(screen.queryByText('Privado desmontado') === null).toBe(true)
})
