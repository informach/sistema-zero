/**
 * MP-13: o contrato HMAC da contestação no cartão (chargeback) de ponta a ponta. O agregado REAL do
 * Payments registra a contestação de um ciclo pago (`recordChargeback`) e o aviso que ele emite
 * (`payment.refunded`, `cause: 'chargeback'`) sai pelo entregador REAL (`WebhookDeliveryWorker`,
 * corpo assinado), passa pela BORDA real (`webhooks-payments`, `verify-webhook` e `path-rewrite`) e
 * chega ao webhook REAL do funil, que revoga pelo caminho do estorno (decisão 5): o Members recebe o
 * pagamento, a assinatura e o período do ciclo contestado. De mentira: o repositório do funil, o
 * registro dos estornos do funil e o Members (o cliente da borda do funil).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import type {
  WebhookDelivery,
  WebhookDeliveryRepository,
} from '../../../payments/src/domain/ports/webhook-delivery.port'
import { WebhookDeliveryWorker } from '../../../payments/src/infrastructure/workers/webhook-delivery-worker'
import { InMemoryConsumerRepository } from '../../../payments/tests/fakes/in-memory'
import { makeFulfill } from '../../src/server/fulfillment'
import { makeGrantMembers, makeRevokeLeadRefund } from '../../src/server/members-grant'
import type { PaymentRefundStore } from '../../src/server/payment-refunds'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const TOKEN = 'mp13-funnel-internal-token-0001'
process.env.GATEWAY_HMAC_SECRET ??= 'mp13-gateway-webhook-secret-0001'
const SECRET = process.env.GATEWAY_HMAC_SECRET
const PERIOD = { startsAt: '2026-12-01T15:00:00.000Z', endsAt: '2027-01-01T15:00:00.000Z' }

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

const refundRows = new Map<string, Record<string, unknown>>()
const refundStore: PaymentRefundStore = {
  async begin(input) {
    if (!refundRows.has(input.id))
      refundRows.set(input.id, { ...input, flow: 'unknown', state: 'review', reason: 'pendente' })
  },
  async finish(id, outcome) {
    const row = refundRows.get(id)
    if (row) refundRows.set(id, { ...row, ...outcome })
  },
  async isRefunded(paymentId) {
    return [...refundRows.values()].some(
      (row) => row.paymentId === paymentId && row.kind === 'full',
    )
  },
}

const fake = createFakeRepo()
const gw = createFakeGateway()
let funnel: ReturnType<typeof Bun.serve>
let gatewayServer: ReturnType<typeof Bun.serve>
let webhookUrl = ''

beforeAll(async () => {
  funnel = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      return handlePaymentWebhook(request, {
        repo: fake.repo,
        internalToken: TOKEN,
        fulfill: makeFulfill({ repo: fake.repo, gateway: gw.gateway }),
        grantMembers: makeGrantMembers({
          gateway: gw.gateway,
          resolveOffer: () => ({ offerSlug: 'curso-qa' }),
          repo: fake.repo,
        }),
        refunds: { store: refundStore, revokeLead: makeRevokeLeadRefund(gw.gateway) },
      })
    },
  })
  const route = gatewayConfig.routes.find((item) => item.id === 'webhooks-payments')
  if (route?.auth !== 'public') throw new Error('Rota do webhook do Payments ausente.')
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

function worker(deliveries: Deliveries) {
  const consumers = new InMemoryConsumerRepository().add({
    id: 'gateway',
    name: 'Borda',
    hmacSecret: SECRET,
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

/** O ciclo pago que a operadora contestou, como o Payments o guarda, e o aviso que ele emite. */
function contestedCycle() {
  const paymentId = crypto.randomUUID()
  const chargeId = `charge-${paymentId.slice(0, 8)}`
  const paidAt = new Date(PERIOD.startsAt)
  const payment = PaymentAggregate.restore({
    id: paymentId,
    version: 1,
    cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period: PERIOD },
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: 'gateway',
    amountInCents: 29700n,
    currency: 'BRL',
    methodType: 'CREDIT_CARD',
    card: { token: 'tok', brand: 'visa', last4: '0087', installments: 1 },
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: `sub:assinatura:charge:${chargeId}`,
    providerPaymentId: chargeId,
    txid: null,
    pixQrCode: null,
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: {},
    failureReason: null,
    subscriptionId: 'sub-mp13',
    createdAt: paidAt,
    updatedAt: paidAt,
    paidAt,
    expiresAt: null,
  })
  expect(
    payment.recordChargeback(
      { providerRefundId: chargeId, amountInCents: 29700n, status: 'CONTESTED' },
      new Date('2026-12-20T10:00:00.000Z'),
    ),
  ).toBe('settled')
  const [event] = payment.pullEvents().filter((item) => item.eventName === 'payment.refunded')
  if (!event) throw new Error('O agregado não emitiu o aviso da contestação.')
  return { paymentId, payload: event.toPayload() }
}

describe('MP-13: contestação no cartão, Payments → borda → funil (HMAC do webhook)', () => {
  test('o aviso da contestação atravessa a borda e o funil revoga só o ciclo contestado', async () => {
    const { paymentId, payload } = contestedCycle()
    expect(payload).toMatchObject({ cause: 'chargeback', subscriptionId: 'sub-mp13' })
    const { id: leadId } = await fake.repo.createLead()
    await fake.repo.setPayment(leadId, paymentId)
    await fake.repo.setSubscription(leadId, 'sub-mp13', 1)
    const delivery: WebhookDelivery = {
      id: `d-mp13-${paymentId.slice(0, 8)}`,
      consumerId: 'gateway',
      eventName: 'payment.refunded',
      payload,
      attempts: 0,
    }
    const first = new Deliveries([delivery])
    await worker(first).tick()
    expect(first.succeeded).toEqual([{ id: delivery.id, statusCode: 200 }])
    expect(gw.calls.refund.map((call) => call.input)).toEqual([
      { paymentId, subscriptionId: 'sub-mp13', period: PERIOD },
    ])
    expect(refundRows.get(paymentId)).toMatchObject({ flow: 'lead', state: 'applied' })

    // A reentrega da mesma entrega é deduplicada pelo funil: o Members não é chamado de novo.
    const again = new Deliveries([{ ...delivery }])
    await worker(again).tick()
    expect(again.succeeded).toEqual([{ id: delivery.id, statusCode: 200 }])
    expect(gw.calls.refund).toHaveLength(1)
  })

  test('a confirmação atrasada do ciclo contestado não concede nada', async () => {
    const { paymentId, payload } = contestedCycle()
    const { id: leadId } = await fake.repo.createLead()
    await fake.repo.setPayment(leadId, paymentId)
    const refunded = new Deliveries([
      {
        id: `d-mp13-r-${paymentId.slice(0, 8)}`,
        consumerId: 'gateway',
        eventName: 'payment.refunded',
        payload,
        attempts: 0,
      },
    ])
    await worker(refunded).tick()
    const grantsBefore = gw.calls.grant.length
    const paid = new Deliveries([
      {
        id: `d-mp13-p-${paymentId.slice(0, 8)}`,
        consumerId: 'gateway',
        eventName: 'payment.paid',
        payload: { paymentId, consumerId: 'gateway', paidAt: PERIOD.startsAt },
        attempts: 0,
      },
    ])
    await worker(paid).tick()
    expect(paid.succeeded).toHaveLength(1)
    expect(gw.calls.grant).toHaveLength(grantsBefore)
    expect(fake.leads.get(leadId)?.paidAt).toBeNull()
  })
})
