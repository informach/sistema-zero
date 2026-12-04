import { afterEach, describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * P1-14 no Kids: central de ajuda da criança (dúvida geral, pedido guardado e relato protegido),
 * recados do filho na área dos pais e os BFFs que remontam as respostas pelos contratos do Core.
 */
mock.module('server-only', () => ({}))
const nav = await import('next/navigation')
let refreshes = 0
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    push: () => {},
    refresh: () => {
      refreshes++
    },
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))
const { HelpCenter } = await import('../src/app/(app)/recados/help-center')
const { ChildrenHelp } = await import('../src/app/pais/ajuda/children-help')
const { createChildHelpRoutes, createGuardianHelpRoutes } = await import(
  '@sistemazero/member-shell/routes/support-routing'
)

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

const pending = {
  id: randomUUID(),
  profileId: randomUUID(),
  purpose: 'general_help',
  originKind: 'general',
  title: 'Preciso de ajuda',
  state: 'route_pending',
  pendingReason: 'principal_required',
  body: 'Minha dúvida guardada',
  conversationId: null,
  version: 2,
  createdAt: '2027-02-01T13:00:00.000Z',
  updatedAt: '2027-02-01T13:00:00.000Z',
}

describe('central de ajuda da criança', () => {
  test('dúvida geral vai sem destino no corpo; pedido guardado aparece com tentar e cancelar', async () => {
    let listed = false
    const calls = fakeFetch((call) => {
      if (call.method === 'GET') return Response.json({ requests: listed ? [pending] : [] })
      listed = true
      return Response.json({
        state: 'route_pending',
        requestId: pending.id,
        reason: 'principal_required',
        version: 1,
      })
    })
    render(<HelpCenter />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Como faço o pulo?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText(/Sua pergunta ficou guardada/)
    const sent = calls.find((call) => call.method === 'POST')
    expect(sent).toEqual({
      url: '/api/members/help-requests',
      method: 'POST',
      body: {
        operationId: expect.any(String),
        purpose: 'general_help',
        origin: { kind: 'general' },
        body: 'Como faço o pulo?',
      },
    })
    await screen.findByText('Pedidos guardados')
    expect(screen.getByRole('button', { name: 'Tentar enviar de novo' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeTruthy()
  })

  test('relato protegido: só a confirmação, nada listado e sem destinatário no corpo', async () => {
    const calls = fakeFetch((call) =>
      call.method === 'GET'
        ? Response.json({ requests: [] })
        : Response.json({ received: true }, { status: 201 }),
    )
    render(<HelpCenter />)
    fireEvent.click(screen.getByRole('button', { name: 'Quero contar algo que me incomodou' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Uma pessoa adulta' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Alguém me assustou.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText(/Recebemos\. A equipe vai cuidar disso/)
    const sent = calls.find((call) => call.method === 'POST')
    expect(sent?.url).toBe('/api/ajuda/relato')
    expect(sent?.body).toEqual({
      idempotencyKey: expect.any(String),
      body: 'Alguém me assustou.',
      about: 'adult',
    })
    expect(screen.queryByText('Alguém me assustou.') === null).toBe(true)
    expect(screen.queryByText('Pedidos guardados') === null).toBe(true)
  })

  test('falha ao enviar mantém o texto para tentar de novo com a mesma operação', async () => {
    let attempts = 0
    const calls = fakeFetch((call) => {
      if (call.method === 'GET') return Response.json({ requests: [] })
      attempts++
      return attempts === 1
        ? Response.json(
            { error: { code: 'HELP_ROUTE_UNAVAILABLE', message: 'Indisponível' } },
            { status: 503 },
          )
        : Response.json({ state: 'delivered', requestId: pending.id, conversationId: randomUUID() })
    })
    render(<HelpCenter />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Dúvida' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText(/Não deu para enviar agora/)
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Dúvida')
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText(/Pedido enviado/)
    const posts = calls.filter((call) => call.method === 'POST')
    expect(posts).toHaveLength(2)
    expect((posts[0]?.body as { operationId: string }).operationId).toBe(
      (posts[1]?.body as { operationId: string }).operationId,
    )
    await waitFor(() => expect(refreshes).toBeGreaterThan(0))
  })
})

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
    const [first, second] = screen.getAllByText(/Lia|Teo/)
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

describe('BFFs da ajuda', () => {
  const ID = randomUUID()
  const sessionOf = (user: unknown) => ({ getSession: async () => user as never })
  const student = { status: 'active', kids: { kind: 'student' }, activeProfile: { id: ID } }
  const parent = {
    id: '22222222-aaaa-4222-8222-222222222222',
    status: 'active',
    kids: { kind: 'parent', sessionId: '33333333-aaaa-4333-8333-333333333333', authenticatedAt: 1 },
  }

  test('criança: só a sessão de estudo; resposta fora do contrato vira indisponível', async () => {
    const calls: string[] = []
    const routes = createChildHelpRoutes({
      session: sessionOf(student),
      gateway: async (path) => {
        calls.push(path)
        return { status: 200, body: { state: 'delivered', requestId: ID, extra: 'x' } }
      },
    })
    const response = await routes.collection.POST(
      new Request('http://kids.test/api/members/help-requests', {
        method: 'POST',
        body: JSON.stringify({ any: 'thing' }),
      }),
    )
    expect(response.status).toBe(503)
    expect(calls).toEqual(['/members/help-requests'])
    const asParent = createChildHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({ status: 200, body: {} }),
    })
    expect(
      (await asParent.collection.GET(new Request('http://kids.test/api/members/help-requests')))
        .status,
    ).toBe(403)
    // Responsável com um perfil ativo também não pede ajuda em nome da criança.
    const parentCalls: string[] = []
    const parentOnProfile = createChildHelpRoutes({
      session: sessionOf({ ...parent, activeProfile: { id: ID } }),
      gateway: async (path) => {
        parentCalls.push(path)
        return { status: 201, body: { state: 'delivered', requestId: ID } }
      },
    })
    expect(
      (
        await parentOnProfile.collection.POST(
          new Request('http://kids.test/api/members/help-requests', {
            method: 'POST',
            body: '{}',
          }),
        )
      ).status,
    ).toBe(403)
    expect(parentCalls).toEqual([])
    const support = createChildHelpRoutes({
      session: sessionOf({ ...student, act: { mode: 'readonly' } }),
      gateway: async () => ({ status: 201, body: {} }),
    })
    expect(
      (
        await support.report.POST(
          new Request('http://kids.test/api/ajuda/relato', { method: 'POST', body: '{}' }),
        )
      ).status,
    ).toBe(403)
  })

  test('relato: recibo só, sem repassar o que o Atendimento devolveu', async () => {
    const routes = createChildHelpRoutes({
      session: sessionOf(student),
      gateway: async () => ({ status: 201, body: { received: true, ticketId: 'nunca' } }),
    })
    const response = await routes.report.POST(
      new Request('http://kids.test/api/ajuda/relato', { method: 'POST', body: '{}' }),
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ received: true })
  })

  test('responsável: só a sessão dele; recusa do Members chega como recusa', async () => {
    const routes = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({
        status: 404,
        body: { error: { code: 'CONTENT_NOT_FOUND', message: 'Perfil não encontrado.' } },
      }),
    })
    const response = await routes.conversations.GET(
      new Request(`http://kids.test/api/parents/children/${ID}/recados`),
      { params: Promise.resolve({ id: ID }) },
    )
    expect(response.status).toBe(404)
    const asChild = createGuardianHelpRoutes({
      session: sessionOf(student),
      gateway: async () => ({ status: 200, body: {} }),
    })
    expect(
      (
        await asChild.requests.GET(new Request('http://kids.test/x'), {
          params: Promise.resolve({ id: ID }),
        })
      ).status,
    ).toBe(403)
  })
})
