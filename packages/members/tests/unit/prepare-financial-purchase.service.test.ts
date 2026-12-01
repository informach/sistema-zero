import { expect, test } from 'bun:test'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceFacts,
  type FinancialSourceObservation,
  purchasedOfferFingerprint,
} from '@sistemazero/core/commerce'
import { PrepareFinancialPurchaseService } from '../../src/application/grant-entitlement/prepare-financial-purchase.service'
import {
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../src/domain/entitlement/financial-source.errors'
import { PurchaseContractInvalidError } from '../../src/domain/entitlement/purchase-contract'
import { financialPurchaseGrantFixture } from '../fixtures/financial-purchase-grant'

async function fixture(recurring = false) {
  const grant = financialPurchaseGrantFixture(recurring),
    calls: string[] = [],
    facts: FinancialSourceFacts = {
      source: { ...grant.financialPurchase.reference.source },
      consumerId: 'actual-money-owner',
      status: recurring ? 'ACTIVE' : 'PAID',
      billingIntervalMonths: recurring ? 1 : null,
      renewalStoppedAt: null,
      purchaseContract: {
        version: 1,
        id: grant.financialPurchase.contractId,
        hash: await purchasedOfferFingerprint(grant.financialPurchase.commercial),
      },
      ...(recurring ? { initialPaymentId: grant.paymentId } : {}),
      captures: [
        {
          paymentId: grant.paymentId,
          providerPaymentId: 'native-original-capture',
          state: 'PAID',
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: grant.paidAt,
          refundedAt: null,
          ledgerConfirmed: true,
          billingPeriod: grant.subscription?.billingPeriod ?? null,
        },
      ],
    },
    state: {
      active: boolean
      now: string
      observation?: FinancialSourceObservation
      auth?: () => Promise<void>
      refreshError?: boolean
    } = { active: true, now: grant.paidAt }
  async function observe(version = 1) {
    const capture = await captureFinancialSourceSnapshot(facts, {
      sourceVersion: version,
      capturedAt: state.now,
    })
    state.observation = {
      version: 1,
      reference: {
        version: 1,
        eventId: crypto.randomUUID(),
        source: { ...facts.source },
        consumerId: facts.consumerId,
        sourceVersion: version,
        snapshotHash: capture.snapshotHash,
      },
      snapshot: capture.snapshot,
      observedAt: state.now,
    }
    return state.observation
  }
  grant.financialPurchase.reference = { ...(await observe()).reference }
  const originalAccountId = grant.userId,
    originalContractId = grant.financialPurchase.contractId,
    context = { expectedConsumerId: 'actual-money-owner' },
    service = new PrepareFinancialPurchaseService({
      accounts: {
        async isActive(id) {
          calls.push('auth')
          expect(id).toBe(originalAccountId)
          await state.auth?.()
          return state.active
        },
      },
      authority: {
        async refresh(request, authority) {
          calls.push('financial')
          expect(request.accountId).toBe(originalAccountId)
          expect(request.contractId).toBe(originalContractId)
          expect(authority.expectedConsumerId).toBe('actual-money-owner')
          if (state.refreshError) throw new Error('controlled-financial-outage')
          return state.observation!
        },
      },
      clock: () => new Date(state.now),
    })
  return { grant, facts, state, observe, calls, context, service }
}

test('derives delivery authority from fresh exact cash after Auth, with a distinct delivery hash', async () => {
  for (const recurring of [false, true]) {
    const f = await fixture(recurring)
    f.grant.paidAt = '2029-01-01T12:00:00.000Z'
    if (f.grant.subscription)
      f.grant.subscription.billingPeriod = {
        startsAt: '2029-01-01T12:00:00.000Z',
        endsAt: '2029-02-01T12:00:00.000Z',
      }
    const prepared = await f.service.execute(f.grant, f.context)
    expect(f.calls).toEqual(['auth', 'financial'])
    expect(prepared.grant.paidAt).toBe('2026-12-01T12:00:00.000Z')
    expect(prepared.proposal.purchasedAt.toISOString()).toBe(prepared.grant.paidAt)
    expect(prepared.proposal.fulfillment).toEqual(
      f.grant.financialPurchase.commercial.purchaseFulfillment,
    )
    expect(prepared.application.contractHash).not.toBe(f.facts.purchaseContract!.hash)
    expect(prepared.application.observation.reference).toEqual(f.state.observation!.reference)
    if (recurring)
      expect(prepared.grant.subscription?.billingPeriod).toEqual(
        f.facts.captures[0]!.billingPeriod!,
      )
  }
})

test('invalid receipt or a body-selected consumer is refused before Auth or refresh', async () => {
  const f = await fixture()
  await expect(
    f.service.execute({ ...f.grant, offerRef: 'different' }, f.context),
  ).rejects.toBeInstanceOf(PurchaseContractInvalidError)
  await expect(
    f.service.execute(f.grant, { expectedConsumerId: 'body-owner' }),
  ).rejects.toBeInstanceOf(FinancialSourceConflictError)
  expect(f.calls).toHaveLength(0)
})

test('an inactive or missing account stops before financial authority', async () => {
  const f = await fixture()
  f.state.active = false
  await expect(f.service.execute(f.grant, f.context)).rejects.toBeInstanceOf(
    FinancialSourceConflictError,
  )
  expect(f.calls).toEqual(['auth'])
})

test('Auth failure, cancellation and financial failure leave preparation unavailable', async () => {
  for (const failure of ['auth', 'cancel', 'financial']) {
    const f = await fixture(),
      controller = new AbortController()
    f.state.auth = async () => {
      if (failure === 'auth') throw new Error('controlled-auth-outage')
      if (failure === 'cancel') controller.abort()
    }
    f.state.refreshError = failure === 'financial'
    await expect(
      f.service.execute(f.grant, { ...f.context, signal: controller.signal }),
    ).rejects.toBeInstanceOf(FinancialSourceUnavailableError)
    expect(f.calls).toEqual(failure === 'financial' ? ['auth', 'financial'] : ['auth'])
  }
})

test('refund observed after Auth cannot be turned back into a paid grant', async () => {
  const f = await fixture()
  f.state.auth = async () => {
    f.facts.status = 'REFUNDED'
    f.facts.captures[0]!.state = 'REFUNDED'
    f.facts.captures[0]!.refundedAt = f.state.now
    await f.observe(2)
  }
  await expect(f.service.execute(f.grant, f.context)).rejects.toBeInstanceOf(
    FinancialSourceUnavailableError,
  )
  expect(f.calls).toEqual(['auth', 'financial'])
})

test('unproved money, native identity, initial role or period cannot prepare an access grant', async () => {
  for (const failure of [
    'missing',
    'amount',
    'ledger',
    'native',
    'initial',
    'period',
    'unavailable',
  ]) {
    const f = await fixture(true)
    if (failure === 'missing') f.facts.captures = []
    if (failure === 'amount') f.facts.captures[0]!.amountInCents = '9600'
    if (failure === 'ledger') f.facts.captures[0]!.ledgerConfirmed = false
    if (failure === 'native') {
      f.facts.captures[0]!.providerPaymentId = null
      f.facts.captures[0]!.ledgerConfirmed = false
    }
    if (failure === 'initial') delete f.facts.initialPaymentId
    if (failure === 'period') f.facts.captures[0]!.billingPeriod = null
    if (failure === 'unavailable') {
      f.facts.captures = []
      f.facts.unavailable = 'CAPTURE_LIMIT'
    }
    await f.observe(2)
    await expect(f.service.execute(f.grant, f.context)).rejects.toBeInstanceOf(
      FinancialSourceUnavailableError,
    )
  }
})

test('a valid newer observation still must match the original commercial contract and source', async () => {
  for (const failure of [
    'contract-id',
    'contract-hash',
    'initial',
    'consumer',
    'source',
    'interval',
  ]) {
    const f = await fixture(true)
    if (failure === 'contract-id') f.facts.purchaseContract!.id = crypto.randomUUID()
    if (failure === 'contract-hash') f.facts.purchaseContract!.hash = 'b'.repeat(64)
    if (failure === 'initial') f.facts.initialPaymentId = crypto.randomUUID()
    if (failure === 'consumer') f.facts.consumerId = 'different-owner'
    if (failure === 'source') f.facts.source.id = crypto.randomUUID()
    if (failure === 'interval') f.facts.billingIntervalMonths = 12
    await f.observe(2)
    await expect(f.service.execute(f.grant, f.context)).rejects.toBeInstanceOf(
      ['consumer', 'source'].includes(failure)
        ? FinancialSourceUnavailableError
        : FinancialSourceConflictError,
    )
  }
})

test('a stale, expired or tampered observation cannot acquire a new lease during preparation', async () => {
  for (const failure of ['version', 'lease', 'hash']) {
    const f = await fixture()
    if (failure === 'version') {
      f.grant.financialPurchase.reference.sourceVersion = 2
      await f.observe(1)
    }
    if (failure === 'lease') f.state.now = '2026-12-01T12:01:00.000Z'
    if (failure === 'hash') f.state.observation!.snapshot.facts.captures[0]!.amountInCents = '9600'
    await expect(f.service.execute(f.grant, f.context)).rejects.toBeInstanceOf(
      FinancialSourceUnavailableError,
    )
  }
})

test('the caller cannot mutate account, commercial data or consumer context while Auth is pending', async () => {
  const f = await fixture(),
    originalAccountId = f.grant.userId,
    originalName = f.grant.purchaseFulfillment.items[0]!.name
  f.state.auth = async () => {
    f.grant.userId = crypto.randomUUID()
    f.grant.purchaseFulfillment.items[0]!.name = 'Changed while waiting'
    f.grant.financialPurchase.commercial.purchaseFulfillment.items[0]!.name = 'Changed original'
    f.context.expectedConsumerId = 'forged-during-auth'
  }
  const prepared = await f.service.execute(f.grant, f.context)
  expect(prepared.application.accountId).toBe(originalAccountId)
  expect(prepared.application.expectedConsumerId).toBe('actual-money-owner')
  expect(prepared.proposal.fulfillment.items[0]?.name).toBe(originalName)
  expect(prepared.grant.purchaseFulfillment.items[0]?.name).toBe(originalName)
})

test('a later independently paid cycle can qualify without promoting it to the original capture', async () => {
  const f = await fixture(true),
    originalInitialId = f.grant.financialPurchase.initialPaymentId,
    laterPaymentId = crypto.randomUUID()
  f.grant.paymentId = laterPaymentId
  f.facts.captures[0]!.paymentId = laterPaymentId
  await f.observe(2)
  const prepared = await f.service.execute(f.grant, f.context)
  expect(prepared.assessment.paymentId).toBe(laterPaymentId)
  expect(prepared.grant.financialPurchase.initialPaymentId).toBe(originalInitialId)
  expect(prepared.proposal.source.id).toBe(f.facts.source.id)
})
