import { afterAll, beforeAll, expect, test } from 'bun:test'
import { familyBonusBasisMetadata } from '@sistemazero/core/referrals'
import { signHmac } from '@sistemazero/core/security'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { DrizzleConsumerRepository } from '../../../payments/src/infrastructure/persistence/drizzle/consumer.repository'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleReferralBonusFactsReader } from '../../../payments/src/infrastructure/persistence/drizzle/referral-bonus-facts.repository'
import { consumers } from '../../../payments/src/infrastructure/persistence/drizzle/schema'
import { storeRawBody } from '../../../payments/src/interfaces/http/raw-body'
import { referralBonusFactsRoutes } from '../../../payments/src/interfaces/http/routes/referral-bonus-facts.routes'
import { createFamilyPauseFundingTestConnection } from '../../../payments/tests/support/family-pause-funding-fixture'
import { BonusReconciliationService } from '../../src/application/conversions/bonus-reconciliation.service'
import { RecordConversionService } from '../../src/application/conversions/record-conversion.service'
import { BonusFinancialSourceClient } from '../../src/infrastructure/gateways/bonus-financial-source.client'
import { DrizzleAcquisitionRepository } from '../../src/infrastructure/persistence/drizzle/acquisition.repository'
import { DrizzleBonusReconciliationRepository } from '../../src/infrastructure/persistence/drizzle/bonus-reconciliation.repository'
import { DrizzleCampaignRepository } from '../../src/infrastructure/persistence/drizzle/campaign.repository'
import { DrizzleProcessedWebhookStore } from '../../src/infrastructure/persistence/drizzle/processed-webhook.store'
import { DrizzleReferralRepository } from '../../src/infrastructure/persistence/drizzle/referral.repository'
import { webhooksRoutes } from '../../src/interfaces/http/webhooks.routes'
import { silentLogger } from '../fakes/in-memory'
import { financialFact } from '../support/bonus-financial-facts'
import {
  createIsolatedBonusDatabase,
  type IsolatedBonusDatabase,
} from '../support/isolated-bonus-database'

const url = process.env.TEST_DATABASE_URL
const run = url ? test : test.skip
let paymentDb: Awaited<ReturnType<typeof createFamilyPauseFundingTestConnection>> | undefined
let referralDb: IsolatedBonusDatabase | null = null
beforeAll(async () => {
  if (!url) return
  referralDb = await createIsolatedBonusDatabase(url)
  paymentDb = await createFamilyPauseFundingTestConnection(referralDb.url)
  await migrate(referralDb.db, {
    migrationsFolder: `${import.meta.dir}/../../src/infrastructure/persistence/drizzle/migrations`,
    migrationsTable: 'referrals_migrations',
  })
}, 30000)
afterAll(async () => {
  await paymentDb?.close()
  await referralDb?.close()
})

run(
  'actual TCP signed partial updates + Payments source/PG + Referrals ledger; reordered delivery and lost ACK do not duplicate refunds',
  async () => {
    if (!paymentDb || !referralDb) return
    const secret = 'fam38-disposable-referral-hmac-secret'
    const internalToken = 'fam38-disposable-private-token'
    await paymentDb.db.insert(consumers).values({
      id: 'referrals',
      name: 'Referrals fixture',
      hmacSecret: secret,
      allowedCidrs: ['127.0.0.1/32', '::1/128'],
    })
    const sourceApp = new Elysia()
      .onParse(async ({ request, contentType }) => {
        if (contentType === 'application/json') {
          const raw = await request.text()
          storeRawBody(request, raw)
          return JSON.parse(raw)
        }
      })
      .use(
        referralBonusFactsRoutes({
          internalToken,
          auth: {
            consumers: new DrizzleConsumerRepository(paymentDb.db),
            logger: silentLogger,
            trustProxy: false,
            trustedProxyHops: 1,
            hmacToleranceSeconds: 300,
          },
          rateLimiter: { check: () => ({ allowed: true, retryAfterSeconds: 0 }) },
          reader: new DrizzleReferralBonusFactsReader(paymentDb.db),
        }),
      )
      .listen({ hostname: '127.0.0.1', port: 0 })
    if (!sourceApp.server) throw new Error('source not listening')
    const base = `http://127.0.0.1:${sourceApp.server.port}`
    const source = new BonusFinancialSourceClient({
      baseUrl: base,
      internalToken,
      hmacSecret: secret,
    })
    const repository = new DrizzleReferralRepository(referralDb.db)
    const ledger = new DrizzleBonusReconciliationRepository(referralDb.db)
    const bonus = new BonusReconciliationService(ledger, source)
    const record = new RecordConversionService(
      repository,
      new DrizzleAcquisitionRepository(referralDb.db),
      new DrizzleCampaignRepository(referralDb.db),
      {
        async getPayment() {
          throw new Error('legacy payment path must not be used by partial')
        },
        async getSubscriptionCreatedAt() {
          return null
        },
        async readPaidHistory() {
          return { offerIds: [], hasFamilyBase: false }
        },
      },
      {
        async getOfferById() {
          return null
        },
      },
      { conversionOfferSlugs: [], bonusAmountCents: 26000, matureHours: 180 },
      silentLogger,
      undefined,
      bonus,
    )
    const webhooks = new Elysia()
      .use(
        webhooksRoutes({
          logger: silentLogger,
          handle: record,
          processedWebhooks: new DrizzleProcessedWebhookStore(referralDb.db),
          webhookHmacSecret: secret,
          requireSignature: true,
          webhookToleranceSeconds: 300,
          webhookProcessingStaleMs: 60000,
        }),
      )
      .listen({ hostname: '127.0.0.1', port: 0 })
    if (!webhooks.server) throw new Error('webhook not listening')
    try {
      const allocation = financialFact().allocation
      if (!allocation) throw new Error('missing fixture allocation')
      let payment = PaymentAggregate.create({
        consumerId: 'actual-cash-owner-not-funnel',
        amount: Money.fromCents(372900),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: {
          familyId: allocation.familyId,
          familyOrderId: allocation.orderId,
          chargeId: allocation.chargeId,
          familyCashAllocationV1: JSON.stringify(allocation),
          ...familyBonusBasisMetadata({
            offerId: allocation.components[0]?.offerId ?? '',
            eligiblePaidCents: 319000,
            listPriceCents: 319000,
            cycleMonths: 12,
          }),
        },
      })
      payment.registerProviderCharge({
        providerPaymentId: crypto.randomUUID(),
        txid: crypto.randomUUID().replaceAll('-', ''),
      })
      payment.markPaid(new Date())
      const payments = new DrizzlePaymentRepository(paymentDb.db)
      await payments.save(payment)
      {
        const restored = await payments.findById(payment.id)
        if (!restored) throw new Error('payment missing')
        payment = restored
      }
      const send = async (deliveryId: string) => {
        const raw = JSON.stringify({
          id: deliveryId,
          event: 'payment.partial_refund_updated',
          data: { paymentId: payment.id, consumerId: payment.consumerId },
        })
        const timestamp = Math.floor(Date.now() / 1000)
        return fetch(`http://127.0.0.1:${webhooks.server?.port}/webhooks/payments`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-signature': `t=${timestamp},v1=${signHmac(secret, raw, timestamp)}`,
          },
          body: raw,
        })
      }
      // Partial delivery can precede conversion. The later snapshot check must consume all current receipts.
      const first = payment.requestPartialRefund(
        {
          consumerId: payment.consumerId,
          key: 'first-partial',
          amountInCents: 79750n,
          reason: 'secret reason not exposed',
          attribution: {
            kind: 'family_component_v1',
            familyId: allocation.familyId,
            orderId: allocation.orderId,
            componentId: allocation.components[0]?.componentId ?? '',
          },
        },
        new Date(),
      ).refund
      payment.observePartialRefund(first.executionId, 'SUCCEEDED', 'DEVOLVIDO', new Date())
      await payments.save(payment)
      {
        const restored = await payments.findById(payment.id)
        if (!restored) throw new Error('payment missing')
        payment = restored
      }
      expect((await send(crypto.randomUUID())).status).toBe(200)
      const owner = await repository.createAmbassadorWithCode({
        name: 'Ambassador',
        email: 'ambassador@example.test',
        pageToken: crypto.randomUUID().repeat(2),
        code: 'owner-abcd',
      })
      if (owner.kind !== 'created') throw new Error('fixture owner')
      await repository.insertConversion({
        codeId: owner.code.id,
        ambassadorId: owner.ambassador.id,
        subscriberEmail: 'private-family@example.test',
        audience: 'kids',
        redemptionId: null,
        paymentId: payment.id,
        subscriptionId: null,
        offerSlug: 'family',
        amountCents: 372900n,
        bonusCents: 26000,
        status: 'pending',
        paidAt: new Date(),
        maturesAt: new Date(Date.now() - 1),
      })
      const created = await bonus.reconcilePayment(payment.id)
      expect(created?.view.effectiveBonusCents).toBe(19500)
      const second = payment.requestPartialRefund(
        {
          consumerId: payment.consumerId,
          key: 'second-partial',
          amountInCents: 79750n,
          reason: 'another private reason',
          attribution: {
            kind: 'family_component_v1',
            familyId: allocation.familyId,
            orderId: allocation.orderId,
            componentId: allocation.components[0]?.componentId ?? '',
          },
        },
        new Date(),
      ).refund
      payment.observePartialRefund(second.executionId, 'SUCCEEDED', 'DEVOLVIDO', new Date())
      await payments.save(payment)
      {
        const restored = await payments.findById(payment.id)
        if (!restored) throw new Error('payment missing')
        payment = restored
      }
      const deliveryId = crypto.randomUUID()
      const accepted = await send(deliveryId)
      await accepted.arrayBuffer() // discarded ACK, not a second logical delivery
      expect((await send(deliveryId)).status).toBe(200)
      await referralDb.sql`truncate referrals.processed_webhooks`
      expect((await send(crypto.randomUUID())).status).toBe(200)
      if (!created) throw new Error('conversion missing')
      const statement = (await ledger.views([created.id])).get(created.id)
      expect(statement?.effectiveBonusCents).toBe(13000)
      expect(
        (await ledger.history(created.id)).filter((e) => e.data.kind === 'refund').length,
      ).toBe(2)
      expect(JSON.stringify(statement)).not.toContain('private-family')
      expect(JSON.stringify(statement)).not.toContain('secret reason')
      const evidence = await source.read([payment.id])
      expect(evidence.facts[0]?.consumerId).toBe('actual-cash-owner-not-funnel')
    } finally {
      await webhooks.stop(true)
      await sourceApp.stop(true)
    }
  },
  15000,
)
