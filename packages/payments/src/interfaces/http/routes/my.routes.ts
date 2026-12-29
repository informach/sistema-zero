import { EXIT_REASONS } from '@sistemazero/core/business-metrics'
import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { RecordExitReasonService } from '../../../application/business-metrics/business-metrics.service'
import {
  type CancelSubscriptionService,
  SubscriptionCancellationPendingError,
} from '../../../application/cancel-subscription/cancel-subscription.service'
import type { FamilyBillingService } from '../../../application/family-billing/family-billing.service'
import type { GetMyPaymentService } from '../../../application/get-my-payment/get-my-payment.service'
import type { ListMyPaymentsService } from '../../../application/list-my-payments/list-my-payments.service'
import type { ListMySubscriptionsService } from '../../../application/list-my-subscriptions/list-my-subscriptions.service'
import type { RetrySubscriptionChargeService } from '../../../application/subscription-card/retry-subscription-charge.service'
import type { UpdateSubscriptionCardService } from '../../../application/subscription-card/update-subscription-card.service'
import type { PauseSubscriptionService } from '../../../application/subscription-pause/pause-subscription.service'
import { FamilyBillingUnavailableError } from '../../../domain/family-billing/family-billing'
import { SubscriptionNotFoundError } from '../../../domain/subscription/subscription.errors'
import { AdminIdParam, MyPaymentsQuery } from '../dtos'
import { requireBuyer } from '../my-auth'
import { requireOwnAdultSession, requireRecentGuardian } from '../recent-guardian'

const DEFAULT_LIMIT = 20
const PAUSE_REAUTH_MESSAGE = 'Confirme que é você para pausar a assinatura.'
const CANCEL_REAUTH_MESSAGE = 'Confirme que é você para cancelar a renovação.'
const CARD_REAUTH_MESSAGE = 'Confirme que é você para mudar o pagamento da assinatura.'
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
  /**
   * Mesa da família, lote 6: a cobrança da família (rotas `family-subscriptions`, histórico
   * `family-payments`, trava e aviso aos adultos nas rotas `my`). Ausente = rotas da família em 503.
   */
  familyBilling?: FamilyBillingService
  /** Relógio do "confirmar que é você" (testes). */
  clock?: () => Date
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
  const now = () => (deps.clock ?? (() => new Date()))()
  /** Pausar, cancelar, trocar o cartão e pagar de novo: sessão própria e login recente. */
  const recentBuyer = (headers: Record<string, string | undefined>, message?: string) => {
    const { email } = subscriptionBuyer(headers)
    const { accountId } = requireRecentGuardian(headers, now(), message)
    return { email, accountId }
  }
  /** As rotas da família: a sessão própria de um adulto (nunca perfil, suporte, desktop, Kids). */
  const familyAdult = (headers: Record<string, string | undefined>) => {
    const { email } = requireBuyer(headers, deps.internalToken)
    const { accountId } = requireOwnAdultSession(headers)
    if (!deps.familyBilling) throw new FamilyBillingUnavailableError()
    return { email, accountId, familyBilling: deps.familyBilling }
  }
  return (
    new Elysia({ prefix: '/payments/my' })
      .get(
        '/',
        async ({ query, headers }) => {
          const { email } = requireBuyer(headers, deps.internalToken)
          return deps.listMyPayments.execute({ email, ...pageOf(query) })
        },
        { query: MyPaymentsQuery },
      )
      // O histórico da família (Mesa da família, lote 6): rota própria (e não `?scope=family`)
      // para o Gateway dar a ela um limite por pessoa menor. ANTES do `/:id`.
      .get(
        '/family-payments',
        async ({ query, headers }) => {
          const { email, accountId, familyBilling } = familyAdult(headers)
          return familyBilling.listPayments(accountId, email, pageOf(query))
        },
        { query: MyPaymentsQuery },
      )
      // A cobrança da família (Mesa da família, lote 6): ANTES do `/:id` (literal vence o param).
      // A família vem do Auth pela conta da sessão; o corpo e a query nunca dizem qual é.
      .get('/family-subscriptions', async ({ headers }) => {
        const { email, accountId, familyBilling } = familyAdult(headers)
        return familyBilling.listSubscriptions(accountId, email)
      })
      .post(
        '/family-subscriptions/:id/pause',
        async ({ params, headers, body }) => {
          const { accountId, familyBilling } = familyAdult(headers)
          const { regularSessionId } = requireRecentGuardian(headers, now(), PAUSE_REAUTH_MESSAGE)
          return familyBilling.pause(accountId, params.id, body.reminderDays, regularSessionId)
        },
        { params: AdminIdParam, body: PauseBody },
      )
      .delete(
        '/family-subscriptions/:id',
        async ({ params, headers, body }) => {
          const { accountId, familyBilling } = familyAdult(headers)
          const { regularSessionId } = requireRecentGuardian(headers, now(), CANCEL_REAUTH_MESSAGE)
          return familyBilling.cancel(accountId, params.id, regularSessionId, body?.reason)
        },
        { params: AdminIdParam, body: CancelBody },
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
          const { email } = recentBuyer(headers, CARD_REAUTH_MESSAGE)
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
          const { email } = recentBuyer(headers, CARD_REAUTH_MESSAGE)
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
          const { email, accountId: actorId } = recentBuyer(headers, CANCEL_REAUTH_MESSAGE)
          // O motivo entra só depois que o pedido de cancelamento foi aceito (concluído ou
          // aguardando a operadora). Um número de painel nunca muda a resposta do cancelamento.
          const remember = async () => {
            if (!body?.reason || !deps.recordExitReason) return
            await deps.recordExitReason
              .execute({ email, subscriptionId: params.id, reason: body.reason, actorId })
              .catch(() => undefined)
          }
          const cancel = () => deps.cancelSubscription.executeForEmail(email, params.id, actorId)
          try {
            // Assinatura da família: a mesma trava das rotas da família e o aviso aos adultos.
            const canceled = deps.familyBilling
              ? await deps.familyBilling.guardMyAction(
                  { email, id: params.id, accountId: actorId, action: 'cancel' },
                  cancel,
                )
              : await cancel()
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
          const { email, accountId: actorId } = recentBuyer(headers, PAUSE_REAUTH_MESSAGE)
          const pauseSubscription = deps.pauseSubscription
          if (!pauseSubscription) throw new SubscriptionNotFoundError(params.id)
          const pause = (chosenDays?: number | null) =>
            pauseSubscription.executeForEmail(
              email,
              params.id,
              actorId,
              chosenDays ?? body.reminderDays,
            )
          return deps.familyBilling
            ? deps.familyBilling.guardMyAction(
                {
                  email,
                  id: params.id,
                  accountId: actorId,
                  action: 'pause',
                  reminderDays: body.reminderDays,
                },
                pause,
              )
            : pause()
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

function pageOf(query: {
  limit?: number
  offset?: number
  kind?: 'subscription' | 'course' | 'library' | 'one_time'
}) {
  return {
    limit: clampLimit(query.limit),
    offset: query.offset ?? 0,
    ...(query.kind ? { kind: query.kind } : {}),
  }
}

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIMIT
  return Math.min(Math.max(1, limit), MAX_LIMIT)
}
