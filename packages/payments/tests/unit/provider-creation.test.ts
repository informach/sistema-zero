import { describe, expect, test } from 'bun:test'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import {
  confirmProviderCreation,
  observeUnknownProviderCreation,
  prepareProviderCreation,
  readProviderCreation,
  startProviderCreation,
} from '../../src/domain/shared/provider-creation'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'

const executionId = '4edf0c09-21fd-4483-868e-4cb3a81db922'
const now = new Date('2026-11-30T20:00:00.000Z')

describe('durable provider creation', () => {
  test('Pix lookup references cannot move between executions or change on provider confirmation', () => {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    payment.prepareProviderCreation('ASYNC', 'hash-A')
    expect(() => payment.retainPixCreationReference('known-txid', executionId)).toThrow()
    payment.reservePixCreationReference('known-txid')
    expect(() => payment.reservePixCreationReference('other-txid')).toThrow()
    payment.startProviderCreation(executionId, now)
    expect(() => payment.retainPixCreationReference('known-txid', crypto.randomUUID())).toThrow()
    expect(() => payment.retainPixCreationReference('other-txid', executionId)).toThrow()
    expect(() =>
      payment.registerProviderCharge({ providerPaymentId: 'other-txid', txid: 'other-txid' }),
    ).toThrow()
    expect(payment.providerCreation?.state).toBe('EXECUTING')
    expect(payment.providerPaymentId).toBeNull()
    payment.retainPixCreationReference('known-txid', executionId)
    payment.registerProviderCharge({ providerPaymentId: 'known-txid', txid: 'known-txid' })
    expect(payment.txid).toBe('known-txid')
    expect(payment.status).toBe('PENDING')
  })
  test('absence is unknown legacy, never a prepared execution', () => {
    expect(readProviderCreation(null)).toBeNull()
    expect(readProviderCreation(undefined)).toBeNull()
  })

  test('an execution and its identity survive uncertainty and cannot restart', () => {
    const prepared = prepareProviderCreation('SYNC', 'original-request-hash')
    const executing = startProviderCreation(prepared, executionId, now)
    const unknown = observeUnknownProviderCreation(executing)
    expect(prepared.state).toBe('PREPARED')
    expect(executing.state).toBe('EXECUTING')
    expect(unknown).toEqual({ ...executing, state: 'UNKNOWN' })
    expect(() => startProviderCreation(executing, crypto.randomUUID(), now)).toThrow()
    expect(() => startProviderCreation(unknown, crypto.randomUUID(), now)).toThrow()
    const confirmed = confirmProviderCreation(unknown)
    expect(confirmed).toEqual({ ...executing, state: 'CONFIRMED' })
    expect(confirmProviderCreation(confirmed)).toEqual(confirmed)
    expect(() => observeUnknownProviderCreation(confirmed)).toThrow()
    expect(() => startProviderCreation(confirmed, crypto.randomUUID(), now)).toThrow()
    expect(() => confirmProviderCreation(prepared)).toThrow()
  })

  test('stored data and snapshots do not share mutable state', () => {
    const original = startProviderCreation(
      prepareProviderCreation('ASYNC', 'hash-A'),
      executionId,
      now,
    )
    const decoded = readProviderCreation(original)
    if (!decoded) throw new Error('Missing decoded state')
    decoded.requestHash = 'changed'
    expect(original.requestHash).toBe('hash-A')
  })

  test('only legacy asynchronous records can have an unknown original hash', () => {
    const legacy = { ...prepareProviderCreation('ASYNC', 'hash-A'), requestHash: null }
    expect(readProviderCreation(legacy)).toEqual(legacy)
    expect(() => readProviderCreation({ ...legacy, mode: 'SYNC' })).toThrow()
  })

  test.each([
    '',
    'a b',
    'x'.repeat(257),
    '\nsecret',
  ])('rejects invalid original hash %j', (hash) => {
    expect(() => prepareProviderCreation('SYNC', hash)).toThrow()
  })

  test('rejects corrupt state instead of pretending it is absent', () => {
    const prepared = prepareProviderCreation('SYNC', 'hash-A')
    for (const value of [
      {},
      [],
      false,
      { ...prepared, version: 2 },
      { ...prepared, paymentToken: 'must-not-be-stored' },
      { ...prepared, mode: 'LATER' },
      { ...prepared, state: 'UNKNOWN' },
      { ...prepared, executionId },
      { ...prepared, startedAt: now.toISOString() },
      { ...prepared, state: 'EXECUTING', executionId: 'not-a-uuid', startedAt: now.toISOString() },
      { ...prepared, state: 'EXECUTING', executionId, startedAt: '2026-02-31T00:00:00.000Z' },
    ])
      expect(() => readProviderCreation(value)).toThrow()
    expect(() => startProviderCreation(prepared, 'bad', now)).toThrow()
    expect(() => startProviderCreation(prepared, executionId, new Date(Number.NaN))).toThrow()
  })

  test('payment retains permission across reload without treating creation as paid', () => {
    let payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create('original-payment'),
    })
    payment.prepareProviderCreation('SYNC', 'hash-A')
    expect(() => payment.registerProviderCharge({ providerPaymentId: 'remote' })).toThrow()
    payment = PaymentAggregate.restore(payment.toSnapshot())
    payment.startProviderCreation(executionId, now)
    payment = PaymentAggregate.restore(payment.toSnapshot())
    payment.markProviderCreationUnknown()
    expect(payment.status).toBe('PENDING')
    expect(payment.paidAt).toBeNull()
    expect(() => payment.prepareProviderCreation('SYNC', 'hash-B')).toThrow()
    payment.registerProviderCharge({ providerPaymentId: 'remote' })
    expect(payment.providerCreation?.state).toBe('CONFIRMED')
    expect(() => payment.registerProviderCharge({ providerPaymentId: 'another' })).toThrow()
    const snapshot = payment.toSnapshot()
    if (!snapshot.providerCreation) throw new Error('Missing execution')
    snapshot.providerCreation.executionId = crypto.randomUUID()
    expect(payment.providerCreation?.executionId).toBe(executionId)
    expect(payment.status).toBe('PENDING')
  })

  test('subscription retains execution without activating or counting a cycle', () => {
    let subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(9700),
      intervalMonths: 1,
      providerPlanId: 'plan',
      card: { brand: 'visa', last4: '4242' },
      idempotencyKey: IdempotencyKey.create('original-subscription'),
    })
    expect(() => subscription.prepareProviderCreation('ASYNC', 'hash-A')).toThrow()
    subscription.prepareProviderCreation('SYNC', 'hash-A')
    expect(() => subscription.registerProviderSubscription('remote')).toThrow()
    subscription.startProviderCreation(executionId, now)
    subscription = SubscriptionAggregate.restore(subscription.toSnapshot())
    subscription.markProviderCreationUnknown()
    expect(subscription.status).toBe('PENDING')
    expect(subscription.cyclesCompleted).toBe(0)
    subscription.registerProviderSubscription('remote')
    expect(subscription.providerCreation?.executionId).toBe(executionId)
    expect(subscription.providerCreation?.state).toBe('CONFIRMED')
    expect(() => subscription.registerProviderSubscription('another')).toThrow()
    expect(subscription.status).toBe('PENDING')
    expect(subscription.cyclesCompleted).toBe(0)
  })
})
