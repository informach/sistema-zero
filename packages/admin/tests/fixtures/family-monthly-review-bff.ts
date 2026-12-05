import { beforeEach, expect, mock, test } from 'bun:test'
import { NextResponse } from 'next/server'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
let allowed = true
let upstream: { status: number; body: unknown } = {
  status: 200,
  body: { items: [], nextCursor: null },
}
const guards: boolean[] = []
const calls: { path: string; options: CallOpts }[] = []
mock.module('../../src/server/local-admin-session', () => ({
  requireLocalAdminSession: async (_message: string, options?: { allowStaff?: boolean }) => {
    guards.push(options?.allowStaff ?? false)
    return allowed
      ? { id: 'qa-admin', role: 'admin' }
      : NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Denied QA' } }, { status: 403 })
  },
}))
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    const { signal: _signal, ...rest } = options
    calls.push({ path, options: rest })
    return upstream
  },
}))
const paymentsList = await import('../../src/app/api/payments/mensalidade-familia/payments/route')
const paymentsDetail = await import(
  '../../src/app/api/payments/mensalidade-familia/payments/[id]/route'
)
const paymentsResolve = await import(
  '../../src/app/api/payments/mensalidade-familia/payments/[id]/resolve/route'
)
const ridersList = await import('../../src/app/api/payments/mensalidade-familia/extras/route')
const ridersAction = await import(
  '../../src/app/api/payments/mensalidade-familia/extras/[action]/route'
)

const ORDER = '11111111-1111-4111-8111-111111111111'
const COMPONENT = '22222222-2222-4222-8222-222222222222'
const SUBSCRIPTION = '33333333-3333-4333-8333-333333333333'
const get = () => new Request('https://admin.example.invalid/api')
const post = (body: string, contentType = 'application/json', extra: HeadersInit = {}) =>
  new Request('https://admin.example.invalid/api', {
    method: 'POST',
    headers: { 'content-type': contentType, ...extra },
    body,
  })
const id = (value: string) => ({ params: Promise.resolve({ id: value }) })
const action = (value: string) => ({ params: Promise.resolve({ action: value }) })

beforeEach(() => {
  allowed = true
  upstream = { status: 200, body: { items: [], nextCursor: null } }
  guards.length = 0
  calls.length = 0
})

test('as leituras são da equipe, fixas e sem cache', async () => {
  for (const response of [
    await paymentsList.GET(get()),
    await paymentsDetail.GET(get(), id(SUBSCRIPTION)),
    await ridersList.GET(get()),
  ]) {
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(guards).toEqual([true, true, true])
  expect(calls).toEqual([
    { path: '/payments/admin/recurring-amount-review?limit=50', options: {} },
    { path: `/payments/admin/recurring-amount-review/${SUBSCRIPTION}`, options: {} },
    {
      path: '/funnel/internal/family-rider-reviews/rider-reviews',
      options: { method: 'POST', body: { limit: 25, after: null } },
    },
  ])
})

test('fechar a revisão do Payments: só administração, corpo estrito do core', async () => {
  const body = {
    consumerId: 'funnel',
    key: 'rider:o:c:join:1',
    resolution: 'new_amount',
    note: '  Conferi a cobrança do meio na Efí.  ',
  }
  const response = await paymentsResolve.POST(post(JSON.stringify(body)), id(SUBSCRIPTION))
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(guards).toEqual([false])
  expect(calls).toEqual([
    {
      path: `/payments/admin/recurring-amount-review/${SUBSCRIPTION}/resolve`,
      options: {
        method: 'POST',
        body: { ...body, note: 'Conferi a cobrança do meio na Efí.' },
        timeoutMs: 40_000,
      },
    },
  ])
})

test('extras: conferir de novo e encerrar levam só a referência, a chave e a nota', async () => {
  upstream = {
    status: 200,
    body: { orderId: ORDER, componentId: COMPONENT, state: 'joining', note: null },
  }
  const ref = { orderId: ORDER, componentId: COMPONENT, key: 'rider:o:c:join:1' }
  expect((await ridersAction.POST(post(JSON.stringify(ref)), action('retry'))).status).toBe(200)
  const end = { ...ref, note: ' A Efí nunca cobrou esta extra. ' }
  expect((await ridersAction.POST(post(JSON.stringify(end)), action('end'))).status).toBe(200)
  expect(guards).toEqual([false, false])
  expect(calls).toEqual([
    {
      path: '/funnel/internal/family-rider-reviews/rider-review-retry',
      options: { method: 'POST', body: ref, timeoutMs: 40_000 },
    },
    {
      path: '/funnel/internal/family-rider-reviews/rider-review-end',
      options: { method: 'POST', body: { ...ref, note: 'A Efí nunca cobrou esta extra.' } },
    },
  ])
})

test('nada inválido chega à borda', async () => {
  const ref = { orderId: ORDER, componentId: COMPONENT, key: 'k' }
  const cases: Response[] = [
    await ridersAction.POST(post(JSON.stringify(ref)), action('delete')),
    await ridersAction.POST(post(JSON.stringify({ ...ref, actorId: 'x' })), action('retry')),
    await ridersAction.POST(post(JSON.stringify({ ...ref, note: 'curta' })), action('end')),
    await ridersAction.POST(post(JSON.stringify(ref), 'text/plain'), action('retry')),
    await ridersAction.POST(
      post(JSON.stringify(ref), 'application/json', { 'content-encoding': 'gzip' }),
      action('retry'),
    ),
    await ridersAction.POST(post('{'), action('retry')),
    await ridersAction.POST(
      post(JSON.stringify({ ...ref, key: 'x'.repeat(3_000) })),
      action('retry'),
    ),
    await paymentsDetail.GET(get(), id('nao-e-uuid')),
    await paymentsResolve.POST(post('{}'), id(SUBSCRIPTION)),
  ]
  expect(cases.map((response) => response.status)).toEqual([
    404, 400, 400, 400, 400, 400, 413, 400, 400,
  ])
  for (const response of cases)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toHaveLength(0)
})

test('sem permissão: recusa antes da borda; erro do serviço sai normalizado', async () => {
  allowed = false
  expect((await paymentsList.GET(get())).status).toBe(403)
  expect((await ridersAction.POST(post('{}'), action('retry'))).status).toBe(403)
  expect(calls).toHaveLength(0)
  allowed = true
  upstream = {
    status: 409,
    body: { error: { code: 'FAMILY_ORDER_CONFLICT', message: 'A conferência mudou.' }, raw: 'x' },
  }
  const response = await ridersList.GET(get())
  expect(response.status).toBe(409)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({
    error: { code: 'FAMILY_ORDER_CONFLICT', message: 'A conferência mudou.' },
  })
})

test('as duas listas encaminham cursores limitados e recusam query ou resposta inválidas', async () => {
  const after = { updatedAt: '2026-12-04T12:00:00.000001Z', orderId: ORDER, componentId: COMPONENT }
  expect(
    (
      await ridersList.GET(
        new Request(
          'https://admin.invalid/api?' +
            new URLSearchParams({ limit: '2', after: JSON.stringify(after) }),
        ),
      )
    ).status,
  ).toBe(200)
  expect(calls.at(-1)?.options.body).toEqual({ limit: 2, after })
  expect(
    (await paymentsList.GET(new Request('https://admin.invalid/api?limit=1&cursor=Y3Vyc29y')))
      .status,
  ).toBe(200)
  expect(calls.at(-1)?.path).toBe('/payments/admin/recurring-amount-review?limit=1&cursor=Y3Vyc29y')
  const count = calls.length
  for (const query of ['limit=101', 'limit=2&limit=3', 'cursor=bad!', 'role=admin'])
    expect((await paymentsList.GET(new Request(`https://admin.invalid/api?${query}`))).status).toBe(
      400,
    )
  expect(calls).toHaveLength(count)
  upstream = { status: 200, body: { items: [] } }
  expect((await paymentsList.GET(get())).status).toBe(503)
  expect((await ridersList.GET(get())).status).toBe(503)
})
