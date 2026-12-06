import { expect, test } from 'bun:test'
import { familyLibraryOfferScopeText } from '@sistemazero/core/commerce/family-order'
import { canonicalHmacMessage, sha256Hex, verifyHmacSignature } from '@sistemazero/core/security'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayFamilyPackageCatalog } from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'

test('library pages and exact lookup sign the entire strict POST body, including filter and cursor', async () => {
  const secret = 'library-pages-hmac-synthetic-secret'
  const libraryId = '00000000-0000-4000-8000-000000000103'
  const cursor = {
    purpose: 'family_library_offers_v1',
    libraryId,
    scopeHash: sha256Hex(familyLibraryOfferScopeText({ q: 'biblioteca' })),
  }
  const query = { limit: 20, q: 'biblioteca', after: JSON.stringify(cursor) }
  const lookup = { libraryId, slug: 'library_103' }
  const requests: Request[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => {
      requests.push(new Request(input, init))
      return Response.json({})
    },
    { preconnect() {} },
  )
  const gateway = createGatewayClient({
    baseUrl: 'https://gateway.example.invalid',
    consumerId: 'funnel',
    hmacSecret: secret,
    fetchImpl,
  })
  await gateway.familyLibraryOffers(query)
  await gateway.familyLibraryOffer(lookup)
  expect(requests).toHaveLength(2)
  for (const [index, body] of [query, lookup].entries()) {
    const request = requests[index]
    if (!request) throw new Error('Missing request')
    const path =
      index === 0
        ? '/catalog/internal/family-prices/libraries'
        : '/catalog/internal/family-prices/libraries/lookup'
    expect(request.method).toBe('POST')
    expect(request.url).toBe(`https://gateway.example.invalid${path}`)
    expect(request.headers.get('x-consumer-id')).toBe('funnel')
    expect(request.cache).toBe('no-store')
    const raw = await request.text()
    expect(JSON.parse(raw)).toEqual(body)
    const signature = request.headers.get('x-signature') ?? ''
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({ method: 'POST', path, body: raw }),
        signatureHeader: signature,
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({
          method: 'POST',
          path,
          body: JSON.stringify({ ...body, limit: 49 }),
        }),
        signatureHeader: signature,
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(false)
  }
})

test('exact lookup validates the response echo and distinguishes absence from source failure; pages keep their bound', async () => {
  const request = { libraryId: '00000000-0000-4000-8000-000000000103', slug: 'library_103' }
  const item = {
    ...request,
    title: 'Biblioteca103',
    mensal: { priceCents: 1990 },
    anual: { priceCents: 19900 },
  }
  const make = (body: unknown, status = 200) =>
    gatewayFamilyPackageCatalog(
      createGatewayClient({
        baseUrl: 'https://gateway.example.invalid',
        consumerId: 'funnel',
        hmacSecret: 'fixture-secret',
        fetchImpl: Object.assign(async () => Response.json(body, { status }), { preconnect() {} }),
      }),
    )
  expect(await make({ request, item }).libraryOffer(request)).toEqual({ request, item })
  expect(await make({ request, item: null }).libraryOffer(request)).toEqual({ request, item: null })
  const error = async (work: Promise<unknown>) =>
    work.then(
      () => null,
      (failure: unknown) => failure,
    )
  for (const [body, status] of [
    [{ request: { ...request, slug: 'other_slug' }, item: null }, 200],
    [{ request, item: { ...item, slug: 'other_slug' } }, 200],
    [{}, 503],
    [null, 200],
  ] as const)
    expect(await error(make(body, status).libraryOffer(request))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
  expect(
    await error(
      make({
        items: [item, { ...item, libraryId: '00000000-0000-4000-8000-000000000102' }],
        hasMore: false,
        nextCursor: null,
      }).libraryOffers({ limit: 1 }),
    ),
  ).toBeInstanceOf(OrderDependencyUnavailableError)
  expect(
    await error(
      make({
        items: [],
        hasMore: true,
        nextCursor: {
          purpose: 'family_library_offers_v1',
          libraryId: request.libraryId,
          scopeHash: 'a'.repeat(64),
        },
      }).libraryOffers({ limit: 1, q: 'robot' }),
    ),
  ).toBeInstanceOf(OrderDependencyUnavailableError)
})
