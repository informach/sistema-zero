import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { FamilyAccountSubscribeQuoteViewSchema } from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_PACKAGE_OFFER_CODES,
  type FamilyPricingQuote,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createAccountSubscribe } from '../../src/server/family-order/account-subscribe'
import { gatewayFamilyPackageCatalog } from '../../src/server/family-order/gateway-adapters'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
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
    offerOf?: (code: string, index: number) => string
  } = {},
) {
  const asked: unknown[] = []
  const deps: Deps = {
    enabled: options.enabled ?? true,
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
    },
    catalog: {
      async offerId(code) {
        asked.push(['offer', code])
        return code.startsWith('perfil-extra') ? extraOffer : baseOffer
      },
      async quote(input) {
        asked.push(['quote', input.items, input.coverage])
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
  for (const extras of [2, 3]) {
    test(`FAM51: assinatura apresenta ${extras} extras unitários mantendo uma seleção por oferta`, async () => {
      const { asked, subscribe } = setup({
        quote: familyQuote([ANNUAL_PLAN, ...Array.from({ length: extras }, () => ANNUAL_EXTRA)]),
      })
      const view = await subscribe.quoteForAccount(accountId, { plano: 'anual', extras })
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
    const view = await subscribe.quoteForAccount(accountId, { plano: 'anual', extras: 1 })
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
    const view = await subscribe.quoteForAccount(accountId, { plano: 'mensal', extras: 0 })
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
      closed.subscribe.quoteForAccount(accountId, { plano: 'anual', extras: 0 }),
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
      expect(await failure(invalid.subscribe.quoteForAccount(accountId, body))).toBeInstanceOf(
        z.ZodError,
      )
      expect(invalid.asked).toEqual([])
    }
    const stale = setup({ stale: true })
    expect(
      await failure(stale.subscribe.quoteForAccount(accountId, { plano: 'anual', extras: 0 })),
    ).toBeInstanceOf(FamilyOrderConflictError)
    expect(stale.asked).toEqual([['buyerFamily', accountId]])
  })

  test('cotação com componente que não foi pedido é indisponibilidade, nunca vista', async () => {
    const { subscribe } = setup({ offerOf: () => randomUUID() })
    const error = await failure(subscribe.quoteForAccount(accountId, { plano: 'anual', extras: 1 }))
    expect(error).toBeInstanceOf(OrderDependencyUnavailableError)
    expect((error as OrderDependencyUnavailableError).dependency).toBe('catalog')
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
})
