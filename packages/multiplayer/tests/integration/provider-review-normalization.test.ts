import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import type {
  FinancialSourceUnavailableReason,
  PurchasedAccessPolicy,
  PurchaseFulfillmentSnapshot,
} from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { GrantEntitlementService } from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { readPurchasedHostingBenefits } from '../../../members/src/domain/entitlement/hosting-snapshot-benefits'
import { capturePurchaseContract } from '../../../members/src/domain/entitlement/purchase-contract'
import type { EntitlementAdminUnitOfWork } from '../../../members/src/domain/ports/entitlement-admin-transaction.port'
import {
  assertHostingSourceSnapshot,
  HostingSourceUnavailableError,
} from '../../../members/src/domain/studio/hosting-source-state'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAdminUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleFinancialSourceUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleGrantEntitlementUnitOfWork } from '../../../members/src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzleHostingSourceStore } from '../../../members/src/infrastructure/persistence/drizzle/hosting-source.store'
import { DrizzlePurchaseContractRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { DrizzleStudioHostingPolicyRepository } from '../../../members/src/infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { HandleBoletoNotificationService } from '../../../payments/src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleSubscriptionNotificationService } from '../../../payments/src/application/handle-subscription-notification/handle-subscription-notification.service'
import { buildCyclePayment } from '../../../payments/src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../../payments/src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { parseCreatedCharge } from '../../../payments/src/infrastructure/gateways/efi/efi-creation-observation'
import { createDbConnection as createPaymentsConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../../payments/src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../../payments/src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleWebhookInbox } from '../../../payments/src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { FakePixGateway, silentLogger } from '../../../payments/tests/fakes/in-memory'
import { appendControlledFinancialCaptures } from '../../../payments/tests/helpers/financial-capacity'
import {
  type NativeRefundMode,
  nativeRefundPipelineFixture,
} from '../../../payments/tests/helpers/native-refund-pipeline'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

async function rejection(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected the attempted write to reject')
}

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  members: ReturnType<typeof createDbConnection>,
  money: ReturnType<typeof createPaymentsConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const url = assertDisposableEnvironment(process.env).databaseUrl
    members = createDbConnection(url, { max: 3 })
    money = createPaymentsConnection(url, { max: 3 })
    await migrate(money.db, {
      migrationsFolder: resolve(
        import.meta.dir,
        '../../../payments/src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await Promise.all([members?.close(), money?.close()])
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await Promise.all([members?.close(), money?.close()])
  } finally {
    await rig?.dispose()
  }
})
const nativeId = () => BigInt(`0x${randomUUID().replaceAll('-', '')}`).toString()
const digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')

async function fixture(
  recurring = false,
  hosting = true,
  ownerId?: string,
  oneTimeMethod: 'BOLETO' | 'PIX' = 'BOLETO',
  productCount = 1,
) {
  if (!Number.isInteger(productCount) || productCount < 1 || productCount > 128)
    throw new Error('Invalid controlled product count')
  const accountId = ownerId ?? randomUUID(),
    consumerId = 'review-financial-owner',
    payments = new DrizzlePaymentRepository(money.db),
    subscriptions = new DrizzleSubscriptionRepository(money.db),
    journal = new DrizzleFinancialSourceJournal(money.db),
    providerId = nativeId(),
    metadata = { purchaseContractId: randomUUID(), purchaseContractHash: 'a'.repeat(64) }
  const parent = recurring
    ? SubscriptionAggregate.create({
        consumerId,
        amount: Money.fromCents(9700),
        card: { brand: 'visa', last4: '4242' },
        providerPlanId: '3',
        intervalMonths: 1,
        idempotencyKey: IdempotencyKey.create(randomUUID()),
        metadata,
      })
    : null
  if (parent) {
    parent.registerProviderSubscription(providerId)
    parent.activate()
    await subscriptions.save(parent)
  }
  const firstPaidAt = new Date(Date.now() - 10 * 86_400_000)
  const period = {
    startsAt: firstPaidAt.toISOString(),
    endsAt: addUtcCalendarMonths(firstPaidAt, 1).toISOString(),
  }
  const secondPaidAt = new Date(firstPaidAt.getTime() + 5 * 86_400_000)
  const secondPeriod = {
    startsAt: secondPaidAt.toISOString(),
    endsAt: addUtcCalendarMonths(secondPaidAt, 1).toISOString(),
  }
  let payment: PaymentAggregate
  if (parent) {
    payment = buildCyclePayment({
      subscription: parent,
      chargeId: nativeId(),
      status: 'PAID',
      paidAt: firstPaidAt,
      cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
    })
  } else {
    payment = PaymentAggregate.create({
      consumerId,
      amount: Money.fromCents(oneTimeMethod === 'PIX' ? 1000 : 9700),
      method: oneTimeMethod === 'PIX' ? PaymentMethod.pix() : PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(randomUUID()),
      metadata,
    })
    const txid = payment.id.replaceAll('-', '')
    payment.registerProviderCharge(
      oneTimeMethod === 'PIX'
        ? { providerPaymentId: txid, txid }
        : { providerPaymentId: nativeId() },
    )
    payment.markPaid(firstPaidAt)
  }
  await payments.save(payment)
  const source = parent
    ? { kind: 'subscription' as const, id: parent.id }
    : { kind: 'payment' as const, id: payment.id }
  if (parent && payment.providerPaymentId) {
    await subscriptions.recordPaidCycle({
      subscriptionId: parent.id,
      consumerId,
      provider: 'EFI',
      providerSubscriptionId: providerId,
      chargeId: payment.providerPaymentId,
      paidAt: payment.paidAt ?? undefined,
    })
    const second = buildCyclePayment({
      subscription: parent,
      chargeId: nativeId(),
      status: 'PAID',
      paidAt: secondPaidAt,
      cycleAccess: {
        version: 1,
        kind: 'VERIFIED_PERIOD',
        period: secondPeriod,
      },
    })
    await payments.save(second)
    if (!second.providerPaymentId) throw new Error('Expected second capture')
    await subscriptions.recordPaidCycle({
      subscriptionId: parent.id,
      consumerId,
      provider: 'EFI',
      providerSubscriptionId: providerId,
      chargeId: second.providerPaymentId,
      paidAt: second.paidAt ?? undefined,
    })
    payment = second
  }
  const fulfillment: PurchaseFulfillmentSnapshot = {
    version: 1,
    offerId: randomUUID(),
    offerSlug: `review-${randomUUID()}`,
    advertisedAccessDays: null,
    items: Array.from(
      { length: productCount },
      (_, index): PurchaseFulfillmentSnapshot['items'][number] => ({
        productId: randomUUID(),
        sku: index === 0 ? 'studio' : `studio-${index}`,
        name: index === 0 ? 'Estúdio' : `Estúdio ${index + 1}`,
        kind: 'tool',
        isPrimary: index === 0,
        fulfillment: {
          accessType: 'course',
          courseRef: 'studio',
          studioHosting: { version: 1, singlePlayer: hosting, multiplayer: hosting },
        },
      }),
    ),
  }
  const accessPolicy: PurchasedAccessPolicy = parent
    ? { mode: 'billing_cycle', durationValue: null, durationUnit: null }
    : { mode: 'fixed', durationValue: 6, durationUnit: 'months' }
  const contract = capturePurchaseContract({
    accountId,
    source,
    fulfillment,
    accessPolicy,
    termsVersion: 'provider-review-coverage-v1',
    billingIntervalMonths: parent ? 1 : null,
    purchasedAt: firstPaidAt,
  })
  const grant = new GrantEntitlementService({
    catalog: {
      async resolveOfferEntitlements() {
        throw new Error('Unexpected mutable catalog read')
      },
    },
    entitlements: new DrizzleEntitlementRepository(members.db),
    purchaseContracts: new DrizzlePurchaseContractRepository(members.db),
    unitOfWork: new DrizzleGrantEntitlementUnitOfWork(members.db),
    graceDays: 0,
    newId: randomUUID,
  })
  const prepared = await grant.prepare({
    userId: accountId,
    paymentId: payment.id,
    grantedAt: firstPaidAt,
    offerRef: fulfillment.offerSlug,
    purchaseFulfillment: fulfillment,
    purchaseTermsVersion: contract.proposal.termsVersion,
    accessPolicy,
    ...(parent
      ? { subscription: { subscriptionId: parent.id, intervalMonths: 1, billingPeriod: period } }
      : {}),
  })
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId,
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  const clock = () => new Date(),
    unit = new DrizzleFinancialSourceUnitOfWork(members.db, clock)
  async function observe() {
    const observed = await journal.observe(source, consumerId)
    return {
      accountId,
      expectedConsumerId: consumerId,
      contractHash: contract.contractHash,
      requested: observed.reference,
      observation: await journal.resolveCurrent(observed.reference, consumerId),
    }
  }
  async function apply(grantFirst = false) {
    return unit.run(await observe(), async (scope) => {
      if (grantFirst) await prepared.apply(scope)
      const normalized = await scope.normalizeRights()
      return { normalized, policy: await scope.hosting.project(binding) }
    })
  }
  async function warn() {
    const id = payment.providerPaymentId
    if (!id) throw new Error('Expected owned native identity')
    const gateway = new FakePixGateway()
    gateway.notificationChargeIds = [id]
    gateway.observeCreatedCharge = async (input) =>
      parseCreatedCharge(
        {
          data: {
            charge_id: id,
            custom_id: parent?.id ?? payment.id,
            total: 9700,
            items: [{ value: 9700, amount: 1 }],
            status: 'contested',
            payment: { method: parent ? 'credit_card' : 'banking_billet' },
          },
        },
        input.id,
      )
    const inbox = new DrizzleWebhookInbox(money.db)
    const handler = new HandleBoletoNotificationService(
      payments,
      gateway,
      inbox,
      silentLogger,
      new HandleSubscriptionNotificationService(
        subscriptions,
        payments,
        gateway,
        inbox,
        silentLogger,
      ),
    )
    expect(await handler.execute({ token: 'controlled-owned-receipt' })).toEqual({
      kind: 'REVIEW',
      reason: 'REFUND_REQUIRES_REVIEW',
    })
  }
  return {
    accountId,
    source,
    payment,
    payments,
    journal,
    fulfillment,
    contract,
    prepared,
    binding,
    clock,
    unit,
    observe,
    apply,
    warn,
    period,
    secondPeriod,
    firstPaidAt,
  }
}

async function makeUnavailable(
  f: Awaited<ReturnType<typeof fixture>>,
  reason: FinancialSourceUnavailableReason,
) {
  if (reason === 'PROVIDER_REVIEW_HISTORY_LIMIT') {
    for (let index = 0; index < 64; index++) {
      let payment = await f.payments.findById(f.payment.id)
      if (!payment?.paidAt || !payment.providerPaymentId) throw new Error('Expected owned source')
      const observation = {
        providerPaymentId: payment.providerPaymentId,
        localReference: payment.id,
        method: payment.method.type,
        currency: 'BRL' as const,
        amountInCents: payment.amount.amountInCents,
        status: 'PAID' as const,
        paidAt: payment.paidAt,
        reviewReason: 'MANUAL_SETTLEMENT' as const,
      }
      payment.recordProviderFinancialReview({ observation, observedAt: new Date() })
      await f.payments.save(payment)
      payment = await f.payments.findById(payment.id)
      if (!payment) throw new Error('Expected persisted source')
      const readStartedAt = new Date()
      payment.resolveManualProviderFinancialReview({
        observation: { ...observation, reviewReason: undefined },
        expectedVersion: payment.version,
        readStartedAt,
        observedAt: new Date(),
      })
      await f.payments.save(payment, { providerReadStartedAt: readStartedAt })
    }
    const payment = await f.payments.findById(f.payment.id)
    if (!payment) throw new Error('Expected retained history')
    payment.recordProviderFinancialReview({
      observation: {
        providerPaymentId: payment.providerPaymentId!,
        localReference: payment.id,
        method: payment.method.type,
        currency: 'BRL',
        amountInCents: payment.amount.amountInCents,
        status: 'REFUNDED',
        paidAt: null,
        reviewReason: 'REFUND_OBSERVED',
      },
      observedAt: new Date(),
    })
    await f.payments.save(payment)
  } else {
    if (f.source.kind !== 'subscription') throw new Error('Expected recurring capacity fixture')
    const total = reason === 'CAPTURE_LIMIT' ? 4097 : 3200
    await appendControlledFinancialCaptures(f.journal, {
      sourceId: f.source.id,
      consumerId: f.payment.consumerId,
      templatePaymentId: f.payment.id,
      total,
      reviewed: reason === 'SOURCE_BYTES_LIMIT',
    })
  }
  const current = await f.observe()
  expect(current.observation.snapshot.facts.unavailable).toBe(reason)
  expect(current.observation.snapshot.facts.captures).toEqual([])
}

test.each([
  ['PROVIDER_REVIEW_HISTORY_LIMIT', false],
  ['PROVIDER_REVIEW_HISTORY_LIMIT', true],
  ['CAPTURE_LIMIT', false],
  ['CAPTURE_LIMIT', true],
  ['SOURCE_BYTES_LIMIT', false],
  ['SOURCE_BYTES_LIMIT', true],
] as const)(
  'unavailable source %s removes financial hosting and preserves independent restoration: %s',
  async (reason, restore) => {
    const f = await fixture(reason !== 'PROVIDER_REVIEW_HISTORY_LIMIT'),
      before = await f.apply(true)
    expect(before.value?.policy.multiplayer.allowed).toBe(true)
    const until = new Date(Date.now() + 3600_000)
    if (restore) {
      const row = await new DrizzleEntitlementRepository(members.db).findByIdempotencyKey(
        `${f.source.kind === 'subscription' ? 'subscription' : 'payment'}:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
      )
      if (!row) throw new Error('Expected actual entitlement')
      const admin = new ManageEntitlementService(
        new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
        new DrizzleEntitlementRepository(members.db),
      )
      await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
      await admin.execute({ id: row.id, actorId: randomUUID(), action: 'extend', expiresAt: until })
    }
    await makeUnavailable(f, reason)
    const after = await f.apply()
    expect(after.value?.normalized.hosting[0]?.status).toBe('review')
    expect(after.value?.policy.multiplayer.allowed).toBe(restore)
    expect(after.value?.policy.individual.allowed).toBe(restore)
    expect(after.value?.policy.multiplayer.effectiveEnd).toBe(restore ? until.toISOString() : null)
    expect(after.value?.policy.multiplayer.policyVersion).toBe(7)
    expect(after.value?.policy.multiplayer.rightsEpoch).toBeGreaterThan(
      before.value?.policy.multiplayer.rightsEpoch ?? 0,
    )
    const heads = await rig.db.sql`select s.snapshot from members.studio_hosting_source_heads h
    join members.studio_hosting_source_snapshots s using(source_kind,source_id,source_version)
    where h.account_id=${f.accountId} and h.source_kind in ('purchase','subscription')`
    expect(heads).toHaveLength(1)
    expect(heads[0]?.snapshot.dependencies).toContainEqual({
      kind: 'normalizer',
      id: 'hosting',
      version: 4,
      hash: digest('financial-hosting-normalizer-v4-shared-admin-context'),
    })
    const [events] = await rig.db
      .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.accountId}`
    const [projectionEvents] = await rig.db
      .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.binding.profileId}`
    expect(events?.n).toBeGreaterThan(1)
    expect(projectionEvents?.n).toBeGreaterThan(1)
    const replay = await f.apply()
    expect(replay.value?.policy.multiplayer.rightsEpoch).toBe(
      after.value?.policy.multiplayer.rightsEpoch,
    )
    expect(
      (
        await rig.db
          .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.accountId}`
      )[0]?.n,
    ).toBe(events?.n)
    expect(
      (
        await rig.db
          .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.binding.profileId}`
      )[0]?.n,
    ).toBe(projectionEvents?.n)
  },
  60000,
)

test('unavailability in one source preserves a separately paid source owned by the same account', async () => {
  const unavailable = await fixture(true),
    independent = await fixture(false, true, unavailable.accountId)
  await unavailable.apply(true)
  await independent.apply(true)
  await makeUnavailable(unavailable, 'CAPTURE_LIMIT')
  await independent.apply()
  const result = await unavailable.apply()
  expect(result.value?.normalized.hosting[0]?.status).toBe('review')
  expect(result.value?.policy.multiplayer.allowed).toBe(true)
  expect(result.value?.policy.multiplayer.effectiveEnd).toBe(
    addUtcCalendarMonths(independent.firstPaidAt, 6).toISOString(),
  )
}, 60000)

test('a current unavailable financial head cannot back a positive proposal even with the current normalizer identity', async () => {
  const f = await fixture(true)
  await f.apply(true)
  const [row] = await rig.db.sql`select s.snapshot from members.studio_hosting_source_heads h
    join members.studio_hosting_source_snapshots s using(source_kind,source_id,source_version)
    where h.account_id=${f.accountId} and h.source_kind='subscription'`
  const previous = assertHostingSourceSnapshot(row?.snapshot)
  await makeUnavailable(f, 'CAPTURE_LIMIT')
  const input = await f.observe()
  expect(await sqlRejection(f.unit.run(input, async () => undefined))).toMatchObject({
    code: '23503',
    constraint: 'entitlement_access_head_current_financial_fk',
  })
  await f.apply()
  const forged = await rejection(
    members.db.transaction((tx) =>
      new DrizzleHostingSourceStore(
        tx,
        { accountId: f.accountId, source: previous.definition.source },
        f.clock,
      ).write({
        definition: previous.definition,
        resolution: previous.resolution,
        dependencies: previous.dependencies.map((entry) =>
          entry.kind === 'payments'
            ? {
                ...entry,
                version: input.observation.reference.sourceVersion,
                hash: input.observation.reference.snapshotHash,
              }
            : entry,
        ),
      }),
    ),
  )
  expect(forged).toMatchObject({ code: 'HOSTING_SOURCE_CONFLICT' })
  const result = await new DrizzleStudioHostingPolicyRepository(members.db).resolve(
    f.binding,
    f.clock,
  )
  expect(result.multiplayer.allowed).toBe(false)
  expect(result.individual.allowed).toBe(false)
  expect(result.multiplayer.reason).toBe('SERVICE_UNAVAILABLE')
})

const nativeRefundMatrix: Array<[NativeRefundMode, boolean]> = (
  [
    'FULL',
    'PARTS',
    'RECEIPTS',
    'PARTIAL',
    'PENDING',
    'REJECTED',
    'UNDATED',
    'FUTURE',
    'DUPLICATE',
  ] as const
).flatMap((mode) => [
  [mode, false] as [NativeRefundMode, boolean],
  [mode, true] as [NativeRefundMode, boolean],
])

test.each(nativeRefundMatrix)(
  'native HTTP/worker refund %s reaches actual Members coverage, independent restoration: %s',
  async (mode, restore) => {
    const realFetch = globalThis.fetch
    try {
      const f = await fixture(false, true, undefined, 'PIX'),
        before = await f.apply(true),
        complete = ['FULL', 'PARTS', 'RECEIPTS'].includes(mode),
        until = new Date(Date.now() + 3600_000)
      expect(before.value?.policy.multiplayer.allowed).toBe(true)
      if (restore) {
        const row = await new DrizzleEntitlementRepository(members.db).findByIdempotencyKey(
          `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
        )
        if (!row) throw new Error('Expected real purchased entitlement')
        const admin = new ManageEntitlementService(
          new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
          new DrizzleEntitlementRepository(members.db),
        )
        await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
        await admin.execute({
          id: row.id,
          actorId: randomUUID(),
          action: 'extend',
          expiresAt: until,
        })
      }
      const native = await nativeRefundPipelineFixture({
        conn: money,
        repository: f.payments,
        payment: f.payment,
        mode,
      })
      await native.notify()
      expect(native.reads()).toBe(0)
      await native.worker().tick()
      expect(native.reads()).toBe(complete ? 2 : 1)
      const stored = await f.payments.findById(f.payment.id)
      expect(stored?.status).toBe(complete ? 'REFUNDED' : 'PAID')
      expect(stored?.refundOperation).toBeNull()
      expect(stored?.providerFinancialReviewPending).toBe(!complete)
      const after = await f.apply(),
        policy = after.value?.policy
      expect(policy?.multiplayer.allowed).toBe(restore)
      expect(policy?.multiplayer.effectiveEnd).toBe(
        restore ? until.toISOString() : complete ? native.refundedAt.toISOString() : null,
      )
      // A proven past financial interval has the approved one-year individual grace.
      // An unresolved capture does not invent an interval or such a grace period.
      expect(policy?.individual.allowed).toBe(restore || complete)
      expect(policy?.individual.effectiveEnd).toBe(
        restore
          ? addUtcCalendarMonths(until, 12).toISOString()
          : complete
            ? addUtcCalendarMonths(native.refundedAt, 12).toISOString()
            : null,
      )
      expect(policy?.multiplayer.rightsEpoch).toBeGreaterThan(
        before.value?.policy.multiplayer.rightsEpoch ?? 0,
      )
      const counts = async () =>
        (
          await money.sql`select count(*) filter(where event_name='payment.paid')::int paid,
      count(*) filter(where event_name='payment.refunded')::int refunded from payments.outbox where aggregate_id=${f.payment.id}`
        )[0]
      expect(await counts()).toEqual({ paid: 1, refunded: complete ? 1 : 0 })
      native.control.mode = 'PAID'
      await native.notify()
      await native.worker().tick()
      const replay = await f.apply()
      expect(replay.value?.policy.multiplayer.rightsEpoch).toBe(policy?.multiplayer.rightsEpoch)
      expect(replay.value?.policy.multiplayer.allowed).toBe(restore)
      expect(replay.value?.policy.multiplayer.effectiveEnd).toBe(policy?.multiplayer.effectiveEnd)
      expect(await counts()).toEqual({ paid: 1, refunded: complete ? 1 : 0 })
      expect(
        native.calls
          .filter((call) => call.path !== '/oauth/token')
          .every((call) => call.method === 'GET'),
      ).toBe(true)
    } finally {
      globalThis.fetch = realFetch
    }
  },
  60000,
)

test('reviewing one actual paid cycle removes only its authority and advances execution atomically', async () => {
  const f = await fixture(true)
  const before = await f.apply(true)
  expect(before.value?.policy.multiplayer.effectiveEnd).toBe(f.secondPeriod.endsAt)
  await f.warn()
  const after = await f.apply()
  expect(after.value?.policy.multiplayer.allowed).toBe(true)
  expect(after.value?.policy.multiplayer.effectiveEnd).toBe(f.period.endsAt)
  expect(after.value?.policy.multiplayer.rightsEpoch).toBeGreaterThan(
    before.value?.policy.multiplayer.rightsEpoch ?? 0,
  )
  const current = await f.observe()
  expect(
    current.observation.snapshot.facts.captures.filter((item) => item.providerReview),
  ).toHaveLength(1)
  const replay = await f.apply()
  expect(replay.value?.policy.multiplayer.rightsEpoch).toBe(
    after.value?.policy.multiplayer.rightsEpoch,
  )
})

test('review rollback preserves all Members heads and a retry removes the old individual grace as well', async () => {
  const f = await fixture()
  await f.apply(true)
  const before = await rig.db
    .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_id`
  const [epoch] = await rig.db
    .sql`select rights_epoch from members.studio_hosting_projection where profile_id=${f.binding.profileId}`
  const [events] = await rig.db
    .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.accountId}`
  await f.warn()
  const input = await f.observe()
  let failure: unknown
  try {
    await f.unit.run(input, async (scope) => {
      await scope.normalizeRights()
      await scope.hosting.project(f.binding)
      throw new Error('Controlled rollback')
    })
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(Error)
  expect(
    await rig.db
      .sql`select source_kind,source_id,source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} order by source_id`,
  ).toEqual(before)
  expect(
    (
      await rig.db
        .sql`select rights_epoch from members.studio_hosting_projection where profile_id=${f.binding.profileId}`
    )[0]?.rights_epoch,
  ).toBe(epoch?.rights_epoch)
  expect(
    (
      await rig.db
        .sql`select count(*)::int n from members.hosting_outbox where aggregate_id=${f.accountId}`
    )[0]?.n,
  ).toBe(events?.n)
  const after = await f.apply()
  expect(after.value?.policy.multiplayer.allowed).toBe(false)
  expect(after.value?.policy.individual.allowed).toBe(false)
  expect(after.value?.policy.individual.effectiveEnd).toBeNull()
})

test('an independently audited restoration survives a provider review with its own exact deadline', async () => {
  const f = await fixture()
  await f.apply(true)
  const row = await new DrizzleEntitlementRepository(members.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!row) throw new Error('Expected actual entitlement')
  const admin = new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
    new DrizzleEntitlementRepository(members.db),
  )
  await admin.execute({ id: row.id, actorId: randomUUID(), action: 'revoke' })
  const until = new Date(Date.now() + 3600_000)
  await admin.execute({ id: row.id, actorId: randomUUID(), action: 'extend', expiresAt: until })
  const manual = await rig.db
    .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} and source_kind='manual'`
  await f.warn()
  const after = await f.apply()
  expect(after.value?.policy.multiplayer.allowed).toBe(true)
  expect(after.value?.policy.multiplayer.effectiveEnd).toBe(until.toISOString())
  expect(
    await rig.db
      .sql`select source_version,snapshot_hash from members.studio_hosting_source_heads where account_id=${f.accountId} and source_kind='manual'`,
  ).toEqual(manual)
})

test.each([
  [true, 1],
  [false, 1],
  [true, 2],
  [false, 2],
  [true, 3],
  [false, 3],
] as const)('an old partial writer cannot commit a reviewed source or replace its current normalization, positive: %s, version: %s', async (hosting, oldVersion) => {
  const f = await fixture(false, hosting)
  await f.warn()
  const input = await f.observe()
  expect(
    await sqlRejection(
      f.unit.run(input, async (scope) => {
        await f.prepared.apply(scope)
      }),
    ),
  ).toMatchObject({ code: '23514', constraint: 'entitlement_access_reconciliation_required' })
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  const replacement = await f.apply(true)
  const row = await new DrizzleEntitlementRepository(members.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!row) throw new Error('Expected actual entitlement')
  const snapshot = row.toSnapshot().snapshot
  const source = { kind: 'purchase' as const, id: `${f.source.id}:entitlement:${row.id}` }
  // Exact previous writer protocol: correct owner, contract/benefits and current financial hash,
  // Previous writers cannot renew a financial permission after the new capacity protocol.
  const dependencies = [
    {
      kind: 'normalizer' as const,
      id: 'hosting',
      version: oldVersion,
      hash: digest(`financial-hosting-normalizer-v${oldVersion}`),
    },
    { kind: 'admin' as const, id: row.id, version: 0, hash: digest([]) },
    {
      kind: 'benefits' as const,
      id: row.id,
      version: 0,
      hash: digest(await readPurchasedHostingBenefits(snapshot)),
    },
    {
      kind: 'payments' as const,
      id: f.source.id,
      version: input.observation.reference.sourceVersion,
      hash: input.observation.reference.snapshotHash,
    },
  ]
  const proposal = {
    definition: {
      version: 1 as const,
      accountId: f.accountId,
      source,
      beneficiary: { kind: 'account' as const },
      authority: {
        kind: 'entitlement' as const,
        entitlementId: row.id,
        ownerId: f.accountId,
        productId: row.snapshot.productId,
        origin: f.source,
        snapshotHash: digest(snapshot),
      },
      dependencyKeys: dependencies.map(({ kind, id }) => ({ kind, id })),
    },
    dependencies,
    resolution: {
      status: 'resolved' as const,
      effectiveAt: input.observation.snapshot.capturedAt,
      intervals: hosting
        ? [
            {
              startsAt: f.firstPaidAt.toISOString(),
              endsAt: addUtcCalendarMonths(f.firstPaidAt, 6).toISOString(),
              benefits: { singlePlayer: true, multiplayer: true },
            },
          ]
        : [],
    },
  }
  const policies = new DrizzleStudioHostingPolicyRepository(members.db)
  const original = await policies.resolve(f.binding, f.clock)
  expect(original.multiplayer.allowed).toBe(false)
  expect(original.multiplayer.reason).toBe(hosting ? 'SERVICE_UNAVAILABLE' : 'HOSTING_UNAVAILABLE')
  expect(replacement.value?.policy.multiplayer.reason).toBe(
    hosting ? 'SERVICE_UNAVAILABLE' : 'HOSTING_UNAVAILABLE',
  )
  let failure: unknown
  try {
    await members.db.transaction((tx) =>
      new DrizzleHostingSourceStore(tx, { accountId: f.accountId, source }, f.clock).write(
        proposal,
      ),
    )
  } catch (error) {
    failure = error
  }
  expect(failure).toMatchObject({ code: 'HOSTING_SOURCE_CONFLICT' })
  expect((await policies.resolve(f.binding, f.clock)).multiplayer.allowed).toBe(false)
})

const historicalCoursePolicies: Array<[string, unknown]> = [
  ['absent', undefined],
  ['null', null],
  ['scalar', 'not-a-policy'],
  ['future', { version: 2, subscriptionGraceDays: 3 }],
]
test.each(
  historicalCoursePolicies,
)('a historical recurring receipt with %s grace needs review and preserves an audited manual course window', async (_name, originalPolicy) => {
  const f = await fixture(true)
  // A real historical grant/contract predates financial heads. Only the new optional field is
  // removed/replaced to model receipts produced before the original grace was frozen.
  await new DrizzleGrantEntitlementUnitOfWork(members.db).run(f.accountId, (scope) =>
    f.prepared.apply(scope),
  )
  if (originalPolicy === undefined) {
    await rig.db
      .sql`update members.entitlements set snapshot=snapshot-'courseAccessPolicy' where user_id=${f.accountId}`
  } else {
    await rig.db
      .sql`update members.entitlements set snapshot=jsonb_set(snapshot,'{courseAccessPolicy}',${JSON.stringify(originalPolicy)}::jsonb) where user_id=${f.accountId}`
  }
  await f.apply()
  const [before] = await rig.db
    .sql`select h.entitlement_id,h.course_policy_version,d.status,d.interval_count,s.source_version,s.source_observed_at
    from members.entitlement_access_heads h join members.entitlement_access_definitions d on d.definition_hash=h.licensed_definition_hash
    join members.financial_entitlement_source_heads s on s.source_kind=h.source_kind and s.source_id=h.source_id where h.account_id=${f.accountId}`
  expect(before?.course_policy_version).toBeNull()
  expect(before).toMatchObject({ status: 'review', interval_count: 0 })
  const until = new Date(f.clock().getTime() + 3_600_000)
  if (!before?.entitlement_id) throw new Error('Historical course projection missing')
  await new ManageEntitlementService(
    new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
    new DrizzleEntitlementRepository(members.db),
  ).execute({
    id: String(before.entitlement_id),
    actorId: randomUUID(),
    action: 'extend',
    expiresAt: until,
  })
  const [after] = await rig.db
    .sql`select h.course_policy_version,l.status as licensed,m.status as manual,i.ends_at,s.source_version,s.source_observed_at
    from members.entitlement_access_heads h join members.entitlement_access_definitions l on l.definition_hash=h.licensed_definition_hash
    join members.entitlement_access_definitions m on m.definition_hash=h.manual_definition_hash
    join members.entitlement_access_intervals i on i.definition_hash=m.definition_hash
    join members.financial_entitlement_source_heads s on s.source_kind=h.source_kind and s.source_id=h.source_id where h.account_id=${f.accountId}`
  expect(after).toMatchObject({
    course_policy_version: null,
    licensed: 'review',
    manual: 'resolved',
  })
  expect(new Date(String(after?.ends_at)).toISOString()).toBe(until.toISOString())
  expect(after?.source_version).toBe(before?.source_version)
  expect(String(after?.source_observed_at)).toBe(String(before?.source_observed_at))
})

test('2800 actual ledger captures with disjoint future periods normalize without filling gaps inside the original proof lease', async () => {
  const f = await fixture(true)
  await appendControlledFinancialCaptures(f.journal, {
    sourceId: f.source.id,
    consumerId: f.payment.consumerId,
    templatePaymentId: f.payment.id,
    total: 2800,
    reviewed: false,
    disjointPeriodStartAt: f.secondPeriod.endsAt,
  })
  const input = await f.observe()
  expect(input.observation.snapshot.facts.unavailable).toBeUndefined()
  expect(input.observation.snapshot.facts.captures).toHaveLength(2800)
  const started = performance.now()
  const result = await f.unit.run(input, async (scope) => {
    await f.prepared.apply(scope)
    return scope.normalizeRights()
  })
  expect(result.value?.access).toHaveLength(1)
  const [stored] = await rig.db.sql`select d.interval_count,
      (select ends_at from members.entitlement_access_intervals i where i.definition_hash=d.definition_hash and starts_at<=clock_timestamp() order by starts_at desc limit 1) as current_end
    from members.entitlement_access_heads h join members.entitlement_access_definitions d on d.definition_hash=h.licensed_definition_hash where h.account_id=${f.accountId}`
  expect(stored?.interval_count).toBe(2799)
  expect(new Date(String(stored?.current_end)).toISOString()).toBe(f.secondPeriod.endsAt)
  console.info(
    `joint-normalization: 2800 captures and 2799 periods preserved in ${Math.round(performance.now() - started)}ms`,
  )
})

test('a 128-product source above the joint byte budget rolls back the whole delivery and retains recorded Payments evidence', async () => {
  const f = await fixture(true, true, undefined, 'BOLETO', 128)
  await appendControlledFinancialCaptures(f.journal, {
    sourceId: f.source.id,
    consumerId: f.payment.consumerId,
    templatePaymentId: f.payment.id,
    total: 2800,
    reviewed: false,
    disjointPeriodStartAt: f.secondPeriod.endsAt,
  })
  const input = await f.observe()
  expect(input.observation.snapshot.facts.unavailable).toBeUndefined()
  expect(input.observation.snapshot.facts.captures).toHaveLength(2800)
  const [definitionsBefore] = await rig.db.sql`select
    (select count(*)::int from members.entitlement_access_definitions) as definitions,
    (select count(*)::int from members.entitlement_access_intervals) as intervals`
  const normalizationStarted = performance.now()
  const failed = await rejection(
    f.unit.run(input, async (scope) => {
      await f.prepared.apply(scope)
      return scope.normalizeRights()
    }),
  )
  expect(failed).toBeInstanceOf(HostingSourceUnavailableError)
  const elapsed = performance.now() - normalizationStarted
  expect(elapsed).toBeLessThan(15_000)
  for (const table of [
    'entitlement_access_heads',
    'entitlement_access_snapshots',
    'studio_hosting_source_heads',
    'purchase_fulfillment_contracts',
    'financial_entitlement_source_heads',
  ])
    expect(
      await rig.db.sql.unsafe(`select 1 from members.${table} where account_id=$1`, [f.accountId]),
    ).toHaveLength(0)
  expect(
    await rig.db.sql`select 1 from members.entitlements where user_id=${f.accountId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select 1 from members.hosting_inbox where event_id=${input.observation.reference.eventId}`,
  ).toHaveLength(0)
  const [definitionsAfter] = await rig.db.sql`select
    (select count(*)::int from members.entitlement_access_definitions) as definitions,
    (select count(*)::int from members.entitlement_access_intervals) as intervals`
  expect(definitionsAfter).toEqual(definitionsBefore)
  expect(
    await rig.db.sql`select 1 from members.hosting_outbox where aggregate_id=${f.accountId}`,
  ).toHaveLength(0)
  const retained = await f.journal.resolveCurrent(input.requested, input.expectedConsumerId)
  expect(retained.reference).toEqual(input.observation.reference)
  expect(retained.snapshot.facts.captures).toHaveLength(2800)
  console.info(
    `joint-normalization: oversized 128-product batch refused before writes in ${Math.round(elapsed)}ms`,
  )
}, 20_000) // Includes fixture setup; the real financial proof remains fifteen seconds.

test('4096 captures may hit the source byte ceiling first and cannot masquerade as a known empty set', async () => {
  const f = await fixture(true)
  await f.apply(true)
  await appendControlledFinancialCaptures(f.journal, {
    sourceId: f.source.id,
    consumerId: f.payment.consumerId,
    templatePaymentId: f.payment.id,
    total: 4096,
    reviewed: false,
  })
  const input = await f.observe()
  expect(input.observation.snapshot.facts.unavailable).toBe('SOURCE_BYTES_LIMIT')
  expect(input.observation.snapshot.facts.captures).toHaveLength(0)
  const [money] = await rig.db
    .sql`select count(*)::int as n from payments.payments where subscription_id=${f.source.id}`
  expect(money?.n).toBe(4096)
  const applied = await f.apply()
  expect(applied.value?.normalized.access[0]?.licensed).toBe('review')
  expect(applied.value?.normalized.hosting[0]?.status).toBe('review')
  const [course] = await rig.db
    .sql`select d.status,d.interval_count from members.entitlement_access_heads h
    join members.entitlement_access_definitions d on d.definition_hash=h.licensed_definition_hash where h.account_id=${f.accountId}`
  expect(course).toMatchObject({ status: 'review', interval_count: 0 })
})

test.each([
  'financial-first',
  'admin-first',
] as const)('a real %s lock order preserves manual course and hosting authority across unavailable money', async (order) => {
  const f = await fixture(true)
  await f.apply(true)
  await makeUnavailable(f, 'CAPTURE_LIMIT')
  const input = await f.observe()
  const [owned] = await rig.db.sql`select id from members.entitlements where user_id=${f.accountId}`
  if (!owned?.id) throw new Error('Actual owned course missing')
  const second = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
    max: 1,
  })
  let entered!: () => void, release!: () => void
  const held = new Promise<void>((resolve) => {
      entered = resolve
    }),
    barrier = new Promise<void>((resolve) => {
      release = resolve
    })
  const realAdmin = new DrizzleEntitlementAdminUnitOfWork(second.db, f.clock)
  const pausedAdmin: EntitlementAdminUnitOfWork = {
    run(command, work) {
      return realAdmin.run(command, async (scope) => {
        entered()
        await barrier
        return work(scope)
      })
    },
  }
  const until = new Date(f.clock().getTime() + 3_600_000)
  const command = {
    id: String(owned.id),
    actorId: randomUUID(),
    action: 'extend' as const,
    expiresAt: until,
  }
  const work: Promise<unknown>[] = []
  try {
    const first =
      order === 'financial-first'
        ? f.unit.run(input, async (scope) => {
            entered()
            await barrier
            return scope.normalizeRights()
          })
        : new ManageEntitlementService(
            pausedAdmin,
            new DrizzleEntitlementRepository(members.db),
          ).execute(command)
    work.push(first)
    await Promise.race([
      held,
      first.then(() => {
        throw new Error('The real writer completed before acquiring its controlled lock')
      }),
    ])
    const competing =
      order === 'financial-first'
        ? new ManageEntitlementService(
            realAdmin,
            new DrizzleEntitlementRepository(members.db),
          ).execute(command)
        : f.unit.run(input, (scope) => scope.normalizeRights())
    work.push(competing)
    release()
    await Promise.all(work)
    const [current] = await rig.db
      .sql`select h.revision,h.admin_version,h.financial_version,l.status as licensed,m.status as manual,i.ends_at,
        (select count(*)::int from members.entitlement_admin_actions a where a.entitlement_id=h.entitlement_id) as actions
      from members.entitlement_access_heads h
      join members.entitlement_access_definitions l on l.definition_hash=h.licensed_definition_hash
      join members.entitlement_access_definitions m on m.definition_hash=h.manual_definition_hash
      join members.entitlement_access_intervals i on i.definition_hash=m.definition_hash where h.account_id=${f.accountId}`
    expect(Number(current?.revision)).toBe(3)
    expect(Number(current?.admin_version)).toBe(1)
    expect(Number(current?.financial_version)).toBe(input.observation.reference.sourceVersion)
    expect(current).toMatchObject({ licensed: 'review', manual: 'resolved', actions: 1 })
    expect(new Date(String(current?.ends_at)).toISOString()).toBe(until.toISOString())
    const decisions = await new DrizzleStudioHostingPolicyRepository(members.db).resolve(
      f.binding,
      f.clock,
    )
    expect(decisions.multiplayer.allowed).toBe(true)
    expect(decisions.multiplayer.effectiveEnd).toBe(until.toISOString())
  } finally {
    release()
    await Promise.allSettled(work)
    await second.close()
  }
}, 20_000)
