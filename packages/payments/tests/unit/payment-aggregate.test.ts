import { describe, expect, test } from 'bun:test'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import {
  canTransition,
  isTerminal,
  type PaymentStatus,
} from '../../src/domain/payment/payment.status'
import { InvalidStateTransitionError, ValidationError } from '../../src/domain/shared/errors'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'

function newPixPayment() {
  return PaymentAggregate.create({
    consumerId: 'sys-a',
    amount: Money.fromCents(1000),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create('idem-12345678'),
    metadata: { orderId: 'order-1' },
  })
}

describe('PaymentAggregate', () => {
  test('aviso pago carrega somente a referência imutável do contrato aceito', () => {
    const id = '11111111-1111-8111-8111-111111111111',
      hash = 'a'.repeat(64)
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create('accepted-contract-test'),
      metadata: {
        purchaseContractId: id,
        purchaseContractHash: hash,
        unrelatedSecret: 'never-publish',
      },
    })
    payment.markPaid(new Date('2026-11-30T10:00:00Z'))
    const event = payment.events.find((item) => item.eventName === 'payment.paid')
    expect(event?.toPayload()).toMatchObject({
      consumerId: 'funnel',
      purchaseContract: { version: 1, id, hash },
    })
    expect(JSON.stringify(event?.toPayload())).not.toContain('never-publish')
    const legacy = newPixPayment()
    legacy.markPaid()
    expect(
      legacy.events.find((item) => item.eventName === 'payment.paid')?.toPayload(),
    ).not.toHaveProperty('purchaseContract')
  })
  test('cria no estado PENDING e emite payment.created', () => {
    const payment = newPixPayment()
    expect(payment.status).toBe('PENDING')
    const events = payment.pullEvents()
    expect(events).toHaveLength(1)
    expect(events[0]!.eventName).toBe('payment.created')
  })

  test('PENDING → PAID emite payment.paid e é idempotente', () => {
    const payment = newPixPayment()
    payment.registerProviderCharge({ providerPaymentId: 'txid-1', txid: 'txid-1' })
    payment.markPaid()
    expect(payment.status).toBe('PAID')
    const names = payment.pullEvents().map((e) => e.eventName)
    expect(names).toContain('payment.paid')

    // chamar de novo não transita nem reemite
    payment.markPaid()
    expect(payment.pullEvents()).toHaveLength(0)
  })

  test('rejeita transição inválida (FAILED → PAID)', () => {
    const payment = newPixPayment()
    payment.markFailed('recusado')
    expect(payment.status).toBe('FAILED')
    expect(() => payment.markPaid()).toThrow(InvalidStateTransitionError)
  })

  test('confirma o mesmo ciclo recusado sem apagar o evento de recusa ou duplicar liquidação', () => {
    const payment = PaymentAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(1000),
      method: PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' }),
      subscriptionId: 'subscription-a',
      idempotencyKey: IdempotencyKey.create('cycle-idem-123'),
    })
    payment.registerProviderCharge({ providerPaymentId: 'charge-a' })
    payment.markFailed('Cartão vencido')
    const proof = {
      subscriptionId: 'subscription-a',
      provider: 'EFI',
      providerPaymentId: 'charge-a',
      amount: Money.fromCents(1000),
      paidAt: new Date('2026-10-23T10:00:00Z'),
    }
    payment.confirmSubscriptionChargePaid(proof)
    payment.confirmSubscriptionChargePaid(proof)
    expect(payment.status).toBe('PAID')
    expect(payment.paidAt?.toISOString()).toBe('2026-10-23T10:00:00.000Z')
    expect(payment.toSnapshot().failureReason).toBeNull()
    expect(payment.toSnapshot().priorFailureReason).toBe('Cartão vencido')
    expect(payment.toSnapshot().priorFailedAt).toBeInstanceOf(Date)
    expect(payment.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
    const events = payment.pullEvents()
    expect(events.filter((event) => event.eventName === 'payment.failed')).toHaveLength(1)
    expect(events.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
    const authority = {
      actorId: 'qa-admin',
      requestId: crypto.randomUUID(),
      providerSubscriptionId: 'qa-provider',
      sourceObservedAt: new Date('2026-10-24T12:00:00Z'),
    }
    const period = { startsAt: '2026-09-01T10:00:00.000Z', endsAt: '2026-10-01T10:00:00.000Z' }
    payment.confirmSubscriptionPeriod(period, new Date('2026-10-24T12:00:00Z'), authority)
    payment.confirmSubscriptionPeriod(period, new Date('2026-10-24T12:00:00Z'), authority)
    expect(payment.paidAt?.toISOString()).toBe('2026-10-23T10:00:00.000Z')
    expect(payment.cycleAccess).toMatchObject({ kind: 'VERIFIED_PERIOD', period })
    expect(payment.events.map((event) => event.eventName)).toEqual([
      'payment.subscription_period_confirmed',
    ])
    expect(() =>
      payment.confirmSubscriptionPeriod(
        { ...period, endsAt: '2026-10-02T10:00:00.000Z' },
        new Date(),
        authority,
      ),
    ).toThrow('substituído')
  })

  test.each([
    ['assinatura', { subscriptionId: 'another-subscription' }],
    ['cobrança', { providerPaymentId: 'another-charge' }],
    ['provedor', { provider: 'another-provider' }],
    ['valor', { amount: Money.fromCents(999) }],
  ] as const)('não liquida recusa com confirmação divergente: %s', (_label, mismatch) => {
    const payment = PaymentAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(1000),
      method: PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' }),
      subscriptionId: 'subscription-a',
      idempotencyKey: IdempotencyKey.create('cycle-idem-123'),
    })
    payment.registerProviderCharge({ providerPaymentId: 'charge-a' })
    payment.markFailed('Recusado')
    payment.pullEvents()
    expect(() =>
      payment.confirmSubscriptionChargePaid({
        subscriptionId: 'subscription-a',
        provider: 'EFI',
        providerPaymentId: 'charge-a',
        amount: Money.fromCents(1000),
        ...mismatch,
      }),
    ).toThrow(ValidationError)
    expect(payment.status).toBe('FAILED')
    expect(payment.pullEvents()).toHaveLength(0)
  })

  test('não usa a exceção de ciclo para recuperar Pix ou cartão avulso', () => {
    for (const method of [
      PaymentMethod.pix(),
      PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' }),
    ]) {
      const payment = PaymentAggregate.create({
        consumerId: 'sys-a',
        method,
        amount: Money.fromCents(1000),
        idempotencyKey: IdempotencyKey.create('one-off-idem-123'),
      })
      payment.registerProviderCharge({ providerPaymentId: 'charge-a' })
      payment.markFailed('Recusado')
      expect(() =>
        payment.confirmSubscriptionChargePaid({
          subscriptionId: 'subscription-a',
          provider: 'EFI',
          providerPaymentId: 'charge-a',
          amount: Money.fromCents(1000),
        }),
      ).toThrow(ValidationError)
      expect(payment.status).toBe('FAILED')
    }
  })

  test('markFailed/markExpired são idempotentes (entrega ≥1 vez não lança)', () => {
    const failed = newPixPayment()
    failed.markFailed('recusado')
    failed.pullEvents()
    failed.markFailed('recusado de novo') // re-entrega → no-op
    expect(failed.status).toBe('FAILED')
    expect(failed.pullEvents()).toHaveLength(0) // não reemite payment.failed

    const expired = newPixPayment()
    expired.markExpired()
    expired.pullEvents()
    expired.markExpired()
    expect(expired.status).toBe('EXPIRED')
    expect(expired.pullEvents()).toHaveLength(0)
  })

  test('restore de CREDIT_CARD sem card falha alto (não vira PIX silenciosamente)', () => {
    const snap = newPixPayment().toSnapshot()
    expect(() =>
      PaymentAggregate.restore({ ...snap, methodType: 'CREDIT_CARD', card: null }),
    ).toThrow(/CREDIT_CARD/)
  })

  test('metadata não vaza por referência (aliasing)', () => {
    const input = { orderId: 'order-1' } as Record<string, unknown>
    const payment = PaymentAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create('idem-12345678'),
      metadata: input,
    })

    input.hacked = true // mutar o objeto do caller não afeta o agregado
    expect(payment.metadata).toEqual({ orderId: 'order-1' })

    payment.metadata.hacked = true // mutar o retorno do getter também não
    expect(payment.metadata).toEqual({ orderId: 'order-1' })

    const snap = payment.toSnapshot()
    snap.metadata.hacked = true // nem o snapshot
    expect(payment.metadata).toEqual({ orderId: 'order-1' })
  })

  test('snapshot/restore preserva o estado', () => {
    const payment = newPixPayment()
    payment.registerProviderCharge({
      providerPaymentId: 'txid-9',
      txid: 'txid-9',
      pixQrCode: { copiaECola: '000201...' },
    })
    const restored = PaymentAggregate.restore(payment.toSnapshot())
    expect(restored.id).toBe(payment.id)
    expect(restored.status).toBe('PENDING')
    expect(restored.txid).toBe('txid-9')
    expect(restored.amount.amountInCents).toBe(1000n)
    expect(restored.metadata).toEqual({ orderId: 'order-1' })
  })

  test('boleto: registerProviderCharge anexa o boleto e mantém PENDING', () => {
    const payment = PaymentAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(5000),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create('idem-boleto-1'),
      boletoRequest: { dueDate: '2026-06-10', fine: 200 },
    })
    payment.registerProviderCharge({
      providerPaymentId: '12345',
      boleto: { barcode: '3419...', digitableLine: '34191.7900...', pdfUrl: 'https://x/b.pdf' },
      expiresAt: new Date('2026-06-10T00:00:00Z'),
    })
    expect(payment.status).toBe('PENDING')
    expect(payment.providerPaymentId).toBe('12345')
    expect(payment.boleto?.digitableLine).toBe('34191.7900...')

    // snapshot/restore preserva boleto + boletoRequest
    const restored = PaymentAggregate.restore(payment.toSnapshot())
    expect(restored.boleto?.barcode).toBe('3419...')
    expect(restored.boletoRequest?.dueDate).toBe('2026-06-10')
    expect(restored.boletoRequest?.fine).toBe(200)
  })

  test('rejeita valor não-positivo na criação', () => {
    expect(() =>
      PaymentAggregate.create({
        consumerId: 'sys-a',
        amount: Money.fromCents(0),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create('idem-12345678'),
      }),
    ).toThrow()
  })

  describe('máquina de estados', () => {
    // Arestas PROIBIDAS representativas — uma corrupção na tabela (ex.: liberar
    // EXPIRED→PAID) seria pega aqui.
    const forbidden: [PaymentStatus, PaymentStatus][] = [
      ['PAID', 'FAILED'],
      ['EXPIRED', 'PAID'],
      ['REFUNDED', 'PAID'],
      ['FAILED', 'PAID'],
      ['CANCELED', 'PAID'],
    ]
    for (const [from, to] of forbidden) {
      test(`proíbe ${from} → ${to}`, () => {
        expect(canTransition(from, to)).toBe(false)
      })
    }

    const allowed: [PaymentStatus, PaymentStatus][] = [
      ['PENDING', 'PAID'],
      ['PENDING', 'EXPIRED'],
      ['PENDING', 'FAILED'],
      ['PAID', 'REFUNDED'],
    ]
    for (const [from, to] of allowed) {
      test(`permite ${from} → ${to}`, () => {
        expect(canTransition(from, to)).toBe(true)
      })
    }

    test('isTerminal cobre os estados finais', () => {
      expect(isTerminal('PAID')).toBe(false)
      expect(isTerminal('FAILED')).toBe(true)
      expect(isTerminal('EXPIRED')).toBe(true)
      expect(isTerminal('REFUNDED')).toBe(true)
    })
  })

  test('registerProviderCharge num pagamento não-PENDING lança erro', () => {
    const payment = newPixPayment()
    payment.registerProviderCharge({ providerPaymentId: 'txid-1', txid: 'txid-1' })
    payment.markPaid()
    expect(() =>
      payment.registerProviderCharge({ providerPaymentId: 'txid-2', txid: 'txid-2' }),
    ).toThrow(InvalidStateTransitionError)
  })

  test('agregado novo é isNew=true/version 0; restaurado é isNew=false', () => {
    const payment = newPixPayment()
    expect(payment.isNew).toBe(true)
    expect(payment.version).toBe(0)
    const restored = PaymentAggregate.restore(payment.toSnapshot())
    expect(restored.isNew).toBe(false)
    expect(restored.version).toBe(0)
  })
})
