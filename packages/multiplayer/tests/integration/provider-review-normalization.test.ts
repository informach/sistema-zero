import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import type { PurchasedAccessPolicy, PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { GrantEntitlementService } from '../../../members/src/application/grant-entitlement/grant-entitlement.service'
import { ManageEntitlementService } from '../../../members/src/application/manage-entitlement/manage-entitlement.service'
import { readPurchasedHostingBenefits } from '../../../members/src/domain/entitlement/hosting-snapshot-benefits'
import { capturePurchaseContract } from '../../../members/src/domain/entitlement/purchase-contract'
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
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'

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

async function fixture(recurring = false, hosting = true) {
  const accountId = randomUUID(),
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
      amount: Money.fromCents(9700),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(randomUUID()),
      metadata,
    })
    payment.registerProviderCharge({ providerPaymentId: nativeId() })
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
    items: [
      {
        productId: randomUUID(),
        sku: 'studio',
        name: 'Estúdio',
        kind: 'tool',
        isPrimary: true,
        fulfillment: {
          accessType: 'course',
          courseRef: 'studio',
          studioHosting: { version: 1, singlePlayer: hosting, multiplayer: hosting },
        },
      },
    ],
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
      const normalized = await scope.hosting.normalize()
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
      await scope.hosting.normalize()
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
  true,
  false,
])('a valid old normalizer cannot authorize a reviewed source and cannot overwrite its replacement, positive: %s', async (hosting) => {
  const f = await fixture(false, hosting)
  await f.warn()
  const input = await f.observe()
  await f.unit.run(input, async (scope) => {
    await f.prepared.apply(scope)
  })
  const row = await new DrizzleEntitlementRepository(members.db).findByIdempotencyKey(
    `payment:${f.source.id}:${f.fulfillment.items[0]?.productId}`,
  )
  if (!row) throw new Error('Expected actual entitlement')
  const snapshot = row.toSnapshot().snapshot
  const source = { kind: 'purchase' as const, id: `${f.source.id}:entitlement:${row.id}` }
  // Exact previous writer protocol: correct owner, contract/benefits and current financial hash,
  // but v1 ignored the captured provider warning when constructing its positive interval.
  const dependencies = [
    {
      kind: 'normalizer' as const,
      id: 'hosting',
      version: 1,
      hash: digest('financial-hosting-normalizer-v1'),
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
  await members.db.transaction((tx) =>
    new DrizzleHostingSourceStore(tx, { accountId: f.accountId, source }, f.clock).write(proposal),
  )
  const policies = new DrizzleStudioHostingPolicyRepository(members.db)
  const original = await policies.resolve(f.binding, f.clock)
  expect(original.multiplayer.allowed).toBe(false)
  expect(original.multiplayer.reason).toBe(hosting ? 'SERVICE_UNAVAILABLE' : 'HOSTING_UNAVAILABLE')
  const replacement = await f.apply()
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
