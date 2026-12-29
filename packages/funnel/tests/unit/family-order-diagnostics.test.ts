import { expect, test } from 'bun:test'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { familyOrderCycleTick } from '../../src/server/family-order/cycle-runner'
import { gatewayLibraryDirectory } from '../../src/server/family-order/gateway-adapters'

const restricted = 'SQL params: responsavel@example.invalid CPF52998224725 card-token-ensaio'

test('erro remoto da biblioteca não é reproduzido no diagnóstico da compra', async () => {
  const fetchImpl: typeof fetch = Object.assign(
    async () => Response.json({ error: { message: restricted } }, { status: 503 }),
    { preconnect() {} },
  )
  const gateway = createGatewayClient({
    baseUrl: 'http://gateway.test',
    consumerId: 'funnel',
    hmacSecret: 'ensaio-sem-credencial-real',
    fetchImpl,
  })
  const failure = await gatewayLibraryDirectory(gateway)
    .publishedLibraryId('matematica')
    .then(
      () => null,
      (error: unknown) => error,
    )
  expect(failure).toBeInstanceOf(Error)
  expect(failure instanceof Error ? failure.message : '').toBe(
    'Não foi possível conferir a biblioteca publicada.',
  )
})

test('a fila registra diagnóstico controlado sem copiar erro SQL, objeto ou credencial', async () => {
  const finished = Promise.withResolvers<void>()
  const entries: unknown[] = []
  const tick = familyOrderCycleTick(
    {
      runCycle: async () => {
        throw new Error(restricted)
      },
      runFinancialCycle: async () => 0,
      runPaymentRecoveryCycle: async () => 0,
    },
    (event, details) => {
      if (event !== 'family_order.cycle_error') return
      entries.push(details)
      finished.resolve()
    },
  )
  tick()
  await finished.promise
  expect(entries).toEqual([{ message: 'Falha inesperada na operação; conferir o pedido.' }])
  expect(JSON.stringify(entries)).not.toContain(restricted)
})
