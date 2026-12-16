import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_EXTRA_REFUSAL_CODES,
  FamilyAccountExtraQuoteViewSchema,
  FamilyAccountSubscribeOrderViewSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_PACKAGE_OFFER_CODES,
  type FamilyPricingQuote,
  type FamilyQuoteCoverage,
  prorateByRemainingDays,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import { createGatewayClient } from '../../src/lib/gateway-client'
import type { CreateFamilyOrderInput, FamilyOrderView } from '../../src/server/checkout-components'
import { createAccountExtra } from '../../src/server/family-order/account-extra'
import type { ExtraBaseBilling } from '../../src/server/family-order/account-extra-store'
import { gatewayCatalogQuotes } from '../../src/server/family-order/gateway-adapters'
import { familyOrderErrorResponse } from '../../src/server/family-order/http-errors'
import {
  FAMILY_EXTRA_REFUSAL_MESSAGES,
  FAMILY_PACKAGE_UNAVAILABLE,
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  FamilyQuoteExpiredError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import {
  ANNUAL_EXTRA,
  CARD,
  cotermQuote,
  familyQuote,
  MONTHLY_PLAN,
  PAYER,
  QUOTED_AT,
} from '../fixtures/family-order'

// Mesa da família, lote 6: incluir uma criança extra depois de assinar. Só quem paga a assinatura
// e com login recente; a família vem do Auth e a licença da base da cobertura, nunca do corpo.

const NOW = new Date(QUOTED_AT)
const accountId = randomUUID()
const familyId = randomUUID()
const extraOffer = randomUUID()
const licenseId = randomUUID()
const orderId = randomUUID()

const MONTHLY_BASE = {
  licenseId,
  licenseVersion: 4,
  periodStart: '2026-11-11T15:00:00.000Z',
  periodEnd: '2026-12-11T15:00:00.000Z',
}
const ANNUAL_BASE = {
  licenseId,
  licenseVersion: 4,
  periodStart: '2026-06-14T15:00:00.000Z',
  periodEnd: '2027-06-14T15:00:00.000Z',
}
const PAID_MONTHLY: ExtraBaseBilling = {
  kind: 'monthly',
  chargeState: 'paid',
  paidThrough: MONTHLY_BASE.periodEnd,
  awaitingPeriod: false,
}

type Deps = Parameters<typeof createAccountExtra>[0]
type Fixture = ReturnType<typeof cotermQuote>

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava recusa.')
}

function coverageOf(fixture: Fixture | null): FamilyQuoteCoverage {
  return {
    asOf: QUOTED_AT,
    activeFamilyPlan: fixture
      ? {
          includesGame: true,
          includesFreeTools: true,
          includesDigitalCatalog: true,
          base: fixture.base,
        }
      : null,
    admittedProfiles: 2,
    gameCoveredProfiles: 2,
    freeToolsCoveredProfiles: 2,
    libraries: [],
  }
}

function orderView(): FamilyOrderView {
  return {
    orderId,
    state: 'awaiting_payment',
    reviewReason: null,
    saleTotalCents: 1330,
    appliedCreditCents: 0,
    newMoneyCents: 1330,
    components: [
      {
        componentId: randomUUID(),
        description: 'Perfil extra mensal',
        fundingKind: 'one_time',
        fundingState: 'pending',
        deliveryState: 'pending',
        period: null,
        reviewReason: null,
        dependency: null,
      },
    ],
    charges: [{ kind: 'one_time', state: 'pending', amountCents: 1330, paymentId: null }],
  }
}

function setup(
  options: {
    fixture?: Fixture | null
    billing?: ExtraBaseBilling
    manager?: boolean
    enabled?: boolean
    quote?: (quote: FamilyPricingQuote) => FamilyPricingQuote
    stored?: string | null
    create?: (input: CreateFamilyOrderInput) => FamilyOrderView
  } = {},
) {
  const fixture = options.fixture === undefined ? cotermQuote(MONTHLY_BASE) : options.fixture
  const asked: unknown[] = []
  const deps: Deps = {
    enabled: options.enabled ?? true,
    clock: () => NOW,
    pix: {
      async pix() {
        throw new Error('Pix fora desta prova.')
      },
    },
    family: {
      async buyerFamily(id) {
        asked.push(['buyerFamily', id])
        if (options.manager === false)
          throw new FamilyOrderConflictError(
            'A conta não administra a cobrança de uma família ativa.',
          )
        return { familyId, remainingMs: () => 2000, assertCurrent() {} }
      },
      async coverage(input) {
        asked.push(['coverage', input])
        return coverageOf(fixture)
      },
    },
    billing: {
      async billing(id, license) {
        asked.push(['billing', id, license])
        return options.billing ?? PAID_MONTHLY
      },
    },
    catalog: {
      async offerId(code) {
        asked.push(['offer', code])
        return extraOffer
      },
      async quote(input) {
        asked.push(['quote', input.items, input.coverage])
        if (!fixture) throw new Error('Sem cotação.')
        const quote = options.quote ? options.quote(fixture.quote) : fixture.quote
        return {
          ...quote,
          checkoutContextId: input.checkoutContextId,
          snapshot: { ...quote.snapshot, id: input.quoteId },
          components: quote.components.map((component) => ({ ...component, offerId: extraOffer })),
        }
      },
    },
    orders: {
      async acceptedAt(id, key) {
        asked.push(['acceptedAt', id, key])
        return options.stored ?? null
      },
      async createExtraForAccount(input) {
        asked.push(['create', input])
        return options.create ? options.create(input) : orderView()
      },
    },
  }
  return { asked, extra: createAccountExtra(deps), fixture }
}

const refusal = (error: unknown) =>
  error instanceof FamilyExtraRefusedError ? error.reason : (error as Error)
const quoteBody = (extras: number) => ({ extras })
async function quote(extra: ReturnType<typeof setup>['extra'], body: unknown) {
  const authority = await syntheticFamilyAccountAuthority('extra-quote', accountId, body)
  return extra.quoteForAccount(accountId, body, authority)
}

describe('criança extra depois de assinar: a cotação', () => {
  test('mensal: o valor pelos dias que faltam da mensalidade, a mesma régua do Core', async () => {
    const { asked, extra, fixture } = setup()
    const view = await quote(extra, quoteBody(1))
    FamilyAccountExtraQuoteViewSchema.parse(view)
    const expected = prorateByRemainingDays({
      referenceCents: 3990,
      referenceStart: MONTHLY_BASE.periodStart,
      referenceEnd: MONTHLY_BASE.periodEnd,
      componentStart: QUOTED_AT,
    })
    expect(expected.remainingDays).toBe(10)
    expect(expected.referenceDays).toBe(30)
    expect(view).toMatchObject({
      plano: 'mensal',
      base: { endsAt: MONTHLY_BASE.periodEnd, extrasActive: 0, extrasAvailable: 3 },
      totalCents: expected.chargedCents,
      paymentMethods: ['card'],
      monthlyCents: 3990,
      joinsMonthly: true,
    })
    expect(view.components).toEqual([
      expect.objectContaining({
        grossCents: 3990,
        netCents: expected.chargedCents,
        discountCents: 3990 - expected.chargedCents,
        endsAt: MONTHLY_BASE.periodEnd,
        remainingDays: 10,
        referenceDays: 30,
      }),
    ])
    // Só a oferta da extra, pelo código da base mensal, com a cobertura do Members.
    expect(asked).toContainEqual(['offer', FAMILY_PACKAGE_OFFER_CODES.mensal.extra])
    expect(asked).toContainEqual([
      'quote',
      [{ offerId: extraOffer, quantity: 1 }],
      coverageOf(fixture),
    ])
    expect(asked).toContainEqual(['billing', familyId, licenseId])
  })

  test('anual: proporcional sobre 12 meses, termina com a base, sem olhar a mensalidade', async () => {
    const fixture = cotermQuote(ANNUAL_BASE, { item: ANNUAL_EXTRA, count: 2, extraProfiles: 1 })
    const { asked, extra } = setup({ fixture })
    const view = await quote(extra, quoteBody(2))
    FamilyAccountExtraQuoteViewSchema.parse(view)
    const expected = prorateByRemainingDays({
      referenceCents: 53900,
      referenceStart: ANNUAL_BASE.periodStart,
      referenceEnd: ANNUAL_BASE.periodEnd,
      componentStart: QUOTED_AT,
    })
    expect(expected.referenceDays).toBe(365)
    expect(view).toMatchObject({
      plano: 'anual',
      base: { endsAt: ANNUAL_BASE.periodEnd, extrasActive: 1, extrasAvailable: 2 },
      totalCents: expected.chargedCents * 2,
      paymentMethods: ['pix', 'card'],
      monthlyCents: null,
      joinsMonthly: false,
    })
    expect(view.components.map((item) => item.netCents)).toEqual([
      expected.chargedCents,
      expected.chargedCents,
    ])
    expect(view.components[0]?.remainingDays).toBe(expected.remainingDays)
    expect(asked).toContainEqual(['offer', FAMILY_PACKAGE_OFFER_CODES.anual.extra])
    expect(asked).toContainEqual([
      'quote',
      [{ offerId: extraOffer, quantity: 2 }],
      expect.anything(),
    ])
    expect(asked.some((item) => (item as unknown[])[0] === 'billing')).toBe(false)
  })

  test('a quarta extra é recusada antes do Catalog', async () => {
    for (const [active, extras] of [
      [3, 1],
      [2, 2],
      [0, 4],
    ] as const) {
      const fixture = cotermQuote(MONTHLY_BASE, { extraProfiles: active })
      const { asked, extra } = setup({ fixture })
      const error = await failure(quote(extra, quoteBody(extras)))
      if (extras > 3) {
        // Mais de 3 nem passa pelo contrato.
        expect(error).toBeInstanceOf(z.ZodError)
        expect(asked).toEqual([])
        continue
      }
      expect(refusal(error)).toBe('FAMILY_EXTRA_LIMIT')
      expect(asked.some((item) => ['offer', 'quote'].includes((item as string[])[0] ?? ''))).toBe(
        false,
      )
    }
  })

  test('mensalidade pendente, recusada ou com o período pago vencido: recusa com o motivo', async () => {
    for (const billing of [
      { ...PAID_MONTHLY, chargeState: 'failed' },
      { ...PAID_MONTHLY, chargeState: 'dispatched' },
      { ...PAID_MONTHLY, awaitingPeriod: true },
      { ...PAID_MONTHLY, paidThrough: null },
      { ...PAID_MONTHLY, paidThrough: '2026-11-30T12:00:00.000Z' },
    ] satisfies ExtraBaseBilling[]) {
      const { asked, extra } = setup({ billing })
      expect(refusal(await failure(quote(extra, quoteBody(1))))).toBe('FAMILY_EXTRA_BASE_OVERDUE')
      expect(asked.some((item) => (item as string[])[0] === 'quote')).toBe(false)
    }
  })

  test('próxima mensalidade em menos de 2 dias: recusa; depois de amanhã em São Paulo: cota', async () => {
    // Agora: 01/12, 9h em São Paulo. Amanhã (02/12) ainda é perto demais, inclusive à noite.
    for (const paidThrough of ['2026-12-02T12:00:00.000Z', '2026-12-03T02:59:00.000Z']) {
      const { extra } = setup({ billing: { ...PAID_MONTHLY, paidThrough } })
      const error = await failure(quote(extra, quoteBody(1)))
      expect(refusal(error)).toBe('FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE')
      expect((error as Error).message).toBe(
        FAMILY_EXTRA_REFUSAL_MESSAGES.FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE,
      )
    }
    const { extra } = setup({
      billing: { ...PAID_MONTHLY, paidThrough: '2026-12-03T03:00:00.000Z' },
    })
    expect((await quote(extra, quoteBody(1))).joinsMonthly).toBe(true)
  })

  test('sem base vigente, base no fim ou mensalidade sem assinatura conferível: base não vigente', async () => {
    // A base acaba hoje (o mesmo dia civil de São Paulo): nenhum dia de contrato pela frente.
    const current = cotermQuote(MONTHLY_BASE)
    const ended = {
      ...current,
      base: {
        ...current.base,
        periodStart: '2026-11-01T13:00:00.000Z',
        periodEnd: '2026-12-01T13:00:00.000Z',
      },
    }
    for (const options of [
      { fixture: null },
      { fixture: ended },
      { billing: { kind: 'ambiguous' } as const },
    ]) {
      const { extra } = setup(options)
      expect(refusal(await failure(quote(extra, quoteBody(1))))).toBe(
        'FAMILY_EXTRA_BASE_NOT_CURRENT',
      )
    }
    // O mês pago pelo crédito do curso (sem assinatura): a extra cota e termina com o mês.
    const { extra } = setup({ billing: { kind: 'none' } })
    expect(await quote(extra, quoteBody(1))).toMatchObject({
      plano: 'mensal',
      joinsMonthly: false,
    })
  })

  test('sem manage_billing: só quem paga a assinatura inclui; nada é cotado', async () => {
    const { asked, extra } = setup({ manager: false })
    const error = await failure(quote(extra, quoteBody(1)))
    expect(refusal(error)).toBe('FAMILY_EXTRA_BILLING_ONLY')
    expect((error as Error).message).not.toContain('—')
    expect(asked).toEqual([['buyerFamily', accountId]])
  })

  test('família ou licença no corpo: recusado pelo contrato antes de qualquer chamada', async () => {
    for (const body of [
      { extras: 1, familyId: randomUUID() },
      { extras: 1, licenseId: randomUUID() },
    ]) {
      const { asked, extra } = setup()
      expect(await failure(quote(extra, body))).toBeInstanceOf(z.ZodError)
      expect(asked).toEqual([])
    }
  })

  test('venda fechada e corpo diferente do autorizado', async () => {
    const closed = setup({ enabled: false })
    const error = await failure(quote(closed.extra, quoteBody(1)))
    expect((error as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    expect(closed.asked).toEqual([])
    const { asked, extra } = setup()
    const authority = await syntheticFamilyAccountAuthority('extra-quote', accountId, quoteBody(1))
    await failure(extra.quoteForAccount(accountId, quoteBody(2), authority))
    expect(asked).toEqual([])
  })

  test('Catalog devolvendo outra coisa que a extra coterminal desta base: dependência', async () => {
    for (const change of [
      () => familyQuote([MONTHLY_PLAN]),
      (quote: FamilyPricingQuote) => ({
        ...quote,
        components: quote.components.map((component) =>
          component.coTerm
            ? { ...component, coTerm: { ...component.coTerm, licenseId: randomUUID() } }
            : component,
        ),
      }),
    ]) {
      const { extra } = setup({ quote: change })
      expect(await failure(quote(extra, quoteBody(1)))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
    }
  })
})

describe('criança extra depois de assinar: o pedido', () => {
  function body(payment: 'pix' | 'card' = 'card') {
    const { email: _email, ...payer } = PAYER
    return {
      idempotencyKey: randomUUID(),
      quoteId: randomUUID(),
      checkoutContextId: randomUUID(),
      acceptances: [
        { componentId: randomUUID(), termsVersion: 'perfil-extra-v1', termsSha256: 'a'.repeat(64) },
      ],
      payer,
      payment: payment === 'card' ? { kind: 'card' as const, ...CARD } : { kind: 'pix' as const },
    }
  }
  async function order(
    extra: ReturnType<typeof setup>['extra'],
    raw: unknown,
    email = PAYER.email,
  ) {
    const authority = await syntheticFamilyAccountAuthority('extra-order', accountId, raw)
    return extra.orderForAccount(accountId, raw, email, authority)
  }

  test('cobrança única com o e-mail da conta, sem cartão recorrente nem crédito do curso', async () => {
    const { asked, extra } = setup()
    const raw = body()
    const view = await order(extra, raw)
    FamilyAccountSubscribeOrderViewSchema.parse(view)
    const created = asked.find((item) => (item as unknown[])[0] === 'create') as [
      string,
      CreateFamilyOrderInput,
    ]
    expect(created[1]).toEqual({
      accountId,
      idempotencyKey: raw.idempotencyKey,
      quoteId: raw.quoteId,
      checkoutContextId: raw.checkoutContextId,
      acceptances: raw.acceptances.map((item) => ({ ...item, acceptedAt: NOW.toISOString() })),
      workshopRefs: [],
      courseCredit: null,
      payer: { ...raw.payer, email: PAYER.email },
      oneTimeMethod: { kind: 'card', ...CARD },
      recurringCard: null,
    })
    // A régua da base rodou antes de reservar a cotação (pedido novo).
    expect(asked.map((item) => (item as string[])[0])).toEqual([
      'acceptedAt',
      'buyerFamily',
      'coverage',
      'billing',
      'create',
    ])
  })

  test('família no corpo: recusado pelo contrato, a família é a do Auth', async () => {
    const { asked, extra } = setup()
    const raw = { ...body(), familyId: randomUUID() }
    expect(await failure(order(extra, raw))).toBeInstanceOf(z.ZodError)
    expect(asked).toEqual([])
  })

  test('cotação vencida no Catalog: recusa com o motivo, e a quarta extra no pedido também', async () => {
    const expired = setup({
      create: () => {
        throw new FamilyQuoteExpiredError()
      },
    })
    expect(refusal(await failure(order(expired.extra, body())))).toBe('FAMILY_EXTRA_QUOTE_EXPIRED')
    const full = setup({ fixture: cotermQuote(MONTHLY_BASE, { extraProfiles: 3 }) })
    expect(refusal(await failure(order(full.extra, body())))).toBe('FAMILY_EXTRA_LIMIT')
    expect(full.asked.some((item) => (item as string[])[0] === 'create')).toBe(false)
  })

  test('mensalidade pendente recusa o pedido novo; a repetição de um pedido gravado não confere de novo', async () => {
    const overdue = setup({ billing: { ...PAID_MONTHLY, chargeState: 'failed' } })
    expect(refusal(await failure(order(overdue.extra, body())))).toBe('FAMILY_EXTRA_BASE_OVERDUE')
    // Depois de pago e entregue a extra já conta no teto: a mesma chave devolve o mesmo pedido.
    const stored = '2026-12-01T11:59:00.000Z'
    const replay = setup({ fixture: cotermQuote(MONTHLY_BASE, { extraProfiles: 3 }), stored })
    expect((await order(replay.extra, body())).orderId).toBe(orderId)
    expect(replay.asked.map((item) => (item as string[])[0])).toEqual(['acceptedAt', 'create'])
    const created = replay.asked.at(-1) as [string, CreateFamilyOrderInput]
    expect(created[1].acceptances[0]?.acceptedAt).toBe(stored)
  })

  test('sem e-mail da conta ou venda fechada: nada é pedido', async () => {
    const closed = setup({ enabled: false })
    expect(((await failure(order(closed.extra, body()))) as Error).message).toBe(
      FAMILY_PACKAGE_UNAVAILABLE,
    )
    const { asked, extra } = setup()
    const raw = body('pix')
    const authority = await syntheticFamilyAccountAuthority('extra-order', accountId, raw)
    expect(await failure(extra.orderForAccount(accountId, raw, null, authority))).toBeInstanceOf(
      FamilyOrderConflictError,
    )
    expect(closed.asked).toEqual([])
    expect(asked).toEqual([])
  })
})

describe('criança extra depois de assinar: a recusa vira HTTP', () => {
  test('409 com o código do motivo e a frase, sem travessão', async () => {
    for (const reason of FAMILY_EXTRA_REFUSAL_CODES) {
      const message = FAMILY_EXTRA_REFUSAL_MESSAGES[reason]
      expect(message).not.toContain('—')
      expect(message.toLowerCase()).not.toMatch(/\bpais\b|\bia\b/)
      const response = familyOrderErrorResponse(new FamilyExtraRefusedError(reason, message))
      expect(response?.status).toBe(409)
      expect(await response?.json()).toEqual({ error: { code: reason, message } })
    }
    // A cotação vencida fora da criança extra continua o conflito de sempre.
    const response = familyOrderErrorResponse(new FamilyQuoteExpiredError())
    expect(((await response?.json()) as { error: { code: string } }).error.code).toBe(
      'FAMILY_ORDER_CONFLICT',
    )
  })
})

test('reserva no Catalog: a cotação vencida tem nome próprio; outro conflito continua genérico', async () => {
  const claim = async (body: unknown) =>
    gatewayCatalogQuotes(
      createGatewayClient({
        baseUrl: 'http://gateway.test',
        consumerId: 'funnel',
        hmacSecret: 'test-claim-secret',
        fetchImpl: Object.assign(async () => Response.json(body, { status: 409 }), {
          preconnect() {},
        }),
      }),
    )
      .claim(randomUUID(), {
        checkoutContextId: randomUUID(),
        orderId: randomUUID(),
        coverage: coverageOf(null),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
  expect(
    await claim({ error: { code: 'FAMILY_QUOTE_EXPIRED', message: 'Cotação vencida.' } }),
  ).toBeInstanceOf(FamilyQuoteExpiredError)
  const other = await claim({ error: { code: 'FAMILY_QUOTE_CLAIMED', message: 'Outra.' } })
  expect(other).toBeInstanceOf(FamilyOrderConflictError)
  expect(other).not.toBeInstanceOf(FamilyQuoteExpiredError)
})
