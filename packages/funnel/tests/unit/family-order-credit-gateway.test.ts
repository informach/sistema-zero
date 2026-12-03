import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  CreditApplicationReceipt,
  ReserveCreditCommand,
} from '@sistemazero/core/commerce/family-order'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayCredits } from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'

const command: ReserveCreditCommand = {
  operationId: randomUUID(),
  accountId: randomUUID(),
  orderId: randomUUID(),
  amountCents: 5000,
}
function receipt(): CreditApplicationReceipt {
  return {
    application: {
      ...command,
      id: randomUUID(),
      state: 'reserved',
      createdAt: '2026-12-02T12:00:00Z',
      updatedAt: '2026-12-02T12:00:00Z',
    },
    availableCents: 5000,
  }
}
function adapter(status: number, body: unknown) {
  const fetchImpl: typeof fetch = Object.assign(async () => Response.json(body, { status }), {
    preconnect() {},
  })
  return gatewayCredits(
    createGatewayClient({
      baseUrl: 'http://payments.test',
      consumerId: 'funnel',
      hmacSecret: 'segredo-de-teste',
      fetchImpl,
    }),
  )
}
async function errorOf(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe('P1-05: crédito usa prova financeira e recibo correlacionado', () => {
  for (const status of [400, 401, 403, 404, 409, 422, 429, 500, 503])
    test(`HTTP${status} genérico conserva resultado incerto`, async () => {
      const port = adapter(status, {
        error: { code: 'UNEXPECTED_ERROR', message: 'Falha transitória.' },
      })
      expect(await errorOf(port.reserve(command))).toBeInstanceOf(OrderDependencyUnavailableError)
      expect(await errorOf(port.apply(randomUUID()))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
      expect(await errorOf(port.release(randomUUID()))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
    })

  for (const [status, code, reason] of [
    [422, 'CREDIT_RESERVATION_REFUSED', 'not_available'],
    [409, 'CREDIT_APPLICATION_CONFLICT', 'conflict'],
  ] as const)
    test(`somente ${status}/${code} prova a recusa própria`, async () => {
      expect(
        await errorOf(adapter(status, { error: { code, message: 'Recusa.' } }).reserve(command)),
      ).toMatchObject({ reason })
      expect(
        await errorOf(adapter(status === 422 ? 409 : 422, { error: { code } }).reserve(command)),
      ).toBeInstanceOf(OrderDependencyUnavailableError)
    })

  test('recusa do produtor antigo não prova ausência de reserva concorrente', async () => {
    expect(
      await errorOf(
        adapter(422, {
          error: { code: 'CREDIT_NOT_AVAILABLE', message: 'Crédito insuficiente.' },
        }).reserve(command),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(
      await errorOf(
        adapter(201, {
          ...receipt(),
          application: { ...receipt().application, state: 'refused' },
        }).reserve(command),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  })

  for (const field of ['operationId', 'accountId', 'orderId', 'amountCents'] as const)
    test(`reserva com ${field} divergente não pertence ao pedido`, async () => {
      const value = receipt()
      const changed = {
        ...value,
        application: { ...value.application, [field]: field === 'amountCents' ? 1 : randomUUID() },
      }
      expect(await errorOf(adapter(201, changed).reserve(command))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
    })

  test('ID de outra aplicação não confirma apply ou release', async () => {
    const port = adapter(200, receipt())
    expect(await errorOf(port.apply(randomUUID()))).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(await errorOf(port.release(randomUUID()))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
  })

  test('recibo legítimo conserva identidade e estado financeiro', async () => {
    const value = receipt()
    expect(await adapter(201, value).reserve(command)).toEqual(value)
    expect(
      await adapter(200, {
        ...value,
        application: { ...value.application, state: 'applied' },
      }).apply(value.application.id),
    ).toMatchObject({ application: { id: value.application.id, state: 'applied' } })
  })
})
