import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  PAYMENTS_SOURCE_CONSUMER_HEADER,
  purchasedOfferFingerprint,
} from '@sistemazero/core/commerce'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { sql } from 'drizzle-orm'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { applyMembersHistory } from '../../../multiplayer/tests/helpers/members-history'
import { createMultiplayerRig } from '../../../multiplayer/tests/helpers/rig'
import { buildCyclePayment } from '../../../payments/src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../../payments/src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { createDbConnection as createPaymentsConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../../payments/src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../../payments/src/infrastructure/persistence/drizzle/subscription.repository'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { GrantEntitlementService } from '../../src/application/grant-entitlement/grant-entitlement.service'
import { PrepareFinancialPurchaseService } from '../../src/application/grant-entitlement/prepare-financial-purchase.service'
import { ReceiveFinancialPurchaseService } from '../../src/application/grant-entitlement/receive-financial-purchase.service'
import { FinancialSourceUnavailableError } from '../../src/domain/entitlement/financial-source.errors'
import type { FinancialSourceUnitOfWork } from '../../src/domain/ports/financial-source-transaction.port'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFinancialSourceUnitOfWork } from '../../src/infrastructure/persistence/drizzle/financial-source.transaction'
import { DrizzleGrantEntitlementUnitOfWork } from '../../src/infrastructure/persistence/drizzle/grant-entitlement.transaction'
import { DrizzlePurchaseContractRepository } from '../../src/infrastructure/persistence/drizzle/purchase-contract.repository'
import { financialPurchaseGrantFixture } from '../fixtures/financial-purchase-grant'
import { buildApp, signedWebhookHeaders } from '../helpers'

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
    ) {
      const repository = new DrizzleSubscriptionRepository(money.db),
        payments = new DrizzlePaymentRepository(money.db)
      let parent = SubscriptionAggregate.create({
        consumerId: 'actual-money-owner',
        amount: Money.fromCents(grant.financialPurchase.commercial.chargedPriceCents),
        card: { brand: 'visa', last4: '4242' },
        providerPlanId: 'controlled-plan',
        intervalMonths: 1,
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: {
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
        nativeCharge = `native-charge-${crypto.randomUUID()}`
      parent.registerProviderSubscription(nativeSubscription)
      parent.registerInitialProviderPayment(nativeCharge)
      parent.activate()
      await repository.save(parent)
      parent = (await repository.findById(parent.id))!
      const child = buildCyclePayment({
        subscription: parent,
        chargeId: nativeCharge,
        status: 'PENDING',
      })
      await payments.save(child)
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

    async function fixture(recurring = false) {
      const grant = financialPurchaseGrantFixture(recurring),
        consumerId = 'actual-money-owner',
        paidAt = new Date(Date.now() - 100),
        journal = new DrizzleFinancialSourceJournal(money.db),
        cash = recurring
          ? await recurringPayment(grant, paidAt)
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
          grants: new GrantEntitlementService({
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
          }),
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
      return { grant, receiver, counts, context, state, clock }
    }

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

    test('a normalization/outbox failure rolls back the first grant and receipt, then retries safely', async () => {
      const f = await fixture(),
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
      expect((await f.receiver(members).execute(f.grant, f.context)).value?.granted).toBe(1)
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
