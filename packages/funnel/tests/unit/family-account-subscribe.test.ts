import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FamilyAccountSubscribeOrderViewSchema,
  FamilyAccountSubscribeQuoteViewSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_PACKAGE_OFFER_CODES,
  type FamilyPricingQuote,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import { createGatewayClient } from '../../src/lib/gateway-client'
import type { CreateFamilyOrderInput, FamilyOrderView } from '../../src/server/checkout-components'
import {
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
} from '../../src/server/family-order/account-authority'
import { createAccountSubscribe } from '../../src/server/family-order/account-subscribe'
import {
  gatewayFamilyPackageCatalog,
  gatewayPixCharges,
} from '../../src/server/family-order/gateway-adapters'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import { ANNUAL_EXTRA, ANNUAL_PLAN, familyQuote, MONTHLY_PLAN } from '../fixtures/family-order'

// Proposta Família: "Um único pacote, vendido por duas portas"; as portas levam à conta, que cota
// o pacote com a família do Auth, a cobertura do Members e as ofertas pelos códigos do pacote.

const accountId = randomUUID()
const otherAdult = randomUUID()
const familyId = randomUUID()
const baseOffer = randomUUID()
const extraOffer = randomUUID()
const ownCourse = randomUUID()
const otherCourse = randomUUID()
const coverage = {
  asOf: '2026-12-04T12:00:00.000Z',
  activeFamilyPlan: null,
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
} as const

type Deps = Parameters<typeof createAccountSubscribe>[0]
const NOW = new Date('2026-12-04T15:30:00.000Z')
const orderId = randomUUID()
const pixPayment = randomUUID()
const baseComponent = randomUUID()
const extraComponent = randomUUID()
const PIX = {
  copiaECola: '00020126580014br.gov.bcb.pix',
  qrCodeBase64: 'iVBORw0KGgo=',
  expiresAt: '2026-12-04T16:30:00.000Z',
} as const

function orderView(patch: Partial<FamilyOrderView> = {}): FamilyOrderView {
  const component = (componentId: string, description: string) => ({
    componentId,
    description,
    fundingKind: 'one_time' as const,
    fundingState: 'pending' as const,
    deliveryState: 'pending' as const,
    period: null,
    reviewReason: null,
    dependency: null,
  })
  return {
    orderId,
    state: 'awaiting_payment',
    reviewReason: null,
    saleTotalCents: 372900,
    appliedCreditCents: 19700,
    newMoneyCents: 353200,
    components: [
      component(baseComponent, 'Família Completa — 12 meses'),
      component(extraComponent, 'Criança extra — 12 meses'),
    ],
    charges: [
      { kind: 'one_time', state: 'dispatched', amountCents: 353200, paymentId: pixPayment },
    ],
    ...patch,
  }
}

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava recusa.')
}

function setup(
  options: {
    quote?: FamilyPricingQuote
    enabled?: boolean
    stale?: boolean
    afterQuote?: () => void
    afterAcceptedAt?: () => void
    afterPix?: () => void
    offerOf?: (code: string, index: number) => string
    /** Instantes de aceite gravados, um por consulta (o último se repete). */
    stored?: (string | null)[]
    create?: (input: CreateFamilyOrderInput, attempt: number) => FamilyOrderView
    view?: FamilyOrderView
  } = {},
) {
  const asked: unknown[] = []
  const stored = [...(options.stored ?? [null])]
  let attempts = 0
  const deps: Deps = {
    enabled: options.enabled ?? true,
    clock: () => NOW,
    pix: {
      async pix(paymentId) {
        asked.push(['pix', paymentId])
        options.afterPix?.()
        return PIX
      },
    },
    family: {
      async buyerFamily(id) {
        asked.push(['buyerFamily', id])
        return {
          familyId,
          remainingMs: () => 2000,
          assertCurrent() {
            if (options.stale) throw new FamilyOrderConflictError('A família mudou.')
          },
        }
      },
      async coverage(input) {
        asked.push(['coverage', input])
        return coverage
      },
      async canSelectProfiles() {
        throw new Error('Perfis fora desta prova.')
      },
    },
    catalog: {
      async libraryOffer() {
        throw new Error('Consulta pontual fora desta prova.')
      },
      async libraryOffers() {
        throw new Error('Vitrine fora desta prova.')
      },
      async offerId(code) {
        asked.push(['offer', code])
        return code.startsWith('perfil-extra') ? extraOffer : baseOffer
      },
      async quote(input) {
        asked.push(['quote', input.items, input.coverage])
        options.afterQuote?.()
        const quote = options.quote ?? familyQuote([ANNUAL_PLAN, ANNUAL_EXTRA])
        return {
          ...quote,
          checkoutContextId: input.checkoutContextId,
          snapshot: { ...quote.snapshot, id: input.quoteId },
          components: quote.components.map((component, index) => ({
            ...component,
            offerId: options.offerOf
              ? options.offerOf(component.description, index)
              : index === 0
                ? baseOffer
                : extraOffer,
          })),
        }
      },
    },
    orders: {
      async acceptedAt(id, key) {
        asked.push(['acceptedAt', id, key])
        options.afterAcceptedAt?.()
        return stored.length > 1 ? (stored.shift() ?? null) : (stored[0] ?? null)
      },
      async createForAccount(input) {
        asked.push(['create', input])
        attempts += 1
        return options.create ? options.create(input, attempts) : (options.view ?? orderView())
      },
      async createWorkshopForAccount() {
        throw new Error('Ingresso fora desta prova.')
      },
      async createWorkshopGroupForAccount() {
        throw new Error('Turma exclusiva fora desta prova.')
      },
      async status(id, order) {
        asked.push(['status', id, order])
        if (id !== accountId) throw new FamilyOrderNotFoundError('Pedido não encontrado.')
        return options.view ?? orderView()
      },
      async courseCreditOptions(input) {
        asked.push(['credits', input])
        return {
          options: [
            {
              paymentId: ownCourse,
              ownerAccountId: accountId,
              name: 'Cadê Todo Mundo',
              accessEndsAt: null,
              paidCents: 19700,
              creditCents: 19700,
              unusedCents: 0,
              coversFirstMonth: false,
              refusal: null,
            },
            {
              paymentId: otherCourse,
              ownerAccountId: otherAdult,
              name: 'Transformando o vilão em aliado',
              accessEndsAt: '2027-02-01T03:00:00.000Z',
              paidCents: 9700,
              creditCents: null,
              unusedCents: null,
              coversFirstMonth: false,
              refusal: {
                reason: 'owner_authorization_required',
                message: 'O titular do curso precisa autorizar o uso do crédito.',
              },
            },
          ],
        }
      },
    },
  }
  return { asked, subscribe: createAccountSubscribe(deps) }
}

describe('assinatura pela conta: cotação do pacote', () => {
  test('FAM49: fonte nominal vencida antes do serviço não consulta dependências', async () => {
    let at = NOW
    const body = { plano: 'anual', extras: 1 }
    const authority = await syntheticFamilyAccountAuthority(
      'subscribe-quote',
      accountId,
      body,
      () => at,
    )
    const { asked, subscribe } = setup()
    at = new Date(NOW.getTime() + 2001)
    expect(await failure(subscribe.quoteForAccount(accountId, body, authority))).toBeInstanceOf(
      FamilyAccountAuthorityUnavailableError,
    )
    expect(asked).toEqual([])
  })

  test('FAM49: prazo original que vence dentro do Catalog não consulta crédito nem entrega vista', async () => {
    let at = NOW
    const body = { plano: 'anual', extras: 1 }
    const authority = await syntheticFamilyAccountAuthority(
      'subscribe-quote',
      accountId,
      body,
      () => at,
    )
    const { asked, subscribe } = setup({
      afterQuote: () => {
        at = new Date(NOW.getTime() + 2001)
      },
    })
    expect(await failure(subscribe.quoteForAccount(accountId, body, authority))).toBeInstanceOf(
      FamilyAccountAuthorityUnavailableError,
    )
    expect(asked.some((item) => Array.isArray(item) && item[0] === 'credits')).toBe(false)
  })

  test('FAM49: sessão atual de outra ação não autoriza cotação', async () => {
    const body = { plano: 'anual', extras: 1 }
    const authority = await syntheticFamilyAccountAuthority(
      'subscribe-status',
      accountId,
      body,
      () => NOW,
    )
    const { asked, subscribe } = setup()
    expect(await failure(subscribe.quoteForAccount(accountId, body, authority))).toBeInstanceOf(
      FamilyAccountAuthorityDeniedError,
    )
    expect(asked).toEqual([])
  })

  for (const extras of [2, 3]) {
    test(`FAM51: assinatura apresenta ${extras} extras unitários mantendo uma seleção por oferta`, async () => {
      const { asked, subscribe } = setup({
        quote: familyQuote([ANNUAL_PLAN, ...Array.from({ length: extras }, () => ANNUAL_EXTRA)]),
      })
      const view = await subscribe.quoteForAccount(
        accountId,
        { plano: 'anual', extras },
        await syntheticFamilyAccountAuthority(
          'subscribe-quote',
          accountId,
          { plano: 'anual', extras },
          () => NOW,
        ),
      )
      expect(FamilyAccountSubscribeQuoteViewSchema.parse(view).components).toHaveLength(1 + extras)
      expect(view.components.every((item) => item.quantity === 1)).toBe(true)
      expect(asked.find((item) => Array.isArray(item) && item[0] === 'quote')).toEqual([
        'quote',
        [
          { offerId: baseOffer, quantity: 1 },
          { offerId: extraOffer, quantity: extras },
        ],
        coverage,
      ])
    })
  }

  test('12 meses com uma extra: códigos do pacote, família do Auth e a vista do contrato', async () => {
    const { asked, subscribe } = setup()
    const view = await subscribe.quoteForAccount(
      accountId,
      { plano: 'anual', extras: 1 },
      await syntheticFamilyAccountAuthority(
        'subscribe-quote',
        accountId,
        { plano: 'anual', extras: 1 },
        () => NOW,
      ),
    )
    expect(FamilyAccountSubscribeQuoteViewSchema.parse(view)).toEqual(view)
    expect(asked.filter((entry) => (entry as unknown[])[0] === 'offer')).toEqual([
      ['offer', FAMILY_PACKAGE_OFFER_CODES.anual.base],
      ['offer', FAMILY_PACKAGE_OFFER_CODES.anual.extra],
    ])
    expect(asked).toContainEqual(['coverage', { accountId, familyId, libraries: [] }])
    expect(asked).toContainEqual([
      'quote',
      [
        { offerId: baseOffer, quantity: 1 },
        { offerId: extraOffer, quantity: 1 },
      ],
      coverage,
    ])
    expect(view.plano).toBe('anual')
    expect(view.components.map((component) => [component.kind, component.netCents])).toEqual([
      ['base', 319000],
      ['extra', 53900],
    ])
    expect(view.components.every((component) => !component.recurring)).toBe(true)
    expect(view.totalCents).toBe(372900)
    expect(view.paymentMethods).toEqual(['pix', 'card'])
    expect(asked).toContainEqual([
      'credits',
      { accountId, baseNetCents: 319000, baseRecurring: false },
    ])
    expect(view.courseCredits.map((credit) => [credit.owner, credit.creditCents])).toEqual([
      ['self', 19700],
      ['other', null],
    ])
    expect(view.courseCredits[1]?.refusal?.reason).toBe('owner_authorization_required')
    expect(JSON.stringify(view)).not.toContain(otherAdult)
  })

  test('mensal sem extra: não procura a oferta da extra e só aceita cartão', async () => {
    const { asked, subscribe } = setup({ quote: familyQuote([MONTHLY_PLAN]) })
    const view = await subscribe.quoteForAccount(
      accountId,
      { plano: 'mensal', extras: 0 },
      await syntheticFamilyAccountAuthority(
        'subscribe-quote',
        accountId,
        { plano: 'mensal', extras: 0 },
        () => NOW,
      ),
    )
    expect(asked.filter((entry) => (entry as unknown[])[0] === 'offer')).toEqual([
      ['offer', FAMILY_PACKAGE_OFFER_CODES.mensal.base],
    ])
    expect(view.components).toHaveLength(1)
    expect(view.components[0]?.recurring).toBe(true)
    expect(view.paymentMethods).toEqual(['card'])
    expect(asked).toContainEqual([
      'credits',
      { accountId, baseNetCents: 9700, baseRecurring: true },
    ])
  })

  test('venda fechada, corpo fora do contrato ou família que mudou param antes da cotação', async () => {
    const closed = setup({ enabled: false })
    const error = await failure(
      closed.subscribe.quoteForAccount(
        accountId,
        { plano: 'anual', extras: 0 },
        await syntheticFamilyAccountAuthority(
          'subscribe-quote',
          accountId,
          { plano: 'anual', extras: 0 },
          () => NOW,
        ),
      ),
    )
    expect(error).toBeInstanceOf(FamilyOrderConflictError)
    expect((error as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    expect(closed.asked).toEqual([])
    for (const body of [
      { plano: 'anual', extras: 4 },
      { plano: 'semestral', extras: 0 },
      { plano: 'anual', extras: 0, familyId },
      { plano: 'anual' },
    ]) {
      const invalid = setup()
      expect(
        await failure(
          invalid.subscribe.quoteForAccount(
            accountId,
            body,
            await syntheticFamilyAccountAuthority('subscribe-quote', accountId, body, () => NOW),
          ),
        ),
      ).toBeInstanceOf(z.ZodError)
      expect(invalid.asked).toEqual([])
    }
    const stale = setup({ stale: true })
    expect(
      await failure(
        stale.subscribe.quoteForAccount(
          accountId,
          { plano: 'anual', extras: 0 },
          await syntheticFamilyAccountAuthority(
            'subscribe-quote',
            accountId,
            { plano: 'anual', extras: 0 },
            () => NOW,
          ),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    expect(stale.asked).toEqual([['buyerFamily', accountId]])
  })

  test('cotação com componente que não foi pedido é indisponibilidade, nunca vista', async () => {
    const { subscribe } = setup({ offerOf: () => randomUUID() })
    const error = await failure(
      subscribe.quoteForAccount(
        accountId,
        { plano: 'anual', extras: 1 },
        await syntheticFamilyAccountAuthority(
          'subscribe-quote',
          accountId,
          { plano: 'anual', extras: 1 },
          () => NOW,
        ),
      ),
    )
    expect(error).toBeInstanceOf(OrderDependencyUnavailableError)
    expect((error as OrderDependencyUnavailableError).dependency).toBe('catalog')
  })
})

const payer = {
  name: 'Ana Souza',
  document: '52998224725',
  phone: '11999990000',
  birth: '1988-03-14',
  address: {
    street: 'Rua das Flores',
    number: '10',
    neighborhood: 'Centro',
    zipcode: '01001000',
    city: 'São Paulo',
    state: 'SP',
  },
}
const quoteId = randomUUID()
const checkoutContextId = randomUUID()
const idempotencyKey = randomUUID()
const termsSha256 = 'a'.repeat(64)
function orderBody(patch: Record<string, unknown> = {}) {
  return {
    idempotencyKey,
    quoteId,
    checkoutContextId,
    acceptances: [
      { componentId: baseComponent, termsVersion: 'familia-2026-12-04', termsSha256 },
      { componentId: extraComponent, termsVersion: 'familia-2026-12-04', termsSha256 },
    ],
    courseCredit: { sourcePaymentId: ownCourse, expectedCreditCents: 19700 },
    payer,
    payment: { kind: 'pix' },
    ...patch,
  }
}
const created = (asked: unknown[]) =>
  asked
    .filter((entry) => (entry as unknown[])[0] === 'create')
    .map((entry) => (entry as [string, CreateFamilyOrderInput])[1])

describe('assinatura pela conta: o pedido e o estado', () => {
  test('FAM49: pedido vencido antes da leitura ou durante acceptedAt não chega ao aceite', async () => {
    const body = orderBody()
    for (const phase of ['before', 'during'] as const) {
      let at = NOW
      const authority = await syntheticFamilyAccountAuthority(
        'subscribe-order',
        accountId,
        body,
        () => at,
      )
      const { asked, subscribe } = setup({
        afterAcceptedAt: () => {
          at = new Date(NOW.getTime() + 2001)
        },
      })
      if (phase === 'before') at = new Date(NOW.getTime() + 2001)
      expect(
        await failure(subscribe.orderForAccount(accountId, body, 'ana@example.com', authority)),
      ).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
      expect(created(asked)).toHaveLength(0)
      expect(asked.some((item) => Array.isArray(item) && item[0] === 'pix')).toBe(false)
    }
  })

  test('FAM49: status não entrega Pix lido depois do prazo original', async () => {
    let at = NOW
    const body = { orderId }
    const authority = await syntheticFamilyAccountAuthority(
      'subscribe-status',
      accountId,
      body,
      () => at,
    )
    const { asked, subscribe } = setup({
      afterPix: () => {
        at = new Date(NOW.getTime() + 2001)
      },
    })
    expect(await failure(subscribe.statusForAccount(accountId, body, authority))).toBeInstanceOf(
      FamilyAccountAuthorityUnavailableError,
    )
    expect(asked).toContainEqual(['pix', pixPayment])
  })

  test('Pix no 12 meses: conta e e-mail da sessão, aceite pelo relógio, Pix aberto na vista', async () => {
    const { asked, subscribe } = setup()
    const view = await subscribe.orderForAccount(
      accountId,
      orderBody(),
      'ana@example.com',
      await syntheticFamilyAccountAuthority('subscribe-order', accountId, orderBody(), () => NOW),
    )
    expect(FamilyAccountSubscribeOrderViewSchema.parse(view)).toEqual(view)
    const [input] = created(asked)
    expect(input).toEqual({
      accountId,
      idempotencyKey,
      quoteId,
      checkoutContextId,
      acceptances: orderBody().acceptances.map((item) => ({
        ...item,
        acceptedAt: NOW.toISOString(),
      })),
      workshopRefs: [],
      courseCredit: { sourcePaymentId: ownCourse, expectedCreditCents: 19700 },
      payer: { ...payer, email: 'ana@example.com' },
      oneTimeMethod: { kind: 'pix' },
      recurringCard: null,
    })
    expect(asked).toContainEqual(['pix', pixPayment])
    expect(view.charges).toEqual([
      { kind: 'one_time', state: 'dispatched', amountCents: 353200, pix: PIX },
    ])
    expect(view.components.map((item) => [item.paid, item.delivered, item.inReview])).toEqual([
      [false, false, false],
      [false, false, false],
    ])
    expect(JSON.stringify(view)).not.toContain(pixPayment)
  })

  test('cartão paga a mensalidade e o que for cobrado uma vez; o token não volta na vista', async () => {
    const card = { token: 'tok_unico_efi', brand: 'visa', last4: '0087' }
    const { asked, subscribe } = setup({
      view: orderView({
        components: [
          {
            componentId: baseComponent,
            description: 'Família Completa — mensal',
            fundingKind: 'recurring',
            fundingState: 'funded',
            deliveryState: 'completed',
            period: { startsAt: '2026-12-04T15:30:00.000Z', endsAt: '2027-01-04T15:30:00.000Z' },
            reviewReason: null,
            dependency: null,
          },
        ],
        charges: [
          { kind: 'subscription', state: 'paid', amountCents: 29700, paymentId: pixPayment },
        ],
      }),
    })
    const view = await subscribe.orderForAccount(
      accountId,
      orderBody({ payment: { kind: 'card', ...card }, courseCredit: null }),
      'ana@example.com',
      await syntheticFamilyAccountAuthority(
        'subscribe-order',
        accountId,
        orderBody({ payment: { kind: 'card', ...card }, courseCredit: null }),
        () => NOW,
      ),
    )
    const [input] = created(asked)
    expect(input?.recurringCard).toEqual(card)
    expect(input?.oneTimeMethod).toEqual({ kind: 'card', ...card })
    expect(asked.some((entry) => (entry as unknown[])[0] === 'pix')).toBe(false)
    expect(view.components[0]).toMatchObject({ recurring: true, paid: true, delivered: true })
    expect(view.charges[0]?.pix).toBeNull()
    expect(JSON.stringify(view)).not.toContain(card.token)
  })

  test('repetir a chave usa o instante já gravado: o mesmo pedido, nunca outro', async () => {
    const earlier = '2026-12-04T15:00:00.000Z'
    const { asked, subscribe } = setup({ stored: [earlier] })
    await subscribe.orderForAccount(
      accountId,
      orderBody(),
      'ana@example.com',
      await syntheticFamilyAccountAuthority('subscribe-order', accountId, orderBody(), () => NOW),
    )
    expect(created(asked).map((input) => input.acceptances[0]?.acceptedAt)).toEqual([earlier])
  })

  test('duas abas ao mesmo tempo: a perdedora retoma com o instante da vencedora', async () => {
    const winner = '2026-12-04T15:29:59.000Z'
    const { asked, subscribe } = setup({
      stored: [null, winner],
      create(_input, attempt) {
        if (attempt === 1)
          throw new FamilyOrderConflictError('Esta chave já foi usada com outro pedido.')
        return orderView()
      },
    })
    const view = await subscribe.orderForAccount(
      accountId,
      orderBody(),
      'ana@example.com',
      await syntheticFamilyAccountAuthority('subscribe-order', accountId, orderBody(), () => NOW),
    )
    expect(view.orderId).toBe(orderId)
    expect(created(asked).map((input) => input.acceptances[0]?.acceptedAt)).toEqual([
      NOW.toISOString(),
      winner,
    ])
    // Sem pedido gravado depois do conflito (outra recusa da família), a recusa segue.
    const refused = setup({
      create() {
        throw new FamilyOrderConflictError('A família já tem um pedido aguardando pagamento.')
      },
    })
    expect(
      await failure(
        refused.subscribe.orderForAccount(
          accountId,
          orderBody(),
          'ana@example.com',
          await syntheticFamilyAccountAuthority(
            'subscribe-order',
            accountId,
            orderBody(),
            () => NOW,
          ),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    expect(created(refused.asked)).toHaveLength(1)
  })

  test('venda fechada, conta sem e-mail ou corpo fora do contrato param antes do pedido', async () => {
    const closed = setup({ enabled: false })
    const error = await failure(
      closed.subscribe.orderForAccount(
        accountId,
        orderBody(),
        'ana@example.com',
        await syntheticFamilyAccountAuthority('subscribe-order', accountId, orderBody(), () => NOW),
      ),
    )
    expect((error as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    expect(closed.asked).toEqual([])
    const noEmail = setup()
    expect(
      await failure(
        noEmail.subscribe.orderForAccount(
          accountId,
          orderBody(),
          null,
          await syntheticFamilyAccountAuthority(
            'subscribe-order',
            accountId,
            orderBody(),
            () => NOW,
          ),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    expect(noEmail.asked).toEqual([])
    for (const body of [
      orderBody({ payer: { ...payer, email: 'outra@example.com' } }),
      orderBody({ familyId }),
      orderBody({ accountId: otherAdult }),
      orderBody({ payment: { kind: 'boleto' } }),
      orderBody({ payment: { kind: 'card', token: 't', brand: 'visa', last4: '87' } }),
      orderBody({ acceptances: [] }),
      orderBody({ courseCredit: { sourcePaymentId: ownCourse, expectedCreditCents: 0 } }),
    ]) {
      const invalid = setup()
      expect(
        await failure(
          invalid.subscribe.orderForAccount(
            accountId,
            body,
            'ana@example.com',
            await syntheticFamilyAccountAuthority('subscribe-order', accountId, body, () => NOW),
          ),
        ),
      ).toBeInstanceOf(z.ZodError)
      expect(invalid.asked).toEqual([])
    }
  })

  test('estado: só a cobrança única aberta mostra Pix; revisão sem o motivo interno', async () => {
    const reason = 'Snapshot V2 diferente do aceito na compra; entrega parada.'
    const { asked, subscribe } = setup({
      view: orderView({
        state: 'needs_review',
        reviewReason: reason,
        components: orderView().components.map((item, index) =>
          index === 0 ? { ...item, fundingState: 'funded', reviewReason: reason } : item,
        ),
        charges: [
          { kind: 'one_time', state: 'paid', amountCents: 353200, paymentId: pixPayment },
          { kind: 'one_time', state: 'pending', amountCents: 1, paymentId: null },
        ],
      }),
    })
    const view = await subscribe.statusForAccount(
      accountId,
      { orderId },
      await syntheticFamilyAccountAuthority('subscribe-status', accountId, { orderId }, () => NOW),
    )
    expect(FamilyAccountSubscribeOrderViewSchema.parse(view)).toEqual(view)
    expect(asked).toContainEqual(['status', accountId, orderId])
    const lookup = { idempotencyKey, quoteId }
    expect(
      await subscribe.statusForAccount(
        accountId,
        lookup,
        await syntheticFamilyAccountAuthority('subscribe-status', accountId, lookup, () => NOW),
      ),
    ).toEqual(view)
    expect(asked).toContainEqual(['status', accountId, lookup])
    expect(asked.some((entry) => (entry as unknown[])[0] === 'pix')).toBe(false)
    expect(view.inReview).toBe(true)
    expect(view.components.map((item) => item.inReview)).toEqual([true, false])
    expect(JSON.stringify(view)).not.toContain(reason)
    expect(
      await failure(
        subscribe.statusForAccount(
          otherAdult,
          { orderId },
          await syntheticFamilyAccountAuthority(
            'subscribe-status',
            otherAdult,
            { orderId },
            () => NOW,
          ),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderNotFoundError)
    expect(
      await failure(
        subscribe.statusForAccount(
          accountId,
          { orderId, accountId },
          await syntheticFamilyAccountAuthority(
            'subscribe-status',
            accountId,
            { orderId, accountId },
            () => NOW,
          ),
        ),
      ),
    ).toBeInstanceOf(z.ZodError)
  })
})

describe('assinatura pela conta: o Pix da cobrança no Payments pelo Gateway', () => {
  function payments(status: number, body: unknown) {
    const calls: string[] = []
    const adapter = gatewayPixCharges(
      createGatewayClient({
        baseUrl: 'http://gateway.test',
        consumerId: 'funnel',
        hmacSecret: 'test-family-pix-secret',
        fetchImpl: Object.assign(
          async (input: RequestInfo | URL) => {
            calls.push(String(input))
            return Response.json(body, { status })
          },
          { preconnect() {} },
        ),
      }),
    )
    return { adapter, calls }
  }
  const payment = (patch: Record<string, unknown> = {}) => ({
    id: pixPayment,
    status: 'PENDING',
    pix: {
      txid: 'txid1',
      copiaECola: PIX.copiaECola,
      imagemQrcodeBase64: PIX.qrCodeBase64,
      expiresAt: PIX.expiresAt,
    },
    ...patch,
  })

  test('pagamento pendente mostra o Pix; pago, sem Pix ou ausente não', async () => {
    const { adapter, calls } = payments(200, payment())
    expect(await adapter.pix(pixPayment)).toEqual(PIX)
    expect(calls).toEqual([`http://gateway.test/payments/${pixPayment}`])
    expect(
      await payments(
        200,
        payment({ pix: { ...payment().pix, imagemQrcodeBase64: undefined } }),
      ).adapter.pix(pixPayment),
    ).toEqual({ ...PIX, qrCodeBase64: null })
    for (const [status, body] of [
      [200, payment({ status: 'PAID' })],
      [200, payment({ pix: null })],
      [404, { error: { code: 'NOT_FOUND', message: 'x' } }],
    ] as const)
      expect(await payments(status, body).adapter.pix(pixPayment)).toBeNull()
  })

  test('outro pagamento, corpo torto ou Payments fora é indisponibilidade', async () => {
    for (const [status, body] of [
      [200, payment({ id: randomUUID() })],
      [200, { id: pixPayment }],
      [200, payment({ pix: { copiaECola: '' } })],
      [503, {}],
    ] as const)
      expect(await failure(payments(status, body).adapter.pix(pixPayment))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
  })
})

describe('assinatura pela conta: o pacote no Catalog pelo Gateway', () => {
  function catalog(respond: (url: string) => [number, unknown]) {
    const calls: string[] = []
    const adapter = gatewayFamilyPackageCatalog(
      createGatewayClient({
        baseUrl: 'http://gateway.test',
        consumerId: 'funnel',
        hmacSecret: 'test-family-package-secret',
        fetchImpl: Object.assign(
          async (input: RequestInfo | URL) => {
            calls.push(String(input))
            const [status, body] = respond(String(input))
            return Response.json(body, { status })
          },
          { preconnect() {} },
        ),
      }),
    )
    return { adapter, calls }
  }
  const code = FAMILY_PACKAGE_OFFER_CODES.mensal.base
  const offer = (patch: Record<string, unknown> = {}) => ({
    id: baseOffer,
    code,
    slug: `family-v2-${code}`,
    status: 'active',
    content: { commerceModel: 'family_v2' },
    priceCents: 29700,
    ...patch,
  })

  test('a oferta ativa do modelo familiar pelo slug do pacote', async () => {
    const { adapter, calls } = catalog(() => [200, offer()])
    expect(await adapter.offerId(code)).toBe(baseOffer)
    expect(calls).toEqual([`http://gateway.test/catalog/offers/family-v2-${code}`])
  })

  test('rascunho, pausada, outro código, outro modelo ou Catalog fora', async () => {
    for (const [status, body] of [
      [404, { error: { code: 'OFFER_NOT_FOUND', message: 'x' } }],
      [200, offer({ status: 'paused' })],
    ] as const) {
      const error = await failure(catalog(() => [status, body]).adapter.offerId(code))
      expect(error).toBeInstanceOf(FamilyOrderConflictError)
      expect((error as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    }
    for (const [status, body] of [
      [200, offer({ code: 'outra' })],
      [200, offer({ content: { commerceModel: 'legacy' } })],
      [200, offer({ content: null })],
      [200, { id: 'nao-e-uuid' }],
      [503, {}],
    ] as const)
      expect(await failure(catalog(() => [status, body]).adapter.offerId(code))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
  })

  const input = {
    quoteId: randomUUID(),
    checkoutContextId: randomUUID(),
    items: [{ offerId: baseOffer, quantity: 1 }],
    coverage,
  }

  test('cotação válida volta só com a mesma identidade e o mesmo contexto', async () => {
    const quote = familyQuote([MONTHLY_PLAN])
    const same = {
      ...quote,
      checkoutContextId: input.checkoutContextId,
      snapshot: { ...quote.snapshot, id: input.quoteId },
    }
    const { adapter, calls } = catalog(() => [200, same])
    expect((await adapter.quote(input)).snapshot.id).toBe(input.quoteId)
    expect(calls).toEqual(['http://gateway.test/catalog/internal/family-prices/quotes'])
    for (const body of [quote, { ...same, checkoutContextId: randomUUID() }, { price: 1 }])
      expect(await failure(catalog(() => [200, body]).adapter.quote(input))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
  })

  test('a recusa do Catalog chega com a frase dele; venda desligada, como não disponível', async () => {
    const refused = await failure(
      catalog(() => [
        422,
        {
          error: {
            code: 'FAMILY_QUOTE_NOT_ELIGIBLE',
            message: 'A assinatura aceita até 3 crianças extras.',
          },
        },
      ]).adapter.quote(input),
    )
    expect(refused).toBeInstanceOf(FamilyOrderValidationError)
    expect((refused as Error).message).toBe('A assinatura aceita até 3 crianças extras.')
    for (const errorCode of ['FAMILY_COMMERCE_DISABLED', 'FAMILY_PRICE_UNAVAILABLE']) {
      const closed = await failure(
        catalog(() => [409, { error: { code: errorCode, message: 'x' } }]).adapter.quote(input),
      )
      expect(closed).toBeInstanceOf(FamilyOrderConflictError)
      expect((closed as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    }
    const other = await failure(
      catalog(() => [422, { error: { code: 'VALIDATION_ERROR', message: 'x' } }]).adapter.quote(
        input,
      ),
    )
    expect(other).toBeInstanceOf(FamilyOrderValidationError)
    expect((other as Error).message).toBe('Pedido recusado.')
  })

  test('a vitrine das bibliotecas: lista conferida; venda desligada, como não disponível', async () => {
    const libraryId = randomUUID()
    const list = {
      hasMore: false,
      nextCursor: null,
      items: [
        {
          libraryId,
          slug: 'school',
          title: 'Atividades escolares',
          mensal: { priceCents: 1990 },
          anual: null,
        },
      ],
    }
    const { adapter, calls } = catalog(() => [200, list])
    expect(await adapter.libraryOffers({ limit: 20 })).toEqual(list)
    expect(calls).toEqual(['http://gateway.test/catalog/internal/family-prices/libraries'])
    expect(
      await catalog(() => [
        200,
        { items: [], hasMore: false, nextCursor: null },
      ]).adapter.libraryOffers({ limit: 20 }),
    ).toEqual({ items: [], hasMore: false, nextCursor: null })
    for (const errorCode of ['FAMILY_COMMERCE_DISABLED', 'FAMILY_PRICE_UNAVAILABLE']) {
      const closed = await failure(
        catalog(() => [409, { error: { code: errorCode, message: 'x' } }]).adapter.libraryOffers({
          limit: 20,
        }),
      )
      expect(closed).toBeInstanceOf(FamilyOrderConflictError)
      expect((closed as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    }
    for (const [status, body] of [
      [200, { items: [{ ...list.items[0], libraryId: 'x' }] }],
      [200, { items: [list.items[0], list.items[0]] }],
      [200, {}],
      [503, {}],
    ] as const)
      expect(
        await failure(catalog(() => [status, body]).adapter.libraryOffers({ limit: 20 })),
      ).toBeInstanceOf(OrderDependencyUnavailableError)
  })
})
