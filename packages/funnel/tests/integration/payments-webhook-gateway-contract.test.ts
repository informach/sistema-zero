/**
 * MP-56: o contrato HMAC do dinheiro de ponta a ponta, sem dublê no transporte. O entregador REAL
 * do Payments (`WebhookDeliveryWorker`: corpo `{id, event, data}`, `x-signature` sobre o corpo,
 * `x-delivery-id`) manda à BORDA real (a rota `webhooks-payments` de `gateway.config.ts`, com o
 * `verify-webhook` e o `path-rewrite` dela), que repassa ao webhook REAL do funil
 * (`handlePaymentWebhook`, token interno e deduplicação). De mentira: o repositório do funil e o
 * do Payments (só a fila de entregas).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { signHmac } from '@sistemazero/core/security'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import type {
  WebhookDelivery,
  WebhookDeliveryRepository,
} from '../../../payments/src/domain/ports/webhook-delivery.port'
import { WebhookDeliveryWorker } from '../../../payments/src/infrastructure/workers/webhook-delivery-worker'
import { InMemoryConsumerRepository } from '../../../payments/tests/fakes/in-memory'
import { makeFulfill } from '../../src/server/fulfillment'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const TOKEN = 'mp56-funnel-internal-token-0001'
// O segredo que o Payments tem para o consumidor "gateway" é o GATEWAY_HMAC_SECRET da borda.
process.env.GATEWAY_HMAC_SECRET ??= 'mp56-gateway-webhook-secret-0001'
const SECRET = process.env.GATEWAY_HMAC_SECRET

class Deliveries implements WebhookDeliveryRepository {
  succeeded: { id: string; statusCode: number }[] = []
  rescheduled: { id: string; statusCode?: number }[] = []
  constructor(private queue: WebhookDelivery[]) {}
  async enqueue(): Promise<void> {}
  async claimDue(): Promise<WebhookDelivery[]> {
    const due = this.queue
    this.queue = []
    return due
  }
  async markSucceeded(id: string, statusCode: number): Promise<void> {
    this.succeeded.push({ id, statusCode })
  }
  async reschedule(
    id: string,
    _attempts: number,
    _next: Date,
    _error: string,
    statusCode?: number,
  ): Promise<void> {
    this.rescheduled.push({ id, statusCode })
  }
  async markDead(): Promise<void> {}
}

const delivery = (id: string, eventName = 'payment.refunded'): WebhookDelivery => ({
  id,
  consumerId: 'gateway',
  eventName,
  payload: { paymentId: `pay-${id}`, consumerId: 'gateway' },
  attempts: 0,
})

const { repo } = createFakeRepo()
let funnel: ReturnType<typeof Bun.serve>
let gatewayServer: ReturnType<typeof Bun.serve>
let webhookUrl = ''
const reached: string[] = []

beforeAll(async () => {
  const gw = createFakeGateway()
  funnel = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      reached.push(new URL(request.url).pathname)
      return handlePaymentWebhook(request, {
        repo,
        internalToken: TOKEN,
        fulfill: makeFulfill({ repo, gateway: gw.gateway }),
      })
    },
  })
  const route = gatewayConfig.routes.find((item) => item.id === 'webhooks-payments')
  if (!route || route.auth !== 'public') throw new Error('Rota do webhook do Payments ausente.')
  const gateway = await createApplication(
    loadEnv({ NODE_ENV: 'test', LOG_LEVEL: 'error', SHUTDOWN_DRAIN_MS: '0' }),
    {
      rawConfig: {
        consumers: [],
        services: {
          funnel: {
            name: 'funnel',
            upstreamGroups: { default: [{ id: 'funnel', url: `http://127.0.0.1:${funnel.port}` }] },
            retry: { maxRetries: 0 },
          },
        },
        routes: [
          {
            ...route,
            // A verificação e a reescrita são as da rota real; o token interno é o do ensaio.
            transforms: (route.transforms ?? []).map((transform) =>
              typeof transform === 'object' && transform.type === 'header-inject'
                ? { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }
                : transform,
            ),
          },
        ],
      },
    },
  )
  gatewayServer = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: gateway.handle })
  webhookUrl = `http://127.0.0.1:${gatewayServer.port}/webhooks/payments`
}, 60_000)
afterAll(() => {
  funnel?.stop(true)
  gatewayServer?.stop(true)
})

function worker(deliveries: Deliveries, secret = SECRET) {
  const consumers = new InMemoryConsumerRepository().add({
    id: 'gateway',
    name: 'Borda',
    hmacSecret: secret,
    allowedCidrs: ['0.0.0.0/0'],
    webhookUrl,
    isActive: true,
  })
  return new WebhookDeliveryWorker(
    deliveries,
    consumers,
    { debug() {}, info() {}, warn() {}, error() {} },
    { intervalMs: 60_000, batchSize: 10, maxAttempts: 5 },
  )
}

describe('MP-56: Payments → borda → funil (HMAC do webhook)', () => {
  test('a entrega assinada atravessa a borda, chega ao funil com o token e é deduplicada', async () => {
    reached.length = 0
    const first = new Deliveries([delivery('d-mp56-1')])
    await worker(first).tick()
    expect(first.succeeded).toEqual([{ id: 'd-mp56-1', statusCode: 200 }])
    expect(reached).toEqual(['/api/webhooks/payments'])
    expect(await repo.isWebhookProcessed('d-mp56-1')).toBe(true)
    // A reentrega da mesma entrega (o worker não soube do 200) é deduplicada pelo funil.
    const again = new Deliveries([delivery('d-mp56-1')])
    await worker(again).tick()
    expect(again.succeeded).toEqual([{ id: 'd-mp56-1', statusCode: 200 }])
  })

  test('segredo errado: a borda recusa (401) e nada chega ao funil; a entrega fica para depois', async () => {
    reached.length = 0
    const wrong = new Deliveries([delivery('d-mp56-2')])
    await worker(wrong, 'segredo-que-a-borda-nao-conhece').tick()
    expect(wrong.rescheduled).toEqual([{ id: 'd-mp56-2', statusCode: 401 }])
    expect(reached).toEqual([])
  })

  test('corpo assinado com outro x-delivery-id: o funil recusa a entrega disfarçada', async () => {
    reached.length = 0
    const body = JSON.stringify({ id: 'd-mp56-3', event: 'payment.refunded', data: {} })
    const ts = Math.floor(Date.now() / 1000)
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': `t=${ts},v1=${signHmac(SECRET, body, ts)}`,
        'x-delivery-id': 'outro-id',
      },
      body,
    })
    expect(response.status).toBe(400)
    expect(reached).toEqual(['/api/webhooks/payments'])
    expect(await repo.isWebhookProcessed('d-mp56-3')).toBe(false)
    expect(await repo.isWebhookProcessed('outro-id')).toBe(false)
  })

  test('corpo adulterado depois de assinado: a borda recusa', async () => {
    reached.length = 0
    const body = JSON.stringify({ id: 'd-mp56-4', event: 'payment.refunded', data: {} })
    const ts = Math.floor(Date.now() / 1000)
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': `t=${ts},v1=${signHmac(SECRET, body, ts)}`,
        'x-delivery-id': 'd-mp56-4',
      },
      body: body.replace('payment.refunded', 'payment.paid'),
    })
    expect(response.status).toBe(401)
    expect(reached).toEqual([])
  })
})
