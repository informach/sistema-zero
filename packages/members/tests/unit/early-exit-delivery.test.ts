import { expect, test } from 'bun:test'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { EarlyExitIntentUnavailableError } from '../../src/domain/commerce/accepted-early-exit'
import type { PurchaseFulfillment } from '../../src/domain/ports/purchase-fulfillment.port'
import { commerceFulfillmentTestServer } from '../support/commerce-fulfillment-http.fixture'

test('rota não aceita comando raw V1 nem prova inventada no body; dependência ausente tem erro próprio', async () => {
  let effects = 0
  const unexpected = async () => {
    effects++
    throw new Error('Efeito inesperado')
  }
  const purchases: PurchaseFulfillment = {
      fulfill: unexpected,
      selectProfiles: unexpected,
      endSubscription: unexpected,
      refundPurchase: unexpected,
      endLicenseEarly: unexpected,
    },
    service = new FulfillPurchasedComponentsService({ purchases, clock: () => new Date() }),
    server = commerceFulfillmentTestServer(service, 'synthetic-token')
  const command = {
    operationId: crypto.randomUUID(),
    orderId: crypto.randomUUID(),
    componentId: crypto.randomUUID(),
    endsAt: new Date().toISOString(),
  }
  try {
    const request = (body: unknown) =>
      fetch(`http://127.0.0.1:${server.port}/members/internal/commerce/license-early-ends`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'synthetic-token',
          'x-consumer-id': 'funnel',
        },
        body: JSON.stringify(body),
      })
    expect((await request(command)).status).toBe(400)
    expect(
      (
        await request({
          protocol: 'family_early_exit_v2',
          command,
          acceptanceHash: 'a'.repeat(64),
          record: { role: 'admin' },
        })
      ).status,
    ).toBe(400)
    const error = await service
      .endLicenseEarly({
        protocol: 'family_early_exit_v2',
        command,
        acceptanceHash: 'a'.repeat(64),
      })
      .then(
        () => null,
        (error) => error,
      )
    expect(error).toBeInstanceOf(EarlyExitIntentUnavailableError)
    expect(error).toMatchObject({ code: 'EARLY_EXIT_INTENT_UNAVAILABLE' })
    expect(effects).toBe(0)
  } finally {
    server.stop(true)
  }
})
