import { expect, test } from 'bun:test'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { PaymentFullRefundEvidence } from '../../src/domain/payment/provider-full-refund-evidence'
import { readRefundHistory } from '../../src/domain/payment/refund-operation'
import { ValidationError } from '../../src/domain/shared/errors'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'

function fixture() {
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  const txid = payment.id.replaceAll('-', ''),
    rtrId = 'D12345678202009091000abcde123456'
  payment.registerProviderCharge({ providerPaymentId: txid, txid })
  payment.markPaid(new Date('2026-11-29T12:00:00.000Z'))
  const paidSnapshot = payment.toSnapshot()
  payment.refund({ providerRefundId: rtrId, refundedAt: new Date('2026-11-30T12:00:00.000Z') })
  const evidence: PaymentFullRefundEvidence = {
    version: 1,
    paymentId: payment.id,
    consumerId: 'funnel',
    paymentVersion: payment.version,
    readStartedAt: '2026-12-01T00:00:00.000Z',
    observedAt: '2026-12-01T00:00:01.000Z',
    evidence: {
      version: 1,
      origin: 'AUTHENTICATED_PROVIDER_DETAIL',
      provider: 'EFI',
      method: 'PIX',
      providerPaymentId: txid,
      currency: 'BRL',
      amountInCents: '2700',
      providerRefundId: rtrId,
      refundedAt: '2026-11-30T12:00:00.000Z',
      receipts: [
        {
          endToEndId: 'E12345678202009091221abcdef12345',
          paidAt: '2026-11-29T12:00:00.000Z',
          amountInCents: '2700',
          refunds: [
            { id: 'refund1', rtrId, amountInCents: '2700', settledAt: '2026-11-30T12:00:00.000Z' },
          ],
        },
      ],
    },
  }
  const snapshot = payment.toSnapshot()
  snapshot.metadata.providerFullRefundEvidence = evidence
  return { payment, evidence, snapshot, paidSnapshot }
}

function observed(f: ReturnType<typeof fixture>) {
  return {
    evidence: f.evidence.evidence,
    expectedVersion: f.paidSnapshot.version,
    readStartedAt: new Date(f.evidence.readStartedAt),
    observedAt: new Date(f.evidence.observedAt),
    confirmedAt: new Date('2026-12-01T00:00:02.000Z'),
  }
}

test('qualified external cash creates one canonical refund and private provenance without a local operation', () => {
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  expect(payment.confirmProviderFullRefund(observed(f))).toBe(true)
  expect(payment.status).toBe('REFUNDED')
  expect(payment.metadata.refundedAt).toBe(f.evidence.evidence.refundedAt)
  expect(payment.providerFullRefundEvidence).toEqual(f.evidence)
  expect(payment.refundOperation).toBeNull()
  expect(payment.events.map((event) => event.eventName)).toEqual(['payment.refunded'])
  expect(payment.confirmProviderFullRefund(observed(f))).toBe(false)
  expect(payment.events).toHaveLength(1)
})

test('full cash resolution conserves all original warning occurrences and their real effective date', () => {
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  payment.recordProviderFinancialReview({
    observation: {
      providerPaymentId: f.evidence.evidence.providerPaymentId,
      localReference: null,
      method: 'PIX',
      currency: 'BRL',
      amountInCents: 2700n,
      status: 'PAID',
      paidAt: null,
      reviewReason: 'REFUND_OBSERVED',
    },
    observedAt: new Date('2026-11-30T13:00:00.000Z'),
  })
  const original = payment.providerFinancialReview?.occurrences[0]
  if (!original) throw new Error('Expected original negative observation')
  payment.confirmProviderFullRefund(observed(f))
  expect(payment.providerFinancialReview?.occurrences).toEqual([
    {
      ...original,
      resolution: {
        kind: 'FULL_REFUND',
        observedAt: f.evidence.observedAt,
        refundedAt: f.evidence.evidence.refundedAt,
        providerRefundId: f.evidence.evidence.providerRefundId,
      },
    },
  ])
})

test('stale revision, original lease and foreign principal fail before mutating any money or event', () => {
  for (const change of [
    { expectedVersion: 1 },
    { confirmedAt: new Date('2026-12-01T00:00:15.000Z') },
    { readStartedAt: new Date('2026-12-01T00:00:03.000Z') },
  ]) {
    const f = fixture(),
      payment = PaymentAggregate.restore(f.paidSnapshot),
      before = payment.toSnapshot()
    expect(() => payment.confirmProviderFullRefund({ ...observed(f), ...change })).toThrow(
      ValidationError,
    )
    expect(payment.toSnapshot()).toEqual(before)
    expect(payment.events).toHaveLength(0)
  }
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  expect(() =>
    payment.confirmProviderFullRefund({
      ...observed(f),
      evidence: { ...f.evidence.evidence, providerPaymentId: 'anotherProviderId0000000000000' },
    }),
  ).toThrow(ValidationError)
  expect(payment.status).toBe('PAID')
})

test.each([
  true,
  false,
])('a local operation is concluded only by its actual native receipt, matched: %s', (matched) => {
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  const operation = payment.requestRefund(new Date('2026-11-30T11:55:00.000Z'))
  if (!operation) throw new Error('Expected reserved local operation')
  const native = structuredClone(f.evidence.evidence)
  if (matched) {
    const refund = native.receipts[0]?.refunds[0]
    if (!refund) throw new Error('Expected native liquidation')
    refund.id = operation.providerRefundId
  }
  payment.confirmProviderFullRefund({ ...observed(f), evidence: native })
  expect(payment.refundOperation?.state).toBe(matched ? 'SUCCEEDED' : 'SUPERSEDED')
  expect(payment.refundOperation?.providerRefundId).toBe(operation.providerRefundId)
  expect(payment.refundOperation?.completedAt).toBe('2026-12-01T00:00:02.000Z')
  expect(payment.metadata.refundedAt).toBe('2026-11-30T12:00:00.000Z')
  expect(payment.events).toHaveLength(1)
  expect(PaymentAggregate.restore(payment.toSnapshot()).status).toBe('REFUNDED')
})

test('a failed local attempt remains immutable in history when independent cash supersedes it', () => {
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  const operation = payment.requestRefund(new Date('2026-11-30T11:00:00.000Z'))
  if (!operation) throw new Error('Expected local attempt')
  payment.observeRefund(
    operation.executionId,
    'REJECTED',
    'NAO_REALIZADO',
    new Date('2026-11-30T11:05:00.000Z'),
  )
  const rejected = payment.refundOperation
  if (!rejected) throw new Error('Expected original rejected attempt')
  payment.confirmProviderFullRefund(observed(f))
  expect(payment.refundOperation?.state).toBe('SUPERSEDED')
  expect(readRefundHistory(payment.metadata.refundOperationHistory)).toEqual([rejected])
  expect(PaymentAggregate.restore(payment.toSnapshot()).status).toBe('REFUNDED')
  expect(
    payment.observeRefund(
      operation.executionId,
      'PENDING',
      'EM_PROCESSAMENTO',
      new Date('2026-12-01T00:00:03.000Z'),
    ),
  ).toBe(false)
  const forged = payment.toSnapshot()
  delete forged.metadata.providerFullRefundEvidence
  expect(() => PaymentAggregate.restore(forged)).toThrow(ValidationError)
})

test('a receipt predating the local execution cannot falsely conclude that execution', () => {
  const f = fixture(),
    payment = PaymentAggregate.restore(f.paidSnapshot)
  const operation = payment.requestRefund(new Date('2026-12-01T00:00:00.000Z'))
  if (!operation) throw new Error('Expected local attempt')
  const native = structuredClone(f.evidence.evidence),
    refund = native.receipts[0]?.refunds[0]
  if (!refund) throw new Error('Expected actual liquidation')
  refund.id = operation.providerRefundId
  payment.confirmProviderFullRefund({ ...observed(f), evidence: native })
  expect(payment.refundOperation?.state).toBe('SUPERSEDED')
})

test('pending local money and a read begun before the current warning remain unresolved without a fabricated payment', () => {
  const f = fixture(),
    pending = PaymentAggregate.restore({ ...f.paidSnapshot, status: 'PENDING', paidAt: null })
  expect(() => pending.confirmProviderFullRefund(observed(f))).toThrow(ValidationError)
  expect(pending.events).toHaveLength(0)
  const payment = PaymentAggregate.restore(f.paidSnapshot)
  payment.recordProviderFinancialReview({
    observation: {
      providerPaymentId: f.evidence.evidence.providerPaymentId,
      localReference: null,
      method: 'PIX',
      currency: 'BRL',
      amountInCents: 2700n,
      status: 'PAID',
      paidAt: null,
      reviewReason: 'REFUND_OBSERVED',
    },
    observedAt: new Date('2026-12-01T00:00:01.000Z'),
  })
  const before = payment.toSnapshot()
  expect(() => payment.confirmProviderFullRefund(observed(f))).toThrow(ValidationError)
  expect(payment.toSnapshot()).toEqual(before)
  expect(payment.events).toHaveLength(0)
})

test('the full-refund provenance key cannot enter through payment creation metadata', () => {
  expect(() =>
    PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { providerFullRefundEvidence: {} },
    }),
  ).toThrow('reservados')
})

test('owned native provenance restores privately and every metadata/snapshot read is defensive', () => {
  const f = fixture(),
    restored = PaymentAggregate.restore(f.snapshot)
  expect(restored.providerFullRefundEvidence).toEqual(f.evidence)
  expect(restored.metadata.providerFullRefundEvidence).not.toBe(
    restored.metadata.providerFullRefundEvidence,
  )
  expect(restored.toSnapshot().metadata.providerFullRefundEvidence).not.toBe(
    restored.metadata.providerFullRefundEvidence,
  )
  expect(toPaymentView(restored).metadata).not.toHaveProperty('providerFullRefundEvidence')
})

test('foreign, malformed, expired or contradictory persisted proof never becomes legacy absence', () => {
  const f = fixture()
  for (const evidence of [
    null,
    {},
    { ...f.evidence, paymentId: crypto.randomUUID() },
    { ...f.evidence, consumerId: 'another-owner' },
    { ...f.evidence, paymentVersion: f.snapshot.version + 1 },
    { ...f.evidence, observedAt: '2026-12-01T00:00:15.000Z' },
    { ...f.evidence, readStartedAt: '2026-12-01T00:00:02.000Z' },
    {
      ...f.evidence,
      observedAt: '2026-11-30T11:00:00.000Z',
      readStartedAt: '2026-11-30T11:00:00.000Z',
    },
    {
      ...f.evidence,
      evidence: { ...f.evidence.evidence, providerPaymentId: 'anotherProviderId0000000000000' },
    },
    { ...f.evidence, evidence: { ...f.evidence.evidence, amountInCents: 'broken' } },
  ])
    expect(() =>
      PaymentAggregate.restore({
        ...f.snapshot,
        metadata: { ...f.snapshot.metadata, providerFullRefundEvidence: evidence },
      }),
    ).toThrow(ValidationError)
  for (const changed of [
    { ...f.snapshot, status: 'PAID' as const },
    { ...f.snapshot, paidAt: new Date('2026-12-01T00:00:00.000Z') },
    { ...f.snapshot, metadata: { ...f.snapshot.metadata, refundedAt: '2026-11-30T13:00:00.000Z' } },
    { ...f.snapshot, metadata: { ...f.snapshot.metadata, providerRefundId: 'another-native-id' } },
  ])
    expect(() => PaymentAggregate.restore(changed)).toThrow(ValidationError)
})
