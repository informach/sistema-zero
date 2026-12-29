import { expect, mock, test } from 'bun:test'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
const calls: { path: string; options: CallOpts }[] = []
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    calls.push({ path, options })
    return { status: 200, body: { items: [], total: 0, limit: 10, offset: 0 } }
  },
}))

const { listPayments } = await import('../../src/server/payments')
const { GET } = await import('../../src/app/api/payments/transactions/route')

test('leitura direta preserva o e-mail exato sem convertê-lo em busca textual', async () => {
  await listPayments({ customerEmail: 'ana@example.test', limit: 10, offset: 0 })
  expect(calls.at(-1)?.path).toBe('/payments/admin/payments')
  expect(calls.at(-1)?.options.query?.customerEmail).toBe('ana@example.test')
  expect(calls.at(-1)?.options.query?.q).toBeUndefined()
})

test('a rota usada na ficha encaminha o filtro antes da paginação', async () => {
  const response = await GET(
    new Request(
      'https://admin.test/api/payments/transactions?customerEmail=ANA%40example.test&limit=10',
    ),
  )
  expect(response.status).toBe(200)
  expect(calls.at(-1)?.options.query?.customerEmail).toBe('ANA@example.test')
  expect(calls.at(-1)?.options.query?.limit).toBe(10)
})
