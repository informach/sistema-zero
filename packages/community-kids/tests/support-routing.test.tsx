import { afterEach, describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  desinstalarMicrofone,
  falar,
  instalarMicrofone,
  microfone,
  parar,
} from './helpers/fake-microphone'

/**
 * P1-14 no Kids: central de ajuda da criança (dúvida geral, pedido guardado e relato protegido) e
 * os BFFs que remontam as respostas pelos contratos do Core. Os recados do filho na área dos pais
 * mudaram para o Família (`packages/familia/tests/support-routing.test.tsx`). O caso do responsável
 * abaixo confere a fábrica do member-shell (`createGuardianHelpRoutes`), que o Kids não monta mais
 * desde a fase 1 da remoção da área dos pais (05/12/2026) e o Família monta.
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

  test('Inventor: a dúvida em três partes vira o texto de sempre do pedido', async () => {
    const calls = fakeFetch((call) =>
      call.method === 'GET'
        ? Response.json({ requests: [] })
        : Response.json({ state: 'route_pending', requestId: pending.id, version: 1 }),
    )
    render(<HelpCenter visual="inventor" />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    fireEvent.change(screen.getByLabelText('O que você queria fazer?'), {
      target: { value: 'parar o drone na parede' },
    })
    fireEvent.change(screen.getByLabelText('O que você já tentou?'), {
      target: { value: 'mudei a velocidade' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText(/Sua pergunta ficou guardada/)
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      body: 'Eu queria: parar o drone na parede\nJá tentei: mudei a velocidade',
    })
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

describe('central de ajuda na Faísca', () => {
  test('pedido guardado: o cartão grande no lugar da frase pequena, e o selo na lista', async () => {
    let listed = false
    fakeFetch((call) => {
      if (call.method === 'GET') return Response.json({ requests: listed ? [pending] : [] })
      listed = true
      return Response.json({ state: 'route_pending', requestId: pending.id, version: 1 })
    })
    const view = render(<HelpCenter visual="faisca" />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Como faço o pulo?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText('Seu pedido está guardado aqui')
    const cartao = view.container.querySelector('[data-faisca-pedido="guardado"]')
    expect(cartao?.getAttribute('role')).toBe('status')
    expect(screen.queryByText(/Sua pergunta ficou guardada/) === null).toBe(true)
    await screen.findByText('Pedidos guardados')
    const selo = view.container.querySelector('[data-faisca-selo-pedido]')
    expect(selo?.getAttribute('data-faisca-selo-pedido')).toBe('guardado')
    const tentar = screen.getByRole('button', { name: 'Tentar enviar de novo' })
    expect(tentar.className.includes('fx-botao')).toBe(true)
  })

  test('falha ao enviar: "Não foi agora", o texto fica e o "Tentar de novo" repete a operação', async () => {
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
    const view = render(<HelpCenter visual="faisca" />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Dúvida' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await screen.findByText('Não foi agora')
    expect(
      view.container.querySelector('[data-faisca-pedido="falhou"]')?.getAttribute('role'),
    ).toBe('alert')
    expect(screen.getByText('Seu texto continua aqui.')).toBeTruthy()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Dúvida')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByText('Seu pedido foi enviado')
    expect(screen.getByRole('link', { name: 'Abrir o recado' }).getAttribute('href')).toMatch(
      /^\/recados\//,
    )
    const posts = calls.filter((call) => call.method === 'POST')
    expect(posts).toHaveLength(2)
    expect((posts[0]?.body as { operationId: string }).operationId).toBe(
      (posts[1]?.body as { operationId: string }).operationId,
    )
  })

  test('a lista que não veio vira o cartão do pedaço com "Tentar de novo"', async () => {
    let gets = 0
    fakeFetch(() => {
      gets++
      return gets === 1
        ? Response.json({ error: { code: 'UNAVAILABLE', message: 'x' } }, { status: 503 })
        : Response.json({ requests: [pending] })
    })
    render(<HelpCenter visual="faisca" />)
    await screen.findByText('Seus pedidos guardados não vieram agora')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByText('Pedidos guardados')
  })
})

describe('BFFs da ajuda', () => {
  const ID = randomUUID()
  const sessionOf = (user: unknown) => ({ getSession: async () => user as never })
  const student = { status: 'active', kids: { kind: 'student' }, activeProfile: { id: ID } }
  const parent = {
    id: '22222222-aaaa-4222-8222-222222222222',
    status: 'active',
    regularSessionId: '33333333-aaaa-4333-8333-333333333333',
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

describe('ditado para a equipe na central de ajuda', () => {
  afterEach(desinstalarMicrofone)
  test('Explorador pode conferir o texto antes de enviar, sem oferecer o microfone no relato protegido', async () => {
    instalarMicrofone(async () => Response.json({ requests: [] }))
    render(<HelpCenter visual="explorador" voiceViewerId={randomUUID()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    await falar(2)
    expect((screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    await parar()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'meu personagem não pula',
    )
    expect(microfone.envios[0]?.headers.get('x-sz-voice-team-message')).toBe('1')
    fireEvent.click(screen.getByRole('button', { name: 'Quero contar algo que me incomodou' }))
    expect(screen.queryByRole('button', { name: 'Falar em vez de escrever' })).toBeNull()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('')
  })
  test('sem a autorização do perfil, o campo continua disponível só para escrever', () => {
    instalarMicrofone(async () => Response.json({ requests: [] }))
    render(<HelpCenter visual="explorador" />)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    expect(screen.queryByRole('button', { name: 'Falar em vez de escrever' })).toBeNull()
    expect(screen.getByRole('textbox')).toBeTruthy()
  })
})
