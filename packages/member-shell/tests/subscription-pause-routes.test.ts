import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')

const id = '514f6c84-bf26-4a96-b0c9-e8bf49a32327'
const buyer = { id: 'qa-owner', email: 'qa@example.invalid', role: 'customer', status: 'active' }
function setup(user: unknown = buyer, reply = { status: 200, body: { ok: true } as unknown }) {
  const calls: unknown[] = []
  const routes = createShellRoutes({
    session: { getSession: async () => user },
    payments: {
      pauseMySubscription: async (...args: unknown[]) => {
        calls.push(args)
        return reply
      },
    },
  } as never)
  return { routes, calls }
}
const context = (subscriptionId = id) => ({ params: Promise.resolve({ id: subscriptionId }) })
const request = (body: unknown) =>
  new Request('https://familia.example.invalid/api', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

// Proposta Família, "Pausa mensal": lembrete em 30 ou 60 dias, sem reativação automática.
test('a pausa repassa só a assinatura e os dias do lembrete', async () => {
  const { routes, calls } = setup()
  for (const reminderDays of [30, 60]) {
    const response = await routes.paymentsMySubscriptionPause.POST(
      request({ reminderDays }),
      context(),
    )
    expect(response.status).toBe(200)
  }
  expect(calls).toEqual([
    [id, 30],
    [id, 60],
  ])
})

test('a pausa recusa outros dias, campos a mais, corpo torto e id malformado antes do gateway', async () => {
  const { routes, calls } = setup()
  for (const body of [
    { reminderDays: 45 },
    { reminderDays: '30' },
    { reminderDays: 30, autoResume: true },
    {},
    'não é json',
    'x'.repeat(2048),
  ]) {
    expect((await routes.paymentsMySubscriptionPause.POST(request(body), context())).status).toBe(
      400,
    )
  }
  expect(
    (await routes.paymentsMySubscriptionPause.POST(request({ reminderDays: 30 }), context('x')))
      .status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
})

test('suporte em qualquer modo, criança e sessão ausente não pausam', async () => {
  for (const user of [
    null,
    { ...buyer, act: { sub: 'qa-admin', mode: 'readonly' } },
    { ...buyer, act: { sub: 'qa-admin', mode: 'write' } },
    { ...buyer, kids: { kind: 'student' } },
  ]) {
    const { routes, calls } = setup(user)
    const response = await routes.paymentsMySubscriptionPause.POST(
      request({ reminderDays: 30 }),
      context(),
    )
    expect(response.status).toBe(user ? 403 : 401)
    expect(calls).toHaveLength(0)
  }
})

test('a recusa do payments passa com o status e o código', async () => {
  const refusal = {
    status: 409,
    body: { error: { code: 'SUBSCRIPTION_PAUSE_UNAVAILABLE', message: 'Indisponível.' } },
  }
  const { routes } = setup(buyer, refusal)
  const response = await routes.paymentsMySubscriptionPause.POST(
    request({ reminderDays: 60 }),
    context(),
  )
  expect(response.status).toBe(409)
  expect(await response.json()).toEqual(refusal.body)
})
