import { describe, expect, test } from 'bun:test'
import {
  FAMILY_RENEWAL_CANCEL_PATH,
  FAMILY_RENEWAL_FACTS_PATH,
  familyRenewalFactContracts,
} from '@sistemazero/core/commerce/family-renewal'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { CancelSubscriptionService } from '../../src/application/cancel-subscription/cancel-subscription.service'
import { CourseCreditService } from '../../src/application/course-credit/course-credit.service'
import { CourseCreditFirstChargeGuard } from '../../src/application/create-subscription/course-credit-first-charge'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { GetAdminPaymentService } from '../../src/application/get-admin-payment/get-admin-payment.service'
import { GetAdminSubscriptionService } from '../../src/application/get-admin-subscription/get-admin-subscription.service'
import { GetMyPaymentService } from '../../src/application/get-my-payment/get-my-payment.service'
import { GetPaymentService } from '../../src/application/get-payment/get-payment.service'
import { GetSubscriptionService } from '../../src/application/get-subscription/get-subscription.service'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { ListMyPaymentsService } from '../../src/application/list-my-payments/list-my-payments.service'
import { ListMySubscriptionsService } from '../../src/application/list-my-subscriptions/list-my-subscriptions.service'
import { ListPaymentsService } from '../../src/application/list-payments/list-payments.service'
import { ListSubscriptionsService } from '../../src/application/list-subscriptions/list-subscriptions.service'
import { PartialRefundService } from '../../src/application/partial-refund/partial-refund.service'
import { GetPaymentsOpsService } from '../../src/application/payments-ops/get-payments-ops.service'
import { GetDailyPaymentsStatsService } from '../../src/application/payments-stats/get-daily-payments-stats.service'
import { GetPaymentsStatsService } from '../../src/application/payments-stats/get-payments-stats.service'
import { GetSubscriptionStatsService } from '../../src/application/payments-stats/get-subscription-stats.service'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { RecurringAmountService } from '../../src/application/subscription/recurring-amount.service'
import { RecurringAmountReviewService } from '../../src/application/subscription/recurring-amount-review.service'
import { RetrySubscriptionChargeService } from '../../src/application/subscription-card/retry-subscription-charge.service'
import { UpdateSubscriptionCardService } from '../../src/application/subscription-card/update-subscription-card.service'
import { ConfirmSubscriptionPeriodService } from '../../src/application/subscription-recovery/confirm-subscription-period.service'
import { ConfirmSubscriptionRetryService } from '../../src/application/subscription-recovery/confirm-subscription-retry.service'
import { ListRecoveryReviewService } from '../../src/application/subscription-recovery/list-recovery-review.service'
import { RecoveryPolicyService } from '../../src/application/subscription-recovery/recovery-policy.service'
import { RecoverySourceService } from '../../src/application/subscription-recovery/recovery-source.service'
import { ResolveSupersededRecoveryService } from '../../src/application/subscription-recovery/resolve-superseded-recovery.service'
import { ReviewHistoricalAdmissionService } from '../../src/application/subscription-recovery/review-historical-admission.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { FamilyRenewalFactsReader } from '../../src/domain/ports/family-renewal-facts.port'
import type {
  PaidOffersQuery,
  PaidOffersReader,
} from '../../src/domain/ports/paid-offers-read.port'
import type { PaymentAdminReadRepository } from '../../src/domain/ports/payment-admin-read.port'
import type { PaymentMyReadRepository } from '../../src/domain/ports/payment-my-read.port'
import type { SubscriptionAdminReadRepository } from '../../src/domain/ports/subscription-admin-read.port'
import type { SubscriptionMyReadRepository } from '../../src/domain/ports/subscription-my-read.port'
import type { RecurringReviewAuthoritySource } from '../../src/domain/subscription/current-recurring-review-authority'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import type { Env } from '../../src/infrastructure/config/env'
import { signHmac } from '../../src/infrastructure/security/hmac'
import { InMemoryRateLimiter } from '../../src/infrastructure/security/rate-limiter'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakePixGateway,
  InMemoryConsumerRepository,
  InMemoryCourseCreditLookup,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'
import { InMemoryRecoveryPolicyRepository } from '../fakes/recovery-policy-repository'
import { memoryReviewRepository, syntheticReviewSource } from '../fakes/recurring-review-authority'
import { InMemorySubscriptionBillingRepository } from '../fakes/subscription-billing-repository'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

interface BuildOpts {
  familyRenewalFacts?: FamilyRenewalFactsReader
  courseCreditFirstCharge?: boolean
  consumerASecret?: string
  recoveryConfigurationReady?: boolean
  async?: boolean
  rateLimit?: number
  allowedCidrsA?: string[]
  maxBodyBytes?: number
  trustedProxyHops?: number
  /** Liga a checagem `requireAdmin` nas rotas `/payments/admin/*`. */
  requireAdmin?: boolean
  recurringReviewAuthority?: RecurringReviewAuthoritySource
  /** Token interno do gateway (`x-internal-token`) — admin + minhas compras. */
  internalToken?: string
  /** Define `EFI_WEBHOOK_SECRET` (gate `?token=`/`x-webhook-token` dos webhooks). */
  webhookSecret?: string
  /** Teto global das rotas de webhook (req/min). */
  webhookRateLimit?: number
  /** Define `METRICS_TOKEN` (gate do GET /metrics). */
  metricsToken?: string
  /** Resultado do probe de readiness (`/readyz`). Default: pronto. */
  readiness?: () => Promise<{ ready: boolean; checks: Record<string, string> }>
}

function buildApp(opts: BuildOpts = {}) {
  const repo = new InMemoryPaymentRepository()
  const subscriptionRepo = new InMemorySubscriptionRepository()
  const subscriptionOperations = new InMemorySubscriptionOperationRepository()
  const subscriptionBilling = new InMemorySubscriptionBillingRepository()
  const recoveryPolicies = new InMemoryRecoveryPolicyRepository()
  const planRegistry = new InMemorySubscriptionPlanRegistry()
  const gateway = new FakePixGateway()
  const consumers = new InMemoryConsumerRepository()
    .add({
      id: 'sys-a',
      name: 'Sistema A',
      hmacSecret: opts.consumerASecret ?? 'secret-a',
      allowedCidrs: opts.allowedCidrsA ?? ['0.0.0.0/0'],
      isActive: true,
    })
    .add({
      id: 'sys-b',
      name: 'Sistema B',
      hmacSecret: 'secret-b',
      allowedCidrs: ['0.0.0.0/0'],
      isActive: true,
    })

  const env = {
    TRUST_PROXY: true,
    TRUSTED_PROXY_HOPS: opts.trustedProxyHops ?? 1,
    HMAC_TOLERANCE_SECONDS: 300,
    MAX_REQUEST_BODY_BYTES: opts.maxBodyBytes ?? 64 * 1024,
    EFI_WEBHOOK_SECRET: opts.webhookSecret,
    METRICS_TOKEN: opts.metricsToken,
  } as unknown as Env

  // Stubs de leitura admin (estas integrações não exercem dados de listagem).
  const paymentsAdminRead: PaymentAdminReadRepository = {
    findById: (id) => repo.findById(id),
    list: async () => ({ items: [], total: 0 }),
    stats: async () => ({
      totalCount: 0,
      paidCount: 0,
      paidAmountInCents: '0',
      refundedAmountInCents: '0',
      byStatus: [],
      byMethod: [],
    }),
    // Ecoa a janela recebida (verifica o parse de from/to na rota) + 1 bucket fixo.
    statsDaily: async (range) => ({
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      days: [
        {
          day: '2026-06-01',
          grossAmountInCents: '9700',
          refundedAmountInCents: '0',
          netAmountInCents: '9700',
          transactions: 2,
          cancellations: 0,
        },
      ],
    }),
    ops: async () => ({
      outboxPending: 0,
      outboxDead: 0,
      paymentsAwaitingCharge: 0,
      webhookDeliveriesPending: 0,
      webhookDeliveriesDead: 0,
      reconcilePending: 0,
      outboxOldestPendingAgeSeconds: null,
      webhookDeliveriesOldestPendingAgeSeconds: null,
      amountMismatchPending: 0,
      subscriptionsOverdue: 0,
    }),
  }
  const subscriptionsAdminRead: SubscriptionAdminReadRepository = {
    findById: (id) => subscriptionRepo.findById(id),
    list: async () => ({ items: [], total: 0 }),
    stats: async () => ({
      active: { total: 0, monthly: 0, annual: 0, other: 0 },
      mrrCents: '0',
      newInWindow: 0,
      canceledInWindow: 0,
    }),
  }

  // Leitura "minhas compras" sobre o repositório em memória (espelha o adapter
  // real: escopo SEMPRE por e-mail do customer; id alheio → null).
  const emailOf = (p: { toSnapshot(): { customer?: { email: string } | null } }) =>
    p.toSnapshot().customer?.email?.toLowerCase() ?? null
  const paymentsMyRead: PaymentMyReadRepository = {
    async listByEmail({ email, limit, offset }) {
      const all = [...repo.byId.values()]
        .filter((p) => emailOf(p) === email.toLowerCase())
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      return { items: all.slice(offset, offset + limit), total: all.length }
    },
    async findByEmailAndId(email, id) {
      const p = repo.byId.get(id)
      return p && emailOf(p) === email.toLowerCase() ? p : null
    },
  }

  // Leitura "minhas assinaturas" (mesma régua: escopo por e-mail; id alheio → null).
  const subscriptionsMyRead: SubscriptionMyReadRepository = {
    async listByEmail(email) {
      return [...subscriptionRepo.byId.values()].filter((s) => emailOf(s) === email.toLowerCase())
    },
    async findByEmailAndId(email, id) {
      const s = subscriptionRepo.byId.get(id)
      return s && emailOf(s) === email.toLowerCase() ? s : null
    },
  }

  // Ofertas já pagas por um e-mail (rota interna do referrals): grava a consulta recebida.
  const paidOfferQueries: PaidOffersQuery[] = []
  const paidOffers: PaidOffersReader = {
    async hasPaidFamilyBase() {
      return false
    },
    async listPaidOfferIds(query) {
      paidOfferQueries.push(query)
      return ['11111111-1111-4111-8111-111111111111']
    },
  }

  const app = createServer({
    courseCredits: new CourseCreditService(
      repo,
      new InMemoryCourseCreditLookup(repo),
      subscriptionRepo,
    ),
    resolveSupersededRecovery: new ResolveSupersededRecoveryService(
      { findById: async () => null },
      {
        findByCaseId: async () => null,
        resolve: async () => {
          throw new Error('Resolution requires PostgreSQL proof')
        },
      },
      repo,
      subscriptionRepo,
      subscriptionOperations,
      gateway,
    ),
    reviewHistoricalAdmission: new ReviewHistoricalAdmissionService(
      repo,
      subscriptionRepo,
      recoveryPolicies,
      { findByPaymentId: async () => null, findActiveForSubscription: async () => null },
      {
        findByPaymentId: async () => null,
        create: async () => {
          throw new Error('Reviewed admission requires PostgreSQL proof')
        },
      },
      new RecoverySourceService(subscriptionRepo, repo, subscriptionOperations, gateway),
    ),
    confirmSubscriptionRetry: new ConfirmSubscriptionRetryService(
      subscriptionOperations,
      subscriptionRepo,
      repo,
      gateway,
      new HandleSubscriptionNotificationService(
        subscriptionRepo,
        repo,
        gateway,
        new InMemoryWebhookInbox(),
        silentLogger,
      ),
    ),
    confirmSubscriptionPeriod: new ConfirmSubscriptionPeriodService(
      repo,
      subscriptionRepo,
      gateway,
    ),
    recoveryReview: new ListRecoveryReviewService({
      list: async (query) => ({ items: [], total: 0, limit: query.limit, offset: query.offset }),
    }),
    recoveryPolicy: new RecoveryPolicyService(
      recoveryPolicies,
      () => opts.recoveryConfigurationReady ?? false,
    ),
    env,
    logger: silentLogger,
    consumers,
    ...(opts.familyRenewalFacts ? { familyRenewalFacts: opts.familyRenewalFacts } : {}),
    rateLimiter: new InMemoryRateLimiter(opts.rateLimit ?? 1000),
    webhookRateLimiter: new InMemoryRateLimiter(opts.webhookRateLimit ?? 1000),
    readiness: opts.readiness ?? (async () => ({ ready: true, checks: { db: 'ok' } })),
    processPayment: new ProcessPaymentService(
      repo,
      gateway,
      new InMemoryIdempotencyStore(),
      {
        pixKey: 'pix@loja.com',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: opts.async ?? false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    ),
    getPayment: new GetPaymentService(repo),
    createSubscription: new CreateSubscriptionService(
      subscriptionRepo,
      repo,
      planRegistry,
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
      opts.courseCreditFirstCharge
        ? new FirstChargeSetupService(
            subscriptionRepo,
            repo,
            gateway,
            new HandleSubscriptionNotificationService(
              subscriptionRepo,
              repo,
              gateway,
              new InMemoryWebhookInbox(),
              silentLogger,
            ),
            silentLogger,
          )
        : undefined,
      undefined,
      opts.courseCreditFirstCharge
        ? new CourseCreditFirstChargeGuard(repo, new InMemoryCourseCreditLookup(repo))
        : undefined,
    ),
    getSubscription: new GetSubscriptionService(
      subscriptionRepo,
      subscriptionOperations,
      subscriptionBilling,
    ),
    retrySubscriptionCharge: new RetrySubscriptionChargeService(
      subscriptionsMyRead,
      subscriptionRepo,
      repo,
      subscriptionOperations,
      gateway,
      new HandleSubscriptionNotificationService(
        subscriptionRepo,
        repo,
        gateway,
        new InMemoryWebhookInbox(),
        silentLogger,
      ),
    ),
    updateSubscriptionCard: new UpdateSubscriptionCardService(
      subscriptionsMyRead,
      subscriptionRepo,
      subscriptionOperations,
      gateway,
    ),
    cancelSubscription: new CancelSubscriptionService(
      subscriptionRepo,
      gateway,
      silentLogger,
      subscriptionOperations,
      subscriptionsMyRead,
    ),
    handleWebhook: new HandleProviderWebhookService(
      repo,
      gateway,
      new InMemoryWebhookInbox(),
      silentLogger,
    ),
    handleBoletoNotification: new HandleBoletoNotificationService(
      repo,
      gateway,
      new InMemoryWebhookInbox(),
      silentLogger,
      new HandleSubscriptionNotificationService(
        subscriptionRepo,
        repo,
        gateway,
        new InMemoryWebhookInbox(),
        silentLogger,
      ),
    ),
    getMetrics: async () => ({
      outboxPending: 0,
      outboxDead: 0,
      paymentsAwaitingCharge: 0,
      webhookDeliveriesPending: 0,
      webhookDeliveriesDead: 0,
      outboxOldestPendingAgeSeconds: null,
      webhookDeliveriesOldestPendingAgeSeconds: null,
      amountMismatchPending: 0,
      subscriptionsOverdue: 0,
    }),
    requireAdminEnabled: opts.requireAdmin ?? false,
    internalToken: opts.internalToken,
    listPayments: new ListPaymentsService(paymentsAdminRead),
    getAdminPayment: new GetAdminPaymentService(repo),
    listSubscriptions: new ListSubscriptionsService(subscriptionsAdminRead),
    getAdminSubscription: new GetAdminSubscriptionService(subscriptionRepo),
    paidOffers,
    getPaymentsStats: new GetPaymentsStatsService(paymentsAdminRead),
    getDailyPaymentsStats: new GetDailyPaymentsStatsService(paymentsAdminRead),
    getSubscriptionStats: new GetSubscriptionStatsService(subscriptionsAdminRead),
    getPaymentsOps: new GetPaymentsOpsService(paymentsAdminRead),
    refundPayment: new RefundPaymentService(repo, gateway, silentLogger),
    partialRefunds: new PartialRefundService(repo, gateway, silentLogger),
    recurringAmounts: new RecurringAmountService(
      subscriptionRepo,
      subscriptionOperations,
      gateway,
      silentLogger,
    ),
    recurringAmountReview: new RecurringAmountReviewService(
      memoryReviewRepository(subscriptionRepo, async () =>
        [...subscriptionRepo.byId.values()]
          .filter((item) => item.recurringAmountChanges.some((c) => c.state === 'REVIEW'))
          .map((item) => item.id)
          .slice(0, 100),
      ),
      gateway,
      silentLogger,
    ),
    recurringReviewAuthority: opts.recurringReviewAuthority ?? syntheticReviewSource(),
    listMyPayments: new ListMyPaymentsService(paymentsMyRead),
    getMyPayment: new GetMyPaymentService(paymentsMyRead),
    listMySubscriptions: new ListMySubscriptionsService(
      subscriptionsMyRead,
      subscriptionOperations,
      subscriptionBilling,
    ),
  })

  return {
    app,
    repo,
    subscriptionRepo,
    subscriptionBilling,
    gateway,
    recoveryPolicies,
    paidOfferQueries,
  }
}

describe('Admin: política de regularização autenticada e auditada', () => {
  const path = 'http://localhost/payments/admin/subscription-recovery/policy'

  test.each([
    'period',
    'payment',
    'admission',
    'resolution',
  ] as const)('confirmação %s exige admin próprio e não aceita datas ou autor no corpo', async (kind) => {
    const { app, gateway } = buildApp({ requireAdmin: true, internalToken: 'qa-confirm-internal' })
    const url =
      kind === 'resolution'
        ? `http://localhost/payments/admin/subscription-recovery/cases/${crypto.randomUUID()}/resolve-subsequent-payment`
        : kind === 'admission'
          ? `http://localhost/payments/admin/subscription-recovery/payments/${crypto.randomUUID()}/admit`
          : kind === 'period'
            ? `http://localhost/payments/admin/subscription-recovery/payments/${crypto.randomUUID()}/confirm-period`
            : `http://localhost/payments/admin/subscription-recovery/operations/${crypto.randomUUID()}/confirm-payment`
    const headers = {
      'x-internal-token': 'qa-confirm-internal',
      'x-auth-user-id': 'qa-admin',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'content-type': 'application/json',
    }
    const body = {
      ...(kind === 'payment' ? { expectedAttempt: 1 } : { expectedVersion: 0 }),
      ...(kind === 'admission' ? { audience: 'kids' } : {}),
      requestId: crypto.randomUUID(),
    }
    const post = (current: Record<string, string>, value: unknown = body) =>
      app.handle(
        new Request(url, { method: 'POST', headers: current, body: JSON.stringify(value) }),
      )
    expect((await post({ ...headers, 'x-auth-user-role': 'staff' })).status).toBe(403)
    expect((await post({ ...headers, 'x-auth-impersonator-id': 'qa-other' })).status).toBe(403)
    expect((await post({ ...headers, 'x-auth-account-id': 'qa-parent' })).status).toBe(403)
    const { 'x-auth-user-id': _actor, ...withoutActor } = headers
    expect((await post(withoutActor)).status).toBe(401)
    for (const extra of [
      { actorId: 'forged' },
      { period: { startsAt: '2030-01-01', endsAt: '2031-01-01' } },
    ])
      expect((await post(headers, { ...body, ...extra })).status).toBe(400)
    expect(gateway.listedSubscriptionIds).toHaveLength(0)
    expect(gateway.retriedSubscriptionChargeIds).toHaveLength(0)
  })

  test('fila permite leitura da equipe, valida filtros e recusa origem sem autenticação', async () => {
    const { app, gateway } = buildApp({ requireAdmin: true, internalToken: 'qa-review-internal' })
    const url = 'http://localhost/payments/admin/subscription-recovery/review'
    const headers = {
      'x-internal-token': 'qa-review-internal',
      'x-auth-user-id': 'qa-staff',
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
    }
    expect((await app.handle(new Request(url))).status).toBe(401)
    const response = await app.handle(
      new Request(`${url}?kind=PERIOD&audience=unknown&limit=1&offset=2`, { headers }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ items: [], total: 0, limit: 1, offset: 2 })
    expect(
      (
        await app.handle(
          new Request(url, { headers: { ...headers, 'x-auth-user-role': 'customer' } }),
        )
      ).status,
    ).toBe(403)
    for (const query of [
      'limit=101',
      'offset=-1',
      'kind=wrong',
      'audience=wrong',
      `q=${'x'.repeat(121)}`,
    ])
      expect((await app.handle(new Request(`${url}?${query}`, { headers }))).status).toBe(400)
    expect(gateway.retriedSubscriptionChargeIds).toHaveLength(0)
    expect(gateway.canceledSubscriptionIds).toHaveLength(0)
  })
  const body = { expectedVersion: 1, windowDays: 7, reminderDays: [3, 6], enabled: false }
  const staff = {
    'x-auth-user-role': 'staff',
    'x-auth-user-status': 'active',
    'x-auth-user-id': 'qa-staff',
  }
  const admin = {
    ...staff,
    'x-auth-user-role': 'admin',
    'x-auth-user-id': 'qa-admin',
    'content-type': 'application/json',
  }
  const put = (headers: Record<string, string>, value: unknown = body) =>
    new Request(path, { method: 'PUT', headers, body: JSON.stringify(value) })
  test('equipe lê; só admin altera e o autor vem do transporte confiável', async () => {
    const { app, recoveryPolicies } = buildApp({ requireAdmin: true })
    await recoveryPolicies.initialize(new Date())
    const read = await app.handle(new Request(path, { headers: staff }))
    expect(read.status).toBe(200)
    expect(await read.json()).toMatchObject({
      configurationReady: false,
      configuration: { version: 1, enabled: false, windowDays: 7 },
    })
    expect((await app.handle(put({ ...staff, 'content-type': 'application/json' }))).status).toBe(
      403,
    )
    expect(
      (await app.handle(put(admin, { ...body, actorId: 'forged-browser-actor' }))).status,
    ).toBe(400)
    const saved = await app.handle(put(admin))
    expect(saved.status).toBe(200)
    expect(await saved.json()).toMatchObject({
      configuration: { version: 2, updatedBy: 'qa-admin' },
    })
    const stale = await app.handle(put(admin))
    expect(stale.status).toBe(409)
    expect(await stale.json()).toEqual({
      error: {
        code: 'CONCURRENCY_CONFLICT',
        message: 'Este registro mudou. Recarregue antes de tentar novamente.',
      },
    })
  })
  test('configuração incompleta não ativa; própria conta e prova interna são obrigatórias', async () => {
    const { app, recoveryPolicies } = buildApp({
      requireAdmin: true,
      internalToken: 'qa-policy-internal-token',
    })
    await recoveryPolicies.initialize(new Date())
    expect((await app.handle(put(admin))).status).toBe(401)
    const trusted = { ...admin, 'x-internal-token': 'qa-policy-internal-token' }
    expect((await app.handle(put({ ...trusted, 'x-auth-user-id': '' }))).status).toBe(401)
    expect(
      (await app.handle(put({ ...trusted, 'x-auth-impersonator-id': 'qa-support' }))).status,
    ).toBe(403)
    const denied = await app.handle(put(trusted, { ...body, enabled: true }))
    expect(denied.status).toBe(409)
    expect(await denied.json()).toMatchObject({
      error: { code: 'RECOVERY_CONFIGURATION_UNAVAILABLE' },
    })
    expect((await recoveryPolicies.get())?.enabled).toBe(false)
    expect((await recoveryPolicies.get())?.policy.version).toBe(1)
  })
  test('configuração pronta pode ativar; agenda incoerente é recusada sem escrita', async () => {
    const { app, recoveryPolicies } = buildApp({
      requireAdmin: true,
      recoveryConfigurationReady: true,
    })
    await recoveryPolicies.initialize(new Date())
    expect((await app.handle(put(admin, { ...body, reminderDays: [6, 3] }))).status).toBe(400)
    const saved = await app.handle(put(admin, { ...body, enabled: true }))
    expect(saved.status).toBe(200)
    expect(await saved.json()).toMatchObject({
      configurationReady: true,
      configuration: { version: 2, enabled: true, updatedBy: 'qa-admin' },
    })
  })
})

const now = () => Math.floor(Date.now() / 1000)
function sig(secret: string, msg: string): string {
  const t = now()
  return `t=${t},v1=${signHmac(secret, msg, t)}`
}

/** Mensagem canônica do consumer auth: "<MÉTODO>.<path>[.<key>].<body>". */
function canonical(method: string, path: string, body: string, key?: string): string {
  const head = `${method}.${path}`
  return key ? `${head}.${key}.${body}` : `${head}.${body}`
}

/** Headers de POST (default /payments): assina "POST.<path>.<idempotencyKey>.<body>". */
function postHeaders(
  body: string,
  opts: { consumerId?: string; secret?: string; key?: string; xff?: string; path?: string } = {},
) {
  const {
    consumerId = 'sys-a',
    secret = 'secret-a',
    key = 'idem-12345678',
    xff = '203.0.113.10',
    path = '/payments',
  } = opts
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-consumer-id': consumerId,
    'x-forwarded-for': xff,
    'x-signature': sig(secret, canonical('POST', path, body, key || undefined)),
  }
  if (key) headers['idempotency-key'] = key
  return headers
}

describe('renovação familiar: fronteira privada do contrato', () => {
  test('HMAC, token interno e finalidade são obrigatórios; contexto humano não alcança o executor', async () => {
    let reads = 0
    const { app } = buildApp({
      internalToken: 'qa-family-internal',
      familyRenewalFacts: {
        read: async (_consumer, input) => {
          reads++
          return {
            request: input,
            window: {
              checkedAt: '2026-12-11T12:00:00.000Z',
              validUntil: '2026-12-11T12:00:02.000Z',
            },
            facts: familyRenewalFactContracts(input).map(({ target }) => ({
              target,
              resolution: 'found',
              status: 'renewing',
            })),
          }
        },
      },
    })
    const target = {
      orderId: crypto.randomUUID(),
      chargeId: crypto.randomUUID(),
      subscriptionId: crypto.randomUUID(),
    }
    const familyId = crypto.randomUUID()
    for (const path of [FAMILY_RENEWAL_FACTS_PATH, FAMILY_RENEWAL_CANCEL_PATH]) {
      const input =
        path === FAMILY_RENEWAL_FACTS_PATH
          ? { purpose: 'family_renewal_facts_v1', familyId, targets: [target] }
          : {
              purpose: 'family_renewal_cancel_v1',
              familyId,
              target,
              operationId: crypto.randomUUID(),
              actorId: crypto.randomUUID(),
            }
      const body = JSON.stringify(input)
      const headers = {
        ...postHeaders(body, { path }),
        'x-internal-token': 'qa-family-internal',
        'x-payments-renewal-source': 'funnel',
      }
      const send = (changed: Record<string, string>) =>
        app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            headers: { ...headers, ...changed },
            body,
          }),
        )
      expect((await send({ 'x-internal-token': '' })).status).toBe(401)
      expect((await send({ 'x-signature': 'inválida' })).status).toBe(401)
      expect((await send({ 'x-payments-renewal-source': 'outro' })).status).toBe(403)
      expect((await send({ authorization: 'Bearer contexto-humano' })).status).toBe(400)
      expect((await send({ 'x-auth-account-id': crypto.randomUUID() })).status).toBe(400)
      if (path === FAMILY_RENEWAL_FACTS_PATH) {
        const response = await send({})
        expect(response.status).toBe(200)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(await response.json()).toMatchObject({
          request: input,
          facts: [{ target, resolution: 'found', status: 'renewing' }],
        })
      } else expect((await send({})).status).toBe(404)
    }
    const multi = {
      purpose: 'family_renewal_multi_family_facts_v1',
      contracts: [{ familyId, target }],
    }
    const multiBody = JSON.stringify(multi)
    const response = await app.handle(
      new Request(`http://localhost${FAMILY_RENEWAL_FACTS_PATH}`, {
        method: 'POST',
        body: multiBody,
        headers: {
          ...postHeaders(multiBody, { path: FAMILY_RENEWAL_FACTS_PATH }),
          'x-internal-token': 'qa-family-internal',
          'x-payments-renewal-source': 'funnel',
        },
      }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      request: multi,
      facts: [{ target, resolution: 'found' }],
    })
    expect(reads).toBe(2)
  })
})

/** Headers de leitura/DELETE (corpo vazio, sem idempotency-key) — assina "<MÉTODO>.<path>.". */
function getHeaders(
  opts: { consumerId?: string; secret?: string; xff?: string; path?: string; method?: string } = {},
) {
  const {
    consumerId = 'sys-a',
    secret = 'secret-a',
    xff = '203.0.113.10',
    path = '/payments',
    method = 'GET',
  } = opts
  return {
    'x-consumer-id': consumerId,
    'x-forwarded-for': xff,
    'x-signature': sig(secret, canonical(method, path, '')),
  }
}

const PIX_BODY = JSON.stringify({ amountInCents: 1000, method: 'PIX', description: 'Pedido' })

const BOLETO_BODY = JSON.stringify({
  amountInCents: 5000,
  method: 'BOLETO',
  customer: {
    name: 'João da Silva',
    email: 'joao@example.com',
    document: '52998224725',
    phone: '11999998888',
    address: {
      street: 'Rua A',
      number: '100',
      neighborhood: 'Centro',
      zipcode: '01001000',
      city: 'São Paulo',
      state: 'SP',
    },
  },
})

const CARD_BODY = JSON.stringify({
  amountInCents: 3700,
  method: 'CREDIT_CARD',
  card: { token: 'paytok-abc', brand: 'visa', last4: '4242', installments: 3 },
  customer: {
    name: 'João da Silva',
    email: 'joao@example.com',
    document: '52998224725',
    phone: '11999998888',
    birth: '1990-05-10',
    address: {
      street: 'Rua A',
      number: '100',
      neighborhood: 'Centro',
      zipcode: '01001000',
      city: 'São Paulo',
      state: 'SP',
    },
  },
})

const SUB_BODY = JSON.stringify({
  amountInCents: 1000,
  intervalMonths: 1,
  card: { token: 'paytok-abc', brand: 'visa', last4: '4242' },
  customer: {
    name: 'João da Silva',
    email: 'joao@example.com',
    document: '52998224725',
    phone: '11999998888',
    birth: '1990-05-10',
    address: {
      street: 'Rua A',
      number: '100',
      neighborhood: 'Centro',
      zipcode: '01001000',
      city: 'São Paulo',
      state: 'SP',
    },
  },
})

describe('HTTP server', () => {
  test('GET /health responde 200', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/health'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ok', service: 'payments' })
  })

  test('GET /readyz pronto → 200; não-pronto → 503 (healthcheck do Railway)', async () => {
    const ready = buildApp()
    const ok = await ready.app.handle(new Request('http://localhost/readyz'))
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ status: 'ready' })

    // Warm-up da Efí ainda pendente → a réplica NÃO pode receber tráfego (o 1º
    // Pix pagaria o handshake mTLS frio dentro da request → 502 no funil).
    const warming = buildApp({
      readiness: async () => ({ ready: false, checks: { db: 'ok', efiWarmup: 'pending' } }),
    })
    const notReady = await warming.app.handle(new Request('http://localhost/readyz'))
    expect(notReady.status).toBe(503)
    expect(await notReady.json()).toMatchObject({
      status: 'unavailable',
      checks: { efiWarmup: 'pending' },
    })
  })

  describe('METRICS_TOKEN (gate do GET /metrics)', () => {
    const TOKEN = 'token-metrics-16chars'

    test('com token configurado: sem credencial → 401; errada → 401', async () => {
      const { app } = buildApp({ metricsToken: TOKEN })
      const bare = await app.handle(new Request('http://localhost/metrics'))
      expect(bare.status).toBe(401)
      const wrong = await app.handle(
        new Request('http://localhost/metrics', { headers: { 'x-metrics-token': 'errado' } }),
      )
      expect(wrong.status).toBe(401)
    })

    test('x-metrics-token ou Bearer corretos → 200', async () => {
      const { app } = buildApp({ metricsToken: TOKEN })
      const viaHeader = await app.handle(
        new Request('http://localhost/metrics', { headers: { 'x-metrics-token': TOKEN } }),
      )
      expect(viaHeader.status).toBe(200)
      const viaBearer = await app.handle(
        new Request('http://localhost/metrics', { headers: { authorization: `Bearer ${TOKEN}` } }),
      )
      expect(viaBearer.status).toBe(200)
      expect(await viaBearer.json()).toMatchObject({ outboxPending: 0 })
    })

    test('sem token configurado (dev), /metrics segue aberto', async () => {
      const { app } = buildApp()
      const res = await app.handle(new Request('http://localhost/metrics'))
      expect(res.status).toBe(200)
    })
  })

  test('webhooks têm rate limit global → 429 com Retry-After (backpressure)', async () => {
    const { app } = buildApp({ webhookRateLimit: 2 })
    const hook = () =>
      app.handle(
        new Request('http://localhost/webhooks/efi/pix', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ pix: [] }),
        }),
      )
    expect((await hook()).status).toBe(200)
    expect((await hook()).status).toBe(200)
    const limited = await hook()
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBeTruthy()
    // O limite é compartilhado entre as rotas de webhook (chave global única).
    const cobrancas = await app.handle(
      new Request('http://localhost/webhooks/efi/cobrancas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      }),
    )
    expect(cobrancas.status).toBe(429)
  })

  test('webhook com token inválido não consome o rate limit global', async () => {
    const secret = 'segredo-webhook-forte'
    const { app } = buildApp({ webhookRateLimit: 1, webhookSecret: secret })

    const invalid = await app.handle(
      new Request('http://localhost/webhooks/efi/pix?token=errado', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pix: [] }),
      }),
    )
    expect(invalid.status).toBe(401)

    const valid = await app.handle(
      new Request(`http://localhost/webhooks/efi/pix?token=${secret}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pix: [] }),
      }),
    )
    expect(valid.status).toBe(200)

    const limited = await app.handle(
      new Request(`http://localhost/webhooks/efi/pix?token=${secret}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pix: [] }),
      }),
    )
    expect(limited.status).toBe(429)
  })

  test('POST /payments sem autenticação → 401', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: PIX_BODY,
      }),
    )
    expect(res.status).toBe(401)
  })

  test('POST /payments autenticado cria cobrança Pix → 201', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY),
        body: PIX_BODY,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as { status: string; pix?: { copiaECola: string } }
    expect(json.status).toBe('PENDING')
    expect(json.pix?.copiaECola).toBeDefined()
  })

  test('POST /payments com assinatura inválida → 401', async () => {
    const { app } = buildApp()
    const headers = postHeaders(PIX_BODY)
    headers['x-signature'] = 't=1700000000,v1=deadbeef'
    const res = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers, body: PIX_BODY }),
    )
    expect(res.status).toBe(401)
  })

  test('assinatura VÁLIDA mas com timestamp fora da tolerância (replay velho) → 401', async () => {
    const { app } = buildApp()
    // Assinatura criptograficamente correta, porém assinada 10min atrás
    // (tolerância: 300s) — anti-replay rejeita ANTES de comparar o HMAC.
    const oldTs = now() - 600
    const headers = postHeaders(PIX_BODY)
    headers['x-signature'] =
      `t=${oldTs},v1=${signHmac('secret-a', `POST./payments.idem-12345678.${PIX_BODY}`, oldTs)}`
    const res = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers, body: PIX_BODY }),
    )
    expect(res.status).toBe(401)
  })

  test('replay trocando a Idempotency-Key (assinatura de outra chave) → 401', async () => {
    const { app } = buildApp()
    // A mensagem assinada inclui a Idempotency-Key ("<key>.<body>"); reusar a
    // assinatura com OUTRA chave (forçaria novo pagamento) não pode passar.
    const headers = postHeaders(PIX_BODY) // assina "POST./payments.idem-12345678.<body>"
    headers['idempotency-key'] = 'idem-OUTRA-CHAVE'
    const res = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers, body: PIX_BODY }),
    )
    expect(res.status).toBe(401)
  })

  test('IP fora da allowlist → 403', async () => {
    const { app } = buildApp({ allowedCidrsA: ['10.0.0.0/8'] })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY, { xff: '203.0.113.10' }), // fora de 10.0.0.0/8
        body: PIX_BODY,
      }),
    )
    expect(res.status).toBe(403)
  })

  test('modo assíncrono → 202 sem pix', async () => {
    const { app } = buildApp({ async: true })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY),
        body: PIX_BODY,
      }),
    )
    expect(res.status).toBe(202)
    const json = (await res.json()) as { status: string; pix?: unknown }
    expect(json.pix).toBeUndefined()
  })

  test('excede o rate limit → 429', async () => {
    const { app } = buildApp({ rateLimit: 1 })
    const h1 = postHeaders(PIX_BODY, { key: 'idem-aaaaaaaa' })
    const h2 = postHeaders(PIX_BODY, { key: 'idem-bbbbbbbb' })
    const r1 = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers: h1, body: PIX_BODY }),
    )
    const r2 = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers: h2, body: PIX_BODY }),
    )
    expect(r1.status).toBe(201)
    expect(r2.status).toBe(429)
    expect(r2.headers.get('retry-after')).toBeTruthy()
  })

  test('mesma Idempotency-Key com payload diferente → 409', async () => {
    const { app } = buildApp()
    const body2 = JSON.stringify({ amountInCents: 2000, method: 'PIX' })
    const r1 = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY, { key: 'idem-dup-001' }),
        body: PIX_BODY,
      }),
    )
    const r2 = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(body2, { key: 'idem-dup-001' }),
        body: body2,
      }),
    )
    expect(r1.status).toBe(201)
    expect(r2.status).toBe(409)
  })

  test('Idempotency-Key ausente → 400', async () => {
    const { app } = buildApp()
    const headers = postHeaders(PIX_BODY, { key: '' }) // sem idempotency-key (assina só o body)
    const res = await app.handle(
      new Request('http://localhost/payments', { method: 'POST', headers, body: PIX_BODY }),
    )
    expect(res.status).toBe(400)
  })

  test('corpo acima do limite → 413', async () => {
    const { app } = buildApp({ maxBodyBytes: 100 })
    const big = JSON.stringify({ amountInCents: 1000, method: 'PIX', description: 'x'.repeat(500) })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(big),
        body: big,
      }),
    )
    expect(res.status).toBe(413)
  })

  test('X-Forwarded-For mais curto que os hops confiáveis → fail-closed (não confia no cliente)', async () => {
    // hops=2, mas o cliente envia só UMA entrada no XFF (forjada). Com a correção
    // fail-closed, essa entrada (controlada pelo cliente) NÃO é usada — cai no IP
    // do socket, que não casa a allowlist → 403 (sem bypass).
    const { app } = buildApp({ allowedCidrsA: ['203.0.113.10/32'], trustedProxyHops: 2 })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY, { xff: '203.0.113.10' }),
        body: PIX_BODY,
      }),
    )
    expect(res.status).toBe(403)
  })

  test('GET /payments/:id com id não-UUID → 400 (validação), não 500', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments/not-a-uuid', {
        headers: getHeaders({ path: '/payments/not-a-uuid' }),
      }),
    )
    // O importante: 4xx limpo (validação) em vez de 500 da coluna `uuid` do Postgres.
    expect(res.status).toBe(400)
  })

  test('devolução parcial por componente: escopo do consumidor, corpo estrito e repetição sem novo PUT', async () => {
    const { app, repo, gateway } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY, { key: 'partial-refund-001' }),
        body: PIX_BODY,
      }),
    )
    expect(created.status).toBe(201)
    const payment = [...repo.byId.values()][0]
    if (!payment) throw new Error('Pagamento do teste ausente.')
    payment.markPaid(new Date())
    await repo.save(payment)
    const path = '/payments/partial-refunds'
    const send = (value: unknown, who: { consumerId?: string; secret?: string } = {}) => {
      const body = JSON.stringify(value)
      return app.handle(
        new Request(`http://localhost${path}`, {
          method: 'POST',
          headers: postHeaders(body, { ...who, path, key: '' }),
          body,
        }),
      )
    }
    const command = {
      paymentId: payment.id,
      key: 'saida:componente-1',
      amountCents: 400,
      reason: 'Extra anual: dias não usados.',
    }
    const other = await send(command, { consumerId: 'sys-b', secret: 'secret-b' })
    expect(other.status).toBe(404)
    expect((await send({ ...command, extra: true })).status).toBe(400)
    expect((await send({ ...command, amountCents: 0 })).status).toBe(400)
    expect(gateway.refundedPix).toHaveLength(0)
    const response = await send(command)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({
      refund: { paymentId: payment.id, amountCents: 400, state: 'succeeded' },
      refundedCents: 400,
    })
    expect((await send(command)).status).toBe(200)
    expect(gateway.refundedPix).toHaveLength(1)
    const over = await send({ ...command, key: 'saida:componente-2', amountCents: 601 })
    expect(over.status).toBe(409)
    expect(((await over.json()) as { error: { code: string } }).error.code).toBe(
      'PARTIAL_REFUND_CONFLICT',
    )
  })

  test('valor recorrente da base: escopo do consumidor, corpo estrito e repetição sem novo PUT', async () => {
    const { app, subscriptionRepo, gateway } = buildApp()
    const subscription = SubscriptionAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(29_700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    })
    subscription.registerProviderSubscription('provider-familia')
    subscription.activate()
    await subscriptionRepo.save(subscription)
    gateway.subscriptionPlanIds.set('provider-familia', 'plan-familia')
    gateway.planIntervals.set('plan-familia', 1)
    gateway.recurringAmounts.set('provider-familia', 29_700n)
    gateway.subscriptionNextExecution = '2099-01-01'
    const path = `/payments/subscriptions/${subscription.id}/recurring-amount`
    const send = (
      value: unknown,
      who: { consumerId?: string; secret?: string } = {},
      target = path,
    ) => {
      const body = JSON.stringify(value)
      return app.handle(
        new Request(`http://localhost${target}`, {
          method: 'POST',
          headers: postHeaders(body, { ...who, path: target, key: '' }),
          body,
        }),
      )
    }
    const command = { key: 'extra:pedido-1:entra', amountCents: 34_690, itemName: 'Família + 1' }
    expect((await send(command, { consumerId: 'sys-b', secret: 'secret-b' })).status).toBe(404)
    expect((await send({ ...command, extra: true })).status).toBe(400)
    expect((await send({ ...command, amountCents: 299 })).status).toBe(400)
    const malformed = '/payments/subscriptions/nao-uuid/recurring-amount'
    expect((await send(command, {}, malformed)).status).toBe(400)
    expect(gateway.recurringAmounts.get('provider-familia')).toBe(29_700n)
    const response = await send(command)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({
      subscriptionId: subscription.id,
      previousCents: 29_700,
      amountCents: 34_690,
      state: 'confirmed',
      currentCents: 34_690,
    })
    expect((await send(command)).status).toBe(200)
    const conflict = await send({ ...command, amountCents: 39_680 })
    expect(conflict.status).toBe(409)
    expect(((await conflict.json()) as { error: { code: string } }).error.code).toBe(
      'RECURRING_AMOUNT_CONFLICT',
    )
    gateway.subscriptionNextExecution = undefined
    const unavailable = await send({ ...command, key: 'extra:pedido-2:entra', amountCents: 39_680 })
    expect(unavailable.status).toBe(409)
    expect(((await unavailable.json()) as { error: { code: string } }).error.code).toBe(
      'RECURRING_AMOUNT_UNAVAILABLE',
    )
  })

  test('mensalidade em revisão: equipe lê, só a própria conta admin fecha, corpo estrito', async () => {
    const { app, subscriptionRepo, gateway } = buildApp({
      requireAdmin: true,
      internalToken: 'qa-recurring-review',
    })
    const subscription = SubscriptionAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(29_700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    })
    subscription.registerProviderSubscription('provider-familia')
    subscription.activate()
    const now = new Date()
    subscription.requestRecurringAmount(
      {
        consumerId: 'sys-a',
        key: 'extra:pedido-1:entra',
        toCents: 34_690n,
        itemName: 'Família + 1',
        knownChargeIds: [],
      },
      now,
    )
    const executor = crypto.randomUUID()
    subscription.claimRecurringAmountExecution('extra:pedido-1:entra', 'sys-a', executor, now)
    subscription.settleRecurringAmountExecution(
      'extra:pedido-1:entra',
      'sys-a',
      executor,
      'ACKNOWLEDGED',
      null,
      now,
    )
    subscription.resolveRecurringAmount(
      'extra:pedido-1:entra',
      'sys-a',
      'REVIEW',
      'Cobrança nova após ACK',
      now,
    )
    await subscriptionRepo.save(subscription)
    gateway.subscriptionPlanIds.set('provider-familia', 'plan-familia')
    gateway.planIntervals.set('plan-familia', 1)
    gateway.recurringAmounts.set('provider-familia', 34_690n)
    const base = 'http://localhost/payments/admin/recurring-amount-review'
    const staff = {
      'x-internal-token': 'qa-recurring-review',
      'x-auth-user-id': '00000000-0000-4000-8000-0000000000aa',
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: '00000000-0000-4000-8000-000000000060',
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
    }
    const admin = { ...staff, 'x-auth-user-role': 'admin', 'content-type': 'application/json' }
    expect((await app.handle(new Request(base))).status).toBe(401)
    const list = await app.handle(new Request(base, { headers: staff }))
    expect(list.status).toBe(200)
    expect(list.headers.get('cache-control')).toBe('private, no-store')
    const page = (await list.json()) as { items: unknown[]; nextCursor: string | null }
    expect(page.items).toHaveLength(1)
    expect(page.nextCursor).toBeNull()
    for (const query of [
      '?limit=0',
      '?limit=101',
      '?cursor=@@@@',
      '?limit=1&limit=2',
      '?role=admin',
      '?cursor=bad',
    ])
      expect((await app.handle(new Request(base + query, { headers: staff }))).status).toBe(400)
    const detail = await app.handle(new Request(`${base}/${subscription.id}`, { headers: staff }))
    expect(await detail.json()).toMatchObject({ canConfirm: true, canRestore: false })
    expect((await app.handle(new Request(`${base}/nao-uuid`, { headers: staff }))).status).toBe(400)
    const body = {
      consumerId: 'sys-a',
      key: 'extra:pedido-1:entra',
      resolution: 'new_amount',
      note: 'Conferido na Efí: a cobrança de dezembro sai com o valor novo.',
    }
    const resolve = (headers: Record<string, string>, value: unknown = body) =>
      app.handle(
        new Request(`${base}/${subscription.id}/resolve`, {
          method: 'POST',
          headers,
          body: JSON.stringify(value),
        }),
      )
    expect((await resolve({ ...staff, 'content-type': 'application/json' })).status).toBe(403)
    expect((await resolve({ ...admin, 'x-auth-impersonator-id': 'qa-other' })).status).toBe(403)
    expect((await resolve({ ...admin, 'x-auth-account-id': 'qa-parent' })).status).toBe(403)
    expect((await resolve({ ...admin, 'x-auth-user-id': 'qa-admin' })).status).toBe(401)
    for (const value of [
      { ...body, actorId: 'forged' },
      { ...body, note: 'curta' },
      { ...body, resolution: 'whatever' },
    ])
      expect((await resolve(admin, value)).status).toBe(400)
    expect((await subscriptionRepo.findById(subscription.id))?.amount.amountInCents).toBe(29_700n)
    const refused = await resolve(admin, { ...body, resolution: 'previous_amount' })
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      'RECURRING_AMOUNT_CONFLICT',
    )
    const done = await resolve(admin)
    expect(done.status).toBe(200)
    expect(await done.json()).toMatchObject({ change: { currentCents: 34_690 } })
    expect(
      (await subscriptionRepo.findById(subscription.id))?.recurringAmountChanges[0],
    ).toMatchObject({
      state: 'TEAM_CONFIRMED',
      resolvedBy: staff['x-auth-user-id'],
    })
  })

  test('FAM60: stale admin JWT cannot override current staff/customer or denied Auth; regular carrier required', async () => {
    const target = crypto.randomUUID(),
      base = `http://localhost/payments/admin/recurring-amount-review/${target}/resolve`
    const body = {
      consumerId: 'sys-a',
      key: 'original',
      resolution: 'new_amount',
      note: 'Synthetic authority-only negative',
    }
    const headers = {
      'content-type': 'application/json',
      'x-internal-token': 'review-current',
      'x-auth-user-id': '00000000-0000-4000-8000-000000000059',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: '00000000-0000-4000-8000-000000000060',
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
    }
    const send = (app: ReturnType<typeof buildApp>['app'], extra: Record<string, string> = {}) =>
      app.handle(
        new Request(base, {
          method: 'POST',
          headers: { ...headers, ...extra },
          body: JSON.stringify(body),
        }),
      )
    for (const role of ['staff', 'customer'] as const) {
      const { app } = buildApp({
        requireAdmin: true,
        internalToken: 'review-current',
        recurringReviewAuthority: syntheticReviewSource(Date.now, role),
      })
      expect((await send(app)).status).toBe(403)
    }
    const { app } = buildApp({ requireAdmin: true, internalToken: 'review-current' })
    const otherContexts: Record<string, string>[] = [
      { 'x-auth-profile-id': crypto.randomUUID() },
      { 'x-auth-context': 'study' },
      { 'x-auth-context': 'parent' },
      { 'x-auth-impersonation-mode': 'support' },
    ]
    for (const extra of otherContexts) expect((await send(app, extra)).status).toBe(403)
    expect((await send(app, { [REGULAR_SESSION_HEADER]: '' })).status).toBe(401)
    expect(
      (await send(app, { [SESSION_EXPIRATION_HEADER]: new Date(Date.now() - 1000).toISOString() }))
        .status,
    ).toBe(503)
  })

  test('lookup canônico pela chave original lê o estado atual sem nova cobrança e sem IDOR', async () => {
    const { app, repo } = buildApp()
    const key = 'lookup-original-001'
    const created = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY, { key }),
        body: PIX_BODY,
      }),
    )
    expect(created.status).toBe(201)
    const payment = [...repo.byId.values()][0]
    if (!payment) throw new Error('Pagamento do teste ausente.')
    const paidAt = new Date('2026-12-01T12:05:00.000Z')
    payment.markPaid(paidAt)
    await repo.save(payment)
    const path = '/payments/lookup'
    const body = JSON.stringify({ idempotencyKey: key })
    const response = await app.handle(
      new Request(`http://localhost${path}`, {
        method: 'POST',
        headers: postHeaders(body, { path, key: '' }),
        body,
      }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: payment.id,
      consumerId: 'sys-a',
      status: 'PAID',
      paidAt: paidAt.toISOString(),
    })
    expect(repo.byId.size).toBe(1)
    const other = await app.handle(
      new Request(`http://localhost${path}`, {
        method: 'POST',
        headers: postHeaders(body, { path, key: '', consumerId: 'sys-b', secret: 'secret-b' }),
        body,
      }),
    )
    expect(other.status).toBe(404)
    const tampered = JSON.stringify({ idempotencyKey: 'lookup-tampered-001' })
    expect(
      (
        await app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            headers: postHeaders(body, { path, key: '' }),
            body: tampered,
          }),
        )
      ).status,
    ).toBe(401)
    const missing = JSON.stringify({ idempotencyKey: 'lookup-missing-001' })
    expect(
      (
        await app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            headers: postHeaders(missing, { path, key: '' }),
            body: missing,
          }),
        )
      ).status,
    ).toBe(404)
    expect(
      (
        await app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body,
          }),
        )
      ).status,
    ).toBe(401)
    const invalid = JSON.stringify({ idempotencyKey: 'short' })
    expect(
      (
        await app.handle(
          new Request(`http://localhost${path}`, {
            method: 'POST',
            headers: postHeaders(invalid, { path, key: '' }),
            body: invalid,
          }),
        )
      ).status,
    ).toBe(400)
  })

  test('GET /payments/:id é escopado por consumidor (sem IDOR)', async () => {
    const { app } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(PIX_BODY),
        body: PIX_BODY,
      }),
    )
    const { id } = (await created.json()) as { id: string }

    // dono (sys-a) → 200
    const own = await app.handle(
      new Request(`http://localhost/payments/${id}`, {
        headers: getHeaders({ path: `/payments/${id}` }),
      }),
    )
    expect(own.status).toBe(200)

    // outro consumidor (sys-b) → 404 (não revela o pagamento alheio)
    const other = await app.handle(
      new Request(`http://localhost/payments/${id}`, {
        headers: getHeaders({ consumerId: 'sys-b', secret: 'secret-b', path: `/payments/${id}` }),
      }),
    )
    expect(other.status).toBe(404)
  })

  test('POST /payments autenticado cria boleto → 201 com linha digitável', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(BOLETO_BODY),
        body: BOLETO_BODY,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as {
      status: string
      boleto?: { digitableLine: string; pdfUrl: string }
      pix?: unknown
    }
    expect(json.status).toBe('PENDING')
    expect(json.boleto?.digitableLine).toBeDefined()
    expect(json.boleto?.pdfUrl).toBeDefined()
    expect(json.pix).toBeUndefined()
  })

  test('POST /payments BOLETO sem pagador → 422', async () => {
    const { app } = buildApp()
    const body = JSON.stringify({ amountInCents: 5000, method: 'BOLETO' })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(body),
        body,
      }),
    )
    expect(res.status).toBe(422)
  })

  test('modo assíncrono boleto → 202 sem boleto', async () => {
    const { app } = buildApp({ async: true })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(BOLETO_BODY),
        body: BOLETO_BODY,
      }),
    )
    expect(res.status).toBe(202)
    const json = (await res.json()) as { boleto?: unknown }
    expect(json.boleto).toBeUndefined()
  })

  test('POST /webhooks/efi/cobrancas confirma o boleto pago', async () => {
    const { app, repo, gateway } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(BOLETO_BODY),
        body: BOLETO_BODY,
      }),
    )
    const { id } = (await created.json()) as { id: string }
    const chargeId = (await repo.findById(id))!.providerPaymentId as string
    gateway.notificationChargeIds = [chargeId]
    gateway.boletoStatus = 'PAID'

    const notifBody = JSON.stringify({ notification: 'token-abc' })
    const res = await app.handle(
      new Request('http://localhost/webhooks/efi/cobrancas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: notifBody,
      }),
    )
    expect(res.status).toBe(200)
    expect((await repo.findById(id))!.status).toBe('PAID')
  })

  describe('EFI_WEBHOOK_SECRET (gate dos webhooks de entrada)', () => {
    const SECRET = 'segredo-webhook-forte'
    const pixHook = (url: string, headers: Record<string, string> = {}) =>
      new Request(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ pix: [] }),
      })

    test('sem token → 401', async () => {
      const { app } = buildApp({ webhookSecret: SECRET })
      const res = await app.handle(pixHook('http://localhost/webhooks/efi/pix'))
      expect(res.status).toBe(401)
    })

    test('token errado → 401 (também no /cobrancas)', async () => {
      const { app } = buildApp({ webhookSecret: SECRET })
      const pix = await app.handle(pixHook('http://localhost/webhooks/efi/pix?token=errado'))
      expect(pix.status).toBe(401)
      const cob = await app.handle(
        new Request('http://localhost/webhooks/efi/cobrancas?token=errado', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ notification: 'tok' }),
        }),
      )
      expect(cob.status).toBe(401)
    })

    test('?token= correto → 200', async () => {
      const { app } = buildApp({ webhookSecret: SECRET })
      const res = await app.handle(pixHook(`http://localhost/webhooks/efi/pix?token=${SECRET}`))
      expect(res.status).toBe(200)
    })

    test('header x-webhook-token correto → 200', async () => {
      const { app } = buildApp({ webhookSecret: SECRET })
      const res = await app.handle(
        pixHook('http://localhost/webhooks/efi/pix', { 'x-webhook-token': SECRET }),
      )
      expect(res.status).toBe(200)
    })

    test('sem segredo configurado, webhook segue aberto (comportamento legado)', async () => {
      const { app } = buildApp()
      const res = await app.handle(pixHook('http://localhost/webhooks/efi/pix'))
      expect(res.status).toBe(200)
    })
  })

  test('POST /payments autenticado cobra cartão → 201 com dados do cartão, sem pix/boleto', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(CARD_BODY),
        body: CARD_BODY,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as {
      status: string
      card?: { brand: string; last4: string; installments: number }
      pix?: unknown
      boleto?: unknown
    }
    expect(json.status).toBe('PAID')
    expect(json.card).toEqual({ brand: 'visa', last4: '4242', installments: 3 })
    expect(json.pix).toBeUndefined()
    expect(json.boleto).toBeUndefined()
  })

  test('cartão IGNORA o modo assíncrono → 201 (cobrado na request, não 202)', async () => {
    const { app } = buildApp({ async: true })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(CARD_BODY),
        body: CARD_BODY,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as { status: string; card?: unknown }
    expect(json.status).toBe('PAID')
    expect(json.card).toBeDefined()
  })

  test('POST /payments CARTÃO sem data de nascimento → 201 (birth é opcional na Efí)', async () => {
    const { app } = buildApp()
    const body = JSON.stringify({
      amountInCents: 3700,
      method: 'CREDIT_CARD',
      card: { token: 'paytok-abc', brand: 'visa', last4: '4242', installments: 1 },
      customer: {
        name: 'João da Silva',
        email: 'joao@example.com',
        document: '52998224725',
        phone: '11999998888',
        address: {
          street: 'Rua A',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(body),
        body,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as { status: string }
    expect(json.status).toBe('PAID')
  })

  test('POST /webhooks/efi/cobrancas confirma um cartão em análise (waiting) que vira pago', async () => {
    const { app, repo, gateway } = buildApp()
    // Cartão criado "em análise" → permanece PENDING com a cobrança registrada.
    gateway.cardStatus = 'PENDING'
    const created = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(CARD_BODY),
        body: CARD_BODY,
      }),
    )
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }
    expect((await repo.findById(id))!.status).toBe('PENDING')

    const chargeId = (await repo.findById(id))!.providerPaymentId as string
    gateway.notificationChargeIds = [chargeId]
    gateway.cardStatus = 'PAID'

    const notifBody = JSON.stringify({ notification: 'token-card' })
    const res = await app.handle(
      new Request('http://localhost/webhooks/efi/cobrancas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: notifBody,
      }),
    )
    expect(res.status).toBe(200)
    expect((await repo.findById(id))!.status).toBe('PAID')
  })

  test('POST /subscriptions autenticado cria assinatura → 201 com cartão, sem token', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-aaaa', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as {
      id: string
      status: string
      card?: { brand: string; last4: string; token?: string }
      intervalMonths: number
    }
    expect(json.status).toBe('ACTIVE')
    expect(json.card).toEqual({ brand: 'visa', last4: '4242' })
    expect((json.card as { token?: string }).token).toBeUndefined()
    expect(json.intervalMonths).toBe(1)
  })

  test('POST /subscriptions sem data de nascimento → 422', async () => {
    const { app } = buildApp()
    const body = JSON.stringify({
      amountInCents: 1000,
      intervalMonths: 1,
      card: { token: 'paytok-abc', brand: 'visa', last4: '4242' },
      customer: {
        name: 'João da Silva',
        email: 'joao@example.com',
        document: '52998224725',
        phone: '11999998888',
        address: {
          street: 'Rua A',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
    })
    const res = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(body, { key: 'idem-sub-bbbb', path: '/subscriptions' }),
        body,
      }),
    )
    expect(res.status).toBe(422)
  })

  test('GET /subscriptions/:id é escopado por consumidor (sem IDOR)', async () => {
    const { app } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-cccc', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    const { id } = (await created.json()) as { id: string }

    const own = await app.handle(
      new Request(`http://localhost/subscriptions/${id}`, {
        headers: getHeaders({ path: `/subscriptions/${id}` }),
      }),
    )
    expect(own.status).toBe(200)

    const other = await app.handle(
      new Request(`http://localhost/subscriptions/${id}`, {
        headers: getHeaders({
          consumerId: 'sys-b',
          secret: 'secret-b',
          path: `/subscriptions/${id}`,
        }),
      }),
    )
    expect(other.status).toBe(404)
  })

  test('DELETE /subscriptions/:id cancela', async () => {
    const { app, gateway } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-dddd', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    const { id, providerSubscriptionId } = (await created.json()) as {
      id: string
      providerSubscriptionId: string
    }

    const res = await app.handle(
      new Request(`http://localhost/subscriptions/${id}`, {
        method: 'DELETE',
        // A assinatura amarra o MÉTODO: a de um GET não vale num DELETE.
        headers: getHeaders({ method: 'DELETE', path: `/subscriptions/${id}` }),
      }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { status: string }
    expect(json.status).toBe('CANCELED')
    expect(gateway.canceledSubscriptionIds).toContain(providerSubscriptionId)
  })

  test('replay cross-endpoint: assinatura de GET NÃO vale num DELETE (método+path na mensagem)', async () => {
    const { app } = buildApp()
    const created = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-replay', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    const { id } = (await created.json()) as { id: string }

    // Assinatura legítima de um GET (corpo vazio) na mesma janela de tolerância…
    const getSig = getHeaders({ path: `/subscriptions/${id}` })
    const getRes = await app.handle(
      new Request(`http://localhost/subscriptions/${id}`, { headers: getSig }),
    )
    expect(getRes.status).toBe(200)

    // …replayada num DELETE do MESMO path (corpo igualmente vazio) → 401.
    // Antes do binding método+path, as duas mensagens eram idênticas e o replay
    // CANCELARIA a assinatura.
    const replay = await app.handle(
      new Request(`http://localhost/subscriptions/${id}`, { method: 'DELETE', headers: getSig }),
    )
    expect(replay.status).toBe(401)
  })

  describe('lote 15: a troca de plano da família', () => {
    const ACCOUNT = '22222222-2222-4222-8222-222222222222'
    const CHANGE = '33333333-3333-4333-8333-333333333333'
    async function criar(app: ReturnType<typeof buildApp>['app'], key: string) {
      const created = await app.handle(
        new Request('http://localhost/subscriptions', {
          method: 'POST',
          headers: postHeaders(SUB_BODY, { key, path: '/subscriptions' }),
          body: SUB_BODY,
        }),
      )
      return (await created.json()) as { id: string; providerSubscriptionId: string }
    }
    function cancelar(
      app: ReturnType<typeof buildApp>['app'],
      id: string,
      body: unknown,
      who: { consumerId?: string; secret?: string } = {},
    ) {
      const raw = JSON.stringify(body)
      return app.handle(
        new Request(`http://localhost/subscriptions/${id}/cancel`, {
          method: 'POST',
          headers: postHeaders(raw, { ...who, key: '', path: `/subscriptions/${id}/cancel` }),
          body: raw,
        }),
      )
    }

    test('POST /subscriptions/:id/cancel cancela com PLAN_CHANGE; outro consumidor → 404', async () => {
      const { app, gateway, subscriptionRepo } = buildApp()
      const { id, providerSubscriptionId } = await criar(app, 'idem-sub-plan-1')
      const body = { origin: 'PLAN_CHANGE', accountId: ACCOUNT, planChangeId: CHANGE }
      const other = await cancelar(app, id, body, { consumerId: 'sys-b', secret: 'secret-b' })
      expect(other.status).toBe(404)
      expect(((await other.json()) as { error: { code: string } }).error.code).toBe(
        'SUBSCRIPTION_NOT_FOUND',
      )
      expect(gateway.canceledSubscriptionIds).toHaveLength(0)
      const res = await cancelar(app, id, body)
      expect(res.status).toBe(200)
      expect(((await res.json()) as { status: string }).status).toBe('CANCELED')
      expect(gateway.canceledSubscriptionIds).toEqual([providerSubscriptionId])
      expect((await subscriptionRepo.findById(id))?.cancellationRecord).toMatchObject({
        origin: 'PLAN_CHANGE',
        actorId: ACCOUNT,
      })
      // Repetir é idempotente: 200 com a mesma view, sem outra chamada à Efí.
      const again = await cancelar(app, id, body)
      expect(again.status).toBe(200)
      expect(gateway.canceledSubscriptionIds).toHaveLength(1)
    })

    test('operadora sem confirmação → 409 SUBSCRIPTION_CANCELLATION_PENDING', async () => {
      const { app, gateway } = buildApp()
      const { id } = await criar(app, 'idem-sub-plan-2')
      gateway.cancelSubscription = async () => {}
      gateway.subscriptionStatus = 'ACTIVE'
      const res = await cancelar(app, id, {
        origin: 'PLAN_CHANGE',
        accountId: ACCOUNT,
        planChangeId: CHANGE,
      })
      expect(res.status).toBe(409)
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
        'SUBSCRIPTION_CANCELLATION_PENDING',
      )
    })

    test('corpo fora do contrato → 400, sem cancelar; a rota não colide com o GET', async () => {
      const { app, gateway } = buildApp()
      const { id } = await criar(app, 'idem-sub-plan-3')
      for (const body of [
        { origin: 'CUSTOMER', accountId: ACCOUNT, planChangeId: CHANGE },
        { origin: 'PLAN_CHANGE', accountId: 'nao-e-uuid', planChangeId: CHANGE },
        { origin: 'PLAN_CHANGE', accountId: ACCOUNT },
      ]) {
        const res = await cancelar(app, id, body)
        expect(res.status).toBe(400)
      }
      expect(gateway.canceledSubscriptionIds).toHaveLength(0)
      // A assinatura de um GET do mesmo recurso não vale no POST de cancelar (método+path).
      const getSig = getHeaders({ path: `/subscriptions/${id}/cancel` })
      const replay = await app.handle(
        new Request(`http://localhost/subscriptions/${id}/cancel`, {
          method: 'POST',
          headers: { ...getSig, 'content-type': 'application/json' },
          body: JSON.stringify({ origin: 'PLAN_CHANGE', accountId: ACCOUNT, planChangeId: CHANGE }),
        }),
      )
      expect(replay.status).toBe(401)
      const read = await app.handle(
        new Request(`http://localhost/subscriptions/${id}`, {
          headers: getHeaders({ path: `/subscriptions/${id}` }),
        }),
      )
      expect(((await read.json()) as { status: string }).status).toBe('ACTIVE')
    })

    test('GET /subscriptions/:id traz billing.paidCycle e pendingOperation', async () => {
      const { app, subscriptionBilling } = buildApp()
      const { id } = await criar(app, 'idem-sub-plan-4')
      const read = async () =>
        (await (
          await app.handle(
            new Request(`http://localhost/subscriptions/${id}`, {
              headers: getHeaders({ path: `/subscriptions/${id}` }),
            }),
          )
        ).json()) as { billing: unknown; pendingOperation: unknown }
      expect(await read()).toMatchObject({
        billing: { paidPeriod: null, paidCycle: null },
        pendingOperation: null,
      })
      const paid = {
        nextExecution: '2026-10-03',
        scheduleObservedAt: '2026-09-03T15:00:00.000Z',
        paidPeriod: { startsAt: '2026-09-03T12:00:00.000Z', endsAt: '2026-10-03T12:00:00.000Z' },
        paidCycle: {
          paymentId: '44444444-4444-4444-8444-444444444444',
          amountInCents: 6990,
          paidAt: '2026-09-03T12:00:05.000Z',
        },
      }
      subscriptionBilling.views.set(id, paid)
      expect((await read()).billing).toEqual(paid)
    })
  })

  test('webhook de assinatura cria o pagamento de um ciclo recorrente', async () => {
    const { app, repo, subscriptionRepo, gateway } = buildApp()
    // Sem 1ª cobrança na criação → o webhook cria o ciclo.
    gateway.firstChargeStatus = undefined
    gateway.subscriptionStatus = 'PENDING'
    const created = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-eeee', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    const { id, providerSubscriptionId } = (await created.json()) as {
      id: string
      providerSubscriptionId: string
    }

    gateway.cardStatus = 'PAID'
    gateway.notificationEntries = [
      { chargeId: 'cycle-http-1', subscriptionId: providerSubscriptionId },
    ]
    const res = await app.handle(
      new Request('http://localhost/webhooks/efi/cobrancas', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ notification: 'token-sub' }),
      }),
    )
    expect(res.status).toBe(200)

    const cycle = await repo.findByProviderPaymentId('EFI', 'cycle-http-1')
    expect(cycle?.status).toBe('PAID')
    expect(cycle?.subscriptionId).toBe(id)
    expect((await subscriptionRepo.findById(id))?.status).toBe('ACTIVE')
  })
})

/** Headers `X-Auth-User-*` que o gateway injeta (anti-spoof) para as rotas admin. */
function adminHeaders(role = 'admin', status = 'active'): Record<string, string> {
  return { 'x-auth-user-role': role, 'x-auth-user-status': status, 'x-auth-user-id': 'qa-admin' }
}

describe('Rotas admin (/payments/admin/*)', () => {
  test('GET /payments/admin/payments sem requireAdmin → 200 (envelope paginado)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/payments'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ items: [], total: 0, limit: 20, offset: 0 })
  })

  test('requireAdmin ligado: sem headers → 401', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(new Request('http://localhost/payments/admin/payments'))
    expect(res.status).toBe(401)
  })

  test('requireAdmin ligado: role não-admin → 403', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments', { headers: adminHeaders('member') }),
    )
    expect(res.status).toBe(403)
  })

  test('requireAdmin ligado: conta inativa → 403', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments', {
        headers: adminHeaders('admin', 'suspended'),
      }),
    )
    expect(res.status).toBe(403)
  })

  test('requireAdmin ligado: role admin mas SEM header de status → 401 (fail-closed)', async () => {
    const { app } = buildApp({ requireAdmin: true })
    // O gateway sempre injeta status junto com role; ausência = não passou pelo
    // gateway. "Ausente" não pode equivaler a "ativo".
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments', {
        headers: { 'x-auth-user-role': 'admin' },
      }),
    )
    expect(res.status).toBe(401)
  })

  test('requireAdmin ligado: admin ativo → 200', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments', { headers: adminHeaders() }),
    )
    expect(res.status).toBe(200)
  })

  test('requireAdmin ligado: staff lê, mas não executa escrita financeira', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const ID = '00000000-0000-0000-0000-000000000000'

    const read = await app.handle(
      new Request('http://localhost/payments/admin/payments', {
        headers: adminHeaders('staff'),
      }),
    )
    expect(read.status).toBe(200)

    const refund = await app.handle(
      new Request(`http://localhost/payments/admin/payments/${ID}/refund`, {
        method: 'POST',
        headers: adminHeaders('staff'),
      }),
    )
    expect(refund.status).toBe(403)

    const cancel = await app.handle(
      new Request(`http://localhost/payments/admin/subscriptions/${ID}`, {
        method: 'DELETE',
        headers: adminHeaders('staff'),
      }),
    )
    expect(cancel.status).toBe(403)
  })

  test('requireAdmin + internalToken: sem x-internal-token → 401 (mesmo com role admin)', async () => {
    const { app } = buildApp({ requireAdmin: true, internalToken: 'tok-interno-de-teste-16' })
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments', { headers: adminHeaders() }),
    )
    expect(res.status).toBe(401)
  })

  test('requireAdmin + internalToken: token errado → 401; token certo → 200', async () => {
    const { app } = buildApp({ requireAdmin: true, internalToken: 'tok-interno-de-teste-16' })
    const wrong = await app.handle(
      new Request('http://localhost/payments/admin/payments', {
        headers: { ...adminHeaders(), 'x-internal-token': 'errado' },
      }),
    )
    expect(wrong.status).toBe(401)
    const ok = await app.handle(
      new Request('http://localhost/payments/admin/payments', {
        headers: { ...adminHeaders(), 'x-internal-token': 'tok-interno-de-teste-16' },
      }),
    )
    expect(ok.status).toBe(200)
  })

  test('requireAdmin ligado: TODAS as rotas admin passam o gate com admin ativo', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const ID = '00000000-0000-0000-0000-000000000000'
    // [rota, método, status esperado] — 200 = stub vazio; 404 = id inexistente
    // (mas JÁ passou pela auth — sem o gate seria 401).
    const cases: [string, string, number][] = [
      ['/payments/admin/payments', 'GET', 200],
      [`/payments/admin/payments/${ID}`, 'GET', 404],
      ['/payments/admin/subscriptions', 'GET', 200],
      [`/payments/admin/subscriptions/${ID}`, 'GET', 404],
      ['/payments/admin/stats', 'GET', 200],
      ['/payments/admin/stats/daily', 'GET', 200],
      ['/payments/admin/stats/subscriptions', 'GET', 200],
      ['/payments/admin/ops', 'GET', 200],
      [`/payments/admin/payments/${ID}/refund`, 'POST', 404],
      [`/payments/admin/subscriptions/${ID}`, 'DELETE', 404],
    ]
    for (const [path, method, expected] of cases) {
      const res = await app.handle(
        new Request(`http://localhost${path}`, { method, headers: adminHeaders() }),
      )
      expect(`${method} ${path} → ${res.status}`).toBe(`${method} ${path} → ${expected}`)
    }
  })

  test('GET /payments/admin/payments/:id com UUID malformado → 400 (não 500)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/payments/nao-uuid'))
    expect(res.status).toBe(400)
  })

  test('GET /payments/admin/payments/:id inexistente → 404', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments/admin/payments/00000000-0000-0000-0000-000000000000'),
    )
    expect(res.status).toBe(404)
  })

  test('GET /payments/admin/stats → 200', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/stats'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ totalCount: 0, paidCount: 0 })
  })

  test('GET /payments/admin/stats/subscriptions → 200 (ativas/MRR + churn calculado)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/stats/subscriptions'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      active: { total: number }
      mrrCents: string
      churnRate: number
      from: string
      to: string
    }
    expect(body.active.total).toBe(0)
    expect(body.mrrCents).toBe('0')
    // Sem ativas nem canceladas o churn é 0 (nunca NaN/divisão por zero).
    expect(body.churnRate).toBe(0)
    expect(body.from).toBeTruthy()
    expect(body.to).toBeTruthy()
  })

  test('GET /payments/admin/stats/daily → 200 (janela explícita ecoada + buckets)', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request(
        'http://localhost/payments/admin/stats/daily?from=2026-06-01T00:00:00.000Z&to=2026-06-03T00:00:00.000Z',
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      from: string
      to: string
      days: { day: string; netAmountInCents: string; transactions: number }[]
    }
    expect(body.from).toBe('2026-06-01T00:00:00.000Z')
    expect(body.to).toBe('2026-06-03T00:00:00.000Z')
    expect(body.days.length).toBe(1)
    expect(body.days[0]).toMatchObject({
      day: '2026-06-01',
      netAmountInCents: '9700',
      transactions: 2,
    })
  })

  test('GET /payments/admin/stats/daily sem from/to → 200 (default últimos 30 dias)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/stats/daily'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { from: string; to: string }
    const windowMs = new Date(body.to).getTime() - new Date(body.from).getTime()
    expect(windowMs).toBe(30 * 24 * 60 * 60 * 1000)
  })

  test('requireAdmin ligado: stats/daily sem headers → 401', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(new Request('http://localhost/payments/admin/stats/daily'))
    expect(res.status).toBe(401)
  })

  test('GET /payments/admin/ops → 200', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/ops'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ outboxPending: 0, reconcilePending: 0 })
  })

  test('GET /payments/admin/subscriptions → 200 (envelope paginado)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/admin/subscriptions'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ items: [], total: 0 })
  })

  test('POST /payments/admin/payments/:id/refund inexistente → 404', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request(
        'http://localhost/payments/admin/payments/00000000-0000-0000-0000-000000000000/refund',
        { method: 'POST' },
      ),
    )
    expect(res.status).toBe(404)
  })

  test('POST refund: requireAdmin ligado sem headers → 401', async () => {
    const { app } = buildApp({ requireAdmin: true })
    const res = await app.handle(
      new Request(
        'http://localhost/payments/admin/payments/00000000-0000-0000-0000-000000000000/refund',
        { method: 'POST' },
      ),
    )
    expect(res.status).toBe(401)
  })

  test('DELETE /payments/admin/subscriptions/:id inexistente → 404', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request(
        'http://localhost/payments/admin/subscriptions/00000000-0000-0000-0000-000000000000',
        { method: 'DELETE', headers: adminHeaders() },
      ),
    )
    expect(res.status).toBe(404)
  })

  test('cancelamento administrativo exige autor e recusa conta impersonada antes de procurar assinatura', async () => {
    const { app, gateway } = buildApp({ requireAdmin: true })
    const path =
      'http://localhost/payments/admin/subscriptions/00000000-0000-0000-0000-000000000000'
    for (const [headers, expected] of [
      [{ ...adminHeaders(), 'x-auth-user-id': '' }, 401],
      [{ ...adminHeaders(), 'x-auth-impersonator-id': 'qa-support' }, 403],
    ] as const) {
      const response = await app.handle(new Request(path, { method: 'DELETE', headers }))
      expect(response.status).toBe(expected)
    }
    expect(gateway.canceledSubscriptionIds).toHaveLength(0)
  })
})

describe('Minhas compras (/payments/my — self-service do comprador)', () => {
  /** Cria um boleto via API (popula `customer.email`) e devolve o id. */
  async function createBoletoFor(
    app: ReturnType<typeof buildApp>['app'],
    email: string,
    key: string,
  ): Promise<string> {
    const body = JSON.stringify({
      ...JSON.parse(BOLETO_BODY),
      customer: { ...JSON.parse(BOLETO_BODY).customer, email },
    })
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(body, { key }),
        body,
      }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as { id: string }
    return json.id
  }

  test('sem X-Auth-User-Email → 401 (e NÃO cai na rota HMAC /payments/:id)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/my'))
    expect(res.status).toBe(401)
    const json = (await res.json()) as { error: { code: string } }
    // 401 do requireBuyer (autenticação necessária), não o da auth de consumer.
    expect(json.error.code).toBe('UNAUTHORIZED')
  })

  test('com internalToken: sem/errado x-internal-token → 401; com o token → 200', async () => {
    const { app } = buildApp({ internalToken: 'tok-interno-de-teste-16' })
    const missing = await app.handle(
      new Request('http://localhost/payments/my', {
        headers: { 'x-auth-user-email': 'aluno@example.com' },
      }),
    )
    expect(missing.status).toBe(401)
    const wrong = await app.handle(
      new Request('http://localhost/payments/my', {
        headers: { 'x-auth-user-email': 'aluno@example.com', 'x-internal-token': 'errado' },
      }),
    )
    expect(wrong.status).toBe(401)
    const ok = await app.handle(
      new Request('http://localhost/payments/my', {
        headers: {
          'x-auth-user-email': 'aluno@example.com',
          'x-internal-token': 'tok-interno-de-teste-16',
        },
      }),
    )
    expect(ok.status).toBe(200)
  })

  test('lista SÓ as compras do e-mail das claims (sem vazar de outros)', async () => {
    const { app } = buildApp()
    const mine = await createBoletoFor(app, 'aluno@example.com', 'idem-my-1')
    await createBoletoFor(app, 'outra@example.com', 'idem-my-2')

    const res = await app.handle(
      new Request('http://localhost/payments/my', {
        headers: { 'x-auth-user-email': 'Aluno@Example.com' }, // case-insensitive
      }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      items: Array<Record<string, unknown>>
      total: number
    }
    expect(json.total).toBe(1)
    expect(json.items[0]?.id).toBe(mine)
    // PaymentView pública: sem dados do cliente/provedor (≠ AdminPaymentView).
    expect(json.items[0]?.customer).toBeUndefined()
    expect(json.items[0]?.provider).toBeUndefined()
  })

  test('detalhe de compra alheia → 404 (anti-IDOR); a própria → 200', async () => {
    const { app } = buildApp()
    const mine = await createBoletoFor(app, 'aluno@example.com', 'idem-my-3')
    const other = await createBoletoFor(app, 'outra@example.com', 'idem-my-4')
    const headers = { 'x-auth-user-email': 'aluno@example.com' }

    const stranger = await app.handle(
      new Request(`http://localhost/payments/my/${other}`, { headers }),
    )
    expect(stranger.status).toBe(404)

    const own = await app.handle(new Request(`http://localhost/payments/my/${mine}`, { headers }))
    expect(own.status).toBe(200)
    const json = (await own.json()) as { id: string; boleto?: { digitableLine: string } }
    expect(json.id).toBe(mine)
    expect(json.boleto?.digitableLine).toBeDefined()
  })

  test('paginação (limit/offset) e UUID malformado → 400', async () => {
    const { app } = buildApp()
    await createBoletoFor(app, 'aluno@example.com', 'idem-my-5')
    await createBoletoFor(app, 'aluno@example.com', 'idem-my-6')
    const headers = { 'x-auth-user-email': 'aluno@example.com' }

    const page = await app.handle(
      new Request('http://localhost/payments/my?limit=1&offset=1', { headers }),
    )
    expect(page.status).toBe(200)
    const json = (await page.json()) as { items: unknown[]; total: number; limit: number }
    expect(json.total).toBe(2)
    expect(json.items).toHaveLength(1)
    expect(json.limit).toBe(1)

    const bad = await app.handle(new Request('http://localhost/payments/my/nao-uuid', { headers }))
    expect(bad.status).toBe(400)
  })
})

describe('Minhas assinaturas (/payments/my/subscriptions — self-service do assinante)', () => {
  /** Semeia uma assinatura ATIVA direto no repositório em memória. */
  function seedSubscription(
    subscriptionRepo: ReturnType<typeof buildApp>['subscriptionRepo'],
    email: string,
    intervalMonths = 1,
  ): Promise<string> {
    const sub = SubscriptionAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(4700),
      card: { brand: 'visa', last4: '0087' },
      providerPlanId: 'plan-1',
      intervalMonths,
      repeats: null,
      idempotencyKey: IdempotencyKey.create(`idem-sub-${email}-${intervalMonths}`),
      customer: Customer.create({
        name: 'Ana Souza',
        email,
        document: '52998224725',
      }),
    })
    sub.registerProviderSubscription('efi-sub-1')
    sub.activate()
    return subscriptionRepo.save(sub).then(() => sub.id)
  }

  test('troca de cartão é autenticada e vinculada ao comprador; reentrega não cobra', async () => {
    const { app, subscriptionRepo, gateway } = buildApp()
    const id = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const headers = { 'x-auth-user-email': 'ana@example.com', 'content-type': 'application/json' }
    const path = `http://localhost/payments/my/subscriptions/${id}/card-intents`
    expect(
      (
        await app.handle(
          new Request(path, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: '{}',
          }),
        )
      ).status,
    ).toBe(401)
    const stranger = await app.handle(
      new Request(path, {
        method: 'POST',
        headers: { ...headers, 'x-auth-user-email': 'another@example.test' },
        body: '{}',
      }),
    )
    expect(stranger.status).toBe(404)
    const created = await app.handle(new Request(path, { method: 'POST', headers, body: '{}' }))
    expect(created.status).toBe(200)
    const intent = (await created.json()) as { id: string; chargesNow: boolean }
    expect(intent.chargesNow).toBe(false)
    const body = JSON.stringify({
      paymentToken: 'qa-token-transient',
      card: { brand: 'visa', last4: '1234' },
    })
    const first = await app.handle(
      new Request(`${path}/${intent.id}`, { method: 'POST', headers, body }),
    )
    expect(first.status).toBe(200)
    expect(((await first.json()) as { state: string }).state).toBe('SUCCEEDED')
    const duplicate = await app.handle(
      new Request(`${path}/${intent.id}`, { method: 'POST', headers, body }),
    )
    expect(duplicate.status).toBe(200)
    expect(gateway.updatedCardSubscriptionIds).toHaveLength(1)
    expect(gateway.retriedSubscriptionChargeIds).toHaveLength(0)
  })

  test('DTO de cartão recusa dados crus e não os devolve no erro', async () => {
    const { app, subscriptionRepo } = buildApp()
    const id = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const response = await app.handle(
      new Request(
        `http://localhost/payments/my/subscriptions/${id}/card-intents/${crypto.randomUUID()}`,
        {
          method: 'POST',
          headers: { 'x-auth-user-email': 'ana@example.com', 'content-type': 'application/json' },
          body: JSON.stringify({
            paymentToken: 'qa-token-transient',
            card: { brand: 'visa', last4: '1234', number: 'raw-qa-marker', cvv: 'cvv-qa-marker' },
          }),
        },
      ),
    )
    expect(response.status).toBe(400)
    const error = await response.text()
    expect(error).not.toContain('raw-qa-marker')
    expect(error).not.toContain('cvv-qa-marker')
    expect(error).not.toContain('qa-token-transient')
  })

  test('regularização recusa criança, suporte, conta alheia e consentimento ausente', async () => {
    const { app, subscriptionRepo, gateway } = buildApp()
    const id = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const intentId = crypto.randomUUID()
    const path = `http://localhost/payments/my/subscriptions/${id}/retry-intents`
    const headers = { 'x-auth-user-email': 'ana@example.com', 'content-type': 'application/json' }
    const create = JSON.stringify({ paymentId: crypto.randomUUID() })
    const execute = JSON.stringify({
      paymentToken: 'transient-qa',
      card: { brand: 'visa', last4: '1234' },
      consent: true,
    })
    for (const deniedHeader of ['x-auth-account-id', 'x-auth-impersonator-id']) {
      for (const [url, method, body] of [
        [path, 'GET', undefined],
        [path, 'POST', create],
        [`${path}/${intentId}`, 'GET', undefined],
        [`${path}/${intentId}`, 'POST', execute],
      ] as const) {
        const response = await app.handle(
          new Request(url, { method, headers: { ...headers, [deniedHeader]: 'qa-other' }, body }),
        )
        expect(response.status).toBe(403)
      }
    }
    expect((await app.handle(new Request(path))).status).toBe(401)
    expect(
      (
        await app.handle(
          new Request(path, { headers: { ...headers, 'x-auth-user-email': 'other@example.test' } }),
        )
      ).status,
    ).toBe(404)
    for (const body of [
      { paymentToken: 'transient-qa', card: { brand: 'visa', last4: '1234' } },
      { paymentToken: 'transient-qa', card: { brand: 'visa', last4: '1234' }, consent: false },
      {
        paymentToken: 'transient-qa',
        card: { brand: 'visa', last4: '1234', number: 'raw-qa', cvv: 'cvv-qa' },
        consent: true,
      },
    ]) {
      const response = await app.handle(
        new Request(`${path}/${intentId}`, { method: 'POST', headers, body: JSON.stringify(body) }),
      )
      expect(response.status).toBe(400)
      const text = await response.text()
      for (const marker of ['transient-qa', 'raw-qa', 'cvv-qa']) expect(text).not.toContain(marker)
    }
    expect(gateway.retriedSubscriptionChargeIds).toHaveLength(0)
  })

  test('cartão recusa perfil infantil e sessão de suporte em todas as operações', async () => {
    const { app, subscriptionRepo, gateway } = buildApp()
    const id = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const headers = { 'x-auth-user-email': 'ana@example.com', 'content-type': 'application/json' }
    const path = `http://localhost/payments/my/subscriptions/${id}/card-intents`
    const created = await app.handle(new Request(path, { method: 'POST', headers, body: '{}' }))
    const intent = (await created.json()) as { id: string }
    for (const deniedHeader of ['x-auth-account-id', 'x-auth-impersonator-id']) {
      for (const [url, method, body] of [
        ['http://localhost/payments/my/card-config', 'GET', undefined],
        [path, 'GET', undefined],
        [path, 'POST', '{}'],
        [`${path}/${intent.id}`, 'GET', undefined],
        [
          `${path}/${intent.id}`,
          'POST',
          JSON.stringify({ paymentToken: 'qa-token', card: { brand: 'visa', last4: '1234' } }),
        ],
      ] as const) {
        const response = await app.handle(
          new Request(url, {
            method,
            headers: { ...headers, [deniedHeader]: 'other-actor-qa' },
            body,
          }),
        )
        expect(response.status).toBe(403)
      }
    }
    const active = await app.handle(new Request(path, { headers }))
    expect(active.status).toBe(200)
    expect(((await active.json()) as { intent: { id: string } }).intent.id).toBe(intent.id)
    const stranger = await app.handle(
      new Request(path, { headers: { ...headers, 'x-auth-user-email': 'other@example.test' } }),
    )
    expect(stranger.status).toBe(404)
    expect(gateway.updatedCardSubscriptionIds).toHaveLength(0)
  })

  test('literal /my/subscriptions VENCE o param /my/:id (não vira 400 de uuid)', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      new Request('http://localhost/payments/my/subscriptions', {
        headers: { 'x-auth-user-email': 'sem-assinatura@example.com' },
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { items: unknown[] }).items).toHaveLength(0)
  })

  test('lista SÓ as assinaturas do e-mail (view pública, sem consumerId/metadata)', async () => {
    const { app, subscriptionRepo } = buildApp()
    const mine = await seedSubscription(subscriptionRepo, 'ana@example.com', 12)
    await seedSubscription(subscriptionRepo, 'outra@example.com')

    const res = await app.handle(
      new Request('http://localhost/payments/my/subscriptions', {
        headers: { 'x-auth-user-email': 'Ana@Example.com' }, // case-insensitive
      }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { items: Array<Record<string, unknown>> }
    expect(json.items).toHaveLength(1)
    expect(json.items[0]?.id).toBe(mine)
    expect(json.items[0]?.intervalMonths).toBe(12)
    expect(json.items[0]?.status).toBe('ACTIVE')
    expect(json.items[0]?.consumerId).toBeUndefined()
    expect(json.items[0]?.metadata).toBeUndefined()
    expect(json.items[0]?.providerSubscriptionId).toBeUndefined()
  })

  test('DELETE cancela a PRÓPRIA assinatura; a de outro e-mail → 404 (anti-IDOR)', async () => {
    const { app, subscriptionRepo } = buildApp()
    const mine = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const others = await seedSubscription(subscriptionRepo, 'outra@example.com')
    const headers = { 'x-auth-user-email': 'ana@example.com', 'x-auth-user-id': 'qa-customer' }

    const forbidden = await app.handle(
      new Request(`http://localhost/payments/my/subscriptions/${others}`, {
        method: 'DELETE',
        headers,
      }),
    )
    expect(forbidden.status).toBe(404)
    expect((await subscriptionRepo.findById(others))?.status).toBe('ACTIVE')

    const ok = await app.handle(
      new Request(`http://localhost/payments/my/subscriptions/${mine}`, {
        method: 'DELETE',
        headers,
      }),
    )
    expect(ok.status).toBe(200)
    expect(((await ok.json()) as { status: string }).status).toBe('CANCELED')
    expect((await subscriptionRepo.findById(mine))?.status).toBe('CANCELED')
    expect((await subscriptionRepo.findById(mine))?.cancellationRecord).toMatchObject({
      origin: 'CUSTOMER',
      actorId: 'qa-customer',
      endedStatus: 'CANCELED',
    })

    // Idempotente: re-cancelar devolve a view cancelada (sem erro).
    const again = await app.handle(
      new Request(`http://localhost/payments/my/subscriptions/${mine}`, {
        method: 'DELETE',
        headers,
      }),
    )
    expect(again.status).toBe(200)
  })

  test('sem X-Auth-User-Email → 401', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/payments/my/subscriptions'))
    expect(res.status).toBe(401)
  })

  test('cancelamento exige autor próprio e recusa perfil de criança ou sessão de suporte', async () => {
    const { app, subscriptionRepo, gateway } = buildApp()
    const id = await seedSubscription(subscriptionRepo, 'ana@example.com')
    const path = `http://localhost/payments/my/subscriptions/${id}`
    const headers = { 'x-auth-user-email': 'ana@example.com', 'x-auth-user-id': 'qa-customer' }
    for (const deniedHeader of ['x-auth-account-id', 'x-auth-impersonator-id']) {
      const response = await app.handle(
        new Request(path, {
          method: 'DELETE',
          headers: { ...headers, [deniedHeader]: 'qa-other-context' },
        }),
      )
      expect(response.status).toBe(403)
    }
    const noActor = await app.handle(
      new Request(path, {
        method: 'DELETE',
        headers: { 'x-auth-user-email': 'ana@example.com' },
      }),
    )
    expect(noActor.status).toBe(401)
    expect((await subscriptionRepo.findById(id))?.cancelRequestedAt).toBeNull()
    expect(gateway.canceledSubscriptionIds).toHaveLength(0)
  })
})

describe('Rota interna S2S (/payments/internal/payments/:id — leitura p/ o fiscal)', () => {
  test('ofertas já pagas por um e-mail: token interno, data validada e só os ids', async () => {
    const { app, paidOfferQueries } = buildApp({ internalToken: 'tok-interno-de-teste-16' })
    const exclude = '22222222-2222-4222-8222-222222222222'
    const url = `http://localhost/payments/internal/customers/paid-offers?email=ana%40example.com&before=2026-11-25T12%3A00%3A00.000Z&exclude=${exclude}`
    expect((await app.handle(new Request(url))).status).toBe(401)
    const ok = await app.handle(
      new Request(url, { headers: { 'x-internal-token': 'tok-interno-de-teste-16' } }),
    )
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({
      offerIds: ['11111111-1111-4111-8111-111111111111'],
      hasFamilyBase: false,
    })
    expect(paidOfferQueries).toEqual([
      {
        email: 'ana@example.com',
        before: new Date('2026-11-25T12:00:00.000Z'),
        excludePaymentId: exclude,
      },
    ])
    const bad = await app.handle(
      new Request(
        'http://localhost/payments/internal/customers/paid-offers?email=ana%40example.com&before=ontem-de-manha',
        { headers: { 'x-internal-token': 'tok-interno-de-teste-16' } },
      ),
    )
    expect(bad.status).toBe(400)
    expect(paidOfferQueries).toHaveLength(1)
  })

  test('data original da assinatura exige token interno e não expõe dados do cartão', async () => {
    const { app, subscriptionRepo } = buildApp({ internalToken: 'tok-interno-de-teste-16' })
    const created = await app.handle(
      new Request('http://localhost/subscriptions', {
        method: 'POST',
        headers: postHeaders(SUB_BODY, { key: 'idem-sub-int', path: '/subscriptions' }),
        body: SUB_BODY,
      }),
    )
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }
    const url = `http://localhost/payments/internal/subscriptions/${id}`
    expect((await app.handle(new Request(url))).status).toBe(401)
    expect(
      (await app.handle(new Request(url, { headers: { 'x-internal-token': 'errado' } }))).status,
    ).toBe(401)
    const result = await app.handle(
      new Request(url, { headers: { 'x-internal-token': 'tok-interno-de-teste-16' } }),
    )
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({
      id,
      createdAt: subscriptionRepo.byId.get(id)?.createdAt.toISOString(),
    })
  })
  async function createBoleto(
    app: ReturnType<typeof buildApp>['app'],
    key: string,
  ): Promise<string> {
    const res = await app.handle(
      new Request('http://localhost/payments', {
        method: 'POST',
        headers: postHeaders(BOLETO_BODY, { key }),
        body: BOLETO_BODY,
      }),
    )
    expect(res.status).toBe(201)
    return ((await res.json()) as { id: string }).id
  }

  test('com internalToken: sem/errado x-internal-token → 401; com o token → 200 e AdminPaymentView', async () => {
    const { app } = buildApp({ internalToken: 'tok-interno-de-teste-16' })
    const id = await createBoleto(app, 'idem-int-1')

    const missing = await app.handle(
      new Request(`http://localhost/payments/internal/payments/${id}`),
    )
    expect(missing.status).toBe(401)

    const wrong = await app.handle(
      new Request(`http://localhost/payments/internal/payments/${id}`, {
        headers: { 'x-internal-token': 'errado' },
      }),
    )
    expect(wrong.status).toBe(401)

    const ok = await app.handle(
      new Request(`http://localhost/payments/internal/payments/${id}`, {
        headers: { 'x-internal-token': 'tok-interno-de-teste-16' },
      }),
    )
    expect(ok.status).toBe(200)
    const view = (await ok.json()) as Record<string, unknown>
    // AdminPaymentView: cross-consumer, com customer/status/metadata (o fiscal precisa).
    expect(view.id).toBe(id)
    expect(view.customer).toBeDefined()
    expect(view.status).toBeDefined()
  })

  test('id inexistente → 404; id não-uuid → 400 (borda valida o formato)', async () => {
    const { app } = buildApp({ internalToken: 'tok-interno-de-teste-16' })
    const headers = { 'x-internal-token': 'tok-interno-de-teste-16' }
    const notFound = await app.handle(
      new Request(
        'http://localhost/payments/internal/payments/00000000-0000-4000-8000-000000000000',
        { headers },
      ),
    )
    expect(notFound.status).toBe(404)
    const bad = await app.handle(
      new Request('http://localhost/payments/internal/payments/nao-uuid', { headers }),
    )
    expect(bad.status).toBe(400)
  })
})

describe('crédito do curso avulso: rotas do consumidor (proposta Família)', () => {
  const owner = '22222222-2222-4222-8222-222222222222'

  async function paidCourse(repo: InMemoryPaymentRepository, withPixCharge = false) {
    const created = PaymentAggregate.create({
      consumerId: 'sys-a',
      amount: Money.fromCents(19700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(`curso-${crypto.randomUUID()}`),
      metadata: { accountUserId: owner },
    })
    if (withPixCharge)
      created.registerProviderCharge({
        providerPaymentId: 'prov-curso',
        txid: `curso${crypto.randomUUID().replaceAll('-', '')}`.slice(0, 35),
      })
    created.markPaid(new Date())
    await repo.save(created)
    return created.id
  }

  function post(path: string, payload: unknown, consumerId = 'sys-a') {
    const body = JSON.stringify(payload)
    return new Request(`http://localhost${path}`, {
      method: 'POST',
      body,
      headers: postHeaders(body, {
        path,
        key: '',
        consumerId,
        secret: consumerId === 'sys-a' ? 'secret-a' : 'secret-b',
      }),
    })
  }

  test('pipeline Gateway real e Payments TCP preservam o dono financeiro ao aplicar o crédito', async () => {
    const { createApplication } = await import('../../../api-gateway/src/composition-root')
    const { loadEnv } = await import('../../../api-gateway/src/infrastructure/config/env')
    const { default: config } = await import('../../../api-gateway/gateway.config')
    const financialSecret = 'test-financial-owner-secret-at-least-32-chars'
    const edgeSecret = 'test-funnel-edge-secret-at-least-32-chars'
    const { app, repo, gateway } = buildApp({
      courseCreditFirstCharge: true,
      consumerASecret: financialSecret,
    })
    app.listen({ hostname: '127.0.0.1', port: 0 })
    const upstream = app.server
    if (!upstream) throw new Error('Payments TCP não iniciou.')
    const edge = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        TRUST_PROXY: 'true',
        TRUSTED_PROXY_HOPS: '1',
        GATEWAY_CONSUMER_ID: 'sys-a',
        GATEWAY_HMAC_SECRET: financialSecret,
        SHUTDOWN_DRAIN_MS: '0',
      }),
      {
        rawConfig: {
          consumers: [
            { id: 'funnel', hmacSecret: edgeSecret, allowedCidrs: ['203.0.113.0/24'] },
            { id: 'other-service', hmacSecret: edgeSecret, allowedCidrs: ['203.0.113.0/24'] },
          ],
          services: {
            payments: {
              name: 'payments',
              upstreamGroups: {
                default: [{ id: 'payments-local', url: upstream.url.toString() }],
              },
            },
          },
          routes: config.routes.filter(
            (route) =>
              route.id.startsWith('payments-course-credit-') ||
              route.id === 'payments-subscriptions-create',
          ),
        },
      },
    )
    const call = (path: string, payload: unknown, key = '', caller = 'funnel') => {
      const body = JSON.stringify(payload)
      return edge.handle(
        new Request(`http://gateway.test${path}`, {
          method: 'POST',
          body,
          headers: {
            ...postHeaders(body, { path, key, consumerId: caller, secret: edgeSecret }),
            'x-auth-user-id': 'forged-admin',
          },
        }),
      )
    }
    try {
      const sourcePaymentId = await paidCourse(repo)
      const orderId = crypto.randomUUID()
      const chargeId = crypto.randomUUID()
      const key = `family-order:${orderId}:subscription:base`
      const reserve = {
        operationId: crypto.randomUUID(),
        orderId,
        familyId: crypto.randomUUID(),
        sourcePaymentId,
        buyerAccountId: owner,
        amountCents: 19700,
      }
      expect((await call('/payments/course-credits', reserve, '', 'other-service')).status).toBe(
        403,
      )
      const reserved = await call('/payments/course-credits', reserve)
      expect(reserved.status).toBe(201)
      const { claim } = (await reserved.json()) as { claim: { id: string } }
      expect((await repo.findById(sourcePaymentId))?.courseCredit?.consumerId).toBe('sys-a')
      expect(
        (
          await call(`/payments/course-credits/${claim.id}/start`, {
            targets: [{ idempotencyKey: key, chargeId }],
          })
        ).status,
      ).toBe(200)
      const command = {
        amountInCents: 29700,
        firstChargeAmountInCents: 10000,
        courseCreditId: claim.id,
        intervalMonths: 1,
        card: { token: 'test-once-token', brand: 'visa', last4: '4242' },
        customer: {
          name: 'Responsável Teste',
          email: 'teste@example.invalid',
          document: '52998224725',
          birth: '1990-05-10',
          phone: '11999998888',
          address: {
            street: 'Rua A',
            number: '1',
            neighborhood: 'Centro',
            zipcode: '01001000',
            city: 'São Paulo',
            state: 'SP',
          },
        },
        metadata: { familyOrderId: orderId, chargeId },
      }
      const result = await call('/subscriptions', command, key)
      expect(result.status).toBe(201)
      const view = (await result.json()) as {
        id: string
        consumerId: string
        firstPayment: { id: string; status: string }
      }
      expect(view.consumerId).toBe('sys-a')
      expect(view.firstPayment.status).toBe('PAID')
      expect((await repo.findById(view.firstPayment.id))?.amount.amountInCents).toBe(10000n)
      expect(
        (await call(`/payments/course-credits/${claim.id}/apply`, { zeroCharge: false })).status,
      ).toBe(200)
      expect((await call('/subscriptions', command, key)).status).toBe(201)
      expect(gateway.preparationCount).toBe(1)
      expect(gateway.activationCount).toBe(1)
    } finally {
      await edge.stop()
      await app.stop(true)
    }
  }, 15_000)

  test('reserva, repetição, recusa de corpo e de outro consumidor, aplicação sem cobrança', async () => {
    const { app, repo } = buildApp()
    const sourcePaymentId = await paidCourse(repo)
    const command = {
      operationId: crypto.randomUUID(),
      orderId: crypto.randomUUID(),
      familyId: crypto.randomUUID(),
      sourcePaymentId,
      buyerAccountId: owner,
      amountCents: 19700,
    }
    const unsigned = await app.handle(
      new Request('http://localhost/payments/course-credits', {
        method: 'POST',
        body: JSON.stringify(command),
        headers: { 'content-type': 'application/json' },
      }),
    )
    expect(unsigned.status).toBe(401)

    const created = await app.handle(post('/payments/course-credits', command))
    expect(created.status).toBe(201)
    expect(created.headers.get('cache-control')).toBe('private, no-store')
    const { claim } = (await created.json()) as { claim: { id: string; state: string } }
    expect(claim).toMatchObject({ state: 'reserved', ownerAccountId: owner, amountCents: 19700 })
    const again = await app.handle(post('/payments/course-credits', command))
    expect(again.status).toBe(200)

    const invalid = await app.handle(
      post('/payments/course-credits', { ...command, amountCents: 0 }),
    )
    expect(invalid.status).toBe(400)

    const foreign = await app.handle(
      post(`/payments/course-credits/${claim.id}/apply`, { zeroCharge: true }, 'sys-b'),
    )
    expect(foreign.status).toBe(404)

    const applied = await app.handle(
      post(`/payments/course-credits/${claim.id}/apply`, { zeroCharge: true }),
    )
    expect(applied.status).toBe(200)
    expect(await applied.json()).toMatchObject({ claim: { id: claim.id, state: 'applied' } })

    const released = await app.handle(post(`/payments/course-credits/${claim.id}/release`, {}))
    expect(released.status).toBe(409)
    expect(await released.json()).toMatchObject({ error: { code: 'COURSE_CREDIT_CONFLICT' } })

    const sources = await app.handle(
      post('/payments/course-credits/sources', {
        accountIds: [owner],
        paymentIds: [sourcePaymentId],
      }),
    )
    expect(await sources.json()).toMatchObject({
      sources: [{ paymentId: sourcePaymentId, paidCents: 19700, claim: { state: 'applied' } }],
    })
  })

  test('estorno do curso já usado pede a conferência do pedido ligado, no nome da equipe', async () => {
    const { app, repo } = buildApp()
    const sourcePaymentId = await paidCourse(repo, true)
    const orderId = crypto.randomUUID()
    const created = await app.handle(
      post('/payments/course-credits', {
        operationId: crypto.randomUUID(),
        orderId,
        familyId: crypto.randomUUID(),
        sourcePaymentId,
        buyerAccountId: owner,
        amountCents: 19700,
      }),
    )
    const { claim } = (await created.json()) as { claim: { id: string } }
    await app.handle(post(`/payments/course-credits/${claim.id}/apply`, { zeroCharge: true }))
    const url = `http://localhost/payments/admin/payments/${sourcePaymentId}/refund`
    const refund = (body?: unknown, headers: Record<string, string> = adminHeaders()) =>
      app.handle(
        new Request(url, {
          method: 'POST',
          headers:
            body === undefined ? headers : { ...headers, 'content-type': 'application/json' },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
      )
    const acknowledgment = { courseCreditAcknowledgment: { claimId: claim.id, orderId } }

    const bare = await refund()
    expect(bare.status).toBe(409)
    expect(await bare.json()).toMatchObject({
      error: { code: 'COURSE_CREDIT_REFUND_ACK_REQUIRED' },
    })
    const extra = await refund({ ...acknowledgment, amountInCents: 1 })
    expect(extra.status).toBe(400)
    const assisted = await refund(acknowledgment, {
      ...adminHeaders(),
      'x-auth-impersonator-id': 'outra-pessoa',
    })
    expect(assisted.status).toBe(403)
    const { 'x-auth-user-id': _actor, ...anonymous } = adminHeaders()
    expect((await refund(acknowledgment, anonymous)).status).toBe(401)
    const stale = await refund({
      courseCreditAcknowledgment: { claimId: claim.id, orderId: crypto.randomUUID() },
    })
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({ error: { code: 'COURSE_CREDIT_CONFLICT' } })
    expect((await repo.findById(sourcePaymentId))?.status).toBe('PAID')

    const done = await refund(acknowledgment)
    expect(done.status).toBe(200)
    expect(await done.json()).toMatchObject({
      status: 'REFUNDED',
      courseCredit: {
        id: claim.id,
        orderId,
        state: 'APPLIED',
        refundAcknowledgment: { claimId: claim.id, orderId, actorId: 'qa-admin' },
      },
    })
  })
})
