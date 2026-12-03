import { expect, test } from 'bun:test'
import { FinancialPurchaseDeliverySchema } from './financial-purchase-delivery'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceFacts,
} from './financial-source-snapshot'
import {
  PurchasedFinancialCaptureConflictError,
  verifyPurchasedFinancialCapture,
  verifyRecoverablePurchasedCapture,
} from './purchased-financial-capture'
import {
  type PurchasedOfferSnapshotV2,
  purchasedOfferFingerprint,
} from './purchased-offer-snapshot'

async function fixture(recurring = false) {
  const paymentId = crypto.randomUUID(),
    contractId = crypto.randomUUID(),
    source = {
      kind: recurring ? ('subscription' as const) : ('payment' as const),
      id: recurring ? crypto.randomUUID() : paymentId,
    },
    offerId = crypto.randomUUID(),
    now = '2026-12-01T12:00:00.000Z',
    commercial: PurchasedOfferSnapshotV2 = {
      version: 2,
      offerId,
      offerSlug: 'original-commercial',
      pricingMode: recurring ? 'subscription' : 'one_time',
      billingIntervalMonths: recurring ? 1 : null,
      accessMode: recurring ? 'billing_cycle' : 'fixed',
      accessDurationValue: recurring ? null : 6,
      accessDurationUnit: recurring ? null : 'months',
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
        offerSlug: 'original-commercial',
        advertisedAccessDays: null,
        items: [
          {
            productId: crypto.randomUUID(),
            sku: 'studio',
            name: 'Estúdio',
            kind: 'tool',
            isPrimary: true,
            fulfillment: {
              accessType: 'course',
              courseRef: 'studio',
              studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
            },
          },
        ],
      },
    },
    facts: FinancialSourceFacts = {
      source,
      consumerId: 'actual-money-owner',
      status: recurring ? 'CANCELED' : 'PAID',
      billingIntervalMonths: recurring ? 1 : null,
      renewalStoppedAt: recurring ? now : null,
      purchaseContract: {
        version: 1,
        id: contractId,
        hash: await purchasedOfferFingerprint(commercial),
      },
      ...(recurring ? { initialPaymentId: paymentId } : {}),
      captures: [
        {
          paymentId,
          providerPaymentId: '391',
          state: 'PAID',
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: '2026-11-30T12:00:00.000Z',
          refundedAt: null,
          ledgerConfirmed: true,
          billingPeriod: recurring
            ? { startsAt: '2026-11-30T12:00:00.000Z', endsAt: '2026-12-30T12:00:00.000Z' }
            : null,
        },
      ],
    }
  const input = {
    source,
    expectedConsumerId: facts.consumerId,
    purchaseContractId: contractId,
    initialPaymentId: paymentId,
    paymentId,
    commercial,
    clock: () => new Date(now),
  }
  async function observe() {
    const result = await captureFinancialSourceSnapshot(facts, {
      sourceVersion: 1,
      capturedAt: now,
    })
    return {
      version: 1 as const,
      reference: {
        version: 1 as const,
        eventId: crypto.randomUUID(),
        source,
        consumerId: facts.consumerId,
        sourceVersion: 1,
        snapshotHash: result.snapshotHash,
      },
      snapshot: result.snapshot,
      observedAt: now,
    }
  }
  return { facts, input, observe, paymentId, commercial, now }
}

test('initial role unknown cannot use the first paid item or caller-selected id as proof', async () => {
  const f = await fixture(true)
  delete f.facts.initialPaymentId
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'INITIAL_CAPTURE_UNAVAILABLE',
  })
})

test('the proved initial role can be pending while a later full-price cycle qualifies on its own', async () => {
  const f = await fixture(true),
    laterId = crypto.randomUUID()
  f.facts.captures[0]!.paymentId = laterId
  f.input.paymentId = laterId
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment.kind).toBe(
    'PAID',
  )
  await expect(
    verifyPurchasedFinancialCapture(await f.observe(), {
      ...f.input,
      initialPaymentId: laterId,
    }),
  ).rejects.toBeInstanceOf(PurchasedFinancialCaptureConflictError)
})

test.each([
  false,
  true,
])('actual owned cash is qualified under the frozen original contract; recurring: %s', async (recurring) => {
  const f = await fixture(recurring),
    result = await verifyPurchasedFinancialCapture(await f.observe(), f.input)
  expect(result.assessment).toEqual({
    kind: 'PAID',
    paymentId: f.paymentId,
    paidAt: f.facts.captures[0]!.paidAt!,
    billingPeriod: f.facts.captures[0]!.billingPeriod,
  })
  expect(result.observation.snapshot.facts.status).toBe(recurring ? 'CANCELED' : 'PAID')
})

test.each([
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const)('source unavailable %s is not authoritative zero or qualified cash', async (unavailable) => {
  const f = await fixture()
  f.facts.unavailable = unavailable
  f.facts.captures = []
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'SOURCE_UNAVAILABLE',
  })
})

test('pending and refunded sources do not qualify the old paid notice', async () => {
  for (const status of ['PENDING', 'REFUNDED'] as const) {
    const f = await fixture()
    f.facts.status = status
    if (status === 'PENDING') f.facts.captures = []
    else {
      f.facts.captures[0]!.state = 'REFUNDED'
      f.facts.captures[0]!.refundedAt = f.now
    }
    expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
      kind: 'REVIEW',
      reason: status === 'PENDING' ? 'CAPTURE_MISSING' : 'CAPTURE_NOT_PAID',
    })
  }
})

test('an old paid label without a native charge identity does not qualify a first delivery', async () => {
  const f = await fixture()
  f.facts.captures[0]!.providerPaymentId = null
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'CAPTURE_IDENTITY_UNAVAILABLE',
  })
})

test.each([
  'missing',
  'amount',
  'ledger',
  'time',
  'future',
  'period',
] as const)('unproven recurring capture %s remains review', async (kind) => {
  const f = await fixture(true),
    capture = f.facts.captures[0]!
  const reason = {
    missing: 'CAPTURE_MISSING',
    amount: 'CAPTURE_AMOUNT_MISMATCH',
    ledger: 'CAPTURE_UNCONFIRMED',
    time: 'CAPTURE_TIME_UNAVAILABLE',
    future: 'CAPTURE_TIME_UNAVAILABLE',
    period: 'CAPTURE_PERIOD_UNAVAILABLE',
  } as const
  if (kind === 'missing') capture.paymentId = crypto.randomUUID()
  if (kind === 'amount') capture.amountInCents = '9699'
  if (kind === 'ledger') capture.ledgerConfirmed = false
  if (kind === 'time') capture.paidAt = null
  if (kind === 'future') capture.paidAt = '2026-12-02T12:00:00.000Z'
  if (kind === 'period') capture.billingPeriod = null
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: reason[kind],
  })
})

test('source, consumer, contract, commercial body and exact initial identity are bound before qualification', async () => {
  const f = await fixture(),
    observation = await f.observe()
  for (const patch of [
    { source: { kind: 'payment' as const, id: crypto.randomUUID() } },
    { expectedConsumerId: 'another-owner' },
    { purchaseContractId: crypto.randomUUID() },
    { initialPaymentId: crypto.randomUUID() },
    { commercial: { ...f.commercial, termsVersion: 'mutated-terms' } },
    {
      commercial: {
        ...f.commercial,
        purchaseFulfillment: { ...f.commercial.purchaseFulfillment, items: [] },
      },
    },
  ])
    await expect(
      verifyPurchasedFinancialCapture(observation, { ...f.input, ...patch }),
    ).rejects.toThrow()
  const subscription = await fixture(true)
  subscription.facts.billingIntervalMonths = 2
  await expect(
    verifyPurchasedFinancialCapture(await subscription.observe(), subscription.input),
  ).rejects.toBeInstanceOf(PurchasedFinancialCaptureConflictError)
})

test('coupon is initial only and an unqualified credit does not become money', async () => {
  const f = await fixture(true)
  f.commercial.discountCents = 1000
  f.commercial.couponCode = 'ORIGINAL'
  f.commercial.chargedPriceCents = 8700
  f.facts.purchaseContract!.hash = await purchasedOfferFingerprint(f.commercial)
  f.facts.captures[0]!.amountInCents = '8700'
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment.kind).toBe(
    'PAID',
  )
  const later = crypto.randomUUID()
  f.facts.captures[0]!.paymentId = later
  f.input.paymentId = later
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'CAPTURE_AMOUNT_MISMATCH',
  })
  f.facts.captures[0]!.amountInCents = '9700'
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment.kind).toBe(
    'PAID',
  )
  f.input.paymentId = f.paymentId
  f.facts.captures[0]!.paymentId = f.paymentId
  f.commercial.discountCents = 0
  f.commercial.couponCode = null
  f.commercial.planChangeCreditCents = 1000
  f.facts.captures[0]!.amountInCents = '8700'
  f.facts.purchaseContract!.hash = await purchasedOfferFingerprint(f.commercial)
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'FINANCING_UNQUALIFIED',
  })
  f.input.paymentId = later
  f.facts.captures[0]!.paymentId = later
  f.facts.captures[0]!.amountInCents = '9700'
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment.kind).toBe(
    'PAID',
  )
})

test('a native retained allocation qualifies only its exact credit amount and initial cash', async () => {
  const f = await fixture(true)
  f.commercial.planChangeCreditCents = 1000
  f.commercial.chargedPriceCents = 8700
  f.facts.purchaseContract!.hash = await purchasedOfferFingerprint(f.commercial)
  const capture = f.facts.captures[0]!
  capture.amountInCents = '8700'
  capture.financing = {
    status: 'allocated',
    sourcePaymentId: crypto.randomUUID(),
    amountInCents: '1000',
    allocatedAt: '2026-11-30T11:59:00.000Z',
  }
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment.kind).toBe(
    'PAID',
  )
  capture.financing.amountInCents = '999'
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'FINANCING_UNQUALIFIED',
  })
  capture.financing = { status: 'unqualified' }
  expect((await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'FINANCING_UNQUALIFIED',
  })
  f.facts.captures.push({
    ...capture,
    paymentId: crypto.randomUUID(),
    providerPaymentId: '392',
    amountInCents: '9700',
    financing: undefined,
  })
  const recovered = (await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment
  expect(recovered.kind).toBe('PAID')
  if (recovered.kind === 'PAID') expect(recovered.paymentId).not.toBe(f.paymentId)
})

test('the original observation lease cannot be extended by waiting or changing the proof body', async () => {
  const f = await fixture(),
    observation = await f.observe()
  await expect(
    verifyPurchasedFinancialCapture(observation, {
      ...f.input,
      clock: () => new Date(Date.parse(f.now) + 15000),
    }),
  ).rejects.toThrow('vencida')
  await expect(
    verifyPurchasedFinancialCapture(
      {
        ...observation,
        snapshot: { ...observation.snapshot, capturedAt: '2026-11-30T12:00:00.000Z' },
      },
      f.input,
    ),
  ).rejects.toThrow()
})

test.each([
  'open',
  'closed',
  'future',
] as const)('owned provider review %s cannot qualify unknown or future money', async (mode) => {
  const f = await fixture(),
    capture = f.facts.captures[0]!
  capture.providerReview = {
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    paymentId: f.paymentId,
    consumerId: f.facts.consumerId,
    provider: 'EFI',
    method: 'BOLETO',
    providerPaymentId: '391',
    txid: null,
    amountInCents: '9700',
    currency: 'BRL',
    occurrences: [
      {
        id: crypto.randomUUID(),
        reason: 'MANUAL_SETTLEMENT',
        observedAt: '2026-12-01T11:59:59.000Z',
        resolution:
          mode === 'open'
            ? null
            : {
                kind: 'ACTUAL_PAYMENT',
                observedAt: mode === 'future' ? '2026-12-02T12:00:00.000Z' : f.now,
                paidAt: capture.paidAt!,
              },
      },
    ],
  }
  const result = await verifyPurchasedFinancialCapture(await f.observe(), f.input)
  if (mode === 'closed') expect(result.assessment.kind).toBe('PAID')
  else expect(result.assessment).toEqual({ kind: 'REVIEW', reason: 'CAPTURE_REVIEW' })
})

test('historically readable unsafe numeric amounts never round into proof of cash', async () => {
  const f = await fixture(),
    unsafe = Number.MAX_SAFE_INTEGER + 1
  f.commercial.listPriceCents = unsafe
  f.commercial.chargedPriceCents = unsafe
  f.facts.captures[0]!.amountInCents = String(unsafe)
  f.facts.purchaseContract!.hash = await purchasedOfferFingerprint(f.commercial)
  expect((await verifyPurchasedFinancialCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'COMMERCIAL_AMOUNT_UNSAFE',
  })
})

test('caller mutation during hashing cannot replace authority, commercial terms or the observed proof', async () => {
  const f = await fixture(),
    observation = await f.observe(),
    pending = verifyPurchasedFinancialCapture(observation, f.input)
  f.input.source.id = crypto.randomUUID()
  f.input.expectedConsumerId = 'foreign-owner'
  f.input.paymentId = crypto.randomUUID()
  f.commercial.termsVersion = 'mutated-after-call'
  observation.snapshot.facts.captures[0]!.amountInCents = '1'
  const checked = await pending
  expect(checked.assessment.kind).toBe('PAID')
  expect(checked.observation.snapshot.facts.captures[0]!.amountInCents).toBe('9700')
  expect(checked.observation.reference.consumerId).toBe('actual-money-owner')
})

test('verified future access periods retain their exact bounds without moving them to payment time', async () => {
  const f = await fixture(true),
    period = { startsAt: '2027-01-01T12:00:00.000Z', endsAt: '2027-02-01T12:00:00.000Z' }
  f.facts.captures[0]!.billingPeriod = period
  const result = await verifyPurchasedFinancialCapture(await f.observe(), f.input)
  expect(result.assessment).toMatchObject({
    kind: 'PAID',
    paidAt: '2026-11-30T12:00:00.000Z',
    billingPeriod: period,
  })
})

test('the delivery transports only the strict original receipt/reference, without caller-owned authority or observation bodies', async () => {
  const f = await fixture(),
    observation = await f.observe(),
    value = {
      version: 1 as const,
      contractId: f.input.purchaseContractId,
      initialPaymentId: f.paymentId,
      reference: observation.reference,
      commercial: f.commercial,
    }
  const parsed = FinancialPurchaseDeliverySchema.parse(value)
  expect(parsed).toEqual(value)
  parsed.commercial.purchaseFulfillment.items[0]!.name = 'Changed clone'
  expect(f.commercial.purchaseFulfillment.items[0]!.name).toBe('Estúdio')
  for (const invalid of [
    { ...value, expectedConsumerId: 'untrusted' },
    { ...value, accountId: crypto.randomUUID() },
    { ...value, observation },
    { ...value, version: 2 },
    { ...value, initialPaymentId: crypto.randomUUID() },
    { ...value, commercial: { ...value.commercial, version: 1 } },
    { ...value, commercial: {} },
    {
      ...value,
      reference: {
        ...value.reference,
        source: { ...value.reference.source, kind: 'subscription' },
      },
    },
    { ...value, commercial: { ...value.commercial, couponCode: 'é'.repeat(40000) } },
  ])
    expect(FinancialPurchaseDeliverySchema.safeParse(invalid).success).toBe(false)
})

test('recovery prefers a proved paid initial capture without treating array position or an older date as initial authority', async () => {
  const f = await fixture(true),
    initial = f.facts.captures[0]!
  f.facts.captures.unshift({
    ...structuredClone(initial),
    paymentId: crypto.randomUUID(),
    providerPaymentId: 'earlier-cycle',
    paidAt: '2026-11-29T12:00:00.000Z',
  })
  const checked = await verifyRecoverablePurchasedCapture(await f.observe(), f.input)
  expect(checked.assessment).toMatchObject({
    kind: 'PAID',
    paymentId: f.paymentId,
    paidAt: initial.paidAt,
  })
})

test('recovery chooses a deterministic independent paid cycle when initial money is refunded', async () => {
  const f = await fixture(true),
    initial = f.facts.captures[0]!
  initial.state = 'REFUNDED'
  initial.refundedAt = f.now
  const older = {
    ...structuredClone(initial),
    paymentId: '10000000-0000-4000-8000-000000000001',
    providerPaymentId: 'older-paid',
    state: 'PAID' as const,
    refundedAt: null,
    paidAt: '2026-11-29T12:00:00.000Z',
  }
  const tie = {
    ...older,
    paymentId: '20000000-0000-4000-8000-000000000002',
    providerPaymentId: 'same-date-other',
  }
  f.facts.captures.push(
    tie,
    {
      ...older,
      paymentId: crypto.randomUUID(),
      providerPaymentId: 'newer-paid',
      paidAt: '2026-11-30T12:00:00.000Z',
    },
    older,
  )
  const checked = await verifyRecoverablePurchasedCapture(await f.observe(), f.input)
  expect(checked.assessment).toMatchObject({
    kind: 'PAID',
    paymentId: older.paymentId,
    paidAt: older.paidAt,
    billingPeriod: older.billingPeriod,
  })
  expect(checked.observation.snapshot.facts.initialPaymentId).toBe(f.paymentId)
  f.facts.captures.reverse()
  expect((await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment).toEqual(
    checked.assessment,
  )
})

test('recovery cannot infer missing initial identity from an independently paid cycle', async () => {
  const f = await fixture(true)
  delete f.facts.initialPaymentId
  expect((await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'INITIAL_CAPTURE_UNAVAILABLE',
  })
})

test('recovery skips an unconfirmed independent cycle and preserves first-capture review if no money qualifies', async () => {
  const f = await fixture(true),
    initial = f.facts.captures[0]!
  initial.state = 'REFUNDED'
  initial.refundedAt = f.now
  f.facts.captures.push({
    ...structuredClone(initial),
    paymentId: crypto.randomUUID(),
    providerPaymentId: 'unconfirmed-cycle',
    state: 'PAID',
    refundedAt: null,
    ledgerConfirmed: false,
  })
  expect((await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'CAPTURE_NOT_PAID',
  })
})

test('a refunded one-time original never qualifies for recovery and unavailable is not an authoritative empty source', async () => {
  const f = await fixture(),
    capture = f.facts.captures[0]!
  f.facts.status = 'REFUNDED'
  capture.state = 'REFUNDED'
  capture.refundedAt = f.now
  expect(
    (await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment.kind,
  ).toBe('REVIEW')
  f.facts.captures = []
  f.facts.unavailable = 'SOURCE_BYTES_LIMIT'
  expect((await verifyRecoverablePurchasedCapture(await f.observe(), f.input)).assessment).toEqual({
    kind: 'REVIEW',
    reason: 'SOURCE_UNAVAILABLE',
  })
})

test('recoverable selection freezes authority and commercial terms before hashing yields', async () => {
  const f = await fixture(),
    observation = await f.observe(),
    pending = verifyRecoverablePurchasedCapture(observation, f.input)
  f.input.expectedConsumerId = 'body-changed'
  f.input.initialPaymentId = crypto.randomUUID()
  f.commercial.termsVersion = 'changed'
  observation.snapshot.facts.captures[0]!.amountInCents = '1'
  expect((await pending).assessment).toMatchObject({ kind: 'PAID', paymentId: f.paymentId })
})

test('recovery checks all 4096 owned captures once within the original proof budget', async () => {
  const f = await fixture(true),
    template = structuredClone(f.facts.captures[0]!)
  f.facts.captures = Array.from({ length: 4096 }, (_, index) => ({
    ...structuredClone(template),
    paymentId: index === 2048 ? f.paymentId : crypto.randomUUID(),
    providerPaymentId: `native-${index}`,
  }))
  const observation = await f.observe(),
    at = Date.now()
  const checked = await verifyRecoverablePurchasedCapture(observation, f.input)
  const duration = Date.now() - at
  expect(checked.assessment).toMatchObject({ kind: 'PAID', paymentId: f.paymentId })
  expect(duration).toBeLessThan(5000)
  console.info(`recoverable-capture: 4096 owned captures checked in ${duration}ms`)
})
