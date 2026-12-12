import { afterEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ChildrenHelp } from '../src/app/(app)/minha-familia/recados/children-help'

/**
 * P1-14: os recados do filho na área dos pais, no Família (vieram do `support-routing.test.tsx` do
 * Kids; a central de ajuda da criança e os BFFs continuam lá).
 */
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Call = { url: string; method: string; body: unknown }
function fakeFetch(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return calls
}

describe('recados do filho na área dos pais', () => {
  test('lista recados com origem e quem atende; sem permissão mostra a recusa', async () => {
    const allowed = { id: randomUUID(), name: 'Lia' }
    const denied = { id: randomUUID(), name: 'Teo' }
    fakeFetch((call) => {
      if (call.url.includes(denied.id))
        return Response.json(
          { error: { code: 'CONTENT_NOT_FOUND', message: 'x' } },
          { status: 404 },
        )
      if (call.url.endsWith('/recados'))
        return Response.json({
          conversations: [
            {
              id: randomUUID(),
              title: 'Pulo do sapo · Parte 2',
              contextType: 'lesson_section',
              owner: { kind: 'platform' },
              workflowStatus: 'waiting_teacher',
              lastMessageAt: '2027-02-01T13:00:00.000Z',
              createdAt: '2027-02-01T13:00:00.000Z',
            },
          ],
          hasMore: false,
        })
      return Response.json({ requests: [] })
    })
    render(<ChildrenHelp items={[allowed, denied]} />)
    const [first, second] = screen.getAllByText(/Lia|Teo/, { selector: 'summary' })
    fireEvent.click(first as HTMLElement)
    const details = (first as HTMLElement).closest('details') as HTMLDetailsElement
    await act(async () => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    await screen.findByText('Pulo do sapo · Parte 2')
    expect(
      screen.getByText(/Dúvida na aula · Equipe Sistema Zero · Aguardando a equipe/),
    ).toBeTruthy()
    const other = (second as HTMLElement).closest('details') as HTMLDetailsElement
    await act(async () => {
      other.open = true
      other.dispatchEvent(new Event('toggle'))
    })
    await screen.findByText(/não tem permissão para acompanhar/)
  })
})

test('responsável pagina conversas e mensagens antigas sem marcar leitura ou perder as recentes', async () => {
  const child = { id: randomUUID(), name: 'Lia' },
    conversation = {
      id: randomUUID(),
      title: 'Projeto da Lia',
      contextType: 'general',
      owner: { kind: 'platform' },
      workflowStatus: 'waiting_teacher',
      lastMessageAt: '2027-02-01T13:00:00.000Z',
      createdAt: '2027-02-01T13:00:00.000Z',
    },
    other = { ...conversation, id: randomUUID(), title: 'Outra conversa' },
    recent = {
      id: randomUUID(),
      authorRole: 'student',
      authorName: null,
      body: 'Mensagem recente',
      createdAt: '2027-02-01T13:00:00.000Z',
    },
    old = { ...recent, id: randomUUID(), body: 'Mensagem antiga' }
  const calls = fakeFetch((call) => {
    if (call.url.includes('pedidos-de-ajuda')) return Response.json({ requests: [] })
    if (call.url.endsWith(`/${conversation.id}`))
      return Response.json({
        conversation,
        messages: [recent],
        hasMore: true,
        nextCursor: 'cursor-opaco',
      })
    if (call.url.includes('before=cursor-opaco'))
      return Response.json({ conversation, messages: [old], hasMore: false, nextCursor: null })
    return Response.json({
      conversations: call.url.includes('page=1') ? [other] : [conversation],
      hasMore: !call.url.includes('page=1'),
    })
  })
  render(<ChildrenHelp items={[child]} />)
  const summary = screen.getByText('Lia'),
    details = summary.closest('details')
  if (!details) throw new Error('Perfil sem painel')
  await act(async () => {
    details.open = true
    details.dispatchEvent(new Event('toggle'))
  })
  await screen.findByRole('button', { name: /Projeto da Lia/ })
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais conversas' }))
  await screen.findByRole('button', { name: /Outra conversa/ })
  expect(screen.getByRole('button', { name: /Projeto da Lia/ })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Projeto da Lia/ }))
  await screen.findByText('Mensagem recente')
  fireEvent.click(screen.getByRole('button', { name: 'Ver mensagens anteriores' }))
  await screen.findByText('Mensagem antiga')
  expect(screen.getByText('Mensagem recente')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Ver mensagens anteriores' })).toBeNull()
  expect(calls.every((call) => call.method === 'GET')).toBe(true)
})
