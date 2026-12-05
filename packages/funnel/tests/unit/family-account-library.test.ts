import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FamilyAccountLibraryOffersViewSchema,
  FamilyAccountLibraryQuoteViewSchema,
  type FamilyLibraryOfferList,
} from '@sistemazero/core/commerce/family-order'
import { type FamilyPricingQuote, familyLibraryOfferCodes } from '@sistemazero/core/family-commerce'
import { FamilyAccountAuthorityUnavailableError } from '../../src/server/family-order/account-authority'
import {
  createAccountLibrary,
  FAMILY_LIBRARY_INCLUDED,
  FAMILY_LIBRARY_NOT_OFFERED,
} from '../../src/server/family-order/account-library'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import { ANNUAL_LIBRARY, familyQuote } from '../fixtures/family-order'

// Proposta Família: "avulsos para não assinantes". A conta vê a vitrine das bibliotecas e cota
// uma delas com a família do Auth e a cobertura do Members; quem assina vê "Incluído na sua
// assinatura" e nada à venda.

const accountId = randomUUID()
const familyId = randomUUID()
const libraryId = randomUUID()
const libraryOffer = randomUUID()
const NOW = new Date('2026-12-05T12:00:00.000Z')
const coverage = (includesDigitalCatalog: boolean | null) => ({
  asOf: NOW.toISOString(),
  activeFamilyPlan: includesDigitalCatalog === null ? null : ({ includesDigitalCatalog } as never),
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
})
const vitrine: FamilyLibraryOfferList = {
  items: [
    {
      libraryId,
      slug: 'school',
      title: 'Atividades escolares',
      mensal: null,
      anual: { priceCents: 19900 },
    },
  ],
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
    enabled?: boolean
    subscriber?: boolean
    list?: FamilyLibraryOfferList
    quote?: (quote: FamilyPricingQuote) => FamilyPricingQuote
    afterList?: () => void
  } = {},
) {
  const asked: unknown[] = []
  const ids = [randomUUID(), randomUUID()]
  const library = createAccountLibrary({
    enabled: options.enabled ?? true,
    newId: () => ids.shift() ?? randomUUID(),
    family: {
      async buyerFamily(id) {
        asked.push(['buyerFamily', id])
        return { familyId, remainingMs: () => 2000, assertCurrent() {} }
      },
      async coverage(input) {
        asked.push(['coverage', input.libraries])
        return coverage(options.subscriber === undefined ? null : options.subscriber)
      },
    },
    catalog: {
      async libraryOffers() {
        asked.push(['libraryOffers'])
        options.afterList?.()
        return options.list ?? vitrine
      },
      async offerId(code) {
        asked.push(['offer', code])
        return libraryOffer
      },
      async quote(input) {
        asked.push(['quote', input.items])
        const base = familyQuote([ANNUAL_LIBRARY])
        const quote: FamilyPricingQuote = {
          ...base,
          checkoutContextId: input.checkoutContextId,
          snapshot: { ...base.snapshot, id: input.quoteId },
          components: base.components.map((component) => ({ ...component, offerId: libraryOffer })),
        }
        return options.quote ? options.quote(quote) : quote
      },
    },
  })
  return { asked, library }
}

const authority = (action: 'library-offers' | 'library-quote', body: unknown, clock = () => NOW) =>
  syntheticFamilyAccountAuthority(action, accountId, body, clock)

describe('biblioteca avulsa pela conta: a vitrine', () => {
  test('quem não assina vê as bibliotecas à venda do Catalog', async () => {
    const { asked, library } = setup()
    const view = await library.offersForAccount(
      accountId,
      {},
      await authority('library-offers', {}),
    )
    expect(FamilyAccountLibraryOffersViewSchema.parse(view)).toEqual({
      includedInSubscription: false,
      items: vitrine.items,
    })
    expect(asked).toEqual([['buyerFamily', accountId], ['coverage', []], ['libraryOffers']])
  })

  test('assinante com o catálogo digital vê "Incluído" e o Catalog nem é chamado', async () => {
    const { asked, library } = setup({ subscriber: true })
    const view = await library.offersForAccount(
      accountId,
      {},
      await authority('library-offers', {}),
    )
    expect(view).toEqual({ includedInSubscription: true, items: [] })
    expect(asked.some((item) => Array.isArray(item) && item[0] === 'libraryOffers')).toBe(false)
  })

  test('plano sem o catálogo digital (parceria antiga) continua vendo a vitrine', async () => {
    const { library } = setup({ subscriber: false })
    const view = await library.offersForAccount(
      accountId,
      {},
      await authority('library-offers', {}),
    )
    expect(view.includedInSubscription).toBe(false)
    expect(view.items).toHaveLength(1)
  })

  test('fechada pelo FAMILY_COMMERCE_ENABLED antes de qualquer chamada', async () => {
    const { asked, library } = setup({ enabled: false })
    const error = await failure(
      library.offersForAccount(accountId, {}, await authority('library-offers', {})),
    )
    expect(error).toBeInstanceOf(FamilyOrderConflictError)
    expect((error as Error).message).toBe(FAMILY_PACKAGE_UNAVAILABLE)
    expect(asked).toEqual([])
  })

  test('sessão que vence enquanto o Catalog responde não entrega a vitrine', async () => {
    let at = NOW
    const current = await authority('library-offers', {}, () => at)
    const { library } = setup({
      afterList: () => {
        at = new Date(NOW.getTime() + 2001)
      },
    })
    expect(await failure(library.offersForAccount(accountId, {}, current))).toBeInstanceOf(
      FamilyAccountAuthorityUnavailableError,
    )
  })

  test('a capacidade é da ação e do corpo exatos', async () => {
    const { asked, library } = setup()
    const current = await authority('library-offers', {})
    expect(await failure(library.offersForAccount(randomUUID(), {}, current))).toBeInstanceOf(Error)
    const quote = await authority('library-quote', {})
    expect(await failure(library.offersForAccount(accountId, {}, quote))).toBeInstanceOf(Error)
    expect(asked).toEqual([])
  })
})

describe('biblioteca avulsa pela conta: a cotação', () => {
  const body = { libraryId, slug: 'school', plano: 'anual' } as const

  test('cota a condição da vitrine com a oferta do código da biblioteca, nunca do corpo', async () => {
    const { asked, library } = setup()
    const view = await library.quoteForAccount(
      accountId,
      body,
      await authority('library-quote', body),
    )
    expect(FamilyAccountLibraryQuoteViewSchema.safeParse(view).success).toBe(true)
    expect(view).toMatchObject({
      libraryId,
      plano: 'anual',
      totalCents: 19900,
      paymentMethods: ['pix', 'card'],
      component: {
        description: ANNUAL_LIBRARY.description,
        grossCents: 19900,
        netCents: 19900,
        recurring: false,
        guaranteeDays: 7,
      },
    })
    expect(asked).toContainEqual(['offer', familyLibraryOfferCodes(libraryId).anual])
    expect(asked).toContainEqual(['coverage', ['school']])
    expect(asked).toContainEqual(['quote', [{ offerId: libraryOffer, quantity: 1 }]])
  })

  test('biblioteca fora da vitrine, slug trocado ou condição sem preço: não está à venda', async () => {
    for (const [request, list] of [
      [{ ...body, libraryId: randomUUID() }, vitrine],
      [{ ...body, slug: 'outra' }, vitrine],
      [{ ...body, plano: 'mensal' }, vitrine],
      [body, { items: [] }],
    ] as const) {
      const { asked, library } = setup({ list: { items: [...list.items] } })
      const error = await failure(
        library.quoteForAccount(accountId, request, await authority('library-quote', request)),
      )
      expect(error).toBeInstanceOf(FamilyOrderValidationError)
      expect((error as Error).message).toBe(FAMILY_LIBRARY_NOT_OFFERED)
      expect(asked.some((item) => Array.isArray(item) && item[0] === 'quote')).toBe(false)
    }
  })

  test('assinante com o catálogo digital: "Incluído na sua assinatura", sem cotar', async () => {
    const { asked, library } = setup({ subscriber: true })
    const error = await failure(
      library.quoteForAccount(accountId, body, await authority('library-quote', body)),
    )
    expect(error).toBeInstanceOf(FamilyOrderValidationError)
    expect((error as Error).message).toBe(FAMILY_LIBRARY_INCLUDED)
    expect(asked.some((item) => Array.isArray(item) && item[0] === 'quote')).toBe(false)
  })

  test('corpo inválido recusa antes de qualquer chamada; fechada também', async () => {
    const bad = { libraryId: 'x', slug: 'school', plano: 'anual' }
    const first = setup()
    expect(
      await failure(
        first.library.quoteForAccount(accountId, bad, await authority('library-quote', bad)),
      ),
    ).toBeInstanceOf(Error)
    expect(first.asked).toEqual([])
    const closed = setup({ enabled: false })
    const error = await failure(
      closed.library.quoteForAccount(accountId, body, await authority('library-quote', body)),
    )
    expect(error).toBeInstanceOf(FamilyOrderConflictError)
    expect(closed.asked).toEqual([])
  })

  test('cotação que não é a desta biblioteca vira indisponibilidade do Catalog', async () => {
    const changes: ((quote: FamilyPricingQuote) => FamilyPricingQuote)[] = [
      (quote) => ({
        ...quote,
        components: quote.components.map((c) => ({ ...c, offerId: randomUUID() })),
      }),
      (quote) => ({
        ...quote,
        components: quote.components.map((c) => ({
          ...c,
          benefits: { ...c.benefits, library: 'outra' },
        })),
      }),
      (quote) => ({
        ...quote,
        components: quote.components.map((c) => ({
          ...c,
          libraryBinding: { libraryId: randomUUID(), slug: 'school' },
        })),
      }),
      (quote) => ({ ...quote, components: [...quote.components, ...quote.components] }),
      (quote) => ({ ...quote, snapshot: { ...quote.snapshot, lines: [] } }),
    ]
    for (const quote of changes) {
      const { library } = setup({ quote })
      expect(
        await failure(
          library.quoteForAccount(accountId, body, await authority('library-quote', body)),
        ),
      ).toBeInstanceOf(OrderDependencyUnavailableError)
    }
  })

  test('o vínculo certo da biblioteca no componente passa', async () => {
    const { library } = setup({
      quote: (quote) => ({
        ...quote,
        components: quote.components.map((c) => ({
          ...c,
          libraryBinding: { libraryId, slug: 'school' },
        })),
      }),
    })
    const view = await library.quoteForAccount(
      accountId,
      body,
      await authority('library-quote', body),
    )
    expect(view.libraryId).toBe(libraryId)
  })
})
