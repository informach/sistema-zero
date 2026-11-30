import { expect, test } from 'bun:test'
import { GetPaymentService } from '../../src/application/get-payment/get-payment.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import { RecoverProviderCreationService } from '../../src/application/recover-provider-creation/recover-provider-creation.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { ChargeCreationWorker } from '../../src/infrastructure/workers/charge-creation-worker'
import { ReconciliationWorker } from '../../src/infrastructure/workers/reconciliation-worker'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

function fixture(asyncChargeCreation = false) {
  const payments = new InMemoryPaymentRepository()
  const gateway = new FakePixGateway()
  const recovery = new RecoverProviderCreationService(
    payments,
    new InMemorySubscriptionRepository(),
    gateway,
  )
  const service = new ProcessPaymentService(
    payments,
    gateway,
    new InMemoryIdempotencyStore(),
    {
      pixKey: 'fixture@example.com',
      idempotencyTtlSeconds: 3600,
      idempotencyInFlightTtlSeconds: 120,
      asyncChargeCreation,
      boletoDefaultExpiresDays: 3,
    },
    silentLogger,
  )
  const worker = (recover = true) =>
    new ReconciliationWorker(payments, gateway, silentLogger, {
      batchSize: 10,
      intervalMs: 1000,
      staleAfterMs: 0,
      ...(recover ? { creationRecovery: recovery } : {}),
    })
  const command = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'original-hash',
    method: 'PIX' as const,
    amountInCents: 2700,
  }
  const loseResponse = () => {
    const create = gateway.createPixCharge.bind(gateway)
    gateway.createPixCharge = async (input) => {
      const stored = await payments.findById(input.paymentId)
      expect(stored?.txid).toBe(gateway.pixCreationReference(input.paymentId))
      expect(stored?.providerCreation?.state).toBe('EXECUTING')
      await create(input)
      throw new Error('Controlled lost response after creation')
    }
  }
  return { payments, gateway, recovery, service, worker, command, loseResponse }
}

test('lost Pix response recovers the original payable purchase without creating another charge', async () => {
  const f = fixture()
  f.gateway.chargeStatus = 'PENDING'
  f.loseResponse()
  const initial = await f.service.execute(f.command)
  expect(initial.pix).toBeUndefined()
  await f.worker().tick()
  const actual = await new GetPaymentService(f.payments).execute('funnel', initial.id)
  expect(actual.status).toBe('PENDING')
  expect(actual.pix?.copiaECola).toContain('PIX-FAKE-COPIA-E-COLA')
  expect(actual.pix?.txid).toBe(f.gateway.pixCreationReference(initial.id))
  expect((await f.payments.findById(initial.id))?.providerCreation?.state).toBe('CONFIRMED')
  expect(f.gateway.createCalls).toBe(1)
  expect(f.payments.byId.size).toBe(1)
  expect(f.payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(0)
})

test('a received Pix binds the uncertain creation then confirms only the actual dated payment once', async () => {
  const f = fixture()
  f.loseResponse()
  const initial = await f.service.execute(f.command)
  const txid = f.gateway.pixCreationReference(initial.id)
  const webhook = new HandleProviderWebhookService(
    f.payments,
    f.gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
    f.recovery,
  )
  const sourceDate = new Date('2026-11-30T20:00:00.000Z')
  f.gateway.creationChargeObservations.get(txid)!.paidAt = sourceDate
  await webhook.execute({ items: [{ txid, endToEndId: 'controlled-recovery-event' }] })
  await webhook.execute({ items: [{ txid, endToEndId: 'controlled-recovery-event' }] })
  const actual = await f.payments.findById(initial.id)
  expect(actual?.status).toBe('PAID')
  expect(actual?.paidAt).toEqual(sourceDate)
  expect(actual?.providerCreation?.state).toBe('CONFIRMED')
  expect(f.gateway.createCalls).toBe(1)
  expect(f.payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(1)
})

test('a missing settlement date or missing recovery wiring never fabricates a paid purchase', async () => {
  const f = fixture()
  f.loseResponse()
  const initial = await f.service.execute(f.command)
  const txid = f.gateway.pixCreationReference(initial.id)
  f.gateway.creationChargeObservations.get(txid)!.paidAt = null
  await f.worker(false).tick()
  expect((await f.payments.findById(initial.id))?.providerPaymentId).toBeNull()
  await new HandleProviderWebhookService(
    f.payments,
    f.gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
  ).execute({ items: [{ txid }] })
  expect((await f.payments.findById(initial.id))?.providerPaymentId).toBeNull()
  await f.worker().tick()
  const actual = await f.payments.findById(initial.id)
  expect(actual?.providerPaymentId).toBe(txid)
  expect(actual?.status).toBe('PENDING')
  expect(actual?.paidAt).toBeNull()
  expect(f.payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(0)
  expect(f.gateway.createCalls).toBe(1)
})

test('async legacy adoption retains the deterministic reference before dispatch and can recover a lost response', async () => {
  const f = fixture(true)
  const legacy = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  await f.payments.save(legacy)
  f.loseResponse()
  const creator = new ChargeCreationWorker(f.payments, f.gateway, silentLogger, {
    batchSize: 1,
    intervalMs: 1000,
    pixKey: 'fixture@example.com',
  })
  await creator.tick()
  expect((await f.payments.findById(legacy.id))?.providerCreation?.state).toBe('UNKNOWN')
  await creator.tick()
  await f.worker().tick()
  expect((await f.payments.findById(legacy.id))?.status).toBe('PAID')
  expect(f.gateway.createCalls).toBe(1)
})

test('crash after a legacy claim but before retaining txid is recovered by read only, without a second dispatch', async () => {
  const f = fixture(true)
  const legacy = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  await f.payments.save(legacy)
  const [claimed] = await f.payments.claimPendingCharges(1)
  expect(claimed!.payment.txid).toBeNull()
  const txid = f.gateway.pixCreationReference(legacy.id)
  f.gateway.creationChargeObservations.set(txid, {
    providerPaymentId: txid,
    localReference: txid,
    method: 'PIX',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: new Date('2026-11-30T20:00:00.000Z'),
  })
  // This is an explicit provider observation of the retained source, never an authority inferred from a timeout.
  await f.worker().tick()
  expect((await f.payments.findById(legacy.id))?.status).toBe('PAID')
  expect(f.gateway.createCalls).toBe(0)
  expect(await f.payments.claimPendingCharges(1)).toHaveLength(0)
})

test('the same-value Pix belonging to another source cannot be attached to an uncertain purchase', async () => {
  const f = fixture()
  f.loseResponse()
  const first = await f.service.execute(f.command)
  const second = await f.service.execute({ ...f.command, idempotencyKey: crypto.randomUUID() })
  expect(
    await f.recovery.recoverCharge({
      kind: 'PIX',
      txid: f.gateway.pixCreationReference(second.id),
      paymentId: first.id,
    }),
  ).toEqual({ kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' })
  expect((await f.payments.findById(first.id))?.providerPaymentId).toBeNull()
})
