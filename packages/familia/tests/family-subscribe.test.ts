import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import {
  acceptancesOf,
  EMPTY_PAYER,
  firstChargeCents,
  isUncertainFailure,
  keepsPolling,
  momentText,
  orderPhase,
  payerIssues,
  quoteExpired,
  readOrderId,
  readSubscribePlan,
  subscribeErrorMessage,
  termsDocuments,
  toPayer,
} from '../src/lib/family-subscribe'
import { createFamilySubscribeRoutes } from '../src/server/family-subscribe'
import {
  childId,
  cohortId,
  libraryId,
  libraryOffersView,
  libraryQuoteView,
  orderId,
  orderView,
  payer,
  quoteView,
  sourcePaymentId,
  viewerId,
  workshopGroupQuoteView,
  workshopOperationId,
  workshopQuoteView,
} from './fixtures/family-subscribe'

/**
 * A assinatura do pacote pela conta (`/conta/assinar`): o BFF cota, pede e acompanha pela porta
 * da conta do funil, só na sessão regular própria; as respostas são conferidas pelo Core. As
 * regras puras da tela dizem o que falta antes do envio e qual fase do pedido mostrar.
 */
const adult: SessionUser = {
  id: viewerId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: '44444444-aaaa-4444-8444-444444444444',
}
type Result = { status: number; body: unknown }

const orderBody = {
  idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  quoteId: quoteView().quoteId,
  checkoutContextId: quoteView().checkoutContextId,
  acceptances: acceptancesOf(quoteView()),
  courseCredit: { sourcePaymentId, expectedCreditCents: 19_700 },
  payer,
  payment: { kind: 'card', token: 'tok_efi_exemplo', brand: 'visa', last4: '4242' },
}

function setup(over: Partial<{ session: SessionUser | null; result: Result }> = {}) {
  const quote = mock(async (_body: unknown) => over.result ?? { status: 200, body: quoteView() })
  const order = mock(async (_body: unknown) => over.result ?? { status: 200, body: orderView() })
  const status = mock(async (_body: unknown) => over.result ?? { status: 200, body: orderView() })
  const libraryOffers = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: libraryOffersView() },
  )
  const libraryQuote = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: libraryQuoteView() },
  )
  const workshopQuote = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: workshopQuoteView() },
  )
  const workshopOrder = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: orderView() },
  )
  const workshopGroupQuote = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: workshopGroupQuoteView() },
  )
  const workshopGroupOrder = mock(
    async (_body: unknown) => over.result ?? { status: 200, body: orderView() },
  )
  const workshopGroupWithdraw = mock(
    async (_body: unknown) =>
      over.result ?? {
        status: 200,
        body: {
          cohortId,
          state: 'refunded',
          withdrawnAt: '2026-11-10T09:00:00.000Z',
          totalCents: 79_800,
          refundedCents: 79_800,
          note: null,
        },
      },
  )
  const routes = createFamilySubscribeRoutes({
    getSession: async () => (over.session === undefined ? adult : over.session),
    quote,
    order,
    status,
    libraryOffers,
    libraryQuote,
    workshopQuote,
    workshopOrder,
    workshopGroupQuote,
    workshopGroupOrder,
    workshopGroupWithdraw,
  })
  return {
    routes,
    quote,
    order,
    status,
    libraryOffers,
    libraryQuote,
    workshopQuote,
    workshopOrder,
    workshopGroupQuote,
    workshopGroupOrder,
    workshopGroupWithdraw,
  }
}

function post(body: unknown, viewer: string | null = viewerId) {
  return new Request('https://familia.test/api/familia/conta/assinatura/pedido', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-sz-session': adult.regularSessionId!,
      ...(viewer ? { 'x-sz-viewer': viewer } : {}),
    },
    body: JSON.stringify(body),
  })
}

const error = async (response: Response) =>
  ((await response.json()) as { error: { code: string; message?: string } }).error

describe('assinatura pela conta: o BFF', () => {
  test('resposta perdida recupera por leitura, sem reenviar o cartão ou criar outro pedido', async () => {
    const { routes, order, status } = setup()
    order.mockResolvedValueOnce({ status: 503, body: null })
    const response = await routes.order.POST(post(orderBody))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(orderView())
    expect(order).toHaveBeenCalledTimes(1)
    expect(status.mock.calls).toEqual([
      [{ idempotencyKey: orderBody.idempotencyKey, quoteId: orderBody.quoteId }],
    ])
    expect(
      (
        await routes.status.POST(
          post({ idempotencyKey: orderBody.idempotencyKey, quoteId: orderBody.quoteId }),
        )
      ).status,
    ).toBe(400)
  })
  test('cota, pede e acompanha na sessão regular própria, privado e conferido pelo Core', async () => {
    const { routes, quote, order, status } = setup()
    const quoted = await routes.quote.POST(post({ plano: 'anual', extras: 1 }))
    expect(quoted.status).toBe(200)
    expect(quoted.headers.get('cache-control')).toBe('private, no-store')
    expect(await quoted.json()).toEqual(quoteView())
    expect(quote.mock.calls[0]?.[0]).toEqual({ plano: 'anual', extras: 1 })

    const ordered = await routes.order.POST(post(orderBody))
    expect(ordered.status).toBe(200)
    expect(await ordered.json()).toEqual(orderView())
    // O corpo vai inteiro e só ele: o e-mail do pagador entra na borda, nunca do navegador.
    expect(order.mock.calls[0]?.[0]).toEqual(orderBody)

    const followed = await routes.status.POST(post({ orderId }))
    expect(followed.status).toBe(200)
    expect(status.mock.calls[0]?.[0]).toEqual({ orderId })
  })

  for (const extras of [2, 3]) {
    test(`FAM53: envia todos os aceites individuais para ${extras} extras`, async () => {
      const { routes, order } = setup()
      const acceptances = Array.from({ length: 1 + extras }, (_, index) => ({
        ...orderBody.acceptances[0]!,
        componentId: `99999999-aaaa-4999-8999-${String(index).padStart(12, '0')}`,
      }))
      const body = { ...orderBody, acceptances }
      expect((await routes.order.POST(post(body))).status).toBe(200)
      expect(order.mock.calls[0]?.[0]).toEqual(body)
    })
  }

  test('recusa sem sessão, suporte, perfil, Kids, sem SID e outra conta, antes do funil', async () => {
    const cases: [Partial<SessionUser> | null, number, string | null][] = [
      [null, 401, 'UNAUTHENTICATED'],
      [
        {
          act: { sub: 'x', email: 'equipe@example.invalid', name: 'Equipe' },
        } as Partial<SessionUser>,
        403,
        'IMPERSONATION_FORBIDDEN',
      ],
      [{ activeProfile: 'p' } as unknown as Partial<SessionUser>, 403, 'OWN_ACCOUNT_REQUIRED'],
      [
        { kids: { kind: 'student' } } as unknown as Partial<SessionUser>,
        403,
        'OWN_ACCOUNT_REQUIRED',
      ],
      [{ regularSessionId: undefined }, 403, 'OWN_ACCOUNT_REQUIRED'],
    ]
    for (const [over, code, name] of cases) {
      const { routes, quote } = setup({ session: over === null ? null : { ...adult, ...over } })
      const response = await routes.quote.POST(post({ plano: 'mensal', extras: 0 }))
      expect(response.status).toBe(code)
      expect((await error(response)).code).toBe(name as string)
      expect(quote).not.toHaveBeenCalled()
    }
    const { routes, order } = setup()
    for (const viewer of [null, '99999999-0000-4000-8000-000000000000']) {
      const response = await routes.order.POST(post(orderBody, viewer))
      expect(response.status).toBe(409)
      expect((await error(response)).code).toBe('SESSION_CHANGED')
    }
    expect(order).not.toHaveBeenCalled()
  })

  test('corpo estrito: campo a mais, número do cartão ou e-mail do pagador não passam', async () => {
    const { routes, order, quote } = setup()
    for (const body of [
      { ...orderBody, accountId: viewerId },
      { ...orderBody, payer: { ...payer, email: 'outro@example.invalid' } },
      { ...orderBody, payment: { ...orderBody.payment, number: '4242424242424242' } },
      { ...orderBody, payment: { kind: 'boleto' } },
      { ...orderBody, acceptances: [] },
    ])
      expect((await routes.order.POST(post(body))).status).toBe(400)
    expect(order).not.toHaveBeenCalled()
    for (const body of [{ plano: 'semestral', extras: 0 }, { plano: 'mensal', extras: 9 }, null])
      expect((await routes.quote.POST(post(body))).status).toBe(400)
    expect(quote).not.toHaveBeenCalled()
  })

  test('a recusa do funil chega com a frase curta; resposta fora do contrato vira 503', async () => {
    const conflict = await setup({
      result: {
        status: 409,
        body: { error: { code: 'X', message: 'A família já tem uma assinatura vigente.' } },
      },
    }).routes.order.POST(post(orderBody))
    expect(conflict.status).toBe(409)
    expect(await error(conflict)).toEqual({
      code: 'FAMILY_ORDER_CONFLICT',
      message: 'A família já tem uma assinatura vigente.',
    })
    const technical = await setup({
      result: {
        status: 422,
        body: { error: { code: 'FAMILY_ORDER_INVALID', message: '{"issues":[]}' } },
      },
    }).routes.order.POST(post(orderBody))
    expect(await error(technical)).toEqual({
      code: 'NOT_ALLOWED',
      message: 'Confira os dados e tente de novo.',
    })
    expect(
      (await setup({ result: { status: 404, body: null } }).routes.status.POST(post({ orderId })))
        .status,
    ).toBe(404)
    expect(
      (
        await setup({ result: { status: 401, body: null } }).routes.quote.POST(
          post({ plano: 'mensal', extras: 0 }),
        )
      ).status,
    ).toBe(401)
    expect(
      (await setup({ result: { status: 429, body: null } }).routes.status.POST(post({ orderId })))
        .status,
    ).toBe(429)
    // Sem resposta do pedido: 503 que manda conferir (a tela repete a mesma chave).
    const unknown = await setup({ result: { status: 503, body: null } }).routes.order.POST(
      post(orderBody),
    )
    expect(unknown.status).toBe(503)
    expect((await error(unknown)).message).toContain('Confira de novo')
    for (const body of [
      { ...orderView(), accountId: viewerId },
      { ...quoteView(), quoteId: 'x' },
      null,
    ])
      expect(
        (await setup({ result: { status: 200, body } }).routes.order.POST(post(orderBody))).status,
      ).toBe(503)
  })
})

describe('ingresso da oficina pela conta: o BFF', () => {
  const quoteBody = { operationId: workshopOperationId, cohortId, profileId: childId }
  const orderRequest = {
    idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    operationId: workshopOperationId,
    cohortId,
    profileId: childId,
    termsVersion: workshopQuoteView().terms.version,
    termsSha256: workshopQuoteView().terms.sha256,
    payer,
    payment: { kind: 'pix' },
  }

  test('cota e pede na sessão regular própria, com o corpo estrito e a resposta conferida', async () => {
    const { routes, workshopQuote, workshopOrder } = setup()
    const quoted = await routes.workshopQuote.POST(post(quoteBody))
    expect(quoted.status).toBe(200)
    expect(quoted.headers.get('cache-control')).toBe('private, no-store')
    expect(await quoted.json()).toEqual(workshopQuoteView())
    expect(workshopQuote.mock.calls[0]?.[0]).toEqual(quoteBody)
    const ordered = await routes.workshopOrder.POST(post(orderRequest))
    expect(ordered.status).toBe(200)
    expect(await ordered.json()).toEqual(orderView())
    expect(workshopOrder.mock.calls[0]?.[0]).toEqual(orderRequest)
    // Preço, encontros ou e-mail do pagador nunca vêm do navegador.
    for (const body of [
      { ...quoteBody, occurrencePriceCents: 1 },
      { ...quoteBody, cohortId: 'x' },
    ])
      expect((await routes.workshopQuote.POST(post(body))).status).toBe(400)
    for (const body of [
      { ...orderRequest, totalCents: 1 },
      { ...orderRequest, payer: { ...payer, email: 'outro@example.invalid' } },
    ])
      expect((await routes.workshopOrder.POST(post(body))).status).toBe(400)
    expect(workshopQuote).toHaveBeenCalledTimes(1)
    expect(workshopOrder).toHaveBeenCalledTimes(1)
  })

  test('outra conta ou suporte não reservam; a recusa do funil chega com a frase', async () => {
    const support = setup({
      session: {
        ...adult,
        act: { sub: 'x', email: 'equipe@example.invalid', name: 'Equipe', mode: 'readonly' },
      },
    })
    expect((await support.routes.workshopQuote.POST(post(quoteBody))).status).toBe(403)
    expect(support.workshopQuote).not.toHaveBeenCalled()
    const { routes, workshopQuote } = setup()
    expect((await routes.workshopQuote.POST(post(quoteBody, null))).status).toBe(409)
    expect(workshopQuote).not.toHaveBeenCalled()
    const full = setup({
      result: { status: 409, body: { error: { message: 'Esta turma já está completa.' } } },
    })
    const refused = await full.routes.workshopQuote.POST(post(quoteBody))
    expect(refused.status).toBe(409)
    expect(await error(refused)).toEqual({
      code: 'FAMILY_ORDER_CONFLICT',
      message: 'Esta turma já está completa.',
    })
  })
})

describe('turma exclusiva pela conta: o BFF', () => {
  test('cota e pede sem criança, com o corpo estrito e a resposta conferida', async () => {
    const { routes, workshopGroupQuote, workshopGroupOrder } = setup()
    const quoteBody = { operationId: workshopOperationId, cohortId }
    const quoted = await routes.workshopGroupQuote.POST(post(quoteBody))
    expect(quoted.status).toBe(200)
    expect(await quoted.json()).toEqual(workshopGroupQuoteView())
    expect(workshopGroupQuote.mock.calls[0]?.[0]).toEqual(quoteBody)
    // A compra da turma inteira não escolhe criança.
    expect(
      (await routes.workshopGroupQuote.POST(post({ ...quoteBody, profileId: childId }))).status,
    ).toBe(400)
    const order = {
      idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      operationId: workshopOperationId,
      cohortId,
      termsVersion: workshopGroupQuoteView().terms.version,
      termsSha256: workshopGroupQuoteView().terms.sha256,
      payer,
      payment: { kind: 'pix' },
    }
    expect((await routes.workshopGroupOrder.POST(post(order))).status).toBe(200)
    expect(workshopGroupOrder.mock.calls[0]?.[0]).toEqual(order)
    expect(
      (await routes.workshopGroupOrder.POST(post({ ...order, profileId: childId }))).status,
    ).toBe(400)
    expect(workshopGroupOrder).toHaveBeenCalledTimes(1)
  })

  test('a desistência em até 7 dias: só a turma no corpo e a resposta conferida pelo Core', async () => {
    const { routes, workshopGroupWithdraw } = setup()
    const desistida = await routes.workshopGroupWithdraw.POST(post({ cohortId }))
    expect(desistida.status).toBe(200)
    expect(await desistida.json()).toMatchObject({ state: 'refunded', refundedCents: 79_800 })
    expect(workshopGroupWithdraw.mock.calls[0]?.[0]).toEqual({ cohortId })
    expect(
      (await routes.workshopGroupWithdraw.POST(post({ cohortId, amountCents: 1 }))).status,
    ).toBe(400)
    expect(workshopGroupWithdraw).toHaveBeenCalledTimes(1)
  })
})

describe('biblioteca avulsa pela conta: o BFF', () => {
  const quoteBody = { libraryId, slug: 'school', plano: 'anual' }

  test('vitrine e cotação na sessão regular própria, privadas e conferidas pelo Core', async () => {
    const { routes, libraryOffers, libraryQuote } = setup()
    const offers = await routes.libraryOffers.POST(post({}))
    expect(offers.status).toBe(200)
    expect(offers.headers.get('cache-control')).toBe('private, no-store')
    expect(await offers.json()).toEqual(libraryOffersView())
    expect(libraryOffers.mock.calls[0]?.[0]).toEqual({ limit: 20 })
    const quoted = await routes.libraryQuote.POST(post(quoteBody))
    expect(quoted.status).toBe(200)
    expect(await quoted.json()).toEqual(libraryQuoteView())
    expect(libraryQuote.mock.calls[0]?.[0]).toEqual(quoteBody)
  })

  test('recusa suporte e outra conta; corpo estrito antes do funil', async () => {
    const support = setup({
      session: {
        ...adult,
        act: { sub: 'x', email: 'equipe@example.invalid', name: 'Equipe', mode: 'readonly' },
      },
    })
    const refused = await support.routes.libraryOffers.POST(post({}))
    expect(refused.status).toBe(403)
    expect(support.libraryOffers).not.toHaveBeenCalled()
    const { routes, libraryOffers, libraryQuote } = setup()
    expect((await routes.libraryOffers.POST(post({}, null))).status).toBe(409)
    expect((await routes.libraryOffers.POST(post({ familyId: viewerId }))).status).toBe(400)
    expect(libraryOffers).not.toHaveBeenCalled()
    for (const body of [
      { ...quoteBody, plano: 'semestral' },
      { ...quoteBody, libraryId: 'x' },
      { ...quoteBody, priceCents: 1 },
      { libraryId, plano: 'anual' },
    ])
      expect((await routes.libraryQuote.POST(post(body))).status).toBe(400)
    expect(libraryQuote).not.toHaveBeenCalled()
  })

  test('bounded library query passes the normalized filter and exact continuation; oversized or alternate scope is refused', async () => {
    const { routes, libraryOffers } = setup()
    const request = { q: '  ROBOT ', limit: 2, after: '{"cursor":"opaque"}' }
    expect((await routes.libraryOffers.POST(post(request))).status).toBe(200)
    expect(libraryOffers.mock.calls[0]?.[0]).toEqual({ ...request, q: 'robot' })
    for (const invalid of [
      { limit: 51 },
      { limit: 0 },
      { q: 'x'.repeat(81) },
      { after: 'x'.repeat(601) },
      { accountId: viewerId },
    ])
      expect((await routes.libraryOffers.POST(post(invalid))).status).toBe(400)
    expect(libraryOffers).toHaveBeenCalledTimes(1)
  })

  test('a recusa do funil chega com a frase; vitrine fora do contrato vira 503', async () => {
    const included = await setup({
      result: {
        status: 422,
        body: { error: { code: 'X', message: 'Incluído na sua assinatura.' } },
      },
    }).routes.libraryQuote.POST(post(quoteBody))
    expect(included.status).toBe(422)
    expect((await error(included)).message).toBe('Incluído na sua assinatura.')
    for (const body of [{ items: [] }, { ...libraryOffersView(), extra: 1 }, null])
      expect(
        (await setup({ result: { status: 200, body } }).routes.libraryOffers.POST(post({}))).status,
      ).toBe(503)
  })
})

describe('assinatura pela conta: as regras da tela', () => {
  test('a condição e o pedido vindos da URL', () => {
    expect(readSubscribePlan('anual')).toBe('anual')
    expect(readSubscribePlan(['anual', 'mensal'])).toBe('anual')
    expect(readSubscribePlan('semestral')).toBe('mensal')
    expect(readSubscribePlan(undefined)).toBe('mensal')
    expect(readOrderId(orderId.toUpperCase())).toBe(orderId)
    expect(readOrderId('../conta')).toBeNull()
  })

  test('o pagador: o que falta e o formato do pedido', () => {
    const now = new Date('2026-12-04T12:00:00-03:00')
    expect(Object.keys(payerIssues(EMPTY_PAYER, now)).sort()).toEqual(
      [
        'birth',
        'city',
        'cpf',
        'name',
        'neighborhood',
        'number',
        'phone',
        'state',
        'street',
        'zipcode',
      ].sort(),
    )
    const form = {
      name: '  Mariana   Costa ',
      cpf: '529.982.247-25',
      phone: '(11) 99999-8888',
      birth: '1988-05-20',
      zipcode: '01001-000',
      street: 'Rua das Flores',
      number: '10',
      complement: ' ',
      neighborhood: 'Centro',
      city: 'São Paulo',
      state: 'SP',
    }
    expect(payerIssues(form, now)).toEqual({})
    expect(toPayer(form)).toEqual(payer)
    expect(toPayer({ ...form, complement: 'Apto 3' }).address.complement).toBe('Apto 3')
    expect(payerIssues({ ...form, birth: '2026-12-04' }, now).birth).toBeDefined()
    expect(payerIssues({ ...form, birth: '2026-02-30' }, now).birth).toBeDefined()
    expect(payerIssues({ ...form, cpf: '111.111.111-11' }, now).cpf).toBeDefined()
    expect(payerIssues({ ...form, state: 'XX' }, now).state).toBeDefined()
  })

  test('o crédito do curso abate a primeira cobrança só quando pode ser usado', () => {
    const quote = quoteView()
    const [credit] = quote.courseCredits
    expect(firstChargeCents(quote, null)).toBe(319_000)
    expect(firstChargeCents(quote, credit ?? null)).toBe(299_300)
    const refused = {
      ...credit!,
      refusal: { reason: 'already_used' as const, message: 'Já usado.' },
    }
    expect(firstChargeCents(quote, refused)).toBe(319_000)
    expect(firstChargeCents(quote, { ...credit!, creditCents: 500_000 })).toBe(0)
  })

  test('aceite por componente e documentos sem repetição', () => {
    const quote = quoteView()
    const base = quote.components[0]!
    const extra = {
      ...base,
      componentId: 'bbbbbbbb-aaaa-4bbb-8bbb-bbbbbbbbbbbb',
      kind: 'extra' as const,
    }
    const both = { ...quote, components: [base, extra] }
    expect(acceptancesOf(both)).toEqual([
      {
        componentId: base.componentId,
        termsVersion: base.terms.version,
        termsSha256: base.terms.sha256,
      },
      {
        componentId: extra.componentId,
        termsVersion: base.terms.version,
        termsSha256: base.terms.sha256,
      },
    ])
    expect(termsDocuments(both)).toHaveLength(1)
    expect(quoteExpired(quote, new Date('2026-12-04T12:00:00Z'))).toBe(false)
    expect(
      quoteExpired(
        { ...quote, expiresAt: '2026-12-04T12:00:10Z' },
        new Date('2026-12-04T12:00:00Z'),
      ),
    ).toBe(true)
  })

  test('a fase do pedido: conferência vence, depois o fim, a recusa, o Pix e o andamento', () => {
    expect(orderPhase(orderView())).toBe('pix')
    expect(orderPhase(orderView({ inReview: true }))).toBe('review')
    expect(orderPhase(orderView({ state: 'needs_review' }))).toBe('review')
    expect(orderPhase(orderView({ state: 'fulfilled', charges: [] }))).toBe('done')
    expect(orderPhase(orderView({ state: 'expired' }))).toBe('closed')
    expect(orderPhase(orderView({ state: 'paid_pending_fulfillment', charges: [] }))).toBe(
      'activating',
    )
    expect(
      orderPhase(
        orderView({
          charges: [{ kind: 'subscription', state: 'failed', amountCents: 29_700, pix: null }],
        }),
      ),
    ).toBe('failed')
    expect(
      orderPhase(
        orderView({
          charges: [{ kind: 'subscription', state: 'dispatched', amountCents: 29_700, pix: null }],
        }),
      ),
    ).toBe('processing')
    expect(['pix', 'processing', 'activating'].every((phase) => keepsPolling(phase as never))).toBe(
      true,
    )
    expect(
      ['done', 'review', 'failed', 'closed'].some((phase) => keepsPolling(phase as never)),
    ).toBe(false)
    expect(momentText('2026-12-04T18:30:00.000Z')).toBe('4 de dezembro às 15:30')
  })

  test('as recusas: frase do servidor quando é para a família; sem resposta, repetir', () => {
    expect(
      subscribeErrorMessage({
        status: 409,
        code: 'FAMILY_ORDER_CONFLICT',
        message: 'Já existe um pedido aberto.',
      }),
    ).toBe('Já existe um pedido aberto.')
    expect(subscribeErrorMessage({ status: 409, code: 'SESSION_CHANGED' })).toContain('outra aba')
    expect(subscribeErrorMessage({ status: 500, code: 'ERROR', message: 'Algo deu errado.' })).toBe(
      'Não foi possível seguir agora. Tente de novo em alguns minutos.',
    )
    expect(isUncertainFailure(new TypeError('Failed to fetch'))).toBe(true)
    expect(isUncertainFailure({ status: 503 })).toBe(true)
    expect(isUncertainFailure({ status: 409 })).toBe(false)
    expect(isUncertainFailure({ status: 422 })).toBe(false)
  })
})

test('a conta igual com outro SID ou documento sem SID não conduz nenhum checkout', async () => {
  for (const supplied of [null, '55555555-aaaa-4555-8555-555555555555']) {
    const { routes, quote, order, status, libraryOffers, libraryQuote } = setup()
    const cases: [(req: Request) => Promise<Response>, unknown][] = [
      [routes.quote.POST, { plano: 'anual', extras: 1 }],
      [routes.order.POST, orderBody],
      [routes.status.POST, { orderId }],
      [routes.libraryOffers.POST, { limit: 20 }],
      [routes.libraryQuote.POST, { libraryId, slug: 'matematica', plano: 'anual' }],
    ]
    for (const [run, body] of cases) {
      const request = post(body)
      if (supplied === null) request.headers.delete('x-sz-session')
      else request.headers.set('x-sz-session', supplied)
      const response = await run(request)
      expect(response.status).toBe(409)
      expect((await error(response)).code).toBe('SESSION_CHANGED')
    }
    for (const dependency of [quote, order, status, libraryOffers, libraryQuote])
      expect(dependency).not.toHaveBeenCalled()
  }
})
