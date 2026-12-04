import { describe, expect, test } from 'bun:test'
import { adminCreditsRoutes } from '../../src/interfaces/http/routes/admin-credits.routes'

const ACCOUNT = '11111111-1111-4111-8111-111111111111'
const TOKEN = 'token-interno'

function app() {
  const asked: string[] = []
  const server = adminCreditsRoutes({
    credits: {
      accountSummary: async (accountId: string) => {
        asked.push(accountId)
        return {
          accountId,
          balances: [{ consumerId: 'funnel', availableCents: 10000, reservedCents: 0 }],
          entries: [],
          applications: [],
        }
      },
    },
    requireAdminEnabled: true,
    internalToken: TOKEN,
  })
  return { server, asked }
}

const headers = (role = 'staff', token = TOKEN) => ({
  'x-internal-token': token,
  'x-auth-user-id': '22222222-2222-4222-8222-222222222222',
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
})

describe('crédito da conta para a equipe', () => {
  test('a equipe lê o saldo e os movimentos', async () => {
    const { server, asked } = app()
    const res = await server.handle(
      new Request(`http://payments.test/payments/admin/credits/accounts/${ACCOUNT}`, {
        headers: headers(),
      }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(
      ((await res.json()) as { balances: { availableCents: number }[] }).balances[0]
        ?.availableCents,
    ).toBe(10000)
    expect(asked).toEqual([ACCOUNT])
  })

  test('cliente e chamada sem o token do gateway não leem', async () => {
    const { server, asked } = app()
    for (const h of [headers('customer'), headers('staff', 'outro')]) {
      const res = await server.handle(
        new Request(`http://payments.test/payments/admin/credits/accounts/${ACCOUNT}`, {
          headers: h,
        }),
      )
      expect(res.status).not.toBe(200)
    }
    expect(asked).toEqual([])
  })
})
