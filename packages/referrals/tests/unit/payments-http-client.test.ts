import { expect, test } from 'bun:test'
import { PaymentsHttpClient } from '../../src/infrastructure/gateways/payments-http.client'

test('consulta data da assinatura pelo contrato interno e recusa data ausente/inválida', async () => {
  const originalFetch = globalThis.fetch
  const requests: { url: string; token: string | null }[] = []
  let response = Response.json({ id: 'sub-1', createdAt: '2026-10-02T12:00:00Z' })
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    requests.push({ url: String(url), token: new Headers(init?.headers).get('x-internal-token') })
    return response
  }) as typeof fetch
  try {
    const client = new PaymentsHttpClient({
      baseUrl: 'http://payments.test',
      internalToken: 'token-local-de-teste',
      timeoutMs: 5000,
    })
    expect(await client.getSubscriptionCreatedAt('sub-1')).toEqual(new Date('2026-10-02T12:00:00Z'))
    expect(requests[0]).toEqual({
      url: 'http://payments.test/payments/internal/subscriptions/sub-1',
      token: 'token-local-de-teste',
    })
    for (const body of [{}, { createdAt: 'inválida' }]) {
      response = Response.json(body)
      await expect(client.getSubscriptionCreatedAt('sub-1')).rejects.toThrow()
    }
    response = new Response(null, { status: 503 })
    await expect(client.getSubscriptionCreatedAt('sub-1')).rejects.toThrow()
    response = new Response(null, { status: 404 })
    expect(await client.getSubscriptionCreatedAt('sub-1')).toBeNull()
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('ofertas já pagas: manda e-mail, data e o pagamento de fora; recusa resposta ou rota ausente', async () => {
  const originalFetch = globalThis.fetch
  const urls: string[] = []
  let response = Response.json({ offerIds: ['offer-1'], hasFamilyBase: false })
  globalThis.fetch = (async (url: unknown) => {
    urls.push(String(url))
    return response
  }) as typeof fetch
  try {
    const client = new PaymentsHttpClient({ baseUrl: 'http://payments.test', timeoutMs: 5000 })
    const input = {
      email: 'ana+teste@example.com',
      before: new Date('2026-11-25T12:00:00Z'),
      excludePaymentId: 'pay-1',
    }
    expect(await client.readPaidHistory(input)).toEqual({
      offerIds: ['offer-1'],
      hasFamilyBase: false,
    })
    const url = new URL(urls[0]!)
    expect(url.pathname).toBe('/payments/internal/customers/paid-offers')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      email: 'ana+teste@example.com',
      before: '2026-11-25T12:00:00.000Z',
      exclude: 'pay-1',
    })
    // Payments sem a rota (antigo) não vira "sem histórico".
    response = new Response(null, { status: 404 })
    await expect(client.readPaidHistory(input)).rejects.toThrow()
    response = Response.json({ offerIds: [1] })
    await expect(client.readPaidHistory(input)).rejects.toThrow()
    for (const body of [
      { offerIds: [] },
      { offerIds: [], hasFamilyBase: 'false' },
      { offerIds: [], hasFamilyBase: null },
    ]) {
      response = Response.json(body)
      await expect(client.readPaidHistory(input)).rejects.toThrow()
    }
    response = Response.json({ offerIds: [], hasFamilyBase: true })
    expect(await client.readPaidHistory(input)).toEqual({ offerIds: [], hasFamilyBase: true })
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('pagamento: lê o total das devoluções parciais; ausente é zero, torto recusa', async () => {
  const originalFetch = globalThis.fetch
  const view = {
    id: 'pay-1',
    status: 'PAID',
    amountInCents: '372900',
    paidAt: '2026-12-04T12:00:00.000Z',
    customer: null,
    metadata: {},
    subscriptionId: null,
  }
  let response = Response.json({ ...view, partialRefundedAmountInCents: '163291' })
  globalThis.fetch = (async () => response) as unknown as typeof fetch
  try {
    const client = new PaymentsHttpClient({ baseUrl: 'http://payments.test', timeoutMs: 5000 })
    expect((await client.getPayment('pay-1'))?.partialRefundedInCents).toBe(163_291n)
    // Payments anterior à devolução parcial: nenhuma existe lá.
    response = Response.json(view)
    expect((await client.getPayment('pay-1'))?.partialRefundedInCents).toBe(0n)
    for (const value of [163291, '-1', '1.5', null]) {
      response = Response.json({ ...view, partialRefundedAmountInCents: value })
      await expect(client.getPayment('pay-1')).rejects.toThrow('partialRefundedAmountInCents')
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})
