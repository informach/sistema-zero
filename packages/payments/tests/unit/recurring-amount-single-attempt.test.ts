import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { Money } from '../../src/domain/value-objects/money'
import { EfiClient } from '../../src/infrastructure/gateways/efi/efi.client'
import { EfiPaymentGateway } from '../../src/infrastructure/gateways/efi/efi.gateway'
import { EfiCobrancasClient } from '../../src/infrastructure/gateways/efi/efi-cobrancas.client'

const restore: Array<() => void> = []
afterEach(() => {
  for (const done of restore.splice(0)) done()
})
function setup(fail: '500' | 'network' | '401' | 'default') {
  let puts = 0,
    auth = 0
  const bodies: unknown[] = []
  const fakeFetch: typeof fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (String(input).endsWith('/authorize')) {
        auth++
        return Response.json({ access_token: 'sintetico', expires_in: 600 })
      }
      if (init?.method !== 'PUT') throw new Error('HTTP inesperado na prova')
      puts++
      bodies.push(typeof init.body === 'string' ? JSON.parse(init.body) : null)
      if (fail === 'network') throw new TypeError('Resposta de rede perdida')
      if (fail === '401') return Response.json({ error: 'Token recusado' }, { status: 401 })
      if (puts === 1 || fail === '500')
        return Response.json({ error: 'Fonte indisponível' }, { status: 500 })
      return Response.json({ code: 200 })
    },
    { preconnect: globalThis.fetch.preconnect },
  )
  const mock = spyOn(globalThis, 'fetch').mockImplementation(fakeFetch)
  restore.push(() => mock.mockRestore())
  const client = new EfiCobrancasClient({
    clientId: 'sintetico',
    clientSecret: 'sintetico',
    sandbox: true,
    maxRetries: 2,
    retryBaseMs: 1,
    requestTimeoutMs: 1000,
    totalBudgetMs: 5000,
  })
  const gateway = new EfiPaymentGateway(
    new EfiClient({
      clientId: 'sintetico',
      clientSecret: 'sintetico',
      cert: 'nao-usado',
      key: 'nao-usado',
      sandbox: true,
    }),
    client,
  )
  return { gateway, counts: () => ({ puts, auth }), bodies }
}
describe('FAM40: SDK real, HTTP explicitamente simulado', () => {
  test.each([
    '500',
    'network',
    '401',
  ] as const)('singleAttempt não repete PUT em %s', async (failure) => {
    const f = setup(failure)
    const error = await f.gateway
      .updateSubscriptionAmount('subscription', Money.fromCents(34690n), 'Família', {
        singleAttempt: true,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error instanceof Error).toBe(true)
    expect(f.counts()).toEqual({ puts: 1, auth: 1 })
    expect(f.bodies).toEqual([{ items: [{ name: 'Família', value: 34690, amount: 1 }] }])
  })
  test('default da primeira configuração continua repetindo PUT idempotente', async () => {
    const f = setup('default')
    await f.gateway.updateSubscriptionAmount('subscription', Money.fromCents(29700n), 'Família')
    expect(f.counts().puts).toBe(2)
  })
})
