import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import {
  PAYMENTS_SOURCE_CONSUMER_HEADER,
  purchasedOfferFingerprint,
} from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { sql } from 'drizzle-orm'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication as createGatewayApp } from '../../../api-gateway/src/composition-root'
import { loadEnv as loadGatewayEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { financialNotificationRoute } from '../../../api-gateway/src/infrastructure/config/financial-grant-route'
import { fakeForwarder, silentLogger } from '../../../api-gateway/tests/helpers'
import { createGatewayClient } from '../../../funnel/src/lib/gateway-client'
import { handleGatewayPaymentWebhook } from '../../../funnel/src/server/webhook'
import { createFakeRepo } from '../../../funnel/tests/fakes/fake-db'
import { applyMembersHistory } from '../../../multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../../multiplayer/tests/helpers/rig'
import { sqlRejection } from '../../../multiplayer/tests/helpers/sql-error'
import { registerPaymentEventHandlers } from '../../../payments/src/application/event-handlers/payment-event-handlers'
import { buildCyclePayment } from '../../../payments/src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import type { PlanChangeCreditClaim } from '../../../payments/src/domain/payment/plan-change-credit'
import { SubscriptionAggregate } from '../../../payments/src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { InProcessEventPublisher } from '../../../payments/src/infrastructure/events/in-process-event-publisher'
import { DrizzleConsumerRepository } from '../../../payments/src/infrastructure/persistence/drizzle/consumer.repository'
import { createDbConnection as createPaymentsConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../../payments/src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../../payments/src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleWebhookDeliveryRepository } from '../../../payments/src/infrastructure/persistence/drizzle/webhook-delivery.repository'
import { WebhookDeliveryWorker } from '../../../payments/src/infrastructure/workers/webhook-delivery-worker'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { DeliverRecoveredFinancialPurchaseService } from '../../src/application/grant-entitlement/deliver-recovered-financial-purchase.service'
import { FinancialSourceNotificationWorker } from '../../src/application/grant-entitlement/financial-source-notification.worker'
import { GrantEntitlementService } from '../../src/application/grant-entitlement/grant-entitlement.service'
import { PrepareFinancialPurchaseService } from '../../src/application/grant-entitlement/prepare-financial-purchase.service'
import { ReceiveFinancialPurchaseService } from '../../src/application/grant-entitlement/receive-financial-purchase.service'
import { ReconcileFinancialSourceService } from '../../src/application/grant-entitlement/reconcile-financial-source.service'
import { ReconcileFulfilledFinancialSourceService } from '../../src/application/grant-entitlement/reconcile-fulfilled-financial-source.service'
import { ManageEntitlementService } from '../../src/application/manage-entitlement/manage-entitlement.service'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { normalizeFinancialCaptures } from '../../src/domain/entitlement/financial-coverage'
import {
  FinancialFinancingRequiredError,
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../src/domain/entitlement/financial-source.errors'
import {
  createMuralVisitorSnapshot,
  MURAL_GIFT_ACCESS,
} from '../../src/domain/entitlement/mural-visitor'
import type { FinancialSourceUnitOfWork } from '../../src/domain/ports/financial-source-transaction.port'
import { createFinancialPurchaseConsumer } from '../../src/financial-purchase-composition'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleEntitlementAccessReader } from '../../src/infrastructure/persistence/drizzle/entitlement-access.reader'
import { DrizzleEntitlementAdminUnitOfWork } from '../../src/infrastructure/persistence/drizzle/entitlement-admin.transaction'
import { DrizzleFinancialSourceUnitOfWork } from '../../src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleFinancialSourceNotificationQueue } from '../../src/infrastructure/persistence/drizzle/financial-source-notification-queue.repository'
import { DrizzleGrantEntitlementUnitOfWork } from '../../src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { financialPurchaseGrantFixture } from '../fixtures/financial-purchase-grant'
import { buildApp, signedWebhookHeaders, WEBHOOK_SECRET } from '../helpers'

async function rejected(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected a rejected financial transaction')
}

describe.skipIf(!process.env.MP_TEST_DATABASE_URL)(
  'first financial purchase in real owner SQL',
  () => {
    let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
      members: ReturnType<typeof createDbConnection>,
      other: ReturnType<typeof createDbConnection>,
      money: ReturnType<typeof createPaymentsConnection>
    beforeAll(async () => {
      rig = await createMultiplayerRig()
      try {
        await applyMembersHistory(rig.db.sql)
        const url = assertDisposableEnvironment(process.env).databaseUrl
        members = createDbConnection(url, { max: 1 })
        other = createDbConnection(url, { max: 1 })
        money = createPaymentsConnection(url, { max: 2 })
        await migrate(money.db, {
          migrationsFolder: resolve(
            import.meta.dir,
            '../../../payments/src/infrastructure/persistence/drizzle/migrations',
          ),
          migrationsTable: 'payments_migrations',
          migrationsSchema: 'drizzle',
        })
      } catch (error) {
        await Promise.all([members?.close(), other?.close(), money?.close()])
        await rig.dispose()
        throw error
      }
    }, 60_000)
    afterAll(async () => {
      try {
        await Promise.all([members?.close(), other?.close(), money?.close()])
      } finally {
        await rig?.dispose()
      }
    })

    async function recurringPayment(
      grant: ReturnType<typeof financialPurchaseGrantFixture>,
      paidAt: Date,
      credit?: PlanChangeCreditClaim,
      proveInitial = true,
    ) {
      const repository = new DrizzleSubscriptionRepository(money.db),
        payments = new DrizzlePaymentRepository(money.db)
      let parent = SubscriptionAggregate.create({
        ...(credit ? { id: credit.targetSubscriptionId } : {}),
        consumerId: 'actual-money-owner',
        amount: Money.fromCents(grant.financialPurchase.commercial.listPriceCents),
        ...(credit
          ? { firstChargeAmountInCents: grant.financialPurchase.commercial.chargedPriceCents }
          : {}),
        card: { brand: 'visa', last4: '4242' },
        providerPlanId: 'controlled-plan',
        intervalMonths: 1,
        idempotencyKey: IdempotencyKey.create(credit?.targetIdempotencyKey ?? crypto.randomUUID()),
        metadata: {
          accountUserId: grant.userId,
          ...(credit
            ? {
                planChangeCreditSource: credit.sourcePaymentId,
                planChangeId: credit.changeId,
                leadId: credit.targetLeadId,
              }
            : {}),
          purchaseContractId: grant.financialPurchase.contractId,
          purchaseContractHash: await purchasedOfferFingerprint(grant.financialPurchase.commercial),
        },
      })
      parent.prepareProviderCreation('SYNC', crypto.randomUUID())
      await repository.save(parent)
      parent = (await repository.findById(parent.id))!
      parent.startProviderCreation(crypto.randomUUID(), new Date())
      await repository.save(parent)
      parent = (await repository.findById(parent.id))!
      const nativeSubscription = `native-sub-${crypto.randomUUID()}`,
        nativeCharge = String(
          Number.parseInt(crypto.randomUUID().replaceAll('-', '').slice(0, 12), 16) + 1,
        )
      parent.registerProviderSubscription(nativeSubscription)
      if (credit) parent.registerFirstCharge(nativeCharge)
      if (proveInitial) parent.registerInitialProviderPayment(nativeCharge)
      parent.activate()
      await repository.save(parent)
      parent = (await repository.findById(parent.id))!
      const child = buildCyclePayment({
        subscription: parent,
        chargeId: nativeCharge,
        status: 'PENDING',
      })
      await payments.save(child)
      if (proveInitial)
        await repository.bindInitialPayment({
          subscriptionId: parent.id,
          consumerId: parent.consumerId,
          provider: parent.provider,
          providerSubscriptionId: nativeSubscription,
          providerPaymentId: nativeCharge,
          paymentId: child.id,
        })
      const stored = (await payments.findById(child.id))!
      stored.confirmSubscriptionChargePaid({
        subscriptionId: parent.id,
        provider: parent.provider,
        providerPaymentId: nativeCharge,
        amount: parent.chargeAmount(nativeCharge),
        paidAt,
        access: {
          version: 1,
          kind: 'VERIFIED_PERIOD',
          period: {
            startsAt: paidAt.toISOString(),
            endsAt: addUtcCalendarMonths(paidAt, 1).toISOString(),
          },
        },
      })
      await payments.save(stored)
      await repository.recordPaidCycle({
        subscriptionId: parent.id,
        consumerId: parent.consumerId,
        provider: parent.provider,
        providerSubscriptionId: nativeSubscription,
        chargeId: nativeCharge,
        paidAt,
      })
      return { payment: stored, source: { kind: 'subscription' as const, id: parent.id } }
    }

    async function oneTimePayment(
      grant: ReturnType<typeof financialPurchaseGrantFixture>,
      paidAt: Date,
    ) {
      const consumerId = 'actual-money-owner',
        payment = PaymentAggregate.create({
          consumerId,
          amount: Money.fromCents(grant.financialPurchase.commercial.chargedPriceCents),
          method: PaymentMethod.pix(),
          idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
          metadata: {
            purchaseContractId: grant.financialPurchase.contractId,
            purchaseContractHash: await purchasedOfferFingerprint(
              grant.financialPurchase.commercial,
            ),
          },
        }),
        payments = new DrizzlePaymentRepository(money.db)
      payment.registerProviderCharge({ providerPaymentId: `native-${crypto.randomUUID()}` })
      await payments.save(payment)
      const storedPayment = await payments.findById(payment.id)
      if (!storedPayment) throw new Error('Controlled persisted payment is missing')
      storedPayment.markPaid(paidAt)
      await payments.save(storedPayment)
      return { payment: storedPayment, source: { kind: 'payment' as const, id: payment.id } }
    }

    async function fixture(
      recurring = false,
      mural?: 'kids' | 'adult',
      financing?: {
        paymentId: string
        userId: string
        released?: boolean
        unprovenInitial?: boolean
        startOffsetMs?: number
      },
    ) {
      const grant = financialPurchaseGrantFixture(recurring)
      let credit: PlanChangeCreditClaim | undefined
      if (financing) {
        grant.userId = financing.userId
        const repository = new DrizzlePaymentRepository(money.db),
          origin = (await repository.findById(financing.paymentId))!,
          amount = Number(origin.amount.amountInCents),
          now = new Date()
        grant.financialPurchase.commercial.listPriceCents = amount + 20000
        grant.financialPurchase.commercial.chargedPriceCents = 20000
        grant.financialPurchase.commercial.planChangeCreditCents = amount
        credit = origin.reservePlanChangeCredit(
          {
            sourcePaymentId: origin.id,
            changeId: crypto.randomUUID(),
            accountId: grant.userId,
            accountEmail: 'controlled@example.invalid',
            targetLeadId: crypto.randomUUID(),
            creditCents: amount,
            consumerId: origin.consumerId,
            targetIdempotencyKey: crypto.randomUUID(),
            targetRequestHash: 'controlled-native-request',
          },
          now,
        ).claim
        await repository.save(origin)
        const current = (await repository.findById(origin.id))!
        if (financing.released)
          current.releaseUnstartedPlanChangeCredit(
            credit.changeId,
            credit.targetSubscriptionId,
            new Date(),
          )
        else
          credit = current.startPlanChangeCredit(
            credit.changeId,
            credit.targetSubscriptionId,
            new Date(Date.now() + (financing.startOffsetMs ?? 0)),
          )!
        await repository.save(current)
      }
      if (mural) {
        const item = grant.purchaseFulfillment.items[0]!
        item.kind = 'community'
        item.sku = MURAL_GIFT_ACCESS[mural].fullRef
        item.name = `Mural ${mural}`
        item.fulfillment = {
          accessType: 'community',
          courseRef: item.sku,
          studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
        }
        grant.financialPurchase.commercial.purchaseFulfillment = structuredClone(
          grant.purchaseFulfillment,
        )
      }
      const consumerId = 'actual-money-owner',
        paidAt = new Date(Date.now() - 100),
        journal = new DrizzleFinancialSourceJournal(money.db),
        cash = recurring
          ? await recurringPayment(
              grant,
              financing ? new Date() : paidAt,
              credit,
              financing?.unprovenInitial !== true,
            )
          : await oneTimePayment(grant, paidAt),
        source = cash.source,
        observation = await journal.observe(source, consumerId)
      grant.paymentId = cash.payment.id
      grant.financialPurchase.initialPaymentId = cash.payment.id
      grant.financialPurchase.reference = observation.reference
      if (grant.subscription) grant.subscription.subscriptionId = source.id
      grant.paidAt = paidAt.toISOString()
      const state = { now: Date.parse(observation.observedAt) + 1, rpcCalls: 0 },
        clock = () => new Date(Math.max(state.now, Date.now()))
      function grantService(connection: typeof members, graceDays = 0) {
        return new GrantEntitlementService({
          catalog: {
            async resolveOfferEntitlements() {
              throw new Error('Financial purchases must not use the mutable catalog')
            },
          },
          entitlements: new DrizzleEntitlementRepository(connection.db),
          purchaseContracts: new DrizzlePurchaseContractRepository(connection.db),
          unitOfWork: new DrizzleGrantEntitlementUnitOfWork(connection.db),
          newId: () => crypto.randomUUID(),
          graceDays,
        })
      }
      function receiver(
        connection: typeof members,
        override?: FinancialSourceUnitOfWork,
        graceDays = 0,
      ) {
        return new ReceiveFinancialPurchaseService({
          prepare: new PrepareFinancialPurchaseService({
            clock,
            accounts: {
              async isActive(id) {
                state.rpcCalls++
                // The same one-connection pool must be free during this outside-lock port call.
                await connection.db.execute(sql`select 1`)
                return id === grant.userId
              },
            },
            authority: {
              async refresh(request, context) {
                state.rpcCalls++
                await connection.db.execute(sql`select 1`)
                if (
                  request.accountId !== grant.userId ||
                  request.contractId !== grant.financialPurchase.contractId
                )
                  throw new Error('Controlled accepted-purchase owner mismatch')
                return journal.resolveCurrent(request.reference, context.expectedConsumerId)
              },
            },
          }),
          grants: grantService(connection, graceDays),
          financial: override ?? new DrizzleFinancialSourceUnitOfWork(connection.db, clock),
        })
      }
      async function counts() {
        const [row] = await rig.db.sql`
        select
          (select count(*)::int from members.entitlements where user_id=${grant.userId}) as entitlements,
          (select count(*)::int from members.purchase_fulfillment_contracts where account_id=${grant.userId}) as contracts,
          (select count(*)::int from members.hosting_inbox where aggregate_id=${`${source.kind}:${source.id}`}) as inbox,
          (select count(*)::int from members.financial_entitlement_source_heads where account_id=${grant.userId}) as heads,
          (select count(*)::int from members.studio_hosting_source_heads where account_id=${grant.userId}) as sources,
          (select count(*)::int from members.hosting_outbox where aggregate_id=${grant.userId}) as outbox`
        return row
      }
      const context = { expectedConsumerId: consumerId }
      function reconciler(
        connection = members,
        overrides: Partial<
          ConstructorParameters<typeof ReconcileFulfilledFinancialSourceService>[0]
        > = {},
      ) {
        return new ReconcileFulfilledFinancialSourceService({
          clock,
          contracts: new DrizzlePurchaseContractRepository(connection.db),
          financial: new DrizzleFinancialSourceUnitOfWork(connection.db, clock),
          recovery: {
            async recover(request, context) {
              await connection.db.execute(sql`select 1`)
              const current = await journal.resolveCurrent(
                request.reference,
                context.expectedConsumerId,
              )
              // The immutable original came from this fixture before native Payments creation;
              // the private Funnel lookup is exercised separately against its own real SQL.
              return {
                version: 1,
                status: 'resolved',
                accountId: grant.userId,
                receipt: {
                  ...structuredClone(grant.financialPurchase),
                  reference: current.reference,
                },
              }
            },
          },
          accounts: {
            async isActive(accountId) {
              await connection.db.execute(sql`select 1`)
              return accountId === grant.userId
            },
          },
          authority: {
            async refresh(request, context) {
              await connection.db.execute(sql`select 1`)
              return journal.resolveCurrent(request.reference, context.expectedConsumerId)
            },
          },
          ...overrides,
        })
      }
      async function normalize(connection = members) {
        return reconciler(connection).execute(
          { reference: grant.financialPurchase.reference },
          context,
        )
      }
      function processor(
        connection = members,
        overrides: Partial<
          ConstructorParameters<typeof DeliverRecoveredFinancialPurchaseService>[0]
        > = {},
      ) {
        return new ReconcileFinancialSourceService({
          fulfilled: reconciler(connection),
          firstDelivery: new DeliverRecoveredFinancialPurchaseService({
            clock,
            receiver: receiver(connection),
            authority: {
              async refresh(request, context) {
                await connection.db.execute(sql`select 1`)
                if (
                  request.accountId !== grant.userId ||
                  request.contractId !== grant.financialPurchase.contractId
                )
                  throw new Error('Recovered original is not this source owner')
                return journal.resolveCurrent(request.reference, context.expectedConsumerId)
              },
            },
            ...overrides,
          }),
        })
      }
      async function clearNotifications() {
        // Delete only this fixture's scheduling rows in the verified disposable database.
        await members.sql.begin(async (tx) => {
          await tx`update members.financial_notification_sources set token=null,event_id=null,lease_until=null where source_kind=${source.kind} and source_id=${source.id}`
          await tx`delete from members.financial_source_notifications where source_kind=${source.kind} and source_id=${source.id}`
          await tx`delete from members.financial_notification_sources where source_kind=${source.kind} and source_id=${source.id}`
        })
      }
      return {
        grant,
        receiver,
        grantService,
        counts,
        context,
        state,
        clock,
        source,
        cash,
        paidAt,
        normalize,
        reconciler,
        processor,
        clearNotifications,
        grantLegacy: () =>
          grantService(members).execute({
            ...grant,
            grantedAt: new Date(grant.paidAt),
            ...(grant.subscription
              ? {
                  subscription: {
                    ...grant.subscription,
                    billingPeriod: {
                      startsAt: paidAt.toISOString(),
                      endsAt: addUtcCalendarMonths(paidAt, 1).toISOString(),
                    },
                  },
                }
              : {}),
          }),
      }
    }

    async function addPaidCycle(f: Awaited<ReturnType<typeof fixture>>) {
      const subscriptions = new DrizzleSubscriptionRepository(money.db),
        payments = new DrizzlePaymentRepository(money.db),
        parent = (await subscriptions.findById(f.source.id))!,
        chargeId = `recovered-cycle-${crypto.randomUUID()}`,
        child = buildCyclePayment({ subscription: parent, chargeId, status: 'PENDING' })
      await payments.save(child)
      const paidAt = new Date(),
        period = {
          startsAt: paidAt.toISOString(),
          endsAt: addUtcCalendarMonths(paidAt, 1).toISOString(),
        },
        paid = (await payments.findById(child.id))!
      paid.confirmSubscriptionChargePaid({
        subscriptionId: parent.id,
        provider: parent.provider,
        providerPaymentId: chargeId,
        amount: parent.amount,
        paidAt,
        access: { version: 1, kind: 'VERIFIED_PERIOD', period },
      })
      await payments.save(paid)
      await subscriptions.recordPaidCycle({
        subscriptionId: parent.id,
        consumerId: parent.consumerId,
        provider: parent.provider,
        providerSubscriptionId: parent.providerSubscriptionId!,
        chargeId,
        paidAt,
      })
      return { paymentId: child.id, period, paidAt }
    }

    test('an original pending recovery performs no transaction or buyer lookup', async () => {
      const f = await fixture(),
        before = await f.counts()
      const service = f.reconciler(members, {
        recovery: {
          async recover(request) {
            return { version: 1, status: 'buyer-required', reference: request.reference }
          },
        },
        accounts: {
          async isActive() {
            throw new Error('A pending original cannot request a buyer lookup')
          },
        },
        financial: {
          async run() {
            throw new Error('A pending original cannot open a grant transaction')
          },
        },
      })
      expect(
        await service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
      ).toMatchObject({ status: 'recovery-required', reason: 'buyer-required' })
      expect(await f.counts()).toEqual(before)
    })

    test('a recovered original without a fulfilled Members contract requires first delivery without writing', async () => {
      const f = await fixture(),
        before = await f.counts()
      expect(await f.normalize()).toMatchObject({
        status: 'first-delivery-required',
        original: { accountId: f.grant.userId },
      })
      expect(await f.counts()).toEqual(before)
    })

    test('reconciling an already delivered refund removes the paid permission without rewriting its original receipt', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const before = await new DrizzleEntitlementRepository(members.db).listByUserId(f.grant.userId)
      const repository = new DrizzlePaymentRepository(money.db),
        paid = await repository.findById(f.grant.paymentId)
      if (!paid) throw new Error('Actual paid source missing')
      paid.refund({
        providerRefundId: `reconcile-refund-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await repository.save(paid)
      expect(await f.normalize()).toMatchObject({ status: 'applied' })
      const after = await new DrizzleEntitlementRepository(members.db).listByUserId(f.grant.userId)
      expect(after.map((row) => row.toSnapshot())).toEqual(before.map((row) => row.toSnapshot()))
      const reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
      const item = before[0]
      if (!item) throw new Error('Actual original receipt missing')
      expect((await reader.readMany([item.id], new Date())).get(item.id)?.resolution.status).toBe(
        'inactive',
      )
    })

    test('the durable worker follows actual Payments refund authority and a paid replay cannot reopen the course', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const entitlements = new DrizzleEntitlementRepository(members.db),
        before = await entitlements.listByUserId(f.grant.userId),
        queue = new DrizzleFinancialSourceNotificationQueue(members.db),
        old = f.grant.financialPurchase.reference
      await queue.record(old, f.context)
      const payments = new DrizzlePaymentRepository(money.db),
        paid = await payments.findById(f.grant.paymentId)
      if (!paid) throw new Error('Missing actual paid source')
      paid.refund({
        providerRefundId: `worker-refund-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(paid)
      const worker = new FinancialSourceNotificationWorker(queue, f.reconciler(other))
      try {
        expect(await worker.runOnce()).toBe(1)
        const [completed] = await members.sql`
          select state,observed_source_version::int as observed from members.financial_source_notifications where event_id=${old.eventId}`
        expect(completed).toMatchObject({ state: 'completed' })
        expect(completed!.observed).toBeGreaterThan(old.sourceVersion)
        const item = before[0]!
        const reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
        expect((await reader.readMany([item.id], new Date())).get(item.id)?.resolution.status).toBe(
          'inactive',
        )
        expect(await queue.record(old, f.context)).toEqual({ duplicate: true })
        expect(await worker.runOnce()).toBe(0)
        expect((await reader.readMany([item.id], new Date())).get(item.id)?.resolution.status).toBe(
          'inactive',
        )
        expect(
          (await entitlements.listByUserId(f.grant.userId)).map((row) => row.toSnapshot()),
        ).toEqual(before.map((row) => row.toSnapshot()))
      } finally {
        await worker.stop()
        await f.clearNotifications()
      }
    })

    test('a real recovered original awaiting first delivery stays in the queue without fabricating a grant', async () => {
      const f = await fixture(),
        queue = new DrizzleFinancialSourceNotificationQueue(members.db),
        before = await f.counts()
      await queue.record(f.grant.financialPurchase.reference, f.context)
      const worker = new FinancialSourceNotificationWorker(queue, f.reconciler())
      try {
        expect(await worker.runOnce()).toBe(1)
        const [pending] = await members.sql`
          select state,last_reason,outcome from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(pending).toMatchObject({
          state: 'pending',
          last_reason: 'FIRST_DELIVERY_REQUIRED',
          outcome: null,
        })
        expect(await f.counts()).toEqual(before)
      } finally {
        await worker.stop()
        await f.clearNotifications()
      }
    })

    test.each([
      false,
      true,
    ])('a recovered paid notification completes first delivery in the real financial transaction, recurring: %s', async (recurring) => {
      const f = await fixture(recurring),
        queue = new DrizzleFinancialSourceNotificationQueue(members.db)
      await queue.record(f.grant.financialPurchase.reference, f.context)
      const worker = new FinancialSourceNotificationWorker(queue, f.processor())
      try {
        expect(await worker.runOnce()).toBe(1)
        const rows = await new DrizzleEntitlementRepository(members.db).listByUserId(f.grant.userId)
        expect(rows).toHaveLength(1)
        const [notification] =
          await members.sql`select state,outcome from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(notification).toMatchObject({ state: 'completed', outcome: 'applied' })
        expect((await f.counts())?.contracts).toBe(1)
        expect((await f.counts())?.heads).toBe(1)
        const reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
        expect(
          (await reader.readMany([rows[0]!.id], new Date())).get(rows[0]!.id)?.resolution.status,
        ).toBe('active')
        expect(await queue.record(f.grant.financialPurchase.reference, f.context)).toEqual({
          duplicate: true,
        })
        expect(await worker.runOnce()).toBe(0)
        expect(
          await new DrizzleEntitlementRepository(members.db).listByUserId(f.grant.userId),
        ).toHaveLength(1)
      } finally {
        await worker.stop()
        await f.clearNotifications()
      }
    })

    test('a refund before recovered delivery cannot invoke the receiver or create a first grant', async () => {
      const f = await fixture(),
        before = await f.counts(),
        payments = new DrizzlePaymentRepository(money.db),
        paid = (await payments.findById(f.grant.paymentId))!
      paid.refund({
        providerRefundId: `before-delivery-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(paid)
      const processor = f.processor(members, {
        receiver: {
          async execute() {
            throw new Error('A refunded original must not enter grant preparation')
          },
        },
      })
      expect(
        await rejected(
          processor.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toBeInstanceOf(FinancialSourceUnavailableError)
      expect(await f.counts()).toEqual(before)
    })

    test('money is observed again after recovered preparation and an intervening refund rolls back first delivery', async () => {
      const f = await fixture(),
        before = await f.counts(),
        payments = new DrizzlePaymentRepository(money.db)
      let entered = 0
      const processor = f.processor(members, {
        receiver: {
          async execute(grant, context) {
            ++entered
            const paid = (await payments.findById(f.grant.paymentId))!
            paid.refund({
              providerRefundId: `during-delivery-${crypto.randomUUID()}`,
              refundedAt: new Date(),
            })
            await payments.save(paid)
            return f.receiver(members).execute(grant, context)
          },
        },
      })
      expect(
        await rejected(
          processor.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toBeInstanceOf(FinancialSourceUnavailableError)
      expect(entered).toBe(1)
      expect(await f.counts()).toEqual(before)
    })

    test('two recovered first deliveries share one actual source and preserve the winning original', async () => {
      const f = await fixture(),
        request = { reference: f.grant.financialPurchase.reference }
      const results = await Promise.all([
        f.processor().execute(request, f.context),
        f.processor(other).execute(request, f.context),
      ])
      expect(results.every((value) => ['applied', 'refreshed'].includes(value.status))).toBe(true)
      expect((await f.counts())?.entitlements).toBe(1)
      expect((await f.counts())?.contracts).toBe(1)
      expect((await f.counts())?.heads).toBe(1)
      const contract = await new DrizzlePurchaseContractRepository(members.db).find(
        f.grant.userId,
        f.source,
      )
      expect(contract?.purchasedAt.toISOString()).toBe(f.paidAt.toISOString())
    })

    test('an independently paid later cycle can deliver recovered access after the proved initial money was refunded', async () => {
      const f = await fixture(true),
        payments = new DrizzlePaymentRepository(money.db),
        initial = (await payments.findById(f.grant.paymentId))!
      initial.refund({
        providerRefundId: `recovered-initial-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(initial)
      const later = await addPaidCycle(f)
      expect(
        await f.processor().execute({ reference: f.grant.financialPurchase.reference }, f.context),
      ).toMatchObject({ status: 'applied' })
      const contract = await new DrizzlePurchaseContractRepository(members.db).find(
        f.grant.userId,
        f.source,
      )
      expect(contract?.purchasedAt.toISOString()).toBe(later.paidAt.toISOString())
      const [receipt] = await new DrizzleEntitlementRepository(members.db).listByUserId(
        f.grant.userId,
      )
      expect(receipt?.toSnapshot().grantedAt.toISOString()).toBe(later.paidAt.toISOString())
      expect(receipt?.subscriptionId).toBe(f.source.id)
      const reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
      expect(
        (await reader.readMany([receipt!.id], new Date())).get(receipt!.id)?.resolution.status,
      ).toBe('active')
      const observation = await new DrizzleFinancialSourceJournal(money.db).resolveCurrent(
        f.grant.financialPurchase.reference,
        f.context.expectedConsumerId,
      )
      expect(observation.snapshot.facts.initialPaymentId).toBe(f.grant.paymentId)
    })

    test('a concurrent webhook winning with another paid cycle is reread without replacing its purchasedAt', async () => {
      const f = await fixture(true),
        later = await addPaidCycle(f),
        paidWebhook = structuredClone(f.grant)
      paidWebhook.paymentId = later.paymentId
      paidWebhook.paidAt = later.paidAt.toISOString()
      paidWebhook.subscription!.billingPeriod = later.period
      const processor = f.processor(members, {
        receiver: {
          async execute(grant, context) {
            // The recovered path selected the proved initial capture before this real webhook won.
            expect((grant as typeof f.grant).paymentId).toBe(f.grant.paymentId)
            await f.receiver(other).execute(paidWebhook, context)
            return f.receiver(members).execute(grant, context)
          },
        },
      })
      expect(
        await processor.execute({ reference: f.grant.financialPurchase.reference }, f.context),
      ).toMatchObject({ status: 'refreshed' })
      const contract = await new DrizzlePurchaseContractRepository(members.db).find(
        f.grant.userId,
        f.source,
      )
      expect(contract?.purchasedAt.toISOString()).toBe(later.paidAt.toISOString())
      expect((await f.counts())?.contracts).toBe(1)
      expect((await f.counts())?.entitlements).toBe(1)
      expect((await f.counts())?.heads).toBe(1)
    })

    test('the real consumer factory uses authenticated HTTP for original, Auth and current money before committing delivery and refund', async () => {
      const f = await fixture(),
        secret = 'controlled-consumer-factory-hmac-secret',
        token = 'controlled-consumer-auth-token',
        trace: string[] = [],
        journal = new DrizzleFinancialSourceJournal(money.db)
      let buyerReady = false
      const boundary = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        async fetch(request) {
          const path = new URL(request.url).pathname,
            raw = await request.text()
          // No consumer transaction is allowed to hold either single-connection pool across HTTP.
          await Promise.all([members.sql`select 1`, other.sql`select 1`])
          if (path === '/auth/internal/users/emails') {
            if (request.headers.get('x-internal-token') !== token)
              return new Response(null, { status: 401 })
            expect(JSON.parse(raw)).toEqual({ ids: [f.grant.userId] })
            trace.push('auth')
            return Response.json({ users: [{ id: f.grant.userId, status: 'active' }] })
          }
          const signature = verifyHmacSignature({
            secret,
            body: canonicalHmacMessage({ method: request.method, path, body: raw }),
            signatureHeader: request.headers.get('x-signature') ?? '',
            nowSeconds: Math.floor(Date.now() / 1000),
            toleranceSeconds: 300,
          })
          if (!signature.valid || request.headers.get('x-consumer-id') !== 'members')
            return new Response(null, { status: 401 })
          const body = JSON.parse(raw)
          const current = await journal.resolveCurrent(body.reference, f.context.expectedConsumerId)
          if (path === '/funnel/internal/financial-source-recovery') {
            trace.push('recovery')
            return Response.json(
              buyerReady
                ? {
                    version: 1,
                    status: 'resolved',
                    accountId: f.grant.userId,
                    receipt: {
                      ...structuredClone(f.grant.financialPurchase),
                      reference: current.reference,
                    },
                  }
                : { version: 1, status: 'buyer-required', reference: current.reference },
            )
          }
          if (path === '/funnel/internal/financial-source-refresh') {
            expect(body.accountId).toBe(f.grant.userId)
            expect(body.contractId).toBe(f.grant.financialPurchase.contractId)
            trace.push('refresh')
            return Response.json(current)
          }
          return new Response(null, { status: 404 })
        },
      })
      const env = {
          AUTH_BASE_URL: boundary.url.origin,
          AUTH_INTERNAL_TOKEN: token,
          AUTH_REQUEST_TIMEOUT_MS: 5000,
          GATEWAY_URL: boundary.url.origin,
          MEMBERS_HMAC_SECRET: secret,
          INTERNAL_API_TOKEN: 'controlled-incoming-internal-token',
        },
        input = { db: members.db, env, grants: f.grantService(members), clock: f.clock },
        consumer = createFinancialPurchaseConsumer(input)
      if (!consumer) throw new Error('The configured financial consumer was not composed')
      try {
        for (const key of [
          'AUTH_BASE_URL',
          'AUTH_INTERNAL_TOKEN',
          'GATEWAY_URL',
          'MEMBERS_HMAC_SECRET',
          'INTERNAL_API_TOKEN',
        ] as const)
          expect(
            createFinancialPurchaseConsumer({ ...input, env: { ...env, [key]: '' } }),
          ).toBeUndefined()
        await consumer.queue.record(f.grant.financialPurchase.reference, f.context)
        expect(await consumer.worker.runOnce()).toBe(1)
        expect(trace).toEqual(['recovery'])
        expect((await f.counts())?.entitlements).toBe(0)
        const [pending] =
          await members.sql`select state,last_reason from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(pending).toMatchObject({ state: 'pending', last_reason: 'BUYER_REQUIRED' })
        buyerReady = true
        await members.sql`update members.financial_source_notifications set next_attempt_at=updated_at where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(await consumer.worker.runOnce()).toBe(1)
        expect(trace).toEqual(['recovery', 'recovery', 'refresh', 'auth', 'refresh'])
        const [receipt] = await new DrizzleEntitlementRepository(members.db).listByUserId(
          f.grant.userId,
        )
        const reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
        expect(
          (await reader.readMany([receipt!.id], new Date())).get(receipt!.id)?.resolution.status,
        ).toBe('active')
        const payments = new DrizzlePaymentRepository(money.db),
          paid = (await payments.findById(f.grant.paymentId))!
        paid.refund({
          providerRefundId: `composed-refund-${crypto.randomUUID()}`,
          refundedAt: new Date(),
        })
        await payments.save(paid)
        const refunded = await journal.observe(f.source, f.context.expectedConsumerId)
        await consumer.queue.record(refunded.reference, f.context)
        expect(await consumer.worker.runOnce()).toBe(1)
        expect(trace.slice(-3)).toEqual(['recovery', 'auth', 'refresh'])
        expect(
          (await reader.readMany([receipt!.id], new Date())).get(receipt!.id)?.resolution.status,
        ).toBe('inactive')
        expect((await f.counts())?.contracts).toBe(1)
      } finally {
        await consumer.worker.stop()
        await boundary.stop(true)
        await f.clearNotifications()
      }
    })

    test('native outbox and signed HTTP reach the durable SQL queue, survive failures around acknowledgement, and reconcile real refunds', async () => {
      const f = await fixture(),
        queue = new DrizzleFinancialSourceNotificationQueue(members.db),
        token = 'controlled-financial-ingress-token',
        secret = 'controlled-funnel-hmac',
        secretKey = 'MP_TEST_INGRESS_SECRET',
        ownerKey = 'MP_TEST_INGRESS_OWNER',
        priorSecret = process.env[secretKey],
        priorOwner = process.env[ownerKey],
        webhook = gatewayConfig.routes.find((r) => r.id === 'webhooks-payments')!,
        membersHttp = buildApp({ internalToken: token, financialNotifications: queue }),
        fake = createFakeRepo(),
        deliveries = new DrizzleWebhookDeliveryRepository(money.db),
        consumers = new DrizzleConsumerRepository(money.db),
        publisher = registerPaymentEventHandlers(
          new InProcessEventPublisher(silentLogger),
          deliveries,
          consumers,
          silentLogger,
        )
      process.env[secretKey] = WEBHOOK_SECRET
      process.env[ownerKey] = f.context.expectedConsumerId
      fake.repo.isWebhookProcessed = async () => {
        throw new Error('Financial ingress must bypass legacy dedupe')
      }
      fake.repo.markWebhookProcessed = async () => {
        throw new Error('Financial ingress must bypass legacy dedupe')
      }
      let failAfterCommit = false
      const gateway = await createGatewayApp(
        loadGatewayEnv({
          TRUST_PROXY: 'true',
          TRUSTED_PROXY_HOPS: '1',
          GATEWAY_CONSUMER_ID: f.context.expectedConsumerId,
          GATEWAY_HMAC_SECRET: WEBHOOK_SECRET,
        }),
        {
          rawConfig: {
            services: {
              members: {
                name: 'members',
                upstreamGroups: { default: [{ url: 'http://members.test.invalid' }] },
              },
              funnel: {
                name: 'funnel',
                upstreamGroups: { default: [{ url: 'http://funnel.test.invalid' }] },
              },
            },
            consumers: [{ id: 'funnel', hmacSecret: secret }],
            routes: [
              financialNotificationRoute({
                membersInternalToken: token,
                paymentsConsumerId: f.context.expectedConsumerId,
              }),
              {
                ...webhook,
                transforms: webhook.transforms?.map((transform) => {
                  if (typeof transform === 'string') return transform
                  if (transform.type === 'verify-webhook')
                    return {
                      ...transform,
                      options: {
                        ...transform.options,
                        secretEnvVar: secretKey,
                        consumerIdEnvVar: ownerKey,
                      },
                    }
                  if (transform.type === 'header-inject')
                    return { ...transform, options: { headers: { 'x-internal-token': token } } }
                  return transform
                }),
              },
            ],
          },
          forwarder: fakeForwarder(async (upstream) => {
            const request = new Request(`http://owned.test.invalid${upstream.path}`, {
              method: upstream.method,
              headers: upstream.headers,
              body: upstream.body,
            })
            if (upstream.path === '/members/webhooks/financial-source') {
              const response = await membersHttp.app.handle(request)
              if (response.status === 202 && failAfterCommit) {
                failAfterCommit = false
                throw new Error('controlled reply loss after durable commit')
              }
              return response
            }
            return handleGatewayPaymentWebhook(request, {
              repo: fake.repo,
              internalToken: token,
              fulfill: async () => {
                throw new Error('Financial notification must not call legacy fulfillment')
              },
              recordFinancialSource: client.recordFinancialSource,
            })
          }),
        },
      )
      const client = createGatewayClient({
          baseUrl: 'http://gateway.test.invalid',
          consumerId: 'funnel',
          hmacSecret: secret,
          fetchImpl: Object.assign(
            async (url: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
              const headers = new Headers(init?.headers)
              headers.set('x-forwarded-for', '127.0.0.1')
              return gateway.handle(new Request(url, { ...init, headers }))
            },
            { preconnect: fetch.preconnect },
          ),
        }),
        server = Bun.serve({
          port: 0,
          hostname: '127.0.0.1',
          fetch: (request) => {
            const headers = new Headers(request.headers)
            headers.set('x-forwarded-for', '127.0.0.1')
            return gateway.handle(new Request(request, { headers }))
          },
        }),
        worker = new WebhookDeliveryWorker(deliveries, consumers, silentLogger, {
          intervalMs: 1000,
          batchSize: 20,
          maxAttempts: 1,
        }),
        consumer = new FinancialSourceNotificationWorker(queue, f.processor())
      async function emit(reference: typeof f.grant.financialPurchase.reference) {
        const [row] = await money.sql`select * from payments.outbox where id=${reference.eventId}`
        if (!row) throw new Error('The real native source outbox is missing')
        await publisher.publish({
          id: row.id,
          aggregateId: row.aggregate_id,
          eventName: row.event_name,
          payload: row.payload,
          attemptCount: row.attempt_count,
          createdAt: new Date(row.created_at),
        })
      }
      async function retry() {
        await money.sql`update payments.webhook_deliveries set next_attempt_at=clock_timestamp()-interval '1 second' where consumer_id=${f.context.expectedConsumerId} and event_name='entitlement_source.changed' and status='PENDING'`
        await worker.tick()
      }
      try {
        await money.sql`insert into payments.consumers(id,name,hmac_secret,webhook_url) values(${f.context.expectedConsumerId},'owned disposable consumer',${WEBHOOK_SECRET},${`${server.url.origin}/webhooks/payments`}) on conflict(id) do update set hmac_secret=excluded.hmac_secret,webhook_url=excluded.webhook_url`
        await emit(f.grant.financialPurchase.reference)
        await emit(f.grant.financialPurchase.reference)
        await members.sql`create function members.mp13_fail_notification() returns trigger language plpgsql as $$ begin raise exception 'controlled before durable notification commit'; end $$`
        await members.sql`create trigger mp13_fail_notification before insert on members.financial_source_notifications for each row execute function members.mp13_fail_notification()`
        await worker.tick()
        expect(
          await members.sql`select 1 from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`,
        ).toHaveLength(0)
        expect((await f.counts())?.entitlements).toBe(0)
        await members.sql`drop trigger mp13_fail_notification on members.financial_source_notifications`
        await members.sql`drop function members.mp13_fail_notification()`
        failAfterCommit = true
        await retry()
        expect(
          await members.sql`select 1 from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`,
        ).toHaveLength(1)
        const [pending] =
          await money.sql`select status,attempts from payments.webhook_deliveries where dedup_key=${f.grant.financialPurchase.reference.eventId}`
        expect(pending).toMatchObject({ status: 'PENDING', attempts: 2 })
        await retry()
        const [delivered] =
          await money.sql`select status,attempts from payments.webhook_deliveries where dedup_key=${f.grant.financialPurchase.reference.eventId}`
        expect(delivered).toMatchObject({ status: 'SUCCEEDED', attempts: 3 })
        expect((await f.counts())?.entitlements).toBe(0)
        expect(await consumer.runOnce()).toBe(1)
        const [receipt] = await new DrizzleEntitlementRepository(members.db).listByUserId(
            f.grant.userId,
          ),
          reader = new DrizzleEntitlementAccessReader(members.db, f.grant.userId)
        expect(
          (await reader.readMany([receipt!.id], new Date())).get(receipt!.id)?.resolution.status,
        ).toBe('active')
        const payments = new DrizzlePaymentRepository(money.db),
          paid = (await payments.findById(f.grant.paymentId))!
        paid.refund({ providerRefundId: 'owned-integrated-refund', refundedAt: new Date() })
        await payments.save(paid)
        const refunded = await new DrizzleFinancialSourceJournal(money.db).observe(
          f.source,
          f.context.expectedConsumerId,
        )
        await emit(refunded.reference)
        await worker.tick()
        const [refundDelivery] = await money.sql`
          select status,attempts from payments.webhook_deliveries
          where dedup_key=${refunded.reference.eventId}`
        expect(refundDelivery).toMatchObject({ status: 'SUCCEEDED', attempts: 1 })
        expect(await consumer.runOnce()).toBe(1)
        expect(
          (await reader.readMany([receipt!.id], new Date())).get(receipt!.id)?.resolution.status,
        ).toBe('inactive')
        // Old paid event delivery after the refund must observe the current head, never reopen access.
        await queue.record(f.grant.financialPurchase.reference, f.context)
        expect(await consumer.runOnce()).toBe(0)
      } finally {
        await consumer.stop()
        await worker.stop()
        await server.stop(true)
        await gateway.stop()
        await members.sql`drop trigger if exists mp13_fail_notification on members.financial_source_notifications`
        await members.sql`drop function if exists members.mp13_fail_notification()`
        await f.clearNotifications()
        if (priorSecret === undefined) delete process.env[secretKey]
        else process.env[secretKey] = priorSecret
        if (priorOwner === undefined) delete process.env[ownerKey]
        else process.env[ownerKey] = priorOwner
      }
    }, 20_000)

    test('failure after recovered normalization rolls back its grant and the durable worker can retry', async () => {
      const f = await fixture(),
        queue = new DrizzleFinancialSourceNotificationQueue(members.db),
        before = await f.counts(),
        actual = new DrizzleFinancialSourceUnitOfWork(members.db, f.clock)
      const broken: FinancialSourceUnitOfWork = {
        run(input, work) {
          return actual.run(input, async (scope) => {
            await work(scope)
            throw new Error('Injected recovered grant failure')
          })
        },
      }
      await queue.record(f.grant.financialPurchase.reference, f.context)
      const first = new FinancialSourceNotificationWorker(
        queue,
        f.processor(members, { receiver: f.receiver(members, broken) }),
      )
      const second = new FinancialSourceNotificationWorker(
        new DrizzleFinancialSourceNotificationQueue(other.db),
        f.processor(other),
      )
      try {
        expect(await first.runOnce()).toBe(1)
        expect(await f.counts()).toEqual(before)
        const [pending] =
          await members.sql`select state,attempts from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(pending).toMatchObject({ state: 'pending', attempts: 1 })
        await members.sql`update members.financial_source_notifications set next_attempt_at=updated_at where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(await second.runOnce()).toBe(1)
        expect((await f.counts())?.entitlements).toBe(1)
        const [completed] =
          await members.sql`select state,attempts from members.financial_source_notifications where event_id=${f.grant.financialPurchase.reference.eventId}`
        expect(completed).toMatchObject({ state: 'completed', attempts: 2 })
      } finally {
        await first.stop()
        await second.stop()
        await f.clearNotifications()
      }
    })

    test('a recovered commercial definition cannot replace the delivered contract before another money lookup', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const before = await f.counts(),
        original = structuredClone(f.grant.financialPurchase)
      original.commercial.termsVersion = 'another-commercial-contract'
      const service = f.reconciler(members, {
        recovery: {
          async recover() {
            return { version: 1, status: 'resolved', accountId: f.grant.userId, receipt: original }
          },
        },
        accounts: {
          async isActive() {
            throw new Error('Conflicting original cannot reach Auth')
          },
        },
      })
      expect(
        await rejected(
          service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toMatchObject({ code: 'FINANCIAL_SOURCE_CONFLICT' })
      expect(await f.counts()).toEqual(before)
    })

    test('an inactive account cannot be reconciled into a new financial permission', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const before = await f.counts()
      const service = f.reconciler(members, {
        accounts: {
          async isActive() {
            return false
          },
        },
      })
      expect(
        await rejected(
          service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toMatchObject({ code: 'FINANCIAL_SOURCE_CONFLICT' })
      expect(await f.counts()).toEqual(before)
    })

    test('a previously observed paid replay cannot replace the refund applied through the source consumer', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const journal = new DrizzleFinancialSourceJournal(money.db),
        oldPointer = await journal.observe(f.source, f.context.expectedConsumerId),
        old = await journal.resolveCurrent(oldPointer.reference, f.context.expectedConsumerId),
        payments = new DrizzlePaymentRepository(money.db),
        paid = await payments.findById(f.grant.paymentId)
      if (!paid) throw new Error('Actual paid source missing')
      paid.refund({
        providerRefundId: `reconcile-order-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(paid)
      const applied = await f.normalize(),
        before = await f.counts()
      if (!('sourceVersion' in applied)) throw new Error('Actual refund not applied')
      const stale = f.reconciler(other, {
        recovery: {
          async recover() {
            return {
              version: 1,
              status: 'resolved',
              accountId: f.grant.userId,
              receipt: { ...structuredClone(f.grant.financialPurchase), reference: old.reference },
            }
          },
        },
        authority: {
          async refresh() {
            return old
          },
        },
      })
      expect(await stale.execute({ reference: old.reference }, f.context)).toEqual({
        status: 'obsolete',
        sourceVersion: applied.sourceVersion,
      })
      const after = await f.counts()
      expect(after?.entitlements).toBe(before?.entitlements)
      expect(after?.outbox).toBe(before?.outbox)
      const [head] =
        await members.sql`select source_version::int from members.financial_entitlement_source_heads where account_id=${f.grant.userId}`
      expect(head?.source_version).toBe(applied.sourceVersion)
      const [receipt] = await new DrizzleEntitlementRepository(members.db).listByUserId(
        f.grant.userId,
      )
      if (!receipt) throw new Error('Actual original receipt missing')
      expect(
        (
          await new DrizzleEntitlementAccessReader(members.db, f.grant.userId).readMany(
            [receipt.id],
            new Date(),
          )
        ).get(receipt.id)?.resolution.status,
      ).toBe('inactive')
    })

    test.each([
      'allocated',
      'released',
      'future',
    ] as const)('native financing %s retains real cash and independently paid cycles without inventing credit authority', async (scenario) => {
      const released = scenario === 'released',
        future = scenario === 'future'
      const origin = await fixture(true),
        f = await fixture(true, undefined, {
          paymentId: origin.cash.payment.id,
          userId: origin.grant.userId,
          released,
          startOffsetMs: future ? 60000 : 0,
        }),
        journal = new DrizzleFinancialSourceJournal(money.db),
        current = await journal.observe(f.source, f.context.expectedConsumerId),
        initial = current.snapshot.facts.captures.find((c) => c.paymentId === f.cash.payment.id)!
      expect(initial.state).toBe('PAID')
      expect(initial.amountInCents).toBe('20000')
      expect(initial.financing?.status).toBe(released || future ? 'unqualified' : 'allocated')
      expect(
        await sqlRejection(
          money.sql`update payments.subscriptions set metadata=metadata-'planChangeCreditSource' where id=${f.source.id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'credit_destination_binding' })
      if (released || future) {
        expect(
          await rejected(f.processor().execute({ reference: current.reference }, f.context)),
        ).toBeInstanceOf(FinancialFinancingRequiredError)
        expect((await f.counts())?.contracts).toBe(0)
        await addPaidCycle(f)
      }
      expect(
        (await f.processor().execute({ reference: current.reference }, f.context)).status,
      ).toBe('applied')
      if (!released && !future) {
        const payments = new DrizzlePaymentRepository(money.db),
          source = (await payments.findById(origin.cash.payment.id))!,
          claim = source.planChangeCredit!
        source.observePlanChangeCredit(
          claim.changeId,
          f.source.id,
          claim.executionId,
          'APPLIED',
          f.cash.payment.id,
          new Date(),
        )
        await payments.save(source)
        const reviewed = (await payments.findById(source.id))!
        reviewed.recordProviderFinancialReview({
          observation: {
            providerPaymentId: reviewed.providerPaymentId!,
            localReference: reviewed.id,
            method: reviewed.method.type,
            currency: 'BRL',
            amountInCents: reviewed.amount.amountInCents,
            status: 'PAID',
            paidAt: reviewed.paidAt!,
            reviewReason: 'CONTESTED',
          },
          observedAt: new Date(),
        })
        await payments.save(reviewed)
        expect(reviewed.providerFinancialReviewPending).toBe(true)
        const funded = await journal.observe(f.source, f.context.expectedConsumerId)
        expect(funded.snapshot.facts.captures[0]?.financing?.status).toBe('allocated')
        expect(funded.snapshot.facts.captures[0]?.amountInCents).toBe('20000')
      }
      const [row] = await new DrizzleEntitlementRepository(members.db).listByUserId(f.grant.userId)
      expect(row).toBeDefined()
      const rights = await new DrizzleEntitlementAccessReader(members.db, f.grant.userId).readMany(
        [row!.id],
        new Date(),
      )
      expect(rights.get(row!.id)?.resolution.status).toBe('active')
      expect((await f.normalize()).status).toBe('refreshed')
    })

    test('legacy credit without an initial role cannot turn discounted cash into rights or poison independently paid cycles', async () => {
      const origin = await fixture(true),
        f = await fixture(true, undefined, {
          paymentId: origin.cash.payment.id,
          userId: origin.grant.userId,
          unprovenInitial: true,
        }),
        journal = new DrizzleFinancialSourceJournal(money.db),
        current = await journal.observe(f.source, f.context.expectedConsumerId),
        terms = {
          accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
          oneTimeStartsAt: null,
        }
      expect(current.snapshot.facts.initialPaymentId).toBeUndefined()
      expect(current.snapshot.facts.captures[0]).toMatchObject({
        state: 'PAID',
        amountInCents: '20000',
        financing: { status: 'unqualified' },
      })
      expect(normalizeFinancialCaptures(current.snapshot, terms).captures).toEqual([])
      const later = await addPaidCycle(f),
        renewed = await journal.observe(f.source, f.context.expectedConsumerId),
        normalized = normalizeFinancialCaptures(renewed.snapshot, terms)
      expect(renewed.snapshot.facts.initialPaymentId).toBeUndefined()
      expect(normalized.captures.map((c) => c.paymentId)).toEqual([later.paymentId])
      expect(normalized.review).toEqual([
        { paymentId: f.cash.payment.id, reason: 'FINANCING_UNQUALIFIED' },
      ])
      expect((await f.counts())?.contracts).toBe(0)
    })

    test('a substituted commercial credit cannot enter the positive reconciliation path', async () => {
      const f = await fixture(true)
      await f.receiver(members).execute(f.grant, f.context)
      const receipt = structuredClone(f.grant.financialPurchase),
        before = await f.counts()
      receipt.commercial.planChangeCreditCents = 100
      receipt.commercial.chargedPriceCents -= 100
      let authCalls = 0
      const service = f.reconciler(members, {
        recovery: {
          async recover() {
            return { version: 1, status: 'resolved', accountId: f.grant.userId, receipt }
          },
        },
        accounts: {
          async isActive() {
            authCalls++
            return true
          },
        },
      })
      expect(
        await rejected(
          service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toBeInstanceOf(FinancialSourceConflictError)
      expect(authCalls).toBe(1)
      expect(await f.counts()).toEqual(before)
    })

    test('a canceled reconciliation starts neither recovery nor financial work', async () => {
      const f = await fixture(),
        controller = new AbortController(),
        before = await f.counts()
      let calls = 0
      controller.abort()
      const service = f.reconciler(members, {
        recovery: {
          async recover(request) {
            calls++
            return { version: 1, status: 'buyer-required', reference: request.reference }
          },
        },
      })
      expect(
        await rejected(
          service.execute(
            { reference: f.grant.financialPurchase.reference },
            { ...f.context, signal: controller.signal },
          ),
        ),
      ).toBeInstanceOf(FinancialSourceUnavailableError)
      expect(calls).toBe(0)
      expect(await f.counts()).toEqual(before)
    })

    test('failure after an existing source normalization rolls back its new inbox, heads and outbox before retry', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const payments = new DrizzlePaymentRepository(money.db),
        paid = await payments.findById(f.grant.paymentId)
      if (!paid) throw new Error('Actual paid source missing')
      paid.refund({
        providerRefundId: `reconcile-rollback-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(paid)
      const before = await f.counts(),
        real = new DrizzleFinancialSourceUnitOfWork(members.db, f.clock)
      const service = f.reconciler(members, {
        financial: {
          run(input, work) {
            return real.run(input, async (scope) => {
              await work(scope)
              throw new Error('controlled-existing-source-after-normalization')
            })
          },
        },
      })
      expect(
        await rejected(
          service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
        ),
      ).toMatchObject({ message: 'controlled-existing-source-after-normalization' })
      expect(await f.counts()).toEqual(before)
      expect(await f.normalize()).toMatchObject({ status: 'applied' })
    })

    test('deletion after recovering the fulfilled contract is terminal in the actual reconciliation fence', async () => {
      const f = await fixture()
      await f.receiver(members).execute(f.grant, f.context)
      const service = f.reconciler(members, {
        accounts: {
          async isActive() {
            const now = new Date()
            await new DrizzleUserDataPurgeRepository(members.db).purgeForUser({
              accountId: f.grant.userId,
              userIds: [f.grant.userId],
              cleanup: { id: crypto.randomUUID(), prefixes: [], createdAt: now, notBefore: now },
            })
            // The Auth lookup was already accepted while deletion reached the local fence.
            return true
          },
        },
      })
      expect(
        await service.execute({ reference: f.grant.financialPurchase.reference }, f.context),
      ).toMatchObject({ status: 'account-deleted' })
      expect(
        await members.sql`select 1 from members.entitlements where user_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect(
        await members.sql`select 1 from members.purchase_fulfillment_contracts where account_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect(
        await members.sql`select 1 from members.studio_hosting_projection where account_id=${f.grant.userId} and (single_player_allowed or multiplayer_allowed)`,
      ).toHaveLength(0)
      expect(
        await members.sql`select 1 from members.account_deletion_fences where account_id=${f.grant.userId}`,
      ).toHaveLength(1)
    })

    async function projectedVisitor(f: Awaited<ReturnType<typeof fixture>>) {
      const rows = await rig.db.sql`
        select e.id,e.product_id,e.source_id,e.idempotency_key,h.source_kind,h.source_id as parent_id,h.revision::int as revision,
          s.snapshot,d.status as licensed_status,d.reason,
          coalesce((select jsonb_agg(jsonb_build_object('startsAt',i.starts_at,'endsAt',i.ends_at) order by i.starts_at)
            from members.entitlement_access_intervals i where i.definition_hash=h.licensed_definition_hash),'[]'::jsonb) as periods,
          coalesce((select jsonb_agg(jsonb_build_object('startsAt',i.starts_at,'endsAt',i.ends_at) order by i.starts_at)
            from members.entitlement_access_intervals i where i.definition_hash=h.manual_definition_hash),'[]'::jsonb) as manual_periods
        from members.entitlements e join members.entitlement_access_heads h on h.entitlement_id=e.id
          join members.entitlement_access_snapshots s on s.entitlement_id=e.id and s.revision=h.revision
          join members.entitlement_access_definitions d on d.definition_hash=h.licensed_definition_hash
        where e.user_id=${f.grant.userId} and e.product_id in (${MURAL_GIFT_ACCESS.kids.visitorProductId},${MURAL_GIFT_ACCESS.adult.visitorProductId})`
      if (rows.length !== 1) throw new Error('Expected the single actual derived visitor')
      return rows[0]!
    }

    test.each([
      false,
      true,
    ])('a former first-grant writer cannot commit a fulfilled source without access reconciliation, historical receipts: %s', async (historical) => {
      const f = await fixture(false, 'kids'),
        real = new DrizzleFinancialSourceUnitOfWork(members.db, f.clock),
        incomplete: FinancialSourceUnitOfWork = {
          run(input, work) {
            return real.run(input, (scope) =>
              work({
                ...scope,
                async normalizeRights() {
                  return { access: [], hosting: [] }
                },
              }),
            )
          },
        }
      if (historical) {
        expect((await f.grantLegacy()).granted).toBe(2)
        const before = await f.counts()
        expect(before).toMatchObject({ entitlements: 2, contracts: 1, heads: 0 })
      }
      expect(
        await sqlRejection(f.receiver(members, incomplete).execute(f.grant, f.context)),
      ).toMatchObject({ code: '23514', constraint: 'entitlement_access_reconciliation_required' })
      expect(await f.counts()).toEqual({
        entitlements: historical ? 2 : 0,
        contracts: historical ? 1 : 0,
        inbox: 0,
        heads: 0,
        sources: 0,
        outbox: 0,
      })
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_heads where account_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(
        historical ? 0 : 2,
      )
      expect((await projectedVisitor(f)).revision).toBe(1)
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_reconciliations where account_id=${f.grant.userId}`,
      ).toHaveLength(2)
    })

    test.each([
      'kids',
      'adult',
    ] as const)('fixed %s Mural projects the exact permanent bonus without a synthetic purchase or hosting grant', async (audience) => {
      const f = await fixture(false, audience)
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(2)
      const visitor = await projectedVisitor(f),
        binding = visitor.snapshot.proposal.binding
      expect(visitor.product_id).toBe(MURAL_GIFT_ACCESS[audience].visitorProductId)
      expect(visitor.source_kind).toBe('payment')
      expect(visitor.parent_id).toBe(f.source.id)
      expect(visitor.source_id).toBe(f.grant.paymentId)
      expect(binding.derivation).toMatchObject({
        version: 1,
        kind: 'mural-visitor',
        audience,
        parentSource: f.source,
      })
      expect(binding.source).toEqual({ kind: 'payment', id: f.grant.paymentId })
      expect(visitor.licensed_status).toBe('resolved')
      expect(visitor.periods).toHaveLength(1)
      expect(visitor.periods[0].endsAt).toBeNull()
      const [counts] = await rig.db.sql`select
        (select count(*)::int from members.financial_entitlement_source_heads where account_id=${f.grant.userId}) as money,
        (select count(*)::int from members.purchase_fulfillment_contracts where account_id=${f.grant.userId}) as contracts,
        (select count(*)::int from members.studio_hosting_source_heads where account_id=${f.grant.userId}) as hosting,
        (select count(*)::int from members.entitlement_access_heads where account_id=${f.grant.userId}) as access`
      expect(counts).toEqual({ money: 1, contracts: 1, hosting: 1, access: 2 })
      await f.normalize()
      expect((await projectedVisitor(f)).revision).toBe(1)
    })

    test('a real legacy subscription visitor is reconciled at registration and its physical child cannot escape the parent writer fence', async () => {
      const f = await fixture(true, 'kids')
      expect((await f.grantLegacy()).granted).toBe(2)
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(0)
      const visitor = await projectedVisitor(f)
      expect(visitor.source_id).toBe(f.grant.paymentId)
      expect(visitor.parent_id).toBe(f.source.id)
      expect(
        await sqlRejection(rig.db.sql`delete from members.entitlements where id=${visitor.id}`),
      ).toMatchObject({ code: '23514', constraint: 'financial_entitlement_delete_fenced' })
      expect(
        await sqlRejection(
          rig.db
            .sql`update members.entitlements set source_id=${crypto.randomUUID()},version=version+1 where id=${visitor.id}`,
        ),
      ).toMatchObject({ code: '23514', constraint: 'financial_entitlement_identity' })
      expect(
        await sqlRejection(
          rig.db
            .sql`update members.entitlements set expires_at=${new Date(Date.now() + 86_400_000).toISOString()},version=version+1 where id=${visitor.id}`,
        ),
      ).toMatchObject({ code: '23514', constraint: 'financial_writer_required' })
      const after = await projectedVisitor(f)
      expect(after.snapshot).toEqual(visitor.snapshot)
      const [observed] = await rig.db
        .sql`select entitlement_version,source_kind,source_id from members.entitlement_access_reconciliations where entitlement_id=${visitor.id}`
      expect(observed?.source_kind).toBe('payment')
      expect(observed?.source_id).toBe(f.grant.paymentId)
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_heads where account_id=${f.grant.userId}`,
      ).toHaveLength(2)
    })

    test('Kids recurring visitor keeps its physical origin and parent financial head after cancellation', async () => {
      const f = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const before = await projectedVisitor(f)
      expect(before.source_id).toBe(f.grant.paymentId)
      expect(before.source_kind).toBe('subscription')
      expect(before.parent_id).toBe(f.source.id)
      expect(before.snapshot.proposal.binding.source).toEqual({
        kind: 'payment',
        id: f.grant.paymentId,
      })
      expect(before.idempotency_key).toBe(
        `subscription-visitor:${f.source.id}:${MURAL_GIFT_ACCESS.kids.visitorProductId}`,
      )
      const repository = new DrizzleSubscriptionRepository(money.db),
        parent = (await repository.findById(f.source.id))!
      parent.cancel()
      await repository.save(parent)
      await f.normalize()
      const after = await projectedVisitor(f)
      expect(after.periods).toEqual(before.periods)
      expect(after.periods[0].endsAt).toBeNull()
      expect(after.revision).toBe(2)
      expect(after.snapshot.proposal.binding).toEqual(before.snapshot.proposal.binding)
    })

    test('adult recurring full Mural does not invent the Kids visitor exception', async () => {
      const f = await fixture(true, 'adult')
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(1)
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_heads where account_id=${f.grant.userId}`,
      ).toHaveLength(1)
      expect(
        await rig.db
          .sql`select 1 from members.entitlements where user_id=${f.grant.userId} and product_id=${MURAL_GIFT_ACCESS.adult.visitorProductId}`,
      ).toHaveLength(0)
    })

    test('a later paid and refunded cycle never replaces or refunds the recorded visitor origin', async () => {
      const f = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const before = await projectedVisitor(f),
        repository = new DrizzleSubscriptionRepository(money.db),
        payments = new DrizzlePaymentRepository(money.db),
        parent = (await repository.findById(f.source.id))!,
        chargeId = `later-cycle-${crypto.randomUUID()}`,
        child = buildCyclePayment({ subscription: parent, chargeId, status: 'PENDING' })
      await payments.save(child)
      const paidAt = new Date(),
        stored = (await payments.findById(child.id))!
      stored.confirmSubscriptionChargePaid({
        subscriptionId: parent.id,
        provider: parent.provider,
        providerPaymentId: chargeId,
        amount: parent.amount,
        paidAt,
        access: {
          version: 1,
          kind: 'VERIFIED_PERIOD',
          period: {
            startsAt: paidAt.toISOString(),
            endsAt: addUtcCalendarMonths(paidAt, 1).toISOString(),
          },
        },
      })
      await payments.save(stored)
      await repository.recordPaidCycle({
        subscriptionId: parent.id,
        consumerId: parent.consumerId,
        provider: parent.provider,
        providerSubscriptionId: parent.providerSubscriptionId!,
        chargeId,
        paidAt,
      })
      await f.normalize()
      expect((await projectedVisitor(f)).periods).toEqual(before.periods)
      const later = (await payments.findById(child.id))!
      later.refund({
        providerRefundId: `later-refund-${crypto.randomUUID()}`,
        refundedAt: new Date(),
      })
      await payments.save(later)
      await f.normalize()
      const after = await projectedVisitor(f)
      expect(after.periods).toEqual(before.periods)
      expect(after.snapshot.proposal.binding).toEqual(before.snapshot.proposal.binding)
      expect(after.revision).toBe(3)
    })

    test('two real first executors create one visitor receipt and later replays keep both business revisions unchanged', async () => {
      const f = await fixture(true, 'kids'),
        results = await Promise.all([
          f.receiver(members).execute(f.grant, f.context),
          f.receiver(other).execute(f.grant, f.context),
        ])
      expect(results.reduce((sum, item) => sum + (item.value?.granted ?? 0), 0)).toBe(2)
      expect((await projectedVisitor(f)).revision).toBe(1)
      await Promise.all([f.normalize(), f.normalize(other)])
      expect((await projectedVisitor(f)).revision).toBe(1)
      const [counts] = await rig.db
        .sql`select count(*)::int as n from members.entitlement_access_snapshots where account_id=${f.grant.userId}`
      expect(counts?.n).toBe(2)
    })

    test('SQL rejects a foreign anchor, altered anchor hash, wrong audience and missing derivation before trusting a producer', async () => {
      const f = await fixture(true, 'kids'),
        foreign = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      await foreign.receiver(members).execute(foreign.grant, foreign.context)
      const actual = await projectedVisitor(f),
        otherVisitor = await projectedVisitor(foreign),
        [history] = await rig.db
          .sql`select to_jsonb(s) as value from members.entitlement_access_snapshots s where entitlement_id=${actual.id} and revision=1`,
        digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
      if (!history) throw new Error('Controlled real history missing')
      for (const attack of [
        'foreign-anchor',
        'anchor-hash',
        'audience',
        'missing-derivation',
      ] as const) {
        const row = structuredClone(history.value),
          body = row.snapshot,
          derivation = body.proposal.binding.derivation
        if (attack === 'foreign-anchor') {
          derivation.anchorEntitlementId =
            otherVisitor.snapshot.proposal.binding.derivation.anchorEntitlementId
          derivation.anchorSnapshotHash =
            otherVisitor.snapshot.proposal.binding.derivation.anchorSnapshotHash
        } else if (attack === 'anchor-hash') derivation.anchorSnapshotHash = '1'.repeat(64)
        else if (attack === 'audience') derivation.audience = 'adult'
        else delete body.proposal.binding.derivation
        body.revision = row.revision = 2
        body.eventId = row.event_id = crypto.randomUUID()
        body.recordedAt = row.recorded_at = new Date().toISOString()
        body.bindingHash = row.binding_hash = digest(body.proposal.binding)
        body.contentHash = row.content_hash = digest(body.proposal)
        const { snapshotHash: _hash, ...unsigned } = body
        body.snapshotHash = row.snapshot_hash = digest([
          'members.entitlement-access-snapshot',
          1,
          unsigned,
        ])
        expect(
          await sqlRejection(rig.db.sql`insert into members.entitlement_access_snapshots
          select * from jsonb_populate_record(null::members.entitlement_access_snapshots,${JSON.stringify(row)}::jsonb)`),
        ).toMatchObject({ code: '23514', constraint: 'entitlement_access_visitor_binding' })
      }
      expect((await projectedVisitor(f)).revision).toBe(1)
    })

    test('terminal deletion removes the cross-source visitor head and retains its immutable minimal history', async () => {
      const f = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const visitor = await projectedVisitor(f),
        now = new Date()
      await new DrizzleUserDataPurgeRepository(members.db).purgeForUser({
        accountId: f.grant.userId,
        userIds: [f.grant.userId],
        cleanup: { id: crypto.randomUUID(), prefixes: [], createdAt: now, notBefore: now },
      })
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_heads where account_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect(
        await rig.db.sql`select 1 from members.entitlements where user_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_snapshots where entitlement_id=${visitor.id}`,
      ).toHaveLength(1)
      expect((await f.receiver(members).execute(f.grant, f.context)).outcome).toBe(
        'account-deleted',
      )
    })

    test('an unverified historical visitor origin is retained for review and SQL refuses to turn it into licensed periods', async () => {
      const f = await fixture(true, 'kids'),
        product = MURAL_GIFT_ACCESS.kids,
        grantedAt = new Date(f.grant.paidAt),
        receipt = EntitlementAggregate.grant({
          id: crypto.randomUUID(),
          userId: f.grant.userId,
          productId: product.visitorProductId,
          productKind: 'community',
          accessType: 'community',
          courseRef: product.visitorRef,
          offerId: f.grant.purchaseFulfillment.offerId,
          snapshot: createMuralVisitorSnapshot(
            f.grant.purchaseFulfillment.offerId,
            f.grant.purchaseFulfillment.offerSlug,
            grantedAt,
            'kids',
          ),
          sourceKind: 'payment',
          sourceId: crypto.randomUUID(),
          subscriptionId: null,
          grantedAt,
          expiresAt: null,
          idempotencyKey: `subscription-visitor:${f.source.id}:${product.visitorProductId}`,
        })
      await new DrizzleEntitlementRepository(members.db).save(receipt)
      await f.receiver(members).execute(f.grant, f.context)
      const visitor = await projectedVisitor(f)
      expect(visitor.licensed_status).toBe('review')
      expect(visitor.reason).toBe('visitor-capture-unresolved')
      expect(visitor.periods).toEqual([])
      const [original] = await rig.db
          .sql`select to_jsonb(s) as value from members.entitlement_access_snapshots s where entitlement_id=${visitor.id} and revision=1`,
        [positive] = await rig.db
          .sql`select licensed_definition_hash as hash from members.entitlement_access_heads where account_id=${f.grant.userId} and entitlement_id<>${visitor.id}`
      if (!original || !positive) throw new Error('Controlled real receipts missing')
      const row = structuredClone(original.value),
        body = row.snapshot,
        digest = (value: unknown) => createHash('sha256').update(canonicalJson(value)).digest('hex')
      body.proposal.licensed = { hash: positive.hash, status: 'resolved', intervalCount: 1 }
      row.licensed_definition_hash = positive.hash
      body.revision = row.revision = 2
      body.eventId = row.event_id = crypto.randomUUID()
      body.recordedAt = row.recorded_at = new Date().toISOString()
      body.contentHash = row.content_hash = digest(body.proposal)
      const { snapshotHash: _hash, ...unsigned } = body
      body.snapshotHash = row.snapshot_hash = digest([
        'members.entitlement-access-snapshot',
        1,
        unsigned,
      ])
      expect(
        await sqlRejection(rig.db.sql`insert into members.entitlement_access_snapshots
        select * from jsonb_populate_record(null::members.entitlement_access_snapshots,${JSON.stringify(row)}::jsonb)`),
      ).toMatchObject({ code: '23514', constraint: 'entitlement_access_visitor_origin' })
      expect((await projectedVisitor(f)).revision).toBe(1)
    })

    test.each([
      false,
      true,
    ])('refund of the recorded origin clips the visitor in its actual parent transaction, recurring: %s', async (recurring) => {
      const f = await fixture(recurring, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const repository = new DrizzlePaymentRepository(money.db),
        paid = (await repository.findById(f.grant.paymentId))!,
        refundedAt = new Date()
      paid.refund({ providerRefundId: `confirmed-refund-${crypto.randomUUID()}`, refundedAt })
      await repository.save(paid)
      await f.normalize()
      const visitor = await projectedVisitor(f)
      expect(visitor.licensed_status).toBe('resolved')
      expect(visitor.periods).toHaveLength(1)
      expect(new Date(visitor.periods[0].endsAt).toISOString()).toBe(refundedAt.toISOString())
      expect(visitor.parent_id).toBe(f.source.id)
      expect(visitor.revision).toBe(2)
    })

    test('the visitor own Admin audit normalizes through the parent and restoration keeps only its independent manual window', async () => {
      const f = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const visitor = await projectedVisitor(f),
        actorId = crypto.randomUUID(),
        admin = new ManageEntitlementService(
          new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
          new DrizzleEntitlementRepository(members.db),
        )
      await admin.execute({ id: visitor.id, actorId, action: 'revoke' })
      const revoked = await projectedVisitor(f)
      expect(revoked.revision).toBe(2)
      expect(revoked.periods).toHaveLength(1)
      expect(revoked.periods[0].endsAt).not.toBeNull()
      const until = new Date(Date.now() + 86_400_000)
      await admin.execute({ id: visitor.id, actorId, action: 'extend', expiresAt: until })
      const restored = await projectedVisitor(f)
      expect(restored.revision).toBe(3)
      expect(restored.periods).toEqual(revoked.periods)
      expect(restored.manual_periods).toHaveLength(1)
      expect(new Date(restored.manual_periods[0].endsAt).toISOString()).toBe(until.toISOString())
      expect(
        await rig.db
          .sql`select 1 from members.studio_hosting_source_heads where account_id=${f.grant.userId} and source_id=${`entitlement-admin:${visitor.id}`}`,
      ).toHaveLength(0)
    })

    test('a real provider warning closes the visitor paid branch and preserves its independently audited manual window', async () => {
      const f = await fixture(true, 'kids')
      await f.receiver(members).execute(f.grant, f.context)
      const visitor = await projectedVisitor(f),
        actorId = crypto.randomUUID(),
        admin = new ManageEntitlementService(
          new DrizzleEntitlementAdminUnitOfWork(members.db, f.clock),
          new DrizzleEntitlementRepository(members.db),
        )
      await admin.execute({ id: visitor.id, actorId, action: 'revoke' })
      await admin.execute({
        id: visitor.id,
        actorId,
        action: 'extend',
        expiresAt: new Date(Date.now() + 86_400_000),
      })
      const manual = (await projectedVisitor(f)).manual_periods,
        payments = new DrizzlePaymentRepository(money.db),
        paid = (await payments.findById(f.grant.paymentId))!
      paid.recordProviderFinancialReview({
        observation: {
          providerPaymentId: paid.providerPaymentId!,
          localReference: paid.id,
          method: paid.method.type,
          currency: 'BRL',
          amountInCents: paid.amount.amountInCents,
          status: 'PAID',
          paidAt: paid.paidAt!,
          reviewReason: 'MANUAL_SETTLEMENT',
        },
        observedAt: new Date(),
      })
      await payments.save(paid)
      await f.normalize()
      const reviewed = await projectedVisitor(f)
      expect(reviewed.licensed_status).toBe('review')
      expect(reviewed.reason).toBe('visitor-capture-unresolved')
      expect(reviewed.periods).toEqual([])
      expect(reviewed.manual_periods).toEqual(manual)
      const proof = (
        await new DrizzleEntitlementAccessReader(members.db, f.grant.userId).readMetadata(
          [visitor.id],
          new Date(),
        )
      ).get(visitor.id)
      expect(proof).toMatchObject({
        classification: 'financial',
        licensed_status: 'review',
        licensed_current: true,
        manual_status: 'resolved',
        manual_current: true,
      })
      const at = new Date().toISOString(),
        [window] = await members.sql`select w.*,
          members.projected_entitlement_access_active(${f.grant.userId}::uuid,${visitor.id}::uuid,${at}::timestamptz) as active
          from members.projected_entitlement_access_window(${f.grant.userId}::uuid,${visitor.id}::uuid,${at}::timestamptz) w`
      expect(window).toMatchObject({
        status: 'active',
        authority: 'manual',
        active: true,
        reason: null,
      })
      expect(new Date(String(window!.starts_at)).toISOString()).toBe(
        new Date(manual[0]!.startsAt).toISOString(),
      )
      expect(new Date(String(window!.ends_at)).toISOString()).toBe(
        new Date(manual[0]!.endsAt).toISOString(),
      )
      const model = (
        await new DrizzleEntitlementAccessReader(members.db, f.grant.userId).readMany(
          [visitor.id],
          new Date(at),
        )
      ).get(visitor.id)
      expect(model?.resolution).toEqual({
        status: 'active',
        authority: 'manual',
        evaluatedAt: at,
        window: {
          startsAt: new Date(manual[0]!.startsAt).toISOString(),
          endsAt: new Date(manual[0]!.endsAt).toISOString(),
        },
      })
      expect(model?.expiresAt).toEqual(new Date(manual[0]!.endsAt))
    })

    test('the real HMAC route commits financial access despite an old generic delivery marker', async () => {
      const f = await fixture(),
        token = 'controlled-existing-members-token',
        path = '/members/webhooks/grant',
        deliveryId = `grant:${f.grant.paymentId}:${f.grant.financialPurchase.reference.eventId}`,
        http = buildApp({ internalToken: token, financialGrant: f.receiver(members) })
      await http.processed.markProcessed(deliveryId)
      function call(body: unknown = f.grant) {
        const raw = JSON.stringify(body)
        return http.app.handle(
          new Request(`http://members.test.invalid${path}`, {
            method: 'POST',
            body: raw,
            headers: {
              ...signedWebhookHeaders(path, raw, deliveryId),
              'x-internal-token': token,
              'x-consumer-id': f.context.expectedConsumerId,
              [PAYMENTS_SOURCE_CONSUMER_HEADER]: f.context.expectedConsumerId,
            },
          }),
        )
      }
      expect((await call({ ...f.grant, financialPurchase: null })).status).toBe(422)
      expect(f.state.rpcCalls).toBe(0)
      const response = await call()
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ ok: true, granted: 1 })
      expect(http.hubCalls).toHaveLength(1)
      expect(await f.counts()).toEqual({
        entitlements: 1,
        contracts: 1,
        inbox: 1,
        heads: 1,
        sources: 1,
        outbox: 1,
      })
      expect(await (await call()).json()).toEqual({ ok: true, granted: 0 })
      expect(await f.counts()).toEqual({
        entitlements: 1,
        contracts: 1,
        inbox: 1,
        heads: 1,
        sources: 1,
        outbox: 1,
      })
    })

    test('first paid receipt commits contract, access, financial inbox/head and source outbox together', async () => {
      const f = await fixture(),
        service = f.receiver(members),
        result = await service.execute(f.grant, f.context)
      expect(result.outcome).toBe('applied')
      expect(result.value?.granted).toBe(1)
      expect(f.state.rpcCalls).toBe(2)
      const committed = { entitlements: 1, contracts: 1, inbox: 1, heads: 1, sources: 1, outbox: 1 }
      expect(await f.counts()).toEqual(committed)
      const replay = await service.execute(f.grant, f.context)
      expect(replay.outcome).toBe('refreshed')
      expect(replay.value?.granted).toBe(0)
      expect(await f.counts()).toEqual(committed)
    })

    test('two independent executors serialize the same first source without duplicated access or outbox', async () => {
      const f = await fixture(),
        results = await Promise.all([
          f.receiver(members).execute(f.grant, f.context),
          f.receiver(other).execute(f.grant, f.context),
        ])
      expect(results.map((result) => result.outcome).sort()).toEqual(['applied', 'refreshed'])
      expect(results.reduce((total, result) => total + (result.value?.granted ?? 0), 0)).toBe(1)
      expect(await f.counts()).toEqual({
        entitlements: 1,
        contracts: 1,
        inbox: 1,
        heads: 1,
        sources: 1,
        outbox: 1,
      })
    })

    test('the first recurring capture requires its native role, parent ledger and actual period', async () => {
      const f = await fixture(true),
        result = await f.receiver(members).execute(f.grant, f.context)
      expect(result.outcome).toBe('applied')
      expect(result.value?.granted).toBe(1)
      const [row] = await rig.db
        .sql`select source_kind,subscription_id,expires_at from members.entitlements where user_id=${f.grant.userId}`
      expect(row?.source_kind).toBe('subscription')
      expect(row?.subscription_id).toBe(f.grant.subscription!.subscriptionId)
      expect(new Date(String(row?.expires_at)).toISOString()).toBe(
        addUtcCalendarMonths(new Date(f.grant.paidAt), 1).toISOString(),
      )
      expect(await f.counts()).toEqual({
        entitlements: 1,
        contracts: 1,
        inbox: 1,
        heads: 1,
        sources: 1,
        outbox: 1,
      })
    })

    test('the first recurring delivery freezes course grace and a changed server cannot extend that old receipt', async () => {
      const f = await fixture(true)
      expect(
        (await f.receiver(members, undefined, 3).execute(f.grant, f.context)).value?.granted,
      ).toBe(1)
      const [original] = await rig.db
        .sql`select snapshot,expires_at from members.entitlements where user_id=${f.grant.userId}`
      expect(original?.snapshot.courseAccessPolicy).toEqual({
        version: 1,
        subscriptionGraceDays: 3,
      })
      const oldDeadline = String(original?.expires_at)
      const paidPeriodEnd = addUtcCalendarMonths(new Date(f.grant.paidAt), 1).getTime()
      expect(new Date(oldDeadline).getTime()).toBe(paidPeriodEnd + 3 * 86_400_000)
      const [hosting] = await rig.db
        .sql`select snapshot from members.studio_hosting_source_snapshots
        where account_id=${f.grant.userId} order by source_version desc limit 1`
      expect(hosting?.snapshot.resolution.intervals[0]?.endsAt).toBe(
        new Date(paidPeriodEnd).toISOString(),
      )
      const [licensed] = await rig.db.sql`select i.ends_at from members.entitlement_access_heads h
        join members.entitlement_access_intervals i on i.definition_hash=h.licensed_definition_hash
        where h.account_id=${f.grant.userId}`
      expect(new Date(String(licensed?.ends_at)).getTime()).toBe(paidPeriodEnd + 3 * 86_400_000)
      expect(
        (await f.receiver(members, undefined, 12).execute(f.grant, f.context)).value?.granted,
      ).toBe(0)
      const [replayed] = await rig.db
        .sql`select snapshot,expires_at from members.entitlements where user_id=${f.grant.userId}`
      expect(String(replayed?.expires_at)).toBe(oldDeadline)
      expect(replayed?.snapshot.courseAccessPolicy).toEqual(original?.snapshot.courseAccessPolicy)
      const [accessRevisions] = await rig.db
        .sql`select count(*)::int as n from members.entitlement_access_snapshots where account_id=${f.grant.userId}`
      expect(accessRevisions?.n).toBe(1)
      expect(await f.counts()).toEqual({
        entitlements: 1,
        contracts: 1,
        inbox: 1,
        heads: 1,
        sources: 1,
        outbox: 1,
      })
    })

    test.each([
      undefined,
      'kids',
    ] as const)('a normalization/outbox failure rolls back the first grant and receipt, then retries safely, visitor: %s', async (audience) => {
      const f = await fixture(false, audience),
        real = new DrizzleFinancialSourceUnitOfWork(members.db, f.clock),
        failing: FinancialSourceUnitOfWork = {
          run(input, work) {
            return real.run(input, (scope) =>
              work({
                ...scope,
                async normalizeRights() {
                  await scope.normalizeRights()
                  throw new Error('controlled-after-source-outbox-failure')
                },
              }),
            )
          },
        }
      expect(
        await rejected(f.receiver(members, failing).execute(f.grant, f.context)),
      ).toMatchObject({
        message: 'controlled-after-source-outbox-failure',
      })
      expect(await f.counts()).toEqual({
        entitlements: 0,
        contracts: 0,
        inbox: 0,
        heads: 0,
        sources: 0,
        outbox: 0,
      })
      expect(
        await rig.db
          .sql`select 1 from members.entitlement_access_snapshots where account_id=${f.grant.userId}`,
      ).toHaveLength(0)
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(
        audience ? 2 : 1,
      )
    })

    test('a lease expiring after local normalization cannot commit the grant or its outbox', async () => {
      const f = await fixture(),
        real = new DrizzleFinancialSourceUnitOfWork(members.db, f.clock),
        delayed: FinancialSourceUnitOfWork = {
          run(input, work) {
            return real.run(input, async (scope) => {
              const result = await work(scope)
              f.state.now = Date.now() + 15_000
              return result
            })
          },
        }
      expect(
        await rejected(f.receiver(members, delayed).execute(f.grant, f.context)),
      ).toBeInstanceOf(FinancialSourceUnavailableError)
      expect(await f.counts()).toEqual({
        entitlements: 0,
        contracts: 0,
        inbox: 0,
        heads: 0,
        sources: 0,
        outbox: 0,
      })
    })

    test('a deletion fence retains a terminal receipt without first access or an outbox grant', async () => {
      const f = await fixture()
      await rig.db
        .sql`insert into members.account_deletion_fences(account_id,created_at) values (${f.grant.userId},clock_timestamp())`
      expect((await f.receiver(members).execute(f.grant, f.context)).outcome).toBe(
        'account-deleted',
      )
      expect(await f.counts()).toEqual({
        entitlements: 0,
        contracts: 0,
        inbox: 1,
        heads: 1,
        sources: 0,
        outbox: 0,
      })
    })
  },
)
