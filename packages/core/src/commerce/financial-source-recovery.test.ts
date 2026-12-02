import { expect, test } from 'bun:test'
import {
  FinancialSourceRecoveryRequestSchema,
  type FinancialSourceRecoveryResult,
  FinancialSourceRecoveryResultSchema,
  readFinancialSourceRecoveryResult,
} from './financial-source-recovery'

function fixture() {
  const sourceId = crypto.randomUUID(),
    offerId = crypto.randomUUID()
  const reference = {
    version: 1,
    eventId: crypto.randomUUID(),
    source: { kind: 'payment', id: sourceId },
    consumerId: 'actual-owner',
    sourceVersion: 1,
    snapshotHash: 'a'.repeat(64),
  }
  const result = FinancialSourceRecoveryResultSchema.parse({
    version: 1,
    status: 'resolved',
    accountId: crypto.randomUUID(),
    receipt: {
      version: 1,
      contractId: crypto.randomUUID(),
      initialPaymentId: sourceId,
      reference,
      commercial: {
        version: 2,
        offerId,
        offerSlug: 'original',
        pricingMode: 'one_time',
        billingIntervalMonths: null,
        accessMode: 'fixed',
        accessDurationValue: 6,
        accessDurationUnit: 'months',
        listPriceCents: 9700,
        couponCode: null,
        discountCents: 0,
        chargedPriceCents: 9700,
        currency: 'BRL',
        guaranteeDays: 7,
        termsVersion: 'original-terms',
        purchaseFulfillment: {
          version: 1,
          offerId,
          offerSlug: 'original',
          advertisedAccessDays: null,
          items: [
            {
              productId: crypto.randomUUID(),
              sku: 'original',
              name: 'Original',
              kind: 'course',
              isPrimary: true,
              fulfillment: { accessType: 'course', courseRef: 'original' },
            },
          ],
        },
      },
    },
  })
  if (result.status !== 'resolved') throw new Error('Expected a controlled resolved contract')
  return { result, request: { reference: result.receipt.reference } }
}

test('recovery returns the original commercial contract without a money observation or access decision', () => {
  const f = fixture(),
    result = readFinancialSourceRecoveryResult(f.result, f.request, 'actual-owner')
  expect(result).toEqual(f.result)
  expect(result).not.toBe(f.result)
  expect(
    FinancialSourceRecoveryRequestSchema.safeParse({ ...f.request, accountId: crypto.randomUUID() })
      .success,
  ).toBe(false)
  expect(FinancialSourceRecoveryResultSchema.safeParse({ ...f.result, active: true }).success).toBe(
    false,
  )
})

test.each([
  'original-required',
  'source-binding-required',
  'buyer-required',
])('pending state %s cannot contain invented buyer or receipt', (status) => {
  const f = fixture(),
    result = {
      version: 1,
      status,
      reference: f.request.reference,
    } satisfies FinancialSourceRecoveryResult
  expect(readFinancialSourceRecoveryResult(result, f.request, 'actual-owner')).toEqual(result)
  expect(
    FinancialSourceRecoveryResultSchema.safeParse({ ...result, accountId: f.result.accountId })
      .success,
  ).toBe(false)
  expect(
    FinancialSourceRecoveryResultSchema.safeParse({ ...result, receipt: f.result.receipt }).success,
  ).toBe(false)
})

test.each([
  { consumerId: 'forged' },
  { sourceVersion: 0 },
  { eventId: crypto.randomUUID() },
  { snapshotHash: 'b'.repeat(64) },
  { source: { kind: 'payment', id: crypto.randomUUID() } },
])('recovery response cannot retarget or regress the financial source: %p', (change) => {
  const f = fixture()
  const value = {
    version: 1,
    status: 'original-required',
    reference: { ...f.request.reference, ...change },
  }
  expect(() => readFinancialSourceRecoveryResult(value, f.request, 'actual-owner')).toThrow()
})

test('newer authority may supersede the notice, but a caller cannot choose another financial consumer', () => {
  const f = fixture(),
    current = {
      ...f.request.reference,
      sourceVersion: 2,
      eventId: crypto.randomUUID(),
      snapshotHash: 'b'.repeat(64),
    }
  expect(
    readFinancialSourceRecoveryResult(
      { version: 1, status: 'buyer-required', reference: current },
      f.request,
      'actual-owner',
    ),
  ).toMatchObject({ reference: current })
  expect(() => readFinancialSourceRecoveryResult(f.result, f.request, 'forged-owner')).toThrow()
})

test('V1/unknown originals and oversized UTF-8 contracts are not upgraded or truncated', () => {
  const f = fixture()
  const commercial = f.result.receipt.commercial
  expect(
    FinancialSourceRecoveryResultSchema.safeParse({
      ...f.result,
      receipt: { ...f.result.receipt, commercial: { ...commercial, version: 1 } },
    }).success,
  ).toBe(false)
  expect(
    FinancialSourceRecoveryResultSchema.safeParse({
      ...f.result,
      receipt: {
        ...f.result.receipt,
        commercial: { ...commercial, couponCode: '🧡'.repeat(20000) },
      },
    }).success,
  ).toBe(false)
})
