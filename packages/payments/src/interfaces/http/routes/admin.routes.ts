import {
  ProviderNotificationRecheckSchema,
  ProviderOperationsQuerySchema,
} from '@sistemazero/core/billing'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { CancelSubscriptionService } from '../../../application/cancel-subscription/cancel-subscription.service'
import type { GetAdminPaymentService } from '../../../application/get-admin-payment/get-admin-payment.service'
import type { GetAdminSubscriptionService } from '../../../application/get-admin-subscription/get-admin-subscription.service'
import type { ListPaymentsService } from '../../../application/list-payments/list-payments.service'
import type { ListSubscriptionsService } from '../../../application/list-subscriptions/list-subscriptions.service'
import type { GetPaymentsOpsService } from '../../../application/payments-ops/get-payments-ops.service'
import type { GetDailyPaymentsStatsService } from '../../../application/payments-stats/get-daily-payments-stats.service'
import type { GetPaymentsStatsService } from '../../../application/payments-stats/get-payments-stats.service'
import type { GetSubscriptionStatsService } from '../../../application/payments-stats/get-subscription-stats.service'
import type { ProviderOperationsService } from '../../../application/provider-operations/provider-operations.service'
import type { RefundPaymentService } from '../../../application/refund-payment/refund-payment.service'
import type { ConfirmSubscriptionPeriodService } from '../../../application/subscription-recovery/confirm-subscription-period.service'
import type { ConfirmSubscriptionRetryService } from '../../../application/subscription-recovery/confirm-subscription-retry.service'
import type { ListRecoveryReviewService } from '../../../application/subscription-recovery/list-recovery-review.service'
import type { RecoveryPolicyService } from '../../../application/subscription-recovery/recovery-policy.service'
import type { ResolveSupersededRecoveryService } from '../../../application/subscription-recovery/resolve-superseded-recovery.service'
import type { ReviewHistoricalAdmissionService } from '../../../application/subscription-recovery/review-historical-admission.service'
import { requireAdmin, requireAdminWrite } from '../admin-auth'
import {
  AdminIdParam,
  ListPaymentsQuery,
  ListSubscriptionsQuery,
  PaymentsDailyStatsQuery,
  PaymentsStatsQuery,
} from '../dtos'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

export interface AdminRoutesDeps {
  providerOperations: ProviderOperationsService
  /** Liga a checagem de role (`X-Auth-User-*`). Desligável em dev fora do gateway. */
  requireAdminEnabled: boolean
  /**
   * Token interno do gateway (`x-internal-token`) — prova de que os X-Auth-User-*
   * vieram de lá. Ausente (dev/local sem gateway) = checagem desligada.
   */
  internalToken?: string
  listPayments: ListPaymentsService
  getPayment: GetAdminPaymentService
  listSubscriptions: ListSubscriptionsService
  getSubscription: GetAdminSubscriptionService
  getStats: GetPaymentsStatsService
  getDailyStats: GetDailyPaymentsStatsService
  getSubscriptionStats: GetSubscriptionStatsService
  getOps: GetPaymentsOpsService
  // Escrita admin
  refundPayment: RefundPaymentService
  cancelSubscription: CancelSubscriptionService
  recoveryPolicy: RecoveryPolicyService
  recoveryReview: ListRecoveryReviewService
  confirmSubscriptionPeriod: ConfirmSubscriptionPeriodService
  confirmSubscriptionRetry: ConfirmSubscriptionRetryService
  reviewHistoricalAdmission: ReviewHistoricalAdmissionService
  resolveSupersededRecovery: ResolveSupersededRecoveryService
}

/**
 * Rotas de LEITURA admin (painel @sistemazero/admin). O RBAC real é do gateway
 * (JWT + role admin/staff para leitura); aqui conferimos os headers `X-Auth-User-*` confiáveis
 * (`requireAdmin`, defesa em profundidade). Caminho `/payments/admin/*` distinto
 * das rotas consumer (`/payments`, `/payments/:id`) p/ gating inequívoco no gateway.
 * Sem auth de consumidor (HMAC) — só chega aqui quem passou pelo gateway.
 */
export function adminRoutes(deps: AdminRoutesDeps) {
  return (
    new Elysia({ prefix: '/payments/admin' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .get(
        '/creation-review',
        ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.providerOperations.list(query)
        },
        { query: ProviderOperationsQuerySchema },
      )
      .post(
        '/creation-review/notifications/:id/recheck',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (
            headers['x-auth-impersonator-id'] ||
            headers['x-auth-account-id'] ||
            headers['x-auth-profile-id']
          ) {
            throw new ForbiddenError('Use a própria conta administrativa para pedir a conferência.')
          }
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.providerOperations.requestNotificationRecheck({
            ...body,
            receiptId: params.id,
            actorId,
          })
        },
        { params: AdminIdParam, body: ProviderNotificationRecheckSchema },
      )
      .post(
        '/subscription-recovery/cases/:id/resolve-subsequent-payment',
        ({ headers, params, body }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'] || headers['x-auth-account-id'])
            throw new ForbiddenError(
              'Use a própria conta administrativa para revisar o acompanhamento.',
            )
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.resolveSupersededRecovery.execute({ caseId: params.id, actorId, ...body })
        },
        {
          params: AdminIdParam,
          body: z.strictObject({ expectedVersion: z.number().int().min(0), requestId: z.uuid() }),
        },
      )
      .post(
        '/subscription-recovery/payments/:id/admit',
        ({ headers, params, body }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'] || headers['x-auth-account-id'])
            throw new ForbiddenError('Use a própria conta administrativa para revisar a entrada.')
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.reviewHistoricalAdmission.execute({ paymentId: params.id, actorId, ...body })
        },
        {
          params: AdminIdParam,
          body: z.strictObject({
            expectedVersion: z.number().int().min(0),
            audience: z.enum(['kids', 'adult']),
            requestId: z.uuid(),
          }),
        },
      )
      .post(
        '/subscription-recovery/operations/:id/confirm-payment',
        ({ headers, params, body }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'] || headers['x-auth-account-id'])
            throw new ForbiddenError(
              'Use a própria conta administrativa para conferir o pagamento.',
            )
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.confirmSubscriptionRetry.execute({ operationId: params.id, actorId, ...body })
        },
        {
          params: AdminIdParam,
          body: z.strictObject({ expectedAttempt: z.number().int().min(1), requestId: z.uuid() }),
        },
      )
      .get(
        '/subscription-recovery/review',
        ({ headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.recoveryReview.execute(query)
        },
        {
          query: z.strictObject({
            kind: z.enum(['CASE', 'ADMISSION', 'OPERATION', 'PERIOD']).optional(),
            audience: z.enum(['kids', 'adult', 'unknown']).optional(),
            subscriptionId: z.uuid().optional(),
            q: z.string().max(120).optional(),
            limit: z.coerce.number().int().min(1).max(100).default(25),
            offset: z.coerce.number().int().min(0).max(100000).default(0),
          }),
        },
      )
      .post(
        '/subscription-recovery/payments/:id/confirm-period',
        ({ headers, params, body }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'] || headers['x-auth-account-id'])
            throw new ForbiddenError('Use a própria conta administrativa para confirmar o período.')
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.confirmSubscriptionPeriod.execute({ paymentId: params.id, actorId, ...body })
        },
        {
          params: AdminIdParam,
          body: z.strictObject({ expectedVersion: z.number().int().min(0), requestId: z.uuid() }),
        },
      )
      .get('/subscription-recovery/policy', ({ headers }) => {
        requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
        return deps.recoveryPolicy.get()
      })
      .put(
        '/subscription-recovery/policy',
        ({ headers, body }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'])
            throw new ForbiddenError(
              'Entre com a própria conta da equipe para alterar esta configuração.',
            )
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.recoveryPolicy.update(body, actorId)
        },
        {
          body: z.strictObject({
            expectedVersion: z.number().int().min(1),
            windowDays: z.number().int().min(1).max(30),
            reminderDays: z.array(z.number().int().min(1).max(29)).max(3),
            enabled: z.boolean(),
          }),
        },
      )
      .get(
        '/payments',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.listPayments.execute({
            audience: query.audience,
            q: query.q,
            customerEmail: query.customerEmail,
            status: query.status,
            method: query.method,
            consumerId: query.consumerId,
            from: parseDate(query.from),
            to: parseDate(query.to),
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          })
        },
        { query: ListPaymentsQuery },
      )
      .get(
        '/payments/:id',
        async ({ params, headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.getPayment.execute(params.id, query.audience)
        },
        {
          params: AdminIdParam,
          query: z.object({ audience: z.enum(['kids', 'adult', 'unassigned']).optional() }),
        },
      )
      .get(
        '/subscriptions',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.listSubscriptions.execute({
            audience: query.audience,
            q: query.q,
            status: query.status,
            consumerId: query.consumerId,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          })
        },
        { query: ListSubscriptionsQuery },
      )
      .get(
        '/subscriptions/:id',
        async ({ params, headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.getSubscription.execute(params.id, query.audience)
        },
        {
          params: AdminIdParam,
          query: z.object({ audience: z.enum(['kids', 'adult', 'unassigned']).optional() }),
        },
      )
      .get(
        '/stats',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.getStats.execute({
            audience: query.audience,
            from: parseDate(query.from),
            to: parseDate(query.to),
          })
        },
        { query: PaymentsStatsQuery },
      )
      .get(
        '/stats/daily',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          // Janela default: últimos 30 dias (o BFF normalmente manda explícito).
          const to = parseDate(query.to) ?? new Date()
          const from = parseDate(query.from) ?? new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000)
          const offerIds = query.offerIds
            ?.split(',')
            .map((id) => id.trim())
            .filter(Boolean)
          return deps.getDailyStats.execute({
            audience: query.audience,
            from,
            to,
            ...(offerIds?.length ? { offerIds } : {}),
          })
        },
        { query: PaymentsDailyStatsQuery },
      )
      // Recorrência (cards do painel): ativas/MRR agora + fluxo na janela.
      .get(
        '/stats/subscriptions',
        async ({ query, headers }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.getSubscriptionStats.execute({
            audience: query.audience,
            from: parseDate(query.from),
            to: parseDate(query.to),
          })
        },
        { query: PaymentsStatsQuery },
      )
      .get('/ops', async ({ headers }) => {
        requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
        return deps.getOps.execute()
      })
      // ── Escrita admin (POST/DELETE não-idempotentes → o gateway não faz retry) ──
      .post(
        '/payments/:id/refund',
        async ({ params, headers }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.refundPayment.execute(params.id)
        },
        { params: AdminIdParam },
      )
      .delete(
        '/subscriptions/:id',
        async ({ params, headers }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          if (headers['x-auth-impersonator-id'])
            throw new ForbiddenError(
              'Entre com a própria conta da equipe para cancelar a assinatura.',
            )
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          return deps.cancelSubscription.executeAdmin(params.id, actorId)
        },
        { params: AdminIdParam },
      )
  )
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIMIT
  return Math.min(Math.max(1, limit), MAX_LIMIT)
}

/** Parseia uma data ISO da query; string ausente/ inválida → undefined (sem filtro). */
function parseDate(value: string | undefined): Date | undefined {
  if (!value) return undefined
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d
}
