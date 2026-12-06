import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { addCalendarMonths, fundingGroups } from '@sistemazero/core/commerce/family-order'
import { FamilyPricingQuoteSchema, refundUnusedDays } from '@sistemazero/core/family-commerce'
import type { FamilyPauseReturnRequest } from '@sistemazero/core/family-commerce/pause-return'
import { FAMILY_PAUSE_FUNDING_PATH } from '@sistemazero/core/family-commerce/pause-return'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyPauseGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-pause-routes'
import { CourseCreditService } from '../../../payments/src/application/course-credit/course-credit.service'
import { PaymentAggregate } from '../../../payments/src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../../payments/src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../../payments/src/domain/value-objects/idempotency-key'
import { Money } from '../../../payments/src/domain/value-objects/money'
import { PaymentMethod } from '../../../payments/src/domain/value-objects/payment-method'
import { createFamilyPauseReturnSource } from '../../../payments/src/infrastructure/gateways/family-return.gateway'
import { DrizzleCourseCreditLookup } from '../../../payments/src/infrastructure/persistence/drizzle/course-credit-lookup.repository'
import { DrizzleFamilyFundingFactsReader } from '../../../payments/src/infrastructure/persistence/drizzle/family-funding-facts.repository'
import { DrizzlePaymentRepository } from '../../../payments/src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../../payments/src/infrastructure/persistence/drizzle/subscription.repository'
import {
  createFamilyPauseFundingTestConnection,
  serveFamilyPauseFundingFixture,
} from '../../../payments/tests/support/family-pause-funding-fixture'
import {
  componentEarlyExits,
  familyOrders,
  fulfillmentOperations,
  purchasedComponents,
  schema,
} from '../../src/db/schema'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import { createEarlyExitStore } from '../../src/server/family-order/early-exit-store'
import { createPaidFamilyBasePresence } from '../../src/server/family-order/paid-base-presence'
import { handlePaidFamilyBasePresence } from '../../src/server/family-order/paid-base-presence.http'
import { createPauseFundingSource } from '../../src/server/family-order/pause-funding.gateway'
import { FamilyPauseReturnUnavailableError } from '../../src/server/family-order/pause-return-window'
import { createFamilyOrderStore, type NewFamilyOrder } from '../../src/server/family-order/store'
import { EARLY_EXIT_ADMIN, syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'
import {
  ANNUAL_PLAN,
  acceptancesFor,
  familyQuote,
  MONTHLY_EXTRA,
  MONTHLY_PLAN,
  verifiedPeriod,
} from '../fixtures/family-order'

const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url) throw new Error('SQL obrigatório.')
const OWNER = 'financial-owner-fam24'
const at = new Date('2026-12-04T12:00:00.000Z'),
  paidAt = new Date('2026-12-01T12:00:00.000Z')
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!url)('FAM24 presença: Funnel e Payments em PG real, sem Efí/Auth/Members', () => {
  let admin: ReturnType<typeof postgres>, client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  let money: Awaited<ReturnType<typeof createFamilyPauseFundingTestConnection>>
  let store: ReturnType<typeof createFamilyOrderStore>,
    payments: DrizzlePaymentRepository,
    subscriptions: DrizzleSubscriptionRepository,
    facts: DrizzleFamilyFundingFactsReader
  const name = `fam24_presence_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!url) throw new Error('SQL ausente.')
    const base = new URL(url)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    base.pathname = `/${name}`
    client = postgres(base.toString(), { max: 5, onnotice() {} })
    db = drizzle(client, { schema })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
    money = await createFamilyPauseFundingTestConnection(base.toString())
    store = createFamilyOrderStore(db)
    payments = new DrizzlePaymentRepository(money.db)
    subscriptions = new DrizzleSubscriptionRepository(money.db)
    facts = new DrizzleFamilyFundingFactsReader(money.db, () => at)
  }, 60000)
  afterAll(async () => {
    await money?.close()
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${name}" with (force)`)
      await admin.end({ timeout: 2 })
    }
  })

  /** Fixture de documentos aceitos: usa snapshot/Core e writers SQL reais, sem simular o checkout/Auth. */
  async function order(
    items: Parameters<typeof familyQuote>[0],
    familyId: string,
    credit = false,
    forcedId?: string,
    renewalStartsAt?: string,
  ) {
    const orderId = forcedId ?? randomUUID(),
      accountId = randomUUID(),
      sourceQuote = familyQuote(items),
      previousLicenseId = randomUUID(),
      quote = renewalStartsAt
        ? FamilyPricingQuoteSchema.parse({
            ...sourceQuote,
            eligibility: {
              ...sourceQuote.eligibility,
              coverage: {
                ...sourceQuote.eligibility.coverage,
                activeFamilyPlan: {
                  includesGame: true,
                  includesFreeTools: true,
                  includesDigitalCatalog: true,
                  base: {
                    licenseId: previousLicenseId,
                    licenseVersion: 1,
                    pricingMode: 'one_time',
                    periodStart: new Date(
                      Date.parse(renewalStartsAt) - 365 * 86400000,
                    ).toISOString(),
                    periodEnd: renewalStartsAt,
                    extraProfiles: 0,
                    renewed: false,
                  },
                },
              },
            },
            components: sourceQuote.components.map((component) => ({
              ...component,
              renewsLicense: {
                licenseId: previousLicenseId,
                licenseVersion: 1,
                startsAt: renewalStartsAt,
                endsAt: addCalendarMonths(renewalStartsAt, 12),
              },
            })),
          })
        : sourceQuote
    let course: PaymentAggregate | null = null
    const base = quote.components.find((item) => item.benefits.familyProfileCapacity > 0)
    if (credit) {
      if (!base) throw new Error('Base ausente.')
      course = PaymentAggregate.create({
        consumerId: OWNER,
        amount: Money.fromCents(base.quantity * items[0]!.cents),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(randomUUID()),
        metadata: { accountUserId: accountId },
      })
      course.markPaid(paidAt)
      await payments.save(course)
    }
    const built = buildFamilyOrder({
      orderId,
      accountId,
      quote,
      acceptances: acceptancesFor(quote),
      libraryIds: {},
      workshops: [],
      courseCredit:
        course && base ? { baseComponentId: base.componentId, creditCents: items[0]!.cents } : null,
      acceptedAt: '2026-12-01T12:02:00.000Z',
    })
    const snapshot = built.snapshot,
      groups = fundingGroups(snapshot.components),
      lines = new Map(snapshot.pricingQuoteSnapshot.lines.map((line) => [line.componentId, line]))
    const charges: NewFamilyOrder['charges'] = [
      ...groups.recurring.map((group) => ({
        id: randomUUID(),
        orderId,
        kind: 'subscription' as const,
        agreementRef: group.agreementRef,
        componentIds: [...group.componentIds],
        amountCents: group.amountCents,
        firstChargeCents: null,
        idempotencyKey: randomUUID(),
      })),
      ...(groups.oneTime.some((c) => (lines.get(c.componentId)?.newMoneyCents ?? 0) > 0)
        ? [
            {
              id: randomUUID(),
              orderId,
              kind: 'one_time' as const,
              agreementRef: null,
              componentIds: groups.oneTime
                .filter((c) => (lines.get(c.componentId)?.newMoneyCents ?? 0) > 0)
                .map((c) => c.componentId),
              amountCents: groups.oneTime.reduce(
                (sum, c) => sum + (lines.get(c.componentId)?.newMoneyCents ?? 0),
                0,
              ),
              firstChargeCents: null,
              idempotencyKey: randomUUID(),
            },
          ]
        : []),
    ]
    const fundings: NewFamilyOrder['fundings'] = snapshot.components.flatMap((component) => {
      const line = lines.get(component.id),
        charge = charges.find((c) => c.componentIds.includes(component.id))
      if (!line) throw new Error('Linha ausente.')
      return [
        ...(line.creditAppliedCents > 0
          ? [
              {
                id: randomUUID(),
                orderId,
                componentId: component.id,
                sourceKind: 'credit' as const,
                chargeId: null,
                amountCents: line.creditAppliedCents,
              },
            ]
          : []),
        ...(line.newMoneyCents > 0 && charge
          ? [
              {
                id: randomUUID(),
                orderId,
                componentId: component.id,
                sourceKind: 'payment' as const,
                chargeId: charge.id,
                amountCents: line.newMoneyCents,
              },
            ]
          : []),
      ]
    })
    await store.create(
      {
        expectedFamilyState: await store.captureFamilyState(familyId),
        order: {
          id: orderId,
          accountId,
          familyId,
          idempotencyKey: randomUUID(),
          requestHash: randomUUID(),
          snapshot,
          snapshotSha256: built.sha256,
          quoteId: quote.snapshot.id,
          creditSourcePaymentId: course?.id ?? null,
        },
        components: snapshot.components.map((component, position) => ({
          orderId,
          componentId: component.id,
          position,
          fundingKind: component.duration.kind === 'billing_cycle' ? 'recurring' : 'one_time',
          netCents: component.netCents,
          creditCents: lines.get(component.id)?.creditAppliedCents ?? 0,
          offerId: component.sourceOffer.offerId,
          offerRevision: component.sourceOffer.offerRevision,
          termsVersion: component.sourceOffer.termsVersion,
          termsSha256: component.sourceOffer.termsSha256,
        })),
        acceptances: snapshot.components.map((component) => ({
          id: component.sourceOffer.acceptanceRecordRef,
          orderId,
          componentId: component.id,
          accountId,
          termsVersion: component.sourceOffer.termsVersion,
          termsSha256: component.sourceOffer.termsSha256,
          acceptedAt: new Date(component.sourceOffer.acceptedAt),
        })),
        charges,
        fundings,
      },
      paidAt,
    )
    return { orderId, accountId, familyId, course, charges, snapshot }
  }
  async function finance(
    row: Awaited<ReturnType<typeof order>>,
    options: { at?: Date; ended?: boolean; creditAt?: Date } = {},
  ) {
    const when = options.at ?? paidAt
    const creditService = new CourseCreditService(
      payments,
      new DrizzleCourseCreditLookup(money.db),
      subscriptions,
      () => options.creditAt ?? when,
    )
    let claimId: string | null = null
    if (row.course) {
      const reserved = await creditService.reserve(OWNER, {
        operationId: randomUUID(),
        orderId: row.orderId,
        familyId: row.familyId,
        sourcePaymentId: row.course.id,
        buyerAccountId: row.accountId,
        amountCents: row.snapshot.appliedCreditCents,
      })
      claimId = reserved.claim.id
      await store.attachCredit(row.orderId, claimId, when)
      if (row.charges.length)
        await creditService.start(
          OWNER,
          claimId,
          row.charges.map((charge) => ({
            chargeId: charge.id,
            idempotencyKey: charge.idempotencyKey,
          })),
        )
    }
    const results: {
      charge: NewFamilyOrder['charges'][number]
      payment: PaymentAggregate
      subscription: SubscriptionAggregate | null
    }[] = []
    for (const charge of row.charges) {
      const metadata = { familyId: row.familyId, familyOrderId: row.orderId, chargeId: charge.id }
      let sub: SubscriptionAggregate | null = null
      if (charge.kind === 'subscription') {
        sub = SubscriptionAggregate.create({
          consumerId: OWNER,
          amount: Money.fromCents(charge.amountCents),
          card: { brand: 'visa', last4: '4242' },
          providerPlanId: 'plan-source',
          intervalMonths: 1,
          idempotencyKey: IdempotencyKey.create(randomUUID()),
          metadata,
        })
        sub.registerProviderSubscription(randomUUID())
        sub.activate()
        if (options.ended) {
          sub.requestCancellation({ origin: 'CUSTOMER', actorId: row.accountId }, when)
          sub.cancel(when)
        }
        await subscriptions.save(sub)
      }
      const payment = PaymentAggregate.create({
        consumerId: OWNER,
        amount: Money.fromCents(charge.amountCents),
        method: sub
          ? PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' })
          : PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(charge.idempotencyKey),
        metadata,
        ...(sub ? { subscriptionId: sub.id } : {}),
      })
      const providerId = randomUUID()
      payment.registerProviderCharge({
        providerPaymentId: providerId,
        ...(sub ? {} : { txid: randomUUID().replaceAll('-', '') }),
      })
      const period = verifiedPeriod(
        when.toISOString(),
        new Date(when.getTime() + 30 * 86400000).toISOString(),
      )
      if (sub)
        payment.confirmSubscriptionChargePaid({
          access: period,
          subscriptionId: sub.id,
          provider: 'EFI',
          providerPaymentId: providerId,
          amount: payment.amount,
          paidAt: when,
        })
      else payment.markPaid(when)
      await payments.save(payment)
      await store.recordDispatch(
        charge,
        { paymentId: payment.id, subscriptionId: sub?.id ?? null, initialOutcome: 'open' },
        when,
      )
      await store.recordPayment(
        {
          orderId: row.orderId,
          chargeId: charge.id,
          paymentId: payment.id,
          paidAt: when,
          access: sub ? period : null,
        },
        when,
      )
      results.push({ charge, payment, subscription: sub })
    }
    if (claimId) {
      const applied = await creditService.apply(OWNER, claimId, row.charges.length === 0)
      if (!applied.observedAt) throw new Error('Instante do crédito aplicado ausente.')
      await store.creditApplied(row.orderId, new Date(applied.observedAt), when)
    }
    return results
  }
  async function paused() {
    const familyId = randomUUID(),
      original = await order([MONTHLY_PLAN], familyId)
    const results = await finance(original, {
      at: new Date('2026-10-01T12:00:00.000Z'),
      ended: true,
    })
    // Histórico de entrega encerrado no fixture: não cria licença/grant nem afirma integração Members.
    await db
      .update(fulfillmentOperations)
      .set({ state: 'completed' })
      .where(eq(fulfillmentOperations.orderId, original.orderId))
    await db
      .update(purchasedComponents)
      .set({ deliveryState: 'completed' })
      .where(eq(purchasedComponents.orderId, original.orderId))
    await db
      .update(familyOrders)
      .set({ state: 'fulfilled' })
      .where(eq(familyOrders.id, original.orderId))
    const sub = results[0]?.subscription
    if (!sub) throw new Error('Assinatura de origem ausente.')
    const request: FamilyPauseReturnRequest = {
      purpose: 'family_pause_return_v1',
      operationId: randomUUID(),
      consumerId: OWNER,
      familyId,
      sourceOrderId: original.orderId,
      sourceSubscriptionId: sub.id,
    }
    return { request, original }
  }
  const reader = () =>
    createPaidFamilyBasePresence(db, { read: (input) => facts.read(input) }, () => at)
  test('ausência não permanece válida além do início de renovação já financiada', async () => {
    const f = await paused(),
      startsAt = new Date(at.getTime() + 500).toISOString(),
      annual = await order([ANNUAL_PLAN], f.request.familyId, false, undefined, startsAt)
    await finance(annual)
    const response = await reader().read(f.request)
    expect(response.hasFundedBase).toBe(false)
    expect(response.validUntil).toBe(startsAt)
  })

  test('resposta not_active da saída não prova encerramento de outra base financiada', async () => {
    const f = await paused(),
      annual = await order([ANNUAL_PLAN], f.request.familyId)
    await finance(annual)
    const detail = await store.detail(annual.orderId),
      operation = detail?.operations[0]
    if (!operation) throw new Error('Operação ausente.')
    expect((await reader().read(f.request)).hasFundedBase).toBe(true)
    const operationId = randomUUID()
    // Fato histórico, anterior ao aceite obrigatório33: não é uma saída nova sem entrega.
    await db.insert(componentEarlyExits).values({
      operationId,
      familyId: f.request.familyId,
      orderId: annual.orderId,
      componentId: operation.componentId,
      actorId: 'legacy-disposable-admin',
      reason: 'Fixture histórica de nada vigente antes da entrega.',
      endsAt: paidAt,
      state: 'not_active',
      note: 'Fonte ainda não entregue.',
      lines: [],
      createdAt: paidAt,
      updatedAt: paidAt,
    })
    expect((await reader().read(f.request)).hasFundedBase).toBe(true)
  })

  test('saída antecipada confirmada encerra base ainda PAID; período original financiado não é retorno', async () => {
    const f = await paused(),
      annual = await order([ANNUAL_PLAN], f.request.familyId)
    const payment = (await finance(annual))[0]?.payment
    const detail = await store.detail(annual.orderId),
      operation = detail?.operations[0]
    if (!operation?.period?.endsAt || !payment) throw new Error('Fonte anual ausente')
    const sourceId = randomUUID()
    // Recibo Members explicitamente dublado; writer e vínculo da fonte no Funnel são reais.
    await store.finishOperation(
      operation,
      {
        receipt: {
          status: 'completed',
          operationId: operation.id,
          source: { kind: 'purchase', id: sourceId, version: 1 },
          grantIds: [],
          allocationIds: [],
        },
      },
      paidAt,
    )
    expect((await reader().read(f.request)).hasFundedBase).toBe(true)
    const exits = createEarlyExitStore(db),
      operationId = randomUUID(),
      endsAt = new Date('2026-12-03T12:00:00.000Z')
    const command = {
      operationId,
      orderId: annual.orderId,
      componentId: operation.componentId,
      reason: 'Fixture de saída',
    }
    const authority = await syntheticEarlyExitAuthority('early-exit', command, () => endsAt)
    const exitFacts = await exits.componentFacts(annual.orderId, operation.componentId, authority)
    if (!exitFacts?.basis) throw new Error('Entrega da saída sem fonte factual.')
    await exits.begin(
      {
        ...command,
        familyId: f.request.familyId,
        actorId: EARLY_EXIT_ADMIN,
        endsAt,
        now: endsAt,
        expectedState: exitFacts.expectedState,
        basis: exitFacts.basis,
      },
      authority,
    )
    expect(await failure(reader().read(f.request))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
    // Writer real do protocolo; resposta Members representada explicitamente, sem licença/grant fabricado.
    const memory = refundUnusedDays({
      paidCents: Number(payment.amount.amountInCents),
      alreadyRefundedCents: 0,
      purchasedStart: operation.period.startsAt,
      purchasedEnd: operation.period.endsAt,
      exitAt: endsAt.toISOString(),
    })
    await exits.settle(
      operationId,
      {
        state: 'needs_review',
        note: 'Devolução em conferência',
        lines: [
          {
            sourceId,
            role: 'base',
            orderId: annual.orderId,
            componentId: operation.componentId,
            paymentId: payment.id,
            memory,
            refundCents: memory.refundCents,
            refundState: 'needs_review',
            providerStatus: null,
            note: 'Fonte encerrada; devolução separada',
          },
        ],
      },
      endsAt,
    )
    expect((await payments.findById(payment.id))?.status).toBe('PAID')
    expect((await reader().read(f.request)).hasFundedBase).toBe(false)
  })
  test('encerramento iniciado durante RPC invalida também a captura final, sem novo período', async () => {
    const f = await paused(),
      annual = await order([ANNUAL_PLAN], f.request.familyId)
    await finance(annual)
    const componentId = annual.snapshot.components[0]?.id
    if (!componentId) throw new Error('Componente ausente')
    let changed = false
    const source = createPaidFamilyBasePresence(
      db,
      {
        read: async (input) => {
          const answer = await facts.read(input)
          if (!changed) {
            changed = true
            // Escritor histórico intercalado explicitamente; o reader não pode tomar esse
            // resultado incerto por ausência. A API nova exige entrega e aceite33.
            await db.insert(componentEarlyExits).values({
              operationId: randomUUID(),
              familyId: f.request.familyId,
              orderId: annual.orderId,
              componentId,
              actorId: 'legacy-disposable-admin',
              reason: 'Corrida histórica de encerramento',
              endsAt: at,
              state: 'requested',
              lines: [],
              createdAt: at,
              updatedAt: at,
            })
          }
          return answer
        },
      },
      () => at,
    )
    expect(await failure(source.read(f.request))).toBeInstanceOf(FamilyPauseReturnUnavailableError)
    expect(changed).toBe(true)
  })
  test('TCP real Gateway/Funnel/Payments: caller funnel distinto do owner financeiro; finalidade e binding obrigatórios', async () => {
    const f = await paused(),
      annual = await order([ANNUAL_PLAN], f.request.familyId)
    await finance(annual)
    const edgeFunnel = 'fam24-edge-funnel-secret',
      edgePayments = 'fam24-edge-payments-secret',
      ownerSecret = 'fam24-financial-owner-secret',
      token = 'fam24-internal-payments-token',
      funnelToken = 'fam24-internal-funnel-token'
    const backend = await serveFamilyPauseFundingFixture(money, {
      consumerId: OWNER,
      secret: ownerSecret,
      internalToken: token,
    })
    let gatewayUrl = ''
    const funnel = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch(request) {
        if (new URL(request.url).pathname === '/health') return new Response('ok')
        return handlePaidFamilyBasePresence(request, {
          internalToken: funnelToken,
          source: createPaidFamilyBasePresence(
            db,
            createPauseFundingSource({ gatewayUrl, hmacSecret: edgeFunnel }),
          ),
        })
      },
    })
    const app = await createApplication(
      loadEnv({
        LOG_LEVEL: 'error',
        SHUTDOWN_DRAIN_MS: '0',
        TRUST_PROXY: 'true',
        GATEWAY_CONSUMER_ID: OWNER,
        GATEWAY_HMAC_SECRET: ownerSecret,
      }),
      {
        rawConfig: {
          consumers: [
            {
              id: 'funnel',
              hmacSecret: edgeFunnel,
              allowedCidrs: ['127.0.0.1/32'],
              allowedRouteIds: ['payments-family-pause-funding'],
            },
            {
              id: 'payments',
              hmacSecret: edgePayments,
              allowedCidrs: ['127.0.0.1/32'],
              allowedRouteIds: ['funnel-family-pause-return'],
            },
          ],
          services: Object.fromEntries(
            [
              ['payments', backend.url],
              ['funnel', `http://127.0.0.1:${funnel.port}`],
            ].map(([name, url]) => [
              name,
              { name, upstreamGroups: { default: [{ url }] }, timeoutMs: 2000 },
            ]),
          ),
          routes: familyPauseGatewayRoutes({
            funnelInternalToken: funnelToken,
            payments: [
              { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
            ],
          }),
        },
      },
    )
    const statuses: { path: string; status: number }[] = []
    const gateway = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(request, server) {
        const headers = new Headers(request.headers)
        headers.set('x-forwarded-for', server.requestIP(request)?.address ?? '')
        const response = await app.handle(new Request(request, { headers }))
        statuses.push({ path: new URL(request.url).pathname, status: response.status })
        return response
      },
    })
    gatewayUrl = `http://127.0.0.1:${gateway.port}`
    try {
      const result = await createFamilyPauseReturnSource({ gatewayUrl, hmacSecret: edgePayments })
        .read(f.request)
        .catch(() => {
          throw new Error(JSON.stringify({ statuses, observed: backend.observed }))
        })
      expect(result.hasFundedBase).toBe(true)
      result.assertCurrent()
      expect(backend.observed.length).toBeGreaterThan(0)
      expect(
        backend.observed.every(
          (item) => item.consumer === OWNER && item.purpose === 'funnel' && item.human === null,
        ),
      ).toBe(true)
      const raw = JSON.stringify({
        purpose: 'family_pause_funding_v1',
        operationId: randomUUID(),
        consumerId: 'funnel',
        familyId: f.request.familyId,
        targets: [
          {
            kind: 'subscription',
            subscriptionId: f.request.sourceSubscriptionId,
            orderId: f.request.sourceOrderId,
            chargeId: f.original.charges[0]?.id,
          },
        ],
      })
      const timestamp = Math.floor(Date.now() / 1000)
      const response = await fetch(`${gatewayUrl}${FAMILY_PAUSE_FUNDING_PATH}`, {
        method: 'POST',
        body: raw,
        headers: {
          'content-type': 'application/json',
          'x-consumer-id': 'funnel',
          'x-payments-funding-source': 'spoofed',
          'x-auth-user-id': randomUUID(),
          'x-signature': `t=${timestamp},v1=${signHmac(
            edgeFunnel,
            canonicalHmacMessage({
              method: 'POST',
              path: FAMILY_PAUSE_FUNDING_PATH,
              body: raw,
            }),
            timestamp,
          )}`,
        },
      })
      expect(response.status).toBe(403)
      expect(backend.observed.at(-1)).toEqual({ consumer: OWNER, purpose: 'funnel', human: null })
      await response.body?.cancel()
    } finally {
      gateway.stop(true)
      await app.stop()
      funnel.stop(true)
      await backend.stop()
    }
  }, 20000)
  test('anual pago aguardando entrega já é retorno; outra família e expiração não são', async () => {
    const { request } = await paused()
    const annual = await order([ANNUAL_PLAN], request.familyId)
    await finance(annual)
    const detail = await store.detail(annual.orderId)
    expect(detail?.components[0]?.deliveryState).toBe('pending')
    expect((await reader().read(request)).hasFundedBase).toBe(true)
    const absent = await paused()
    const unrelated = await order([ANNUAL_PLAN], randomUUID())
    await finance(unrelated)
    expect((await reader().read(absent.request)).hasFundedBase).toBe(false)
  })
  test('mês integral por crédito com extra paga usa o calendário congelado FAM25, sem assinatura', async () => {
    const { request } = await paused()
    const zero = await order([MONTHLY_PLAN, MONTHLY_EXTRA], request.familyId, true)
    await finance(zero, { at: new Date('2026-12-03T12:00:00.000Z'), creditAt: paidAt })
    const detail = await store.detail(zero.orderId)
    expect(detail?.operations.map((op) => op.period?.startsAt)).toEqual([
      '2026-12-03T12:00:00.000Z',
      '2026-12-03T12:00:00.000Z',
    ])
    expect(detail?.charges.every((charge) => charge.subscriptionId === null)).toBe(true)
    expect((await reader().read(request)).hasFundedBase).toBe(true)
  })
  test('estorno atual do anual não é retorno; UNKNOWN segura a decisão', async () => {
    const { request } = await paused(),
      annual = await order([ANNUAL_PLAN], request.familyId)
    const financed = await finance(annual),
      payment = financed[0]?.payment
    if (!payment) throw new Error('Pagamento ausente.')
    const loaded = await payments.findById(payment.id)
    if (!loaded) throw new Error('Fonte ausente.')
    loaded.refund()
    await payments.save(loaded)
    expect((await reader().read(request)).hasFundedBase).toBe(false)
    const fresh = await paused()
    const another = await order([ANNUAL_PLAN], fresh.request.familyId),
      next = (await finance(another))[0]?.payment
    if (!next) throw new Error('Fonte ausente.')
    const busy = await payments.findById(next.id)
    if (!busy) throw new Error('Fonte ausente.')
    const operation = busy.requestRefund(at)
    if (!operation) throw new Error('Estorno ausente.')
    busy.observeRefund(operation.executionId, 'UNKNOWN', 'timeout', at)
    await payments.save(busy)
    expect(await failure(reader().read(fresh.request))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
  })

  test('mensal com ciclo vigente conta; ACTIVE sem período vigente aguarda regularização', async () => {
    const f = await paused(),
      monthly = await order([MONTHLY_PLAN], f.request.familyId)
    await finance(monthly)
    expect((await reader().read(f.request)).hasFundedBase).toBe(true)
    const stale = await paused(),
      old = await order([MONTHLY_PLAN], stale.request.familyId)
    const result = (await finance(old, { at: new Date('2026-09-01T12:00:00.000Z') }))[0]
    expect(await failure(reader().read(stale.request))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
    const sub = result?.subscription
    if (!sub) throw new Error('Assinatura ausente.')
    const loaded = await subscriptions.findById(sub.id)
    if (!loaded) throw new Error('Fonte ausente.')
    loaded.requestCancellation({ origin: 'CUSTOMER', actorId: old.accountId }, at)
    loaded.cancel(at)
    await subscriptions.save(loaded)
    expect((await reader().read(stale.request)).hasFundedBase).toBe(false)
  })

  test('revisão local durante RPC financeiro invalida a captura original', async () => {
    const f = await paused(),
      annual = await order([ANNUAL_PLAN], f.request.familyId)
    await finance(annual)
    let changed = false
    const current = createPaidFamilyBasePresence(
      db,
      {
        read: async (input) => {
          const answer = await facts.read(input)
          if (!changed) {
            changed =
              (
                await store.claimOperations({
                  orderId: annual.orderId,
                  now: at,
                  leaseMs: 60000,
                  limit: 1,
                })
              ).length === 1
          }
          return answer
        },
      },
      () => at,
    )
    expect(await failure(current.read(f.request))).toBeInstanceOf(FamilyPauseReturnUnavailableError)
    expect(changed).toBe(true)
  })

  test('legado sem familyId e inventário ilegível não autorizam ausência', async () => {
    const f = await paused()
    const sub = await subscriptions.findById(f.request.sourceSubscriptionId)
    if (!sub) throw new Error('Assinatura ausente.')
    const snapshot = sub.toSnapshot(),
      { familyId: omitted, ...metadata } = snapshot.metadata
    expect(omitted).toBe(f.request.familyId)
    await subscriptions.save(SubscriptionAggregate.restore({ ...snapshot, metadata }))
    expect(await failure(reader().read(f.request))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
    const other = await paused(),
      canceled = await order([MONTHLY_PLAN], other.request.familyId)
    await store.closeUncharged(canceled.orderId, 'canceled', at)
    await db
      .update(familyOrders)
      .set({ snapshotSha256: '0'.repeat(64) })
      .where(eq(familyOrders.id, canceled.orderId))
    expect(await failure(reader().read(other.request))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
  })

  test('inventário de mais de100 pedidos é completo antes do ausente; retorno posterior à primeira página não some', async () => {
    const f = await paused()
    for (let i = 1; i <= 101; i++) {
      const canceled = await order(
        [MONTHLY_PLAN],
        f.request.familyId,
        false,
        `10000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      )
      await store.closeUncharged(canceled.orderId, 'canceled', at)
    }
    expect((await reader().read(f.request)).hasFundedBase).toBe(false)
    const late = await order(
      [ANNUAL_PLAN],
      f.request.familyId,
      false,
      'ffffffff-ffff-4fff-bfff-ffffffffffff',
    )
    await finance(late)
    expect((await reader().read(f.request)).hasFundedBase).toBe(true)
  }, 60000)
})
