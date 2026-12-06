import { describe, expect, test } from 'bun:test'
import {
  FamilyLibraryOfferListSchema,
  type FamilyLibraryOfferLookupRequest,
  type FamilyLibraryOfferPageQuery,
} from '@sistemazero/core/commerce/family-order'
import { familyLibraryOfferCodes } from '@sistemazero/core/family-commerce'
import { FamilyPricingService } from '../src/application/family-pricing/family-pricing.service'
import type { FamilyPricingRepository } from '../src/domain/ports/family-pricing-repository.port'
import {
  type FamilyLibraryOfferRow,
  familyLibraryOfferList,
} from '../src/domain/pricing/family-library-offers'
import { familyPricingRoutes } from '../src/interfaces/http/routes/family-pricing.routes'
import { autonomyLibrary, schoolLibrary } from './support/family-library-fixture'

const row = (
  library: typeof schoolLibrary,
  plan: 'mensal' | 'anual',
  priceCents: number,
): FamilyLibraryOfferRow => ({
  offerCode: familyLibraryOfferCodes(library.libraryId)[plan],
  priceCents,
  productMetadata: { commerceModel: 'family_v2', familyLibrary: library },
})

describe('vitrine das bibliotecas avulsas', () => {
  test('junta as duas condições por biblioteca e ordena pela identidade estável', () => {
    const list = familyLibraryOfferList([
      row(schoolLibrary, 'anual', 19900),
      row(autonomyLibrary, 'mensal', 1990),
      row(schoolLibrary, 'mensal', 1990),
    ])
    expect(list).toEqual({
      hasMore: false,
      nextCursor: null,
      items: [
        {
          libraryId: schoolLibrary.libraryId,
          slug: 'school',
          title: 'Atividades escolares',
          mensal: { priceCents: 1990 },
          anual: { priceCents: 19900 },
        },
        {
          libraryId: autonomyLibrary.libraryId,
          slug: 'autonomy_coexistence',
          title: 'Autonomia e convivência',
          mensal: { priceCents: 1990 },
          anual: null,
        },
      ],
    })
    expect(FamilyLibraryOfferListSchema.safeParse(list).success).toBe(true)
  })

  test('nunca adivinha a biblioteca: código de outra, impressão errada ou slug divergente ficam fora', () => {
    const otherCode = {
      ...row(schoolLibrary, 'mensal', 1990),
      offerCode: familyLibraryOfferCodes(autonomyLibrary.libraryId).mensal,
    }
    const oldVersion = {
      ...row(schoolLibrary, 'mensal', 1990),
      offerCode: 'biblioteca-school-mensal-v1',
    }
    const forged = {
      ...row(schoolLibrary, 'anual', 19900),
      productMetadata: { familyLibrary: { ...schoolLibrary, title: 'Outro título' } },
    }
    const noLibrary = { ...row(schoolLibrary, 'anual', 19900), productMetadata: null }
    const zero = row(autonomyLibrary, 'anual', 0)
    expect(familyLibraryOfferList([otherCode, oldVersion, forged, noLibrary, zero])).toEqual({
      items: [],
      hasMore: false,
      nextCursor: null,
    })
    const twoSlugs = familyLibraryOfferList([
      row(schoolLibrary, 'mensal', 1990),
      {
        ...row(schoolLibrary, 'anual', 19900),
        productMetadata: { familyLibrary: { ...schoolLibrary, slug: 'outra' } },
      },
    ])
    // A segunda linha tem impressão que não bate (o slug entra no texto canônico): fica fora.
    expect(twoSlugs.items.map((item) => [item.mensal, item.anual])).toEqual([
      [{ priceCents: 1990 }, null],
    ])
  })
})

describe('rota interna da vitrine', () => {
  const token = 'catalogo-token-interno-de-teste'
  const rows: FamilyLibraryOfferRow[] = [row(schoolLibrary, 'mensal', 1990)]
  const asked: {
    now?: Date
    query?: FamilyLibraryOfferPageQuery
    lookup?: FamilyLibraryOfferLookupRequest
  } = {}
  const unused = async (): Promise<never> => {
    throw new Error('Operation outside the read-only HTTP fixture')
  }
  const repository: FamilyPricingRepository = {
    searchLibraries: unused,
    librarySource: unused,
    prepareCatalog: unused,
    createDraft: unused,
    state: unused,
    registerApproval: unused,
    revokeApproval: unused,
    publish: unused,
    withdraw: unused,
    quote: unused,
    scope: unused,
    claim: unused,
    libraryOffers: async (query, now) => {
      asked.now = now
      asked.query = query
      return familyLibraryOfferList(rows)
    },
    libraryOffer: async (request) => {
      asked.lookup = request
      return {
        request,
        item:
          familyLibraryOfferList(rows).items.find(
            (item) => item.libraryId === request.libraryId && item.slug === request.slug,
          ) ?? null,
      }
    },
  }
  const now = new Date('2026-12-05T12:00:00.000Z')
  const app = familyPricingRoutes({
    service: new FamilyPricingService(repository, () => now, true),
    internalToken: token,
    invalidateOffer: () => {},
  })
  const get = (headers: Record<string, string>) =>
    app.handle(
      new Request('http://localhost/catalog/internal/family-prices/libraries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: '{}',
      }),
    )

  test('só o checkout interno lê; resposta privada e sem cache', async () => {
    const response = await get({ 'x-internal-token': token })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(((await response.json()) as { items: unknown[] }).items).toHaveLength(1)
    expect(asked.now?.toISOString()).toBe(now.toISOString())
  })

  test('sem o token, com identidade de usuário ou de suporte, recusa antes de ler', async () => {
    delete asked.now
    const refused = await Promise.all([
      get({}),
      get({ 'x-internal-token': 'outro-token-qualquer-de-teste' }),
      get({ 'x-internal-token': token, 'x-auth-user-id': schoolLibrary.libraryId }),
      get({ 'x-internal-token': token, 'x-auth-impersonator-id': schoolLibrary.libraryId }),
    ])
    expect(refused.map((response) => response.status >= 400)).toEqual([true, true, true, true])
    expect(asked.now === undefined).toBe(true)
  })

  test('strict signed query and exact identity lookup preserve private no-store even on validation errors', async () => {
    const invoke = (suffix: string, body: unknown) =>
      app.handle(
        new Request(`http://localhost/catalog/internal/family-prices/libraries${suffix}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': token },
          body: JSON.stringify(body),
        }),
      )
    const query = { limit: 2, q: '  ESCOLARES ', after: '{"opaque":"cursor"}' }
    const list = await invoke('', query)
    expect(list.status).toBe(200)
    expect(asked.query).toEqual({ ...query, q: 'escolares' })
    const request = { libraryId: schoolLibrary.libraryId, slug: schoolLibrary.slug }
    const exact = await invoke('/lookup', request)
    expect(exact.headers.get('cache-control')).toBe('private, no-store')
    expect(await exact.json()).toMatchObject({
      request,
      item: { libraryId: schoolLibrary.libraryId },
    })
    expect(asked.lookup).toEqual(request)
    delete asked.lookup
    for (const [suffix, body] of [
      ['', { limit: 51 }],
      ['', { familyId: schoolLibrary.libraryId }],
      ['/lookup', { ...request, priceCents: 1 }],
      ['/lookup', { libraryId: schoolLibrary.libraryId }],
    ] as const) {
      const response = await invoke(suffix, body)
      expect(response.status).toBe(422)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    expect(asked.lookup).toBeUndefined()
    expect(
      (await app.handle(new Request('http://localhost/catalog/internal/family-prices/libraries')))
        .status,
    ).toBe(404)
  })
})
