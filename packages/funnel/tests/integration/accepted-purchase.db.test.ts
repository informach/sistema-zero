import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { sqlRejection } from '../../../multiplayer/tests/helpers/sql-error'
import { DrizzleAcceptedPurchaseRepository } from '../../src/db/accepted-purchase.repository'
import { createFunnelRepo } from '../../src/db/repo'
import { leads, schema } from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import {
  AcceptedPurchaseConflictError,
  type AcceptedPurchaseReservation,
  acceptedPurchaseId,
} from '../../src/server/accepted-purchase'
import { executeCheckoutPlan } from '../../src/server/checkout-dispatch'
import type { CheckoutPlan } from '../../src/server/checkout-plan'
import {
  createPurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '../../src/server/purchased-offer-snapshot'
import { fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

describe.skipIf(!process.env.MP_TEST_DATABASE_URL)(
  'contrato aceito antes da cobrança em SQL real',
  () => {
    let sql: ReturnType<typeof postgres>,
      db: ReturnType<typeof drizzle<typeof schema>>,
      repository: DrizzleAcceptedPurchaseRepository
    beforeAll(async () => {
      sql = postgres(assertDisposableEnvironment(process.env).databaseUrl, {
        max: 4,
        onnotice() {},
        connection: { statement_timeout: 5000, lock_timeout: 1500 },
      })
      db = drizzle(sql, { schema, casing: 'snake_case' })
      await migrate(db, {
        migrationsFolder: fileURLToPath(new URL('../../src/db/migrations/', import.meta.url)),
        migrationsTable: 'funil_migrations',
      })
      repository = new DrizzleAcceptedPurchaseRepository(db)
    }, 60_000)
    afterAll(async () => {
      await sql?.end({ timeout: 5 })
    })
    async function fixture(
      kind: 'card' | 'subscription' = 'card',
    ): Promise<AcceptedPurchaseReservation> {
      const [lead] = await db.insert(leads).values({}).returning({ id: leads.id })
      if (!lead) throw new Error('Missing synthetic lead')
      const purchaseFulfillment = fakePurchaseFulfillment(`fixture-${randomUUID()}`)
      return {
        leadId: lead.id,
        idempotencyKey: `test-${randomUUID()}`,
        kind,
        requestHash: 'a'.repeat(64),
        context: {
          offerRef: purchaseFulfillment.offerSlug,
          nome: 'Pessoa de teste',
          email: 'accepted-purchase@example.invalid',
          telefone: '11999990000',
          document: '00000000000',
          offerSnapshot: createPurchasedOfferSnapshot(
            {
              purchaseFulfillment,
              amountInCents: 9700,
              offerId: purchaseFulfillment.offerId,
              offerSlug: purchaseFulfillment.offerSlug,
              couponCode: null,
              listPriceCents: 9700,
              discountCents: 0,
              currency: 'BRL',
              guaranteeDays: 7,
              ...(kind === 'subscription'
                ? ({
                    pricingMode: 'subscription',
                    billingIntervalMonths: 1,
                    accessMode: 'billing_cycle',
                    accessDurationValue: null,
                    accessDurationUnit: null,
                  } as const)
                : ({
                    pricingMode: 'one_time',
                    billingIntervalMonths: null,
                    accessMode: 'fixed',
                    accessDurationValue: 6,
                    accessDurationUnit: 'months',
                  } as const)),
            },
            { termsVersion: 'synthetic-contract-v1' },
          ),
        },
      }
    }
    async function rejected(operation: Promise<unknown>) {
      try {
        await operation
      } catch (error) {
        return error
      }
      throw new Error('Expected rejection')
    }
    test('authenticated original account survives SQL and cannot be rebound by an older writer', async () => {
      const input = await fixture(),
        accountId = randomUUID(),
        otherAccountId = randomUUID(),
        paymentId = randomUUID()
      input.context.buyerAccountId = accountId
      const reserved = await repository.reserveAcceptedPurchase(input)
      expect(reserved.context.buyerAccountId).toBe(accountId)
      expect(reserved.buyer).toBeNull()
      expect((await repository.acceptedPurchase(reserved.id))?.context.buyerAccountId).toBe(
        accountId,
      )
      expect(
        await rejected(
          repository.reserveAcceptedPurchase({
            ...input,
            context: { ...input.context, buyerAccountId: otherAccountId },
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      await repository.recordAcceptedPurchaseSource({
        id: reserved.id,
        leadId: input.leadId,
        paymentId,
      })
      expect(
        await rejected(
          repository.bindAcceptedPurchaseBuyer({
            id: reserved.id,
            accountId: otherAccountId,
            created: false,
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect(
        await sqlRejection(sql`update funil.accepted_purchase_contracts
          set buyer_account_id=${otherAccountId},buyer_is_new=false,buyer_registered_at=clock_timestamp()
          where id=${reserved.id}`),
      ).toMatchObject({ code: '23514', constraint: 'accepted_purchase_authenticated_buyer' })
      const bound = await repository.bindAcceptedPurchaseBuyer({
        id: reserved.id,
        accountId,
        created: false,
      })
      expect(bound.buyer?.accountId).toBe(accountId)
      expect(
        await sqlRejection(sql`update funil.accepted_purchase_contracts
          set context=jsonb_set(context,'{buyerAccountId}',to_jsonb(${otherAccountId}::text))
          where id=${reserved.id}`),
      ).toMatchObject({ code: '23514' })
    })
    test('reserva concorrente captura o mesmo contrato antes de haver fonte financeira', async () => {
      const input = await fixture(),
        [first, second] = await Promise.all([
          repository.reserveAcceptedPurchase(input),
          repository.reserveAcceptedPurchase(input),
        ])
      expect(first).toEqual(second)
      expect(first.id).toMatch(
        /^[a-f0-9]{8}-[a-f0-9]{4}-8[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,
      )
      expect(first.paymentId).toBeNull()
      expect(first.subscriptionId).toBeNull()
      input.context.offerSnapshot.purchaseFulfillment.items[0]!.fulfillment
        .studioHosting!.multiplayer = true
      expect(
        (await repository.acceptedPurchase(first.id))?.context.offerSnapshot.purchaseFulfillment
          .items[0]?.fulfillment.studioHosting?.multiplayer,
      ).toBe(false)
      expect(await rejected(repository.reserveAcceptedPurchase(input))).toBeInstanceOf(
        AcceptedPurchaseConflictError,
      )
      const restarted = new DrizzleAcceptedPurchaseRepository(db)
      expect(await restarted.acceptedPurchase(first.id)).toEqual(first)
      expect(
        await sql`select id from funil.accepted_purchase_contracts where lead_id=${input.leadId}`,
      ).toHaveLength(1)
    })
    test('comprador confirmado é imutável, recibo exige comprador e ciclo conserva a fonte original', async () => {
      const input = await fixture('subscription')
      input.context.offerSnapshot.couponCode = 'TEST-PROMO'
      input.context.offerSnapshot.discountCents = 100
      input.context.offerSnapshot.chargedPriceCents = 9600
      const stored = await repository.reserveAcceptedPurchase(input),
        accountId = randomUUID(),
        subscriptionId = randomUUID(),
        firstPayment = randomUUID(),
        cyclePayment = randomUUID()
      expect(
        await rejected(
          repository.bindAcceptedPurchaseBuyer({ id: stored.id, accountId, created: true }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      await repository.recordAcceptedPurchaseSource({
        id: stored.id,
        leadId: input.leadId,
        paymentId: firstPayment,
        subscriptionId,
      })
      expect(
        await rejected(repository.markAcceptedPurchaseGranted({ id: stored.id, accountId })),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      const [first, retry] = await Promise.all([
        repository.bindAcceptedPurchaseBuyer({ id: stored.id, accountId, created: true }),
        repository.bindAcceptedPurchaseBuyer({ id: stored.id, accountId, created: false }),
      ])
      expect(first.buyer).toEqual(retry.buyer)
      expect(first.buyer?.accountId).toBe(accountId)
      expect(
        await rejected(
          repository.bindAcceptedPurchaseBuyer({
            id: stored.id,
            accountId: randomUUID(),
            created: false,
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect(
        await sqlRejection(
          sql`update funil.accepted_purchase_contracts set buyer_account_id=${randomUUID()} where id=${stored.id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'accepted_purchase_buyer_immutable' })
      await repository.markAcceptedPurchaseGranted({ id: stored.id, accountId })
      const receipt = (await repository.acceptedPurchase(stored.id))!.membersGrantedAt
      await repository.markAcceptedPurchaseGranted({ id: stored.id, accountId })
      expect((await repository.acceptedPurchase(stored.id))!.membersGrantedAt).toEqual(receipt)
      expect(
        await sqlRejection(
          sql`update funil.accepted_purchase_contracts set members_granted_at=null where id=${stored.id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'accepted_purchase_grant_immutable' })
      await repository.recordAcceptedCyclePayment({
        id: stored.id,
        leadId: input.leadId,
        subscriptionId,
        paymentId: cyclePayment,
      })
      await repository.recordAcceptedCyclePayment({
        id: stored.id,
        leadId: input.leadId,
        subscriptionId,
        paymentId: cyclePayment,
      })
      expect((await repository.acceptedPurchase(stored.id))?.paymentId).toBe(firstPayment)
      expect(await createFunnelRepo(db).paymentContext(cyclePayment)).toMatchObject({
        offerSnapshot: input.context.offerSnapshot,
      })
      expect(await createFunnelRepo(db).couponForPayment(firstPayment)).toBe('TEST-PROMO')
      expect(await createFunnelRepo(db).couponForPayment(cyclePayment)).toBeNull()
      expect([...(await sql`select payment_id from funil.leads where id=${input.leadId}`)]).toEqual(
        [{ payment_id: firstPayment }],
      )
      expect(
        await rejected(
          repository.recordAcceptedCyclePayment({
            id: stored.id,
            leadId: input.leadId,
            subscriptionId: randomUUID(),
            paymentId: randomUUID(),
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
    })
    test('mesma tentativa não troca corpo ou comprador e SQL não altera o contrato', async () => {
      const input = await fixture(),
        first = await repository.reserveAcceptedPurchase(input)
      expect(
        await rejected(
          repository.reserveAcceptedPurchase({ ...input, requestHash: 'b'.repeat(64) }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect(
        await rejected(
          repository.reserveAcceptedPurchase({
            ...input,
            context: { ...input.context, email: 'other@example.invalid' },
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect(
        await sqlRejection(
          sql`update funil.accepted_purchase_contracts set context=context||'{}'::jsonb,request_hash=${'c'.repeat(64)} where id=${first.id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'accepted_purchase_immutable' })
      expect(await repository.acceptedPurchase(first.id)).toEqual(first)
    })
    test('fonte confirmada liga uma vez e a assinatura encontra sempre o contrato original', async () => {
      const input = await fixture('subscription'),
        first = await repository.reserveAcceptedPurchase(input),
        paymentId = randomUUID(),
        subscriptionId = randomUUID()
      expect(
        await rejected(
          repository.recordAcceptedPurchaseSource({
            id: first.id,
            leadId: randomUUID(),
            subscriptionId,
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      const bound = await repository.recordAcceptedPurchaseSource({
        id: first.id,
        leadId: first.leadId,
        paymentId,
        subscriptionId,
      })
      expect(
        await repository.recordAcceptedPurchaseSource({
          id: first.id,
          leadId: first.leadId,
          paymentId,
          subscriptionId,
        }),
      ).toEqual(bound)
      expect(await repository.acceptedPurchaseForSubscription(subscriptionId)).toEqual(bound)
      expect(await repository.acceptedPurchaseForPayment(paymentId)).toEqual(bound)
      expect(await repository.acceptedPurchaseForPayment(randomUUID())).toBeNull()
      expect(await repository.acceptedPurchaseForPayment('not-a-payment')).toBeNull()
      const cyclePaymentId = randomUUID()
      await repository.recordAcceptedCyclePayment({
        id: first.id,
        leadId: first.leadId,
        paymentId: cyclePaymentId,
        subscriptionId,
      })
      await createFunnelRepo(db).setPayment(first.leadId, randomUUID())
      expect(await repository.acceptedPurchaseForPayment(cyclePaymentId)).toEqual(bound)
      expect(await repository.acceptedPurchaseForPayment(paymentId)).toEqual(bound)
      expect(
        await rejected(
          repository.recordAcceptedPurchaseSource({
            id: first.id,
            leadId: first.leadId,
            paymentId: randomUUID(),
            subscriptionId,
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect(
        await sqlRejection(
          sql`update funil.accepted_purchase_contracts set subscription_id=null where id=${first.id}`,
        ),
      ).toEqual({ code: '23514', constraint: 'accepted_purchase_source_immutable' })
      expect(
        await sqlRejection(
          sql`update funil.lead_payments set customer_email='other@example.invalid' where payment_id=${paymentId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'accepted_purchase_invoice_immutable' })
      await sql`delete from funil.leads where id=${input.leadId}`
      expect(await repository.acceptedPurchase(first.id)).toBeNull()
      expect(
        await sql`select payment_id from funil.lead_payments where payment_id=${paymentId}`,
      ).toHaveLength(0)
    })
    test('contrato futuro não é reservado e apagar o lead remove somente seus dados', async () => {
      const input = await fixture(),
        other = await fixture(),
        kept = await repository.reserveAcceptedPurchase(other)
      const invalid = JSON.parse(JSON.stringify(input))
      invalid.context.offerSnapshot.version = 3
      expect(await rejected(repository.reserveAcceptedPurchase(invalid))).toBeInstanceOf(
        AcceptedPurchaseConflictError,
      )
      const first = await repository.reserveAcceptedPurchase(input)
      await sql`delete from funil.leads where id=${input.leadId}`
      expect(await repository.acceptedPurchase(first.id)).toBeNull()
      expect(await repository.acceptedPurchase(kept.id)).toEqual(kept)
    })

    test('RPC de falha só ocorre depois do commit e o reenvio conserva o contrato aceito', async () => {
      const input = await fixture(),
        id = await acceptedPurchaseId(input.idempotencyKey),
        paymentId = randomUUID()
      let calls = 0,
        fail = true
      const transport = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        async fetch(request) {
          const body = await request.json(),
            stored = await repository.acceptedPurchase(body.metadata?.purchaseContractId)
          if (!stored) throw new Error('Financial RPC occurred before committed purchase contract')
          calls++
          return fail
            ? Response.json(
                { error: { code: 'PROVIDER_ERROR', message: 'Controlled local failure' } },
                { status: 503 },
              )
            : Response.json({ id: paymentId, status: 'PENDING' }, { status: 201 })
        },
      })
      const gateway = createGatewayClient({
        baseUrl: transport.url.href.replace(/\/$/, ''),
        consumerId: 'funnel',
        hmacSecret: 'local-contract-test-only-secret',
        paymentTimeoutMs: 5000,
      })
      const repo = createFunnelRepo(db),
        deps = { repo, gateway, resolveOffer: () => null }
      const planOf = async (context: typeof input.context): Promise<CheckoutPlan> => ({
        id: randomUUID(),
        leadId: input.leadId,
        offerRef: context.offerRef,
        couponCode: null,
        idempotencyKey: input.idempotencyKey,
        kind: 'card',
        intervalMonths: null,
        paymentContext: context,
        bodyJson: JSON.stringify({
          amountInCents: 9700,
          method: 'CREDIT_CARD',
          card: { token: 'synthetic-token-never-persist' },
          metadata: {
            purchaseContractId: id,
            purchaseContractHash: await purchasedOfferFingerprint(context.offerSnapshot),
          },
        }),
      })
      try {
        const original = await planOf(input.context),
          attempt = await executeCheckoutPlan(original, deps)
        expect(attempt.outcome).toBe('unknown')
        expect(calls).toBe(1)
        const stored = await repository.acceptedPurchase(id)
        expect(stored?.paymentId).toBeNull()
        expect(JSON.stringify(stored)).not.toContain('synthetic-token-never-persist')
        const changed = structuredClone(input.context)
        changed.offerSnapshot.purchaseFulfillment.items[0]!.fulfillment.studioHosting!.multiplayer =
          true
        const conflict = await executeCheckoutPlan(await planOf(changed), deps)
        expect(conflict.response.status).toBe(409)
        expect(calls).toBe(1)
        fail = false
        expect((await executeCheckoutPlan(original, deps)).outcome).toBe('recorded')
        expect(calls).toBe(2)
        expect((await repository.acceptedPurchase(id))?.paymentId).toBe(paymentId)
        expect((await repo.paymentContext(paymentId))?.offerSnapshot).toEqual(
          input.context.offerSnapshot,
        )
        expect(
          await sql`select id from funil.accepted_purchase_contracts where lead_id=${input.leadId}`,
        ).toHaveLength(1)
      } finally {
        transport.stop(true)
      }
    })

    test('conflito na fatura reverte também a ligação da fonte financeira', async () => {
      const input = await fixture(),
        other = await fixture(),
        reserved = await repository.reserveAcceptedPurchase(input),
        paymentId = randomUUID()
      await createFunnelRepo(db).setPayment(other.leadId, paymentId)
      expect(
        await rejected(
          repository.recordAcceptedPurchaseSource({
            id: reserved.id,
            leadId: input.leadId,
            paymentId,
          }),
        ),
      ).toBeInstanceOf(AcceptedPurchaseConflictError)
      expect((await repository.acceptedPurchase(reserved.id))?.paymentId).toBeNull()
      expect((await createFunnelRepo(db).getLead(input.leadId))?.paymentId).toBeNull()
      expect(
        (await sql`select lead_id from funil.lead_payments where payment_id=${paymentId}`)[0]
          ?.lead_id,
      ).toBe(other.leadId)
    })
  },
)
