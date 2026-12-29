import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const calls: { path: string; body: unknown }[] = []
mock.module('@/server/gateway', () => ({
  gatewayFetch: async (path: string, options: { body: unknown }) => {
    calls.push({ path, body: options.body })
    return { status: 201, body: { id: 'new-invoice' } }
  },
  gatewayFetchRaw: async () => {
    throw new Error('Unexpected binary download')
  },
}))
const { POST } = await import('../../src/app/api/nfse/invoices/[id]/substitute/route')
const call = (body: unknown) =>
  POST(
    new Request('http://admin.test/api/nfse/invoices/id/substitute', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: 'invoice-id' }) },
  )

test('FAM72: BFF e cliente fiscal reais preservam apenas o pedido explícito de conferência', async () => {
  calls.length = 0
  const response = await call({ adjustToNetPaid: true, amountInCents: '1', consumerId: 'forged' })
  expect(response.status).toBe(201)
  expect(calls).toEqual([
    { path: '/fiscal/admin/invoices/invoice-id/substitute', body: { adjustToNetPaid: true } },
  ])
})
test('false, campo ausente e flag textual não criam uma substituição só de valor', async () => {
  calls.length = 0
  for (const body of [{}, { adjustToNetPaid: false }, { adjustToNetPaid: 'true' }])
    expect((await call(body)).status).toBe(400)
  expect(calls).toHaveLength(0)
})
