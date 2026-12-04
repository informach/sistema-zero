import { EXIT_REASONS } from '@sistemazero/core/business-metrics'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { RecordExitReasonService } from '../../../application/business-metrics/business-metrics.service'
import {
  type CancelSubscriptionService,
  SubscriptionCancellationPendingError,
} from '../../../application/cancel-subscription/cancel-subscription.service'
import type { GetMyPaymentService } from '../../../application/get-my-payment/get-my-payment.service'
import type { ListMyPaymentsService } from '../../../application/list-my-payments/list-my-payments.service'
import type { ListMySubscriptionsService } from '../../../application/list-my-subscriptions/list-my-subscriptions.service'
import type { RetrySubscriptionChargeService } from '../../../application/subscription-card/retry-subscription-charge.service'
import type { UpdateSubscriptionCardService } from '../../../application/subscription-card/update-subscription-card.service'
import type { PauseSubscriptionService } from '../../../application/subscription-pause/pause-subscription.service'
import { SubscriptionNotFoundError } from '../../../domain/subscription/subscription.errors'
import { AdminIdParam, MyPaymentsQuery } from '../dtos'
import { requireBuyer } from '../my-auth'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100
const EmptyCardIntentBody = z.strictObject({})
const CardExecutionBody = z.strictObject({
  paymentToken: z.string().min(1).max(255),
  card: z.strictObject({
    brand: z.string().regex(/^[a-z][a-z0-9-]{1,31}$/),
    last4: z.string().regex(/^\d{4}$/),
  }),
})
const RetryIntentBody = z.strictObject({ paymentId: z.uuid() })
/** O cancelamento pela conta aceita, se a família quiser, o motivo da saída. */
const CancelBody = z.strictObject({ reason: z.enum(EXIT_REASONS).optional() }).optional()
const RetryExecutionBody = CardExecutionBody.extend({ consent: z.literal(true) })
/** Pausa mensal da família: o lembrete em 30 ou 60 dias (proposta Família). */
const PauseBody = z.strictObject({ reminderDays: z.union([z.literal(30), z.literal(60)]) })

export interface MyRoutesDeps {
  listMyPayments: ListMyPaymentsService
  getMyPayment: GetMyPaymentService
  listMySubscriptions: ListMySubscriptionsService
  cancelSubscription: CancelSubscriptionService
  /** Proposta Família: pausa mensal (cancela a renovação e agenda o lembrete). */
  pauseSubscription?: PauseSubscriptionService
  /** Lote 12 da melhoria do admin: o motivo escolhido pela família (opcional). */
  recordExitReason?: RecordExitReasonService
  updateSubscriptionCard: UpdateSubscriptionCardService
  retrySubscriptionCharge: RetrySubscriptionChargeService
  cardConfig: { accountIdentifier?: string; environment: 'sandbox' | 'production' }
  /**
   * Token interno do gateway (`x-internal-token`) — prova de que o e-mail do
   * X-Auth-User-Email veio de lá. Ausente (dev/local) = checagem desligada.
   */
  internalToken?: string
}

/**
 * Rotas self-service do COMPRADOR ("minhas compras"/"minhas assinaturas", apps
 * community/kids). A auth real é do gateway (JWT, qualquer conta ativa —
 * inclusive `customer`); aqui lemos o e-mail do `X-Auth-User-Email` injetado
 * (`requireBuyer`). Caminho `/payments/my*` NÃO colide com as rotas consumer
 * (`/payments/:id` — o literal vence o param, tanto no matcher do gateway quanto
 * no Elysia) nem com `/payments/admin/*`. ⚠️ O literal `/payments/my/subscriptions`
 * também vence o param `/payments/my/:id` (coberto por teste nos dois matchers).
 * TODA consulta é escopada pelo e-mail — id alheio → 404 (anti-IDOR).
 */
export function myRoutes(deps: MyRoutesDeps) {
  const subscriptionBuyer = (headers: Record<string, string | undefined>) => {
    const buyer = requireBuyer(headers, deps.internalToken)
    if (headers['x-auth-account-id'] || headers['x-auth-impersonator-id']) {
      throw new ForbiddenError(
        'Entre com a própria conta do responsável ou titular para administrar a assinatura.',
      )
    }
    return buyer
  }
  return (
    new Elysia({ prefix: '/payments/my' })
      .get(
        '/',
        async ({ query, headers }) => {
          const { email } = requireBuyer(headers, deps.internalToken)
          return deps.listMyPayments.execute({
            email,
            limit: clampLimit(query.limit),
            offset: query.offset ?? 0,
          })
        },
        { query: MyPaymentsQuery },
      )
      // "Minhas assinaturas": ANTES do `/:id` (literal vence o param; a ordem
      // explícita evita depender só da precedência do router).
      .get('/subscriptions', async ({ headers }) => {
        const { email } = requireBuyer(headers, deps.internalToken)
        return deps.listMySubscriptions.execute(email)
      })
      .get('/card-config', ({ headers }) => {
        subscriptionBuyer(headers)
        return {
          available: Boolean(deps.cardConfig.accountIdentifier),
          accountIdentifier: deps.cardConfig.accountIdentifier ?? null,
          environment: deps.cardConfig.environment,
        }
      })
      .get(
        '/subscriptions/:id/card-intents',
        async ({ params, headers }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.updateSubscriptionCard.getActiveIntent(email, params.id)
        },
        { params: AdminIdParam },
      )
      .post(
        '/subscriptions/:id/card-intents',
        async ({ params, headers }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.updateSubscriptionCard.createIntent(email, params.id)
        },
        { params: AdminIdParam, body: EmptyCardIntentBody },
      )
      .get(
        '/subscriptions/:id/card-intents/:intentId',
        async ({ params, headers }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.updateSubscriptionCard.getIntent(email, params.id, params.intentId)
        },
        {
          params: t.Object({
            id: t.String({ format: 'uuid' }),
            intentId: t.String({ format: 'uuid' }),
          }),
        },
      )
      .post(
        '/subscriptions/:id/card-intents/:intentId',
        async ({ params, headers, body }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.updateSubscriptionCard.execute(email, params.id, params.intentId, body)
        },
        {
          params: t.Object({
            id: t.String({ format: 'uuid' }),
            intentId: t.String({ format: 'uuid' }),
          }),
          // Standard Schema preserva a rejeição de extras; a normalização TypeBox
          // da aplicação não deve descartar silenciosamente PAN/CVV recebidos.
          body: CardExecutionBody,
        },
      )
      .get(
        '/subscriptions/:id/retry-intents',
        async ({ params, headers }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.retrySubscriptionCharge.getActiveIntent(email, params.id)
        },
        { params: AdminIdParam },
      )
      .post(
        '/subscriptions/:id/retry-intents',
        async ({ params, headers, body }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.retrySubscriptionCharge.createIntent(email, params.id, body.paymentId)
        },
        { params: AdminIdParam, body: RetryIntentBody },
      )
      .get(
        '/subscriptions/:id/retry-intents/:intentId',
        async ({ params, headers }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.retrySubscriptionCharge.getIntent(email, params.id, params.intentId)
        },
        {
          params: t.Object({
            id: t.String({ format: 'uuid' }),
            intentId: t.String({ format: 'uuid' }),
          }),
        },
      )
      .post(
        '/subscriptions/:id/retry-intents/:intentId',
        async ({ params, headers, body }) => {
          const { email } = subscriptionBuyer(headers)
          return deps.retrySubscriptionCharge.execute(email, params.id, params.intentId, body)
        },
        {
          params: t.Object({
            id: t.String({ format: 'uuid' }),
            intentId: t.String({ format: 'uuid' }),
          }),
          body: RetryExecutionBody,
        },
      )
      .delete(
        '/subscriptions/:id',
        async ({ params, headers, body }) => {
          const { email } = subscriptionBuyer(headers)
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          // O motivo entra só depois que o pedido de cancelamento foi aceito (concluído ou
          // aguardando a operadora). Um número de painel nunca muda a resposta do cancelamento.
          const remember = async () => {
            if (!body?.reason || !deps.recordExitReason) return
            await deps.recordExitReason
              .execute({ email, subscriptionId: params.id, reason: body.reason, actorId })
              .catch(() => undefined)
          }
          try {
            const canceled = await deps.cancelSubscription.executeForEmail(
              email,
              params.id,
              actorId,
            )
            await remember()
            return canceled
          } catch (error) {
            if (error instanceof SubscriptionCancellationPendingError) await remember()
            throw error
          }
        },
        { params: AdminIdParam, body: CancelBody },
      )
      .post(
        '/subscriptions/:id/pause',
        async ({ params, headers, body }) => {
          const { email } = subscriptionBuyer(headers)
          const actorId = headers['x-auth-user-id']?.trim()
          if (!actorId) throw new UnauthorizedError('Autenticação necessária')
          if (!deps.pauseSubscription) throw new SubscriptionNotFoundError(params.id)
          return deps.pauseSubscription.executeForEmail(
            email,
            params.id,
            actorId,
            body.reminderDays,
          )
        },
        { params: AdminIdParam, body: PauseBody },
      )
      .get(
        '/:id',
        async ({ params, headers }) => {
          const { email } = requireBuyer(headers, deps.internalToken)
          return deps.getMyPayment.execute({ email, id: params.id })
        },
        { params: AdminIdParam },
      )
  )
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIMIT
  return Math.min(Math.max(1, limit), MAX_LIMIT)
}
