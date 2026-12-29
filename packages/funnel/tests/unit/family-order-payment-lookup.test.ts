import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayPayments } from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'

const key = `family-order:${randomUUID()}:one-time`
const payment = {
  id: randomUUID(),
  consumerId: 'funnel',
  currency: 'BRL',
  amountInCents: '8990',
  status: 'PAID',
  paidAt: '2026-12-01T12:05:00.000Z',
  metadata: { familyOrderId: randomUUID(), chargeId: randomUUID() },
}
function reader(
  status: number,
  body: unknown,
  observe?: (url: string, input?: RequestInit) => void,
  expected: 'gateway' | 'funnel' = 'funnel',
) {
  const fetchImpl: typeof fetch = Object.assign(
    async (url: string | URL | Request, init?: RequestInit) => {
      observe?.(String(url), init)
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  return gatewayPayments(
    createGatewayClient({
      baseUrl: 'http://payments.test',
      consumerId: 'funnel',
      hmacSecret: 'segredo-de-teste',
      fetchImpl,
    }),
    expected,
  )
}
const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

test('consulta canônica assina corpo original e conserva paidAt, sem GET/POST de criação', async () => {
  const requests: {
    url: string
    method: string | undefined
    body: BodyInit | null | undefined
    signature: string | null
  }[] = []
  const result = await reader(200, payment, (url, input) =>
    requests.push({
      url,
      method: input?.method,
      body: input?.body,
      signature: new Headers(input?.headers).get('x-signature'),
    }),
  ).lookupPaidOneTime(key)
  expect(result).toEqual({
    paymentId: payment.id,
    orderId: payment.metadata.familyOrderId,
    chargeId: payment.metadata.chargeId,
    amountCents: 8990,
    subscriptionId: null,
    paidAt: new Date(payment.paidAt),
  })
  expect(requests).toHaveLength(1)
  expect(requests[0]).toMatchObject({
    url: 'http://payments.test/payments/lookup',
    method: 'POST',
    body: JSON.stringify({ idempotencyKey: key }),
  })
  expect(requests[0]?.signature).toBeTruthy()
})

test.each([
  404, 200,
])('HTTP%s sem fato pago não vira ausência de execução nem nova cobrança', async (status) => {
  expect(
    await reader(
      status,
      status === 404
        ? { error: { code: 'PAYMENT_NOT_FOUND' } }
        : { ...payment, status: 'PENDING', paidAt: null },
    ).lookupPaidOneTime(key),
  ).toBeNull()
})

test.each([
  { ...payment, paidAt: null },
  { ...payment, paidAt: 'inválida' },
  { ...payment, currency: 'USD' },
  { ...payment, consumerId: 'outro' },
  { ...payment, status: 'UNKNOWN' },
  { ...payment, amountInCents: '8.990' },
  { ...payment, subscriptionId: randomUUID() },
  { ...payment, metadata: {} },
])('fonte inválida recusa sem inventar data ou financiamento: %#', async (body) => {
  expect(await errorOf(reader(200, body).lookupPaidOneTime(key))).toBeInstanceOf(
    OrderDependencyUnavailableError,
  )
})

test.each([
  400, 401, 403, 409, 422, 429, 500, 503,
])('erro HTTP%s de consulta permanece incerto', async (status) => {
  expect(
    await errorOf(
      reader(status, { error: { message: 'Falha temporária.' } }).lookupPaidOneTime(key),
    ),
  ).toBeInstanceOf(OrderDependencyUnavailableError)
})

test('reassinatura usa só o consumidor configurado, inclusive para uma cobrança pendente', async () => {
  const pending = { ...payment, status: 'PENDING', paidAt: null, consumerId: 'gateway' }
  expect(await reader(200, pending, undefined, 'gateway').lookupPaidOneTime(key)).toBeNull()
  for (const consumerId of ['funnel', 'outro', undefined]) {
    expect(
      await errorOf(
        reader(200, { ...pending, consumerId }, undefined, 'gateway').lookupPaidOneTime(key),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  }
  expect(await errorOf(reader(200, pending).lookupPaidOneTime(key))).toBeInstanceOf(
    OrderDependencyUnavailableError,
  )
})
