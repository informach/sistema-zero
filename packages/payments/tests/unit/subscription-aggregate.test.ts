import { describe, expect, test } from 'bun:test'
import { InvalidStateTransitionError, ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'

function build(overrides?: Partial<Parameters<typeof SubscriptionAggregate.create>[0]>) {
  return SubscriptionAggregate.create({
    consumerId: 'sys-a',
    amount: Money.fromCents(1000),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan-1',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create('idem-sub-001'),
    ...overrides,
  })
}

describe('SubscriptionAggregate', () => {
  test('preço inicial especial conserva sua identidade nativa antes da liquidação', () => {
    const subscription = build({ firstChargeAmountInCents: 300 }),
      paymentId = crypto.randomUUID()
    subscription.registerProviderSubscription('special-parent')
    expect(() => subscription.registerInitialProviderPayment('not-yet-confirmed')).toThrow(
      ValidationError,
    )
    subscription.registerFirstCharge('special-initial')
    expect(subscription.registerInitialProviderPayment('special-initial')).toBe(true)
    expect(subscription.bindInitialPayment(paymentId)).toBe(true)
    expect(() => subscription.registerFirstCharge('different-native')).toThrow(ValidationError)
    expect(subscription.initialPaymentId).toBe(paymentId)
    expect(subscription.cyclesCompleted).toBe(0)
    expect(subscription.chargeAmount('special-initial').amountInCents).toBe(300n)
    expect(subscription.chargeAmount('later-cycle').amountInCents).toBe(1000n)
  })
  test('papel inicial exige criação confirmada, permanece imutável e não representa dinheiro', () => {
    const subscription = build(),
      paymentId = crypto.randomUUID()
    expect(subscription.initialPaymentId).toBeNull()
    expect(() => subscription.bindInitialPayment(paymentId)).toThrow(ValidationError)
    subscription.prepareProviderCreation('SYNC', 'owned-initial-creation')
    subscription.startProviderCreation(crypto.randomUUID(), new Date())
    subscription.registerProviderSubscription('provider-initial')
    expect(() => subscription.bindInitialPayment(paymentId)).toThrow(ValidationError)
    expect(subscription.registerInitialProviderPayment('native-initial')).toBe(true)
    expect(subscription.registerInitialProviderPayment('native-initial')).toBe(false)
    expect(() => subscription.registerInitialProviderPayment('different-initial')).toThrow(
      ValidationError,
    )
    expect(() => subscription.bindInitialPayment('not-a-payment')).toThrow(ValidationError)
    expect(subscription.bindInitialPayment(paymentId)).toBe(true)
    expect(subscription.bindInitialPayment(paymentId)).toBe(false)
    expect(() => subscription.bindInitialPayment(crypto.randomUUID())).toThrow(ValidationError)
    expect(subscription.initialPaymentId).toBe(paymentId)
    expect(subscription.cyclesCompleted).toBe(0)
    expect(subscription.toSnapshot().lastChargeId).toBeNull()
    const restored = SubscriptionAggregate.restore(subscription.toSnapshot())
    expect(restored.initialPaymentId).toBe(paymentId)
    expect(restored.initialProviderPaymentId).toBe('native-initial')
    restored.recordCharge('later-charge', new Date())
    expect(restored.initialPaymentId).toBe(paymentId)
    expect(subscription.toSnapshot().initialPaymentId).toBe(paymentId)
  })

  test('atualizar cartão confirmado preserva plano, preço, ciclo e histórico', () => {
    const subscription = build()
    subscription.registerProviderSubscription('provider-qa')
    subscription.activate()
    subscription.recordCharge('charge-qa', new Date('2026-10-16T12:00:00Z'))
    const before = subscription.toSnapshot()
    subscription.updateCard({ brand: 'mastercard', last4: '1234' })
    const after = subscription.toSnapshot()
    expect(after.card).toEqual({ brand: 'mastercard', last4: '1234' })
    expect(after.amountInCents).toBe(before.amountInCents)
    expect(after.providerPlanId).toBe(before.providerPlanId)
    expect(after.lastChargeAt).toEqual(before.lastChargeAt)
    expect(after.cyclesCompleted).toBe(before.cyclesCompleted)
    expect(after.status).toBe('ACTIVE')
  })

  test('pedido de cancelamento é durável e idempotente e bloqueia troca antes da confirmação', () => {
    const subscription = build()
    subscription.activate()
    expect(subscription.requestCancellation({ origin: 'ADMIN', actorId: 'qa-admin' })).toBe(true)
    const requestedAt = subscription.cancelRequestedAt
    expect(requestedAt).toBeInstanceOf(Date)
    expect(subscription.requestCancellation({ origin: 'ADMIN', actorId: 'qa-admin' })).toBe(false)
    expect(subscription.cancelRequestedAt).toBe(requestedAt)
    expect(subscription.status).toBe('ACTIVE')
    expect(subscription.canceledAt).toBeNull()
    const restored = SubscriptionAggregate.restore(subscription.toSnapshot())
    expect(restored.cancelRequestedAt).toEqual(requestedAt)
    expect(() => restored.updateCard({ brand: 'visa', last4: '1234' })).toThrow(
      InvalidStateTransitionError,
    )
    expect(
      subscription
        .pullEvents()
        .filter((event) => event.eventName === 'subscription.cancellation_requested'),
    ).toHaveLength(1)
  })

  test('create → PENDING + evento subscription.created', () => {
    const sub = build()
    expect(sub.status).toBe('PENDING')
    expect(sub.cyclesCompleted).toBe(0)
    expect(sub.isNew).toBe(true)
    const events = sub.pullEvents()
    expect(events.map((e) => e.eventName)).toContain('subscription.created')
  })

  test('valor não positivo → ValidationError', () => {
    expect(() => build({ amount: Money.fromCents(0) })).toThrow(ValidationError)
  })

  test('intervalo < 1 mês → ValidationError', () => {
    expect(() => build({ intervalMonths: 0 })).toThrow(ValidationError)
  })

  test('activate é idempotente e emite uma vez', () => {
    const sub = build()
    sub.pullEvents()
    sub.registerProviderSubscription('sub-ext-1')
    sub.activate()
    sub.activate()
    expect(sub.status).toBe('ACTIVE')
    expect(sub.pullEvents().filter((e) => e.eventName === 'subscription.activated')).toHaveLength(1)
  })

  test('recordCharge conta ciclos e é idempotente por chargeId', () => {
    const sub = build()
    sub.activate()
    sub.pullEvents()
    sub.recordCharge('charge-1', new Date())
    sub.recordCharge('charge-1', new Date()) // mesmo charge → no-op
    sub.recordCharge('charge-2', new Date())
    expect(sub.cyclesCompleted).toBe(2)
    expect(sub.pullEvents().filter((e) => e.eventName === 'subscription.charge_paid')).toHaveLength(
      2,
    )
  })

  test('ciclo histórico não faz lastChargeAt regredir', () => {
    const sub = build()
    sub.activate()
    sub.pullEvents()
    const maisRecente = new Date('2026-08-01T12:00:00Z')
    const historico = new Date('2026-07-01T12:00:00Z')

    sub.recordCharge('charge-agosto', maisRecente)
    sub.recordCharge('charge-julho', historico)

    expect(sub.cyclesCompleted).toBe(2)
    expect(sub.lastChargeAt?.toISOString()).toBe(maisRecente.toISOString())
    const eventos = sub
      .pullEvents()
      .filter((event) => event.eventName === 'subscription.charge_paid')
    expect(eventos.at(-1)?.toPayload().paidAt).toBe(historico.toISOString())
  })

  test('expira automaticamente ao atingir o nº de repetições', () => {
    const sub = build({ repeats: 2 })
    sub.activate()
    sub.recordCharge('c1')
    expect(sub.status).toBe('ACTIVE')
    sub.recordCharge('c2')
    expect(sub.status).toBe('EXPIRED')
    expect(sub.cyclesCompleted).toBe(2)
  })

  test('cancel é idempotente', () => {
    const sub = build()
    sub.pullEvents()
    sub.cancel()
    sub.cancel()
    expect(sub.status).toBe('CANCELED')
    expect(sub.canceledAt).not.toBeNull()
    expect(sub.pullEvents().filter((e) => e.eventName === 'subscription.canceled')).toHaveLength(1)
  })

  test('o cancelamento diz de onde veio o pedido (a família perde a carência só a pedido)', () => {
    const requested = build()
    requested.activate()
    requested.requestCancellation({ origin: 'CUSTOMER', actorId: 'familia' })
    requested.cancel()
    const external = build()
    external.activate()
    external.cancel()
    const payload = (sub: ReturnType<typeof build>) =>
      sub
        .pullEvents()
        .find((event) => event.eventName === 'subscription.canceled')
        ?.toPayload()
    expect(payload(requested)).toMatchObject({ cancellationOrigin: 'CUSTOMER' })
    expect(payload(external)).toMatchObject({ cancellationOrigin: 'EXTERNAL' })
  })

  test('não ativa uma assinatura cancelada (transição inválida)', () => {
    const sub = build()
    sub.cancel()
    expect(() => sub.activate()).toThrow(InvalidStateTransitionError)
  })

  test('registerProviderSubscription só em PENDING', () => {
    const sub = build()
    sub.activate()
    expect(() => sub.registerProviderSubscription('x')).toThrow(InvalidStateTransitionError)
  })

  test('snapshot ↔ restore preserva o estado', () => {
    const sub = build({ repeats: 12, description: 'Plano Premium' })
    sub.registerProviderSubscription('sub-ext-9')
    sub.activate()
    sub.recordCharge('charge-x', new Date())
    const restored = SubscriptionAggregate.restore(sub.toSnapshot())
    expect(restored.status).toBe('ACTIVE')
    expect(restored.cyclesCompleted).toBe(1)
    expect(restored.providerSubscriptionId).toBe('sub-ext-9')
    expect(restored.repeats).toBe(12)
    expect(restored.isNew).toBe(false)
    // recordCharge segue idempotente após restore (lastChargeId preservado).
    restored.recordCharge('charge-x')
    expect(restored.cyclesCompleted).toBe(1)
  })
})

test.each([
  'native-first',
  'calendar-first',
  'restored',
] as const)('native initial identity and billing calendar must share the same charge (%s)', (order) => {
  const subscription = build()
  subscription.prepareProviderCreation('SYNC', 'same-original-request')
  subscription.startProviderCreation(crypto.randomUUID(), new Date())
  subscription.registerProviderSubscription('provider-parent')
  const origin = {
    chargeId: 'calendar-charge',
    source: 'CREATE_RESPONSE' as const,
    reference: subscription.id,
    recordedAt: new Date().toISOString(),
  }
  if (order === 'native-first') {
    subscription.registerInitialProviderPayment('native-charge')
    expect(() => subscription.registerBillingOrigin(origin)).toThrow(ValidationError)
  } else {
    subscription.registerBillingOrigin(origin)
    if (order === 'calendar-first') {
      expect(() => subscription.registerInitialProviderPayment('native-charge')).toThrow(
        ValidationError,
      )
    } else {
      expect(() =>
        SubscriptionAggregate.restore({
          ...subscription.toSnapshot(),
          initialProviderPaymentId: 'native-charge',
        }),
      ).toThrow(ValidationError)
    }
  }
})
