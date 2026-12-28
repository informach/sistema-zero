import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
let environment = 'production'
const original = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown }[] = []
mock.module('../src/server/gateway', () => ({
  ...original,
  gatewayFetch: async (path: string, options: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: options.method ?? 'GET', body: options.body })
    if (path === '/payments/my/card-config')
      return { status: 200, body: { environment, available: true } }
    return { status: 200, body: { ok: true } }
  },
}))
const service = await import('../src/server/family-catalog')
const sourceRoute = await import('../src/app/api/catalog/family-prices/source/library/route')
const searchRoute = await import('../src/app/api/catalog/family-prices/libraries/search/route')
const stateRoute = await import('../src/app/api/catalog/family-prices/state/route')
const ID = '11111111-1111-4111-8111-111111111111'
beforeEach(() => {
  calls.length = 0
})
afterAll(() => mock.module('../src/server/gateway', () => original))

test('fonte selecionada manda somente UUID ao Gateway e mantém no-store também na recusa', async () => {
  const response = await sourceRoute.POST(
    new Request('http://admin.test/api/catalog/family-prices/source/library', {
      method: 'POST',
      body: JSON.stringify({ libraryId: ID }),
    }),
  )
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toEqual([
    {
      path: '/catalog/admin/family-prices/source/library',
      method: 'POST',
      body: { libraryId: ID },
    },
  ])
  const refused = await sourceRoute.POST(
    new Request('http://admin.test/api/catalog/family-prices/source/library', {
      method: 'POST',
      body: JSON.stringify({ libraryId: ID, title: 'Biblioteca inventada', actorUserId: ID }),
    }),
  )
  expect(refused.status).toBe(400)
  expect(refused.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toHaveLength(1)
})
test('pesquisa encaminha página e seleção completas sem converter falha em inventário vazio', async () => {
  const response = await searchRoute.POST(
    new Request('http://admin.test/api/catalog/family-prices/libraries/search', {
      method: 'POST',
      body: JSON.stringify({ query: '  Matemática  ', limit: 20, afterLibraryId: ID }),
    }),
  )
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]).toEqual({
    path: '/catalog/admin/family-prices/libraries/search',
    method: 'POST',
    body: { query: 'Matemática', limit: 20, afterLibraryId: ID },
  })
  expect((await service.searchFamilyCatalogLibraries({ query: 'x', limit: 101 })).status).toBe(400)
  expect((await service.searchFamilyCatalogLibraries({ query: 'x', actorUserId: ID })).status).toBe(
    400,
  )
  expect(calls).toHaveLength(1)
})
test('estado encaminha ambos os cursores e o filtro; contexto da lente não vira filtro remoto', async () => {
  const response = await stateRoute.GET(
    new Request(
      `http://admin.test/api/catalog/family-prices/state?audience=kids&limit=20&afterOfferId=${ID}&afterApprovalId=${ID}&productId=${ID}`,
    ),
  )
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.path).toBe(
    `/catalog/admin/family-prices/state?limit=20&afterOfferId=${ID}&afterApprovalId=${ID}&productId=${ID}`,
  )
})
test('cursores históricos incompletos ou dataSQL inválida não chegam ao Gateway', async () => {
  for (const query of [
    {
      historyOfferId: ID,
      publicationBeforeAt: '0000-01-01T00:00:00.000000Z',
      publicationBeforeKind: 'publish',
      publicationBeforeId: ID,
    },
    { historyOfferId: ID, publicationBeforeAt: '2027-01-01T00:00:00.000000Z' },
    { revisionBefore: 20 },
    { historyOfferId: ID, afterOfferId: ID },
    { afterOfferId: 'não é um UUID' },
    { limit: 101 },
  ])
    expect((await service.readFamilyPricingState(query)).status).toBe(400)
  expect(calls).toHaveLength(0)
})

test('ativação exige staging, quatro revisões distintas e sandbox confirmado pelo Payments', async () => {
  const previous = process.env.RAILWAY_ENVIRONMENT_ID
  const route = await import('../src/app/api/catalog/family-prices/activate-staging/route')
  const ids = Array.from({ length: 4 }, () => crypto.randomUUID())
  const submit = (revisionIds: string[]) =>
    route.POST(
      new Request('http://admin.test/api/catalog/family-prices/activate-staging', {
        method: 'POST',
        body: JSON.stringify({ scope: 'homologation', revisionIds }),
      }),
    )
  try {
    process.env.RAILWAY_ENVIRONMENT_ID = 'other'
    expect((await submit(ids)).status).toBe(404)
    process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'
    expect((await submit([ID, ID, ID, ID])).status).toBe(400)
    expect(calls).toHaveLength(0)
    expect((await submit(ids)).status).toBe(409)
    expect(calls.map((c) => c.path)).toEqual(['/payments/my/card-config'])
    environment = 'sandbox'
    expect((await submit(ids)).status).toBe(200)
    expect(calls.at(-1)).toEqual({
      method: 'POST',
      path: '/catalog/admin/family-prices/activate-staging',
      body: { scope: 'homologation', revisionIds: ids },
    })
  } finally {
    if (previous === undefined) delete process.env.RAILWAY_ENVIRONMENT_ID
    else process.env.RAILWAY_ENVIRONMENT_ID = previous
    environment = 'production'
  }
})

test('aceites comerciais só usam venda no projeto e ambiente de produção', async () => {
  const route = await import('../src/app/api/catalog/family-prices/approvals/route')
  const production = {
    RAILWAY_PROJECT_ID: '415d5a1c-5f75-432c-8445-b395d0977ce3',
    RAILWAY_ENVIRONMENT_NAME: 'production',
    RAILWAY_ENVIRONMENT_ID: '19c212a5-85c0-493c-9630-a7a0569e8412',
  }
  const previous = Object.keys(production).map((key) => [key, process.env[key]] as const)
  const submit = (scope: string) =>
    route.POST(
      new Request('https://admin.test/api/catalog/family-prices/approvals', {
        method: 'POST',
        body: JSON.stringify({ scope }),
      }),
    )
  try {
    Object.assign(process.env, production)
    expect((await submit('homologation')).status).toBe(400)
    expect((await submit('sale')).status).toBe(200)
    process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'
    expect((await submit('sale')).status).toBe(400)
    expect((await submit('homologation')).status).toBe(200)
    expect(calls.map((c) => c.body)).toEqual([{ scope: 'sale' }, { scope: 'homologation' }])
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
