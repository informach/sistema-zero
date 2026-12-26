import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')

// Mesa da família, lote 6: a cobrança da família. Qualquer adulto atual vê e pausa ou cancela a
// renovação; o suporte (qualquer modo) e a criança são recusados aqui, antes do gateway.
const id = '514f6c84-bf26-4a96-b0c9-e8bf49a32327'
const adult = { id: 'qa-adult', email: 'qa@example.invalid', role: 'customer', status: 'active' }
const refusedUsers = [
  { ...adult, act: { sub: 'qa-admin', mode: 'readonly' } },
  { ...adult, act: { sub: 'qa-admin', mode: 'write' } },
  { ...adult, kids: { kind: 'student' } },
]

function setup(user: unknown = adult, reply = { status: 200, body: { ok: true } as unknown }) {
  const calls: Array<[string, unknown[]]> = []
  const record =
    (name: string) =>
    async (...args: unknown[]) => {
      calls.push([name, args])
      return reply
    }
  const routes = createShellRoutes({
    session: { getSession: async () => user },
    payments: {
      listMyPayments: record('listMyPayments'),
      listFamilySubscriptions: record('listFamilySubscriptions'),
      pauseFamilySubscription: record('pauseFamilySubscription'),
      cancelFamilySubscription: record('cancelFamilySubscription'),
      cancelMySubscription: record('cancelMySubscription'),
    },
  } as never)
  return { routes, calls }
}
const context = (subscriptionId = id) => ({ params: Promise.resolve({ id: subscriptionId }) })
const request = (method: string, body?: unknown, path = '/api') =>
  new Request(`https://familia.example.invalid${path}`, {
    method,
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  })

test('o adulto lista, pausa e cancela a assinatura da família sem mandar qual família', async () => {
  const { routes, calls } = setup()
  expect((await routes.paymentsMyFamilySubscriptions.GET()).status).toBe(200)
  expect(
    (
      await routes.paymentsMyFamilySubscriptionPause.POST(
        request('POST', { reminderDays: 60 }),
        context(),
      )
    ).status,
  ).toBe(200)
  expect(
    (await routes.paymentsMyFamilySubscription.DELETE(request('DELETE'), context())).status,
  ).toBe(200)
  expect(
    (
      await routes.paymentsMyFamilySubscription.DELETE(
        request('DELETE', { reason: 'preco' }),
        context(),
      )
    ).status,
  ).toBe(200)
  expect(calls).toEqual([
    ['listFamilySubscriptions', []],
    ['pauseFamilySubscription', [id, 60]],
    ['cancelFamilySubscription', [id, undefined]],
    ['cancelFamilySubscription', [id, 'preco']],
  ])
})

test('suporte em qualquer modo, criança e sessão ausente não alcançam a cobrança da família', async () => {
  for (const user of [null, ...refusedUsers]) {
    const { routes, calls } = setup(user)
    const expected = user ? 403 : 401
    expect((await routes.paymentsMyFamilySubscriptions.GET()).status).toBe(expected)
    expect(
      (
        await routes.paymentsMyFamilySubscriptionPause.POST(
          request('POST', { reminderDays: 30 }),
          context(),
        )
      ).status,
    ).toBe(expected)
    expect(
      (await routes.paymentsMyFamilySubscription.DELETE(request('DELETE'), context())).status,
    ).toBe(expected)
    // O cancelamento antigo da própria assinatura passou à mesma régua da pausa.
    expect(
      (await routes.paymentsMySubscriptionCancel.DELETE(request('DELETE'), context())).status,
    ).toBe(expected)
    // O histórico da família também.
    expect(
      (await routes.paymentsMy.GET(request('GET', undefined, '/api?scope=family'))).status,
    ).toBe(expected)
    expect(calls).toHaveLength(0)
  }
})

test('corpo torto, dias fora da lista, motivo desconhecido e id malformado param antes do gateway', async () => {
  const { routes, calls } = setup()
  for (const body of [{ reminderDays: 45 }, { reminderDays: 30, familyId: id }, {}, 'não é json']) {
    expect(
      (await routes.paymentsMyFamilySubscriptionPause.POST(request('POST', body), context()))
        .status,
    ).toBe(400)
  }
  expect(
    (
      await routes.paymentsMyFamilySubscriptionPause.POST(
        request('POST', { reminderDays: 30 }),
        context('x'),
      )
    ).status,
  ).toBe(400)
  for (const body of [{ reason: 'outro-motivo' }, { reason: 'preco', familyId: id }]) {
    expect(
      (await routes.paymentsMyFamilySubscription.DELETE(request('DELETE', body), context())).status,
    ).toBe(400)
  }
  expect(
    (await routes.paymentsMyFamilySubscription.DELETE(request('DELETE'), context('x'))).status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
})

test('o login antigo volta do payments como 403 PARENT_REAUTH_REQUIRED, com o código e o prazo', async () => {
  const refusal = {
    status: 403,
    body: {
      error: {
        code: 'PARENT_REAUTH_REQUIRED',
        message: 'Confirme que é você para mudar a assinatura da família.',
        maxAgeSeconds: 900,
      },
    },
  }
  const { routes } = setup(adult, refusal)
  for (const response of [
    await routes.paymentsMyFamilySubscriptionPause.POST(
      request('POST', { reminderDays: 30 }),
      context(),
    ),
    await routes.paymentsMyFamilySubscription.DELETE(request('DELETE'), context()),
    await routes.paymentsMySubscriptionCancel.DELETE(request('DELETE'), context()),
  ]) {
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual(refusal.body)
  }
})

test('o histórico aceita só os tipos conhecidos e o escopo da família', async () => {
  const { routes, calls } = setup()
  const get = (query: string) => routes.paymentsMy.GET(request('GET', undefined, `/api?${query}`))
  expect((await get('limit=5')).status).toBe(200)
  expect((await get('limit=20&kind=library')).status).toBe(200)
  expect((await get('scope=family&kind=subscription&limit=20&offset=20')).status).toBe(200)
  for (const query of ['kind=gift', 'kind=', 'scope=mine', 'scope=']) {
    expect((await get(query)).status).toBe(400)
  }
  expect(calls).toEqual([
    ['listMyPayments', [{ limit: 5, offset: 0 }]],
    ['listMyPayments', [{ limit: 20, offset: 0, kind: 'library' }]],
    ['listMyPayments', [{ limit: 20, offset: 20, kind: 'subscription', scope: 'family' }]],
  ])
})

test('o histórico da família vai à rota própria do payments, sem o escopo na query', async () => {
  const { createPaymentsClient } = await import('../src/server/clients')
  const fetched: Array<[string, unknown]> = []
  const client = createPaymentsClient({
    gatewayFetch: async (path: string, init?: unknown) => {
      fetched.push([path, init])
      return { status: 200, body: { items: [], total: 0, limit: 20, offset: 0 } }
    },
  } as never)
  await client.listMyPayments({ limit: 20, offset: 40, kind: 'course', scope: 'family' })
  await client.listMyPayments({ limit: 20, offset: 0 })
  expect(fetched).toEqual([
    ['/payments/my/family-payments', { query: { limit: 20, offset: 40, kind: 'course' } }],
    ['/payments/my', { query: { limit: 20, offset: 0 } }],
  ])
})

test('cancelar sem motivo aceita o stream vazio do proxy nas duas rotas sem ignorar JSON inválido', async () => {
  const { routes, calls } = setup()
  for (const route of [routes.paymentsMyFamilySubscription, routes.paymentsMySubscriptionCancel]) {
    const empty = new Request('https://familia.example.invalid/api', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: new ReadableStream({
        start(controller) {
          controller.close()
        },
      }),
    })
    expect(empty.body).not.toBeNull()
    expect(empty.headers.has('content-length')).toBe(false)
    expect((await route.DELETE(empty, context())).status).toBe(200)
    for (const value of ['{', ' ', 'null', ' '.repeat(1024) + '{}']) {
      expect((await route.DELETE(request('DELETE', value), context())).status).toBe(400)
    }
  }
  expect(calls).toEqual([
    ['cancelFamilySubscription', [id, undefined]],
    ['cancelMySubscription', [id, undefined]],
  ])
})
