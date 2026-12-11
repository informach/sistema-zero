import { swagger } from '@elysiajs/swagger'
import { Elysia } from 'elysia'
import type {
  BusinessMetricsService,
  RecordExitReasonService,
} from '../../application/business-metrics/business-metrics.service'
import type { CancelSubscriptionService } from '../../application/cancel-subscription/cancel-subscription.service'
import type { CourseCreditService } from '../../application/course-credit/course-credit.service'
import type { CreateSubscriptionService } from '../../application/create-subscription/create-subscription.service'
import type { GetAdminPaymentService } from '../../application/get-admin-payment/get-admin-payment.service'
import type { GetAdminSubscriptionService } from '../../application/get-admin-subscription/get-admin-subscription.service'
import type { GetMyPaymentService } from '../../application/get-my-payment/get-my-payment.service'
import type { GetPaymentService } from '../../application/get-payment/get-payment.service'
import type { GetSubscriptionService } from '../../application/get-subscription/get-subscription.service'
import type { HandleBoletoNotificationService } from '../../application/handle-boleto-notification/handle-boleto-notification.service'
import type { HandleProviderWebhookService } from '../../application/handle-provider-webhook/handle-provider-webhook.service'
import type { ListMyPaymentsService } from '../../application/list-my-payments/list-my-payments.service'
import type { ListMySubscriptionsService } from '../../application/list-my-subscriptions/list-my-subscriptions.service'
import type { ListPaymentsService } from '../../application/list-payments/list-payments.service'
import type { ListSubscriptionsService } from '../../application/list-subscriptions/list-subscriptions.service'
import type { PartialRefundService } from '../../application/partial-refund/partial-refund.service'
import type { GetPaymentsOpsService } from '../../application/payments-ops/get-payments-ops.service'
import type { GetDailyPaymentsStatsService } from '../../application/payments-stats/get-daily-payments-stats.service'
import type { GetPaymentsStatsService } from '../../application/payments-stats/get-payments-stats.service'
import type { GetSubscriptionStatsService } from '../../application/payments-stats/get-subscription-stats.service'
import type { ProcessPaymentService } from '../../application/process-payment/process-payment.service'
import type { RefundPaymentService } from '../../application/refund-payment/refund-payment.service'
import type { RecurringAmountService } from '../../application/subscription/recurring-amount.service'
import type { RecurringAmountReviewService } from '../../application/subscription/recurring-amount-review.service'
import type { RetrySubscriptionChargeService } from '../../application/subscription-card/retry-subscription-charge.service'
import type { UpdateSubscriptionCardService } from '../../application/subscription-card/update-subscription-card.service'
import type { PauseSubscriptionService } from '../../application/subscription-pause/pause-subscription.service'
import type { ConfirmSubscriptionPeriodService } from '../../application/subscription-recovery/confirm-subscription-period.service'
import type { ConfirmSubscriptionRetryService } from '../../application/subscription-recovery/confirm-subscription-retry.service'
import type { ListRecoveryReviewService } from '../../application/subscription-recovery/list-recovery-review.service'
import type { RecoveryPolicyService } from '../../application/subscription-recovery/recovery-policy.service'
import type { ReviewHistoricalAdmissionService } from '../../application/subscription-recovery/review-historical-admission.service'
import type { ConsumerRepository } from '../../domain/ports/consumer-repository.port'
import type { FamilyRenewalFactsReader } from '../../domain/ports/family-renewal-facts.port'
import type { PaidOffersReader } from '../../domain/ports/paid-offers-read.port'
import type { ReferralBonusFactsReader } from '../../domain/ports/referral-bonus-facts.port'
import type { RecurringReviewAuthoritySource } from '../../domain/subscription/current-recurring-review-authority'
import type { RecurringAmountLookupReader } from '../../domain/subscription/recurring-amount-lookup'
import type { FamilyFundingFactsReader } from '../../domain/subscription-pause/family-funding-facts.port'
import type { Env } from '../../infrastructure/config/env'
import type { Logger } from '../../infrastructure/logging/logger'
import type { DrizzleCreditApplicationRepository } from '../../infrastructure/persistence/drizzle/credit-application.repository'
import type { MetricsSnapshot } from '../../infrastructure/persistence/drizzle/metrics.repository'
import type { RateLimiter } from '../../infrastructure/security/rate-limiter'
import { buildErrorResponse } from './error-handler'
import { TooManyRequestsError } from './errors'
import { markOversizeBody, storeRawBody } from './raw-body'
import { adminRoutes } from './routes/admin.routes'
import { adminCreditsRoutes } from './routes/admin-credits.routes'
import { businessMetricsRoutes } from './routes/business-metrics.routes'
import { courseCreditsRoutes } from './routes/course-credits.routes'
import { creditApplicationsRoutes } from './routes/credit-applications.routes'
import { familyFundingFactsRoutes } from './routes/family-funding-facts.routes'
import { familyRenewalRoutes } from './routes/family-renewal.routes'
import { healthRoutes, type ReadinessProbe } from './routes/health.routes'
import { internalRoutes } from './routes/internal.routes'
import { metricsRoutes } from './routes/metrics.routes'
import { myRoutes } from './routes/my.routes'
import { partialRefundsRoutes } from './routes/partial-refunds.routes'
import { paymentsRoutes } from './routes/payments.routes'
import { recurringAmountRoutes } from './routes/recurring-amount.routes'
import { recurringAmountLookupRoutes } from './routes/recurring-amount-lookup.routes'
import { recurringAmountReviewRoutes } from './routes/recurring-amount-review.routes'
import { referralBonusFactsRoutes } from './routes/referral-bonus-facts.routes'
import { subscriptionsRoutes } from './routes/subscriptions.routes'
import { webhooksRoutes } from './routes/webhooks.routes'

export interface HttpDeps {
  referralBonusFacts?: ReferralBonusFactsReader
  familyFundingFacts?: FamilyFundingFactsReader
  familyRenewalFacts?: FamilyRenewalFactsReader
  /** Melhoria do admin, Lote 12: leituras de negócio e contas de teste. */
  businessMetrics?: BusinessMetricsService
  /** Lote 12: o motivo que a família escolhe ao cancelar pela conta. */
  recordExitReason?: RecordExitReasonService
  /** P1-05: aplicação mínima de crédito (reservar, aplicar, liberar). */
  credits?: DrizzleCreditApplicationRepository
  /** Proposta Família: crédito do curso avulso reservado no pagamento do curso. */
  courseCredits?: CourseCreditService
  /** Devolução parcial por componente (proposta Família). */
  partialRefunds?: PartialRefundService
  recurringAmounts?: RecurringAmountService
  recurringAmountLookup?: RecurringAmountLookupReader
  /** Fila da equipe para a mensalidade da família em revisão. */
  recurringAmountReview?: RecurringAmountReviewService
  recurringReviewAuthority?: RecurringReviewAuthoritySource
  env: Env
  logger: Logger
  consumers: ConsumerRepository
  rateLimiter: RateLimiter
  /** Teto global de backpressure das rotas de webhook da Efí (separado do limiter por consumidor). */
  webhookRateLimiter: RateLimiter
  /** Probe de readiness (`/readyz`): banco alcançável + warm-up da Efí concluído. */
  readiness: ReadinessProbe
  processPayment: ProcessPaymentService
  getPayment: GetPaymentService
  createSubscription: CreateSubscriptionService
  getSubscription: GetSubscriptionService
  cancelSubscription: CancelSubscriptionService
  /** Proposta Família: pausa mensal pela conta. */
  pauseSubscription?: PauseSubscriptionService
  recoveryPolicy: RecoveryPolicyService
  recoveryReview: ListRecoveryReviewService
  confirmSubscriptionPeriod: ConfirmSubscriptionPeriodService
  confirmSubscriptionRetry: ConfirmSubscriptionRetryService
  reviewHistoricalAdmission: ReviewHistoricalAdmissionService
  resolveSupersededRecovery: import('../../application/subscription-recovery/resolve-superseded-recovery.service').ResolveSupersededRecoveryService
  retrySubscriptionCharge: RetrySubscriptionChargeService
  updateSubscriptionCard: UpdateSubscriptionCardService
  handleWebhook: HandleProviderWebhookService
  handleBoletoNotification: HandleBoletoNotificationService
  getMetrics: () => Promise<MetricsSnapshot>
  // Leitura admin (painel @sistemazero/admin) — RBAC no gateway + `requireAdmin` aqui.
  requireAdminEnabled: boolean
  /** Token interno do gateway (`x-internal-token`) — admin + minhas compras. */
  internalToken?: string
  listPayments: ListPaymentsService
  getAdminPayment: GetAdminPaymentService
  listSubscriptions: ListSubscriptionsService
  getAdminSubscription: GetAdminSubscriptionService
  /** Ofertas já pagas por um e-mail (rota interna do referrals). */
  paidOffers?: PaidOffersReader
  getPaymentsStats: GetPaymentsStatsService
  getDailyPaymentsStats: GetDailyPaymentsStatsService
  getSubscriptionStats: GetSubscriptionStatsService
  getPaymentsOps: GetPaymentsOpsService
  refundPayment: RefundPaymentService
  // Self-service do comprador ("minhas compras", app community) — JWT no gateway.
  listMyPayments: ListMyPaymentsService
  getMyPayment: GetMyPaymentService
  listMySubscriptions: ListMySubscriptionsService
}

/** Rotas de infraestrutura fora do access log (healthcheck/polling = ruído). */
const ACCESS_LOG_SKIP = new Set(['/health', '/readyz', '/metrics'])

/**
 * Monta a aplicação Elysia: parser de corpo bruto (necessário para HMAC e
 * idempotência), access log com request-id, tratamento central de erros,
 * Swagger/OpenAPI e as rotas.
 */
export function createServer(deps: HttpDeps) {
  // Início da request p/ medir a latência no access log (chaveado pela própria
  // Request — GC-coletável, mesmo padrão do raw-body).
  const requestStart = new WeakMap<Request, number>()

  const app = new Elysia({
    // Teto de corpo no nível do Bun (rejeita no socket ANTES de bufferizar) —
    // defesa em profundidade junto da checagem por bytes do onParse (que cobre o
    // caso de Content-Length ausente/mentiroso no `app.handle` dos testes).
    serve: { maxRequestBodySize: deps.env.MAX_REQUEST_BODY_BYTES },
  })
    .onRequest(({ request }) => {
      requestStart.set(request, performance.now())
    })
    // Access log: UMA linha por request com o X-Request-Id do gateway — é o campo
    // que junta o `gateway.access` do gateway com os logs deste serviço num
    // incidente. Roda também em erro (onAfterResponse cobre o caminho do onError).
    .onAfterResponse({ as: 'global' }, ({ request, set }) => {
      const path = new URL(request.url).pathname
      if (ACCESS_LOG_SKIP.has(path)) return
      const start = requestStart.get(request)
      deps.logger.info('http.access', {
        requestId: request.headers.get('x-request-id') ?? undefined,
        method: request.method,
        path,
        status: typeof set.status === 'number' ? set.status : (set.status ?? 200),
        durationMs: start === undefined ? undefined : Math.round(performance.now() - start),
      })
    })
    // Captura o corpo bruto p/ HMAC/idempotência e MARCA corpos acima do teto
    // (anti-DoS). Não lança aqui: o Elysia não preserva erros tipados no onParse
    // (viram PARSE/400). A marca é consumida nas rotas via `enforceBodyLimit`.
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const maxBytes = deps.env.MAX_REQUEST_BODY_BYTES
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > maxBytes) {
        markOversizeBody(request) // evita até bufferizar o corpo
        return undefined
      }
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        // Rede de segurança caso o Content-Length minta/esteja ausente.
        if (Buffer.byteLength(text, 'utf8') > maxBytes) {
          markOversizeBody(request)
          return {}
        }
        storeRawBody(request, text)
        return text.length > 0 ? JSON.parse(text) : {}
      }
      return undefined
    })
    .onError({ as: 'global' }, ({ code, error, set, request }) => {
      if (
        code === 'VALIDATION' &&
        ['/card-intents', '/retry-intents'].some((path) =>
          new URL(request.url).pathname.includes(path),
        )
      ) {
        set.status = 400
        return {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para a solicitação de cartão.',
          },
        }
      }
      if (error instanceof TooManyRequestsError && error.retryAfterSeconds) {
        set.headers['retry-after'] = String(error.retryAfterSeconds)
      }
      const { status, body } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      return body
    })

  // Swagger/OpenAPI só FORA de produção: não expõe o mapa de rotas nem o esquema
  // de autenticação de um serviço de pagamentos a quem apenas alcança a porta HTTP.
  if (deps.env.NODE_ENV !== 'production') {
    app.use(
      swagger({
        path: '/swagger',
        documentation: {
          info: {
            title: 'Sistema Zero — Payments API',
            version: '0.1.0',
            description:
              'Serviço de pagamentos (Pix/boleto/cartão) via Efí. Requer X-Consumer-Id + X-Signature (HMAC) e IP autorizado.',
          },
        },
      }),
    )
  }

  return app
    .use(healthRoutes(deps.readiness))
    .use(metricsRoutes(deps.getMetrics, deps.env.METRICS_TOKEN))
    .use(
      deps.credits
        ? adminCreditsRoutes({
            credits: deps.credits,
            requireAdminEnabled: deps.requireAdminEnabled,
            internalToken: deps.internalToken,
          })
        : new Elysia(),
    )
    .use(
      webhooksRoutes({
        handleWebhook: deps.handleWebhook,
        handleBoletoNotification: deps.handleBoletoNotification,
        logger: deps.logger,
        webhookSecret: deps.env.EFI_WEBHOOK_SECRET,
        rateLimiter: deps.webhookRateLimiter,
      }),
    )
    .use(
      paymentsRoutes({
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        processPayment: deps.processPayment,
        getPayment: deps.getPayment,
      }),
    )
    .use(
      deps.credits
        ? creditApplicationsRoutes({
            auth: {
              consumers: deps.consumers,
              logger: deps.logger,
              trustProxy: deps.env.TRUST_PROXY,
              trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
              hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
            },
            rateLimiter: deps.rateLimiter,
            credits: deps.credits,
            clock: () => new Date(),
          })
        : new Elysia(),
    )
    .use(
      deps.courseCredits
        ? courseCreditsRoutes({
            auth: {
              consumers: deps.consumers,
              logger: deps.logger,
              trustProxy: deps.env.TRUST_PROXY,
              trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
              hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
            },
            rateLimiter: deps.rateLimiter,
            courseCredits: deps.courseCredits,
          })
        : new Elysia(),
    )
    .use(
      deps.partialRefunds
        ? partialRefundsRoutes({
            auth: {
              consumers: deps.consumers,
              logger: deps.logger,
              trustProxy: deps.env.TRUST_PROXY,
              trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
              hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
            },
            rateLimiter: deps.rateLimiter,
            partialRefunds: deps.partialRefunds,
          })
        : new Elysia(),
    )
    .use(
      recurringAmountLookupRoutes({
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        reader: deps.recurringAmountLookup,
      }),
    )
    .use(
      deps.recurringAmounts
        ? recurringAmountRoutes({
            auth: {
              consumers: deps.consumers,
              logger: deps.logger,
              trustProxy: deps.env.TRUST_PROXY,
              trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
              hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
            },
            rateLimiter: deps.rateLimiter,
            recurringAmounts: deps.recurringAmounts,
          })
        : new Elysia(),
    )
    .use(
      subscriptionsRoutes({
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        createSubscription: deps.createSubscription,
        getSubscription: deps.getSubscription,
        cancelSubscription: deps.cancelSubscription,
      }),
    )
    .use(
      myRoutes({
        listMyPayments: deps.listMyPayments,
        getMyPayment: deps.getMyPayment,
        listMySubscriptions: deps.listMySubscriptions,
        cancelSubscription: deps.cancelSubscription,
        ...(deps.pauseSubscription ? { pauseSubscription: deps.pauseSubscription } : {}),
        ...(deps.recordExitReason ? { recordExitReason: deps.recordExitReason } : {}),
        updateSubscriptionCard: deps.updateSubscriptionCard,
        retrySubscriptionCharge: deps.retrySubscriptionCharge,
        cardConfig: {
          accountIdentifier: deps.env.EFI_ACCOUNT_IDENTIFIER,
          environment: deps.env.EFI_SANDBOX ? 'sandbox' : 'production',
        },
        internalToken: deps.internalToken,
      }),
    )
    .use(
      internalRoutes({
        internalToken: deps.internalToken,
        getPayment: deps.getAdminPayment,
        getSubscription: deps.getAdminSubscription,
        ...(deps.paidOffers ? { paidOffers: deps.paidOffers } : {}),
        logger: deps.logger,
      }),
    )
    .use(
      referralBonusFactsRoutes({
        internalToken: deps.internalToken,
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        ...(deps.referralBonusFacts ? { reader: deps.referralBonusFacts } : {}),
      }),
    )
    .use(
      familyRenewalRoutes({
        internalToken: deps.internalToken,
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        ...(deps.familyRenewalFacts ? { reader: deps.familyRenewalFacts } : {}),
        cancel: deps.cancelSubscription,
        ...(deps.pauseSubscription ? { pause: deps.pauseSubscription } : {}),
      }),
    )
    .use(
      familyFundingFactsRoutes({
        internalToken: deps.internalToken,
        auth: {
          consumers: deps.consumers,
          logger: deps.logger,
          trustProxy: deps.env.TRUST_PROXY,
          trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          hmacToleranceSeconds: deps.env.HMAC_TOLERANCE_SECONDS,
        },
        rateLimiter: deps.rateLimiter,
        ...(deps.familyFundingFacts ? { reader: deps.familyFundingFacts } : {}),
      }),
    )
    .use(
      deps.recurringAmountReview
        ? recurringAmountReviewRoutes({
            requireAdminEnabled: deps.requireAdminEnabled,
            ...(deps.internalToken ? { internalToken: deps.internalToken } : {}),
            review: deps.recurringAmountReview,
            authority: deps.recurringReviewAuthority,
          })
        : new Elysia(),
    )
    .use(
      adminRoutes({
        recoveryPolicy: deps.recoveryPolicy,
        recoveryReview: deps.recoveryReview,
        confirmSubscriptionPeriod: deps.confirmSubscriptionPeriod,
        confirmSubscriptionRetry: deps.confirmSubscriptionRetry,
        reviewHistoricalAdmission: deps.reviewHistoricalAdmission,
        resolveSupersededRecovery: deps.resolveSupersededRecovery,
        requireAdminEnabled: deps.requireAdminEnabled,
        internalToken: deps.internalToken,
        listPayments: deps.listPayments,
        getPayment: deps.getAdminPayment,
        listSubscriptions: deps.listSubscriptions,
        getSubscription: deps.getAdminSubscription,
        getStats: deps.getPaymentsStats,
        getDailyStats: deps.getDailyPaymentsStats,
        getSubscriptionStats: deps.getSubscriptionStats,
        getOps: deps.getPaymentsOps,
        refundPayment: deps.refundPayment,
        cancelSubscription: deps.cancelSubscription,
      }),
    )
    .use(
      deps.businessMetrics
        ? businessMetricsRoutes({
            businessMetrics: deps.businessMetrics,
            requireAdminEnabled: deps.requireAdminEnabled,
            internalToken: deps.internalToken,
          })
        : new Elysia(),
    )
}
