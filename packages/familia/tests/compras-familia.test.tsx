import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {
  PurchasesClient,
  SubscriptionsSection,
} from '../src/app/(app)/conta/compras/purchases-client'
import { FamilyExtrasSection } from '../src/components/familia/account/family-extras-section'
import { ConferirPrimeiraCobranca } from '../src/components/familia/account/subscribe/primeira-cobranca'
import { podeIncluirExtra } from '../src/lib/compras'
import type { FamilySubscriptionsView, MySubscriptionView } from '../src/lib/types'

/**
 * Compras e assinatura da Mesa da família (lote 6, prancha `Compras`): a assinatura da família
 * para quem paga e para o outro adulto (rotas da família, o login recente), o histórico da família
 * com os filtros e a inclusão da criança extra. Fetch falso, nada de rede.
 */
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; viewer: string | null; body: unknown }
let calls: Call[] = []

function install(routes: Record<string, (call: Call) => Response | Promise<Response>>) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call: Call = {
        path: String(input),
        method: init?.method ?? 'GET',
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      calls.push(call)
      const route = Object.entries(routes)
        .filter(([prefix]) => `${call.method} ${call.path}`.startsWith(prefix))
        .sort((a, b) => b[0].length - a[0].length)[0]
      return route
        ? route[1](call)
        : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

const recently = new Date().toISOString()
const pacote: MySubscriptionView = {
  id: '11111111-aaaa-4111-8111-111111111111',
  status: 'ACTIVE',
  amountInCents: '29700',
  currency: 'BRL',
  card: { brand: 'visa', last4: '4242' },
  intervalMonths: 1,
  repeats: null,
  cyclesCompleted: 1,
  lastChargeAt: null,
  description: 'Pacote da família · mensal',
  createdAt: '2026-11-15T12:00:00.000Z',
  canceledAt: null,
  cancelRequestedAt: null,
  pendingOperation: null,
  billing: { nextExecution: '2027-01-15', scheduleObservedAt: recently, paidPeriod: null },
  pause: { available: true, reminder: null },
}
const deMariana: FamilySubscriptionsView = {
  items: [{ ...pacote, payerFirstName: 'Mariana', isMine: true, canManageCard: true }],
  adults: [
    { firstName: 'Mariana', isYou: true },
    { firstName: 'Rafael', isYou: false },
  ],
  principalFirstName: 'Mariana',
  callerCanManageBilling: true,
}
const deRafael: FamilySubscriptionsView = {
  ...deMariana,
  items: [{ ...pacote, payerFirstName: 'Mariana', isMine: false, canManageCard: false }],
  adults: [
    { firstName: 'Mariana', isYou: false },
    { firstName: 'Rafael', isYou: true },
  ],
  callerCanManageBilling: false,
}
const criancas = { usadas: 2, limite: 2, nomes: ['Theo', 'Sofia'] }

describe('Compras: a assinatura da família', () => {
  const pendente = {
    ...deMariana,
    items: deMariana.items.map((item) => ({
      ...item,
      cyclesCompleted: 0,
      billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null, paidCycle: null },
    })),
  }
  test('recorrência criada sem a primeira cobrança confirmada não promete acesso nem vagas', async () => {
    let view = pendente as FamilySubscriptionsView
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [pacote] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(view),
    })
    let extra = false
    render(
      <SubscriptionsSection
        criancas={{ usadas: 0, limite: 0, nomes: [] }}
        lerFamilia
        onDestaque={(sub) => {
          extra = podeIncluirExtra(sub)
        }}
      />,
    )
    expect(await screen.findByText('Pagamento em conferência')).toBeTruthy()
    expect(screen.queryByText('Ativa')).toBeNull()
    expect(screen.queryByText('0 de 0')).toBeNull()
    expect(screen.queryByText('Sem nova cobrança')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pausar' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancelar a renovação' })).toBeTruthy()
    expect(extra).toBe(false)
    view = deMariana
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar assinaturas' }))
    expect(await screen.findByText('Ativa')).toBeTruthy()
    await waitFor(() => expect(extra).toBe(true))
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })
  test('ao voltar sem o número do pedido, aponta para a cobrança pendente sem iniciar outra compra', async () => {
    install({ 'GET /api/payments/my/family-subscriptions': () => Response.json(pendente) })
    render(<ConferirPrimeiraCobranca>Nova compra</ConferirPrimeiraCobranca>)
    expect(
      (await screen.findByRole('link', { name: 'Acompanhar em Compras' })).getAttribute('href'),
    ).toBe('/conta/compras')
    expect(screen.queryByText('Nova compra')).toBeNull()
    expect(calls.map((c) => c.method)).toEqual(['GET'])
  })
  test('a mensalidade confirmada aparece mesmo se a consulta do pacote não terminar', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [pacote] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(deMariana),
    })
    render(<SubscriptionsSection lerFamilia plano={new Promise<never>(() => {})} />)
    expect(await screen.findByText('Pacote da família · mensal')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy()
  })
  test('sem recorrência, uma falha do plano permite conferir de novo sem oferecer compra', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json({ ...deMariana, items: [] }),
    })
    render(<SubscriptionsSection lerFamilia plano={Promise.resolve('unknown' as const)} />)
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.queryByText('Conhecer os planos')).toBeNull()
    expect(screen.queryByText('Seu plano está ativo')).toBeNull()
  })
  test('o pacote anual sem recorrência não oferece um segundo plano', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json({ ...deMariana, items: [] }),
    })
    render(<SubscriptionsSection lerFamilia plano={Promise.resolve('active' as const)} />)
    expect(await screen.findByText('Seu plano está ativo')).toBeTruthy()
    expect(screen.queryByText('Conhecer os planos')).toBeNull()
  })
  test('renovação cancelada e primeira cobrança pendente mantêm o histórico sem oferecer outra compra', async () => {
    const cancelada = {
      ...pendente,
      items: pendente.items.map((item) => ({
        ...item,
        status: 'CANCELED',
        canceledAt: recently,
        billing: { ...item.billing, firstChargePending: true },
      })),
    }
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(cancelada),
    })
    render(
      <>
        <ConferirPrimeiraCobranca>Nova compra</ConferirPrimeiraCobranca>
        <SubscriptionsSection lerFamilia />
      </>,
    )
    expect(await screen.findByText('Cancelada')).toBeTruthy()
    expect(await screen.findByText(/Aguarde a resposta sobre a primeira cobrança/)).toBeTruthy()
    expect(await screen.findByText(/A primeira cobrança ainda está em análise/)).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Preciso de ajuda com a cobrança' }).getAttribute('href'),
    ).toBe('/ajuda?canal=financeiro#falar')
    expect(screen.queryByText('Nova compra')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar a renovação' })).toBeNull()
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })
  test('cancelamento sem cobrança em aberto permite uma nova assinatura', async () => {
    install({
      'GET /api/payments/my/family-subscriptions': () =>
        Response.json({
          ...pendente,
          items: pendente.items.map((item) => ({
            ...item,
            status: 'CANCELED',
            canceledAt: recently,
          })),
        }),
    })
    render(<ConferirPrimeiraCobranca>Nova compra</ConferirPrimeiraCobranca>)
    expect(await screen.findByText('Nova compra')).toBeTruthy()
  })
  test('uma família sem cobrança pode comprar', async () => {
    install({
      'GET /api/payments/my/family-subscriptions': () => Response.json({ ...deMariana, items: [] }),
    })
    render(<ConferirPrimeiraCobranca>Nova compra</ConferirPrimeiraCobranca>)
    expect(await screen.findByText('Nova compra')).toBeTruthy()
  })
  test('quem paga: os números, as três ações e a faixa do outro adulto', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [pacote] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(deMariana),
    })
    render(<SubscriptionsSection criancas={criancas} lerFamilia />)
    expect(await screen.findByText('Pacote da família · mensal')).toBeTruthy()
    expect(screen.getByText('por mês')).toBeTruthy()
    expect(screen.getByText('Próxima cobrança, no cartão final 4242')).toBeTruthy()
    expect(screen.getByText('2 adultos')).toBeTruthy()
    expect(screen.getByText('Mariana e Rafael')).toBeTruthy()
    expect(screen.getByText('2 de 2')).toBeTruthy()
    expect(screen.getByText('Crianças no plano: Theo e Sofia')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Trocar o cartão' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cancelar a renovação' })).toBeTruthy()
    expect(screen.getByText('Rafael também vê o que a família contratou')).toBeTruthy()
    expect(screen.getByText(/A pausa não reativa a cobrança automaticamente\./)).toBeTruthy()
  })

  test('pausar pela rota da família; o login antigo leva ao "Confirme que é você"', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [pacote] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(deMariana),
      'POST /api/payments/my/family-subscriptions/': () =>
        Response.json(
          { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Confirme.' } },
          { status: 403 },
        ),
    })
    render(<SubscriptionsSection criancas={criancas} lerFamilia />)
    fireEvent.click(await screen.findByRole('button', { name: 'Pausar' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Os adultos da família recebem o aviso\./)).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Pausar' }))
    const confirmar = await screen.findByRole('link', { name: 'Confirmar que é você' })
    expect(confirmar.getAttribute('href')).toBe(
      '/minha-familia/confirmar?next=%2Fconta%2Fcompras&acao=mudar-assinatura',
    )
    expect(calls.find((call) => call.method === 'POST')).toEqual({
      path: `/api/payments/my/family-subscriptions/${pacote.id}/pause`,
      method: 'POST',
      viewer: null,
      body: { reminderDays: 30 },
    })
  })

  test('o outro adulto vê a mesma assinatura, sem trocar o cartão, e cancela pela família', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(deRafael),
      'DELETE /api/payments/my/family-subscriptions/': () => Response.json({ ok: true }),
    })
    render(<SubscriptionsSection criancas={criancas} lerFamilia />)
    expect(await screen.findByText('Mariana paga a assinatura da família.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Trocar o cartão' }) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar a renovação' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar a renovação' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE')).toBe(true))
    expect(calls.find((call) => call.method === 'DELETE')?.body).toEqual({})
    expect(calls.find((call) => call.method === 'DELETE')?.path).toBe(
      `/api/payments/my/family-subscriptions/${pacote.id}`,
    )
  })

  test('quem paga saiu da família: sem cartão e sem nome na tela, e a assinatura continua', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () =>
        Response.json({
          ...deRafael,
          items: [
            { ...pacote, card: null, payerFirstName: null, isMine: false, canManageCard: false },
          ],
        }),
    })
    render(<SubscriptionsSection criancas={criancas} lerFamilia />)
    expect(await screen.findByText('Pacote da família · mensal')).toBeTruthy()
    expect(screen.getByText('Próxima cobrança')).toBeTruthy()
    expect(screen.queryByText(/cartão final/) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Trocar o cartão' }) === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Cancelar a renovação' })).toBeTruthy()
  })

  test('sem família que veja a cobrança, as assinaturas da conta, como antes', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [pacote] }),
      'GET /api/payments/my/family-subscriptions': () =>
        Response.json({ error: { code: 'FAMILY_BILLING_SCOPE_REQUIRED' } }, { status: 403 }),
    })
    render(<SubscriptionsSection lerFamilia />)
    expect(await screen.findByText('Pacote da família · mensal')).toBeTruthy()
    expect(screen.queryByText(/também vê o que a família contratou/) === null).toBe(true)
    expect(screen.queryByText('2 adultos') === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Trocar o cartão' })).toBeTruthy()
  })

  test('a leitura que falha não vira "sem assinatura"', async () => {
    install({
      'GET /api/payments/my/subscriptions': () =>
        Response.json({ error: { code: 'X' } }, { status: 503 }),
      'GET /api/payments/my/family-subscriptions': () =>
        Response.json({ error: { code: 'X' } }, { status: 503 }),
    })
    render(<SubscriptionsSection lerFamilia />)
    expect(await screen.findByText('Não deu para ler as suas assinaturas agora.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})

describe('Compras: o histórico da família', () => {
  const pagina = (items: unknown[]) =>
    Response.json({ items, total: items.length, limit: 20, offset: 0 })
  const pagamento = {
    id: '22222222-aaaa-4222-8222-222222222222',
    consumerId: 'c',
    status: 'PAID',
    method: 'CREDIT_CARD',
    amountInCents: '29700',
    currency: 'BRL',
    description: 'Pacote da família · mensal',
    metadata: {},
    createdAt: '2026-11-15T12:00:00.000Z',
    paidAt: '2026-11-15T12:00:00.000Z',
    kind: 'subscription',
    payerFirstName: 'Mariana',
  }

  test('pede o da família, mostra quem pagou e filtra por tipo', async () => {
    install({ 'GET /api/payments/my?': () => pagina([pagamento]) })
    render(<PurchasesClient familia />)
    expect(await screen.findByText('Quem pagou')).toBeTruthy()
    expect(screen.getAllByText(/Mariana/).length > 0).toBe(true)
    expect(calls[0]?.path).toBe('/api/payments/my?limit=20&offset=0&scope=family')
    fireEvent.click(screen.getByRole('button', { name: 'Cursos' }))
    await waitFor(() => expect(calls.length).toBe(2))
    expect(calls[1]?.path).toBe('/api/payments/my?limit=20&offset=0&kind=course&scope=family')
    fireEvent.click(screen.getAllByRole('button', { name: /Ver detalhes/ })[0] as HTMLElement)
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })

  test('a compra do outro adulto vem sem descrição e sem detalhe', async () => {
    const doRafael = {
      id: '33333333-aaaa-4333-8333-333333333333',
      status: 'PAID',
      method: 'PIX',
      amountInCents: '19700',
      createdAt: '2026-11-20T12:00:00.000Z',
      paidAt: '2026-11-20T12:00:00.000Z',
      kind: 'course',
      payerFirstName: 'Rafael',
      offerId: null,
      isMine: false,
    }
    install({
      'GET /api/payments/my?': () => pagina([{ ...pagamento, isMine: true }, doRafael]),
    })
    render(<PurchasesClient familia />)
    expect(await screen.findByText('Curso')).toBeTruthy()
    expect(screen.getAllByText(/Rafael/).length > 0).toBe(true)
    // Só a compra de quem vê abre o detalhe: o da outra é 404 no Payments.
    expect(screen.getAllByRole('button', { name: /Ver detalhes/ }).length).toBe(1)
  })

  test('sem família que veja a cobrança, cai no histórico da conta', async () => {
    install({
      'GET /api/payments/my?limit=20&offset=0&scope=family': () =>
        Response.json({ error: { code: 'FAMILY_BILLING_SCOPE_REQUIRED' } }, { status: 403 }),
      'GET /api/payments/my?limit=20&offset=0': () =>
        pagina([{ ...pagamento, payerFirstName: undefined }]),
    })
    render(<PurchasesClient familia />)
    expect(await screen.findByText('Pacote da família · mensal')).toBeTruthy()
    expect(screen.queryByText('Quem pagou') === null).toBe(true)
    expect(calls.map((call) => call.path)).toEqual([
      '/api/payments/my?limit=20&offset=0&scope=family',
      '/api/payments/my?limit=20&offset=0',
    ])
  })

  test('a leitura que falha diz "Não deu para ler" com "Tentar de novo"', async () => {
    install({
      'GET /api/payments/my?': () => Response.json({ error: { code: 'X' } }, { status: 503 }),
    })
    render(<PurchasesClient />)
    expect(await screen.findByText('Não deu para ler o histórico agora.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})

describe('Compras: incluir uma criança extra', () => {
  const viewer = '33333333-aaaa-4333-8333-333333333333'

  test('cota pela conta da página e mostra a recusa do funil', async () => {
    install({
      'GET /api/familia/conta/extras': () => Response.json({ managesBilling: true, riders: [] }),
      'POST /api/familia/conta/extras/cotacao': () =>
        Response.json(
          {
            error: {
              code: 'FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE',
              message: 'A próxima mensalidade sai em menos de 2 dias. Tente depois dela.',
            },
          },
          { status: 409 },
        ),
    })
    render(<FamilyExtrasSection viewerId={viewer} podeIncluir />)
    fireEvent.click(await screen.findByRole('button', { name: 'Incluir uma criança extra' }))
    expect(
      await screen.findByText('A próxima mensalidade sai em menos de 2 dias. Tente depois dela.'),
    ).toBeTruthy()
    expect(calls.find((call) => call.method === 'POST')).toEqual({
      path: '/api/familia/conta/extras/cotacao',
      method: 'POST',
      viewer,
      body: { extras: 1 },
    })
  })

  test('o login antigo leva ao "Confirme que é você"', async () => {
    install({
      'GET /api/familia/conta/extras': () => Response.json({ managesBilling: true, riders: [] }),
      'POST /api/familia/conta/extras/cotacao': () =>
        Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
    })
    render(<FamilyExtrasSection viewerId={viewer} podeIncluir />)
    fireEvent.click(await screen.findByRole('button', { name: 'Incluir uma criança extra' }))
    const link = await screen.findByRole('link', { name: 'Confirmar que é você' })
    expect(link.getAttribute('href')).toBe(
      '/minha-familia/confirmar?next=%2Fconta%2Fcompras&acao=incluir-extra',
    )
    // Mesa da família, lote 7: o clique abre o "Confirme que é você" por cima da tela.
    fireEvent.click(link)
    const dialogo = await screen.findByRole('dialog', { name: 'Confirme que é você' })
    expect(
      dialogo.textContent?.includes('Você pediu: incluir uma criança extra na mensalidade.'),
    ).toBe(true)
  })
})

describe('Saída e retorno da família', () => {
  const encerrada = (dias: number) => ({
    ...deMariana,
    items: deMariana.items.map((item) => ({
      ...item,
      status: 'CANCELED',
      canceledAt: recently,
      cancelRequestedAt: recently,
      pause: {
        available: false,
        reminder: { days: 30 as const, remindAt: '2030-05-28T03:00:00.000Z' },
      },
      billing: {
        ...pacote.billing!,
        nextExecution: null,
        paidPeriod: {
          startsAt: new Date(Date.now() - 25 * 86400000).toISOString(),
          endsAt: new Date(Date.now() + dias * 86400000).toISOString(),
        },
      },
    })),
  })
  function abrir(view: FamilySubscriptionsView) {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(view),
    })
    render(
      <>
        <SubscriptionsSection lerFamilia />
        <ConferirPrimeiraCobranca>Nova assinatura disponível</ConferirPrimeiraCobranca>
      </>,
    )
  }
  test('depois do fim da mensalidade confere o pacote atual antes de oferecer a volta', async () => {
    install({
      'GET /api/payments/my/subscriptions': () => Response.json({ items: [] }),
      'GET /api/payments/my/family-subscriptions': () => Response.json(encerrada(-2)),
    })
    render(<SubscriptionsSection lerFamilia plano={Promise.resolve('unknown' as const)} />)
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    expect(screen.queryByText('Ver planos para voltar')).toBeNull()
    expect(screen.getByText('Pacote da família · mensal')).toBeTruthy()
  })
  test('antes do fim pago, preserva os cursos e não oferece compra nem pelo acesso direto', async () => {
    abrir(encerrada(3))
    expect(await screen.findByText('Aproveitem o período já pago')).toBeTruthy()
    expect(screen.getByText('Antes de assinar novamente')).toBeTruthy()
    expect(screen.queryByText('Ver planos para voltar')).toBeNull()
    expect(screen.queryByText('Nova assinatura disponível')).toBeNull()
    expect(screen.getByText(/Cursos comprados separadamente/)).toBeTruthy()
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })
  test('após o fim pago abre apenas a escolha dos planos, mesmo antes do lembrete', async () => {
    abrir(encerrada(-1))
    expect(
      (await screen.findByRole('link', { name: 'Ver planos para voltar' })).getAttribute('href'),
    ).toBe('/conta/assinar')
    expect(screen.getByText('Nova assinatura disponível')).toBeTruthy()
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })
  test('com pedido em andamento não mostra uma nova assinatura nem declara pausa concluída', async () => {
    const view = encerrada(-1)
    abrir({
      ...view,
      items: view.items.map((item) => ({ ...item, status: 'ACTIVE', canceledAt: null })),
    })
    expect(await screen.findByText('Encerramento em confirmação')).toBeTruthy()
    expect(screen.queryByText('Renovação pausada')).toBeNull()
    expect(screen.queryByText('Nova assinatura disponível')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cancelar a renovação' })).toBeNull()
  })
  test('ver as opções, trocar de motivo e desistir não envia pedido', async () => {
    abrir(deMariana)
    const cancelar = await screen.findByRole('button', { name: 'Cancelar a renovação' })
    fireEvent.click(cancelar)
    const dialog = within(await screen.findByRole('dialog'))
    const motivo = dialog.getByRole('combobox')
    for (const [value, text] of [
      ['pouco_uso', 'Ver cursos em outra aba'],
      ['perdeu_interesse', 'Ver cursos em outra aba'],
      ['problema_tecnico', 'Abrir ajuda em outra aba'],
      ['preco', 'Ver opções de pausa'],
      ['sem_tempo', 'Ver opções de pausa'],
    ] as const) {
      fireEvent.change(motivo, { target: { value } })
      expect(dialog.getByText(text)).toBeTruthy()
      expect(dialog.getByRole('button', { name: 'Cancelar a renovação' })).toBeTruthy()
    }
    fireEvent.click(dialog.getByText('Ver opções de pausa'))
    const pausa = within(await screen.findByRole('dialog'))
    fireEvent.click(pausa.getByRole('radio', { name: /60 dias/ }))
    fireEvent.click(pausa.getByRole('button', { name: 'Manter assinatura' }))
    fireEvent.click(cancelar)
    expect(
      (within(await screen.findByRole('dialog')).getByRole('combobox') as HTMLSelectElement).value,
    ).toBe('')
    expect(calls.every((c) => c.method === 'GET')).toBe(true)
  })
})
