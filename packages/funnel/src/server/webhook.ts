import {
  type BillingPeriod,
  readSubscriptionCycleAccess,
  type SubscriptionCycleAccess,
} from '@sistemazero/core/billing'
import type { FunnelRepo, Lead } from '../db/repo'
import type { RefundMembersInput } from '../lib/gateway-client'
import { json, jsonError } from '../lib/http'
import { safeEqual } from '../lib/safe-equal'
import type { FamilyOrderService } from './checkout-components'
import { FulfillmentRetryError } from './fulfillment'
import { GrantRetryError, RefundRetryError } from './members-grant'
import { paymentApprovedAt } from './payment-approved-at'
import { applyPaymentContextToLead } from './payment-context'
import type { PaymentRefundStore } from './payment-refunds'
import { InvalidPurchasedOfferSnapshotError } from './purchased-offer-snapshot'

export interface WebhookDeps {
  repo: FunnelRepo
  internalToken: string
  /** Registra o comprador no IdP após confirmar o pagamento. */
  fulfill: (lead: Lead) => Promise<void>
  /** Registra o uso do cupom (best-effort) na confirmação. Opcional (no-op em testes). */
  redeemCoupon?: (couponCode: string | null, paymentId: string) => Promise<void>
  /** Concede o acesso na área de membros (após o registro do comprador). Opcional. */
  grantMembers?: (lead: Lead, billingPeriod?: BillingPeriod) => Promise<void>
  /** Boas-vindas (e-mail + WhatsApp) + link de definir senha (best-effort; NUNCA lança). Opcional. */
  sendWelcome?: (lead: Lead) => Promise<void>
  /**
   * Estende a matrícula por um CICLO de renovação de assinatura (lead JÁ pago;
   * sem markPaid/welcome). Falha → GrantRetryError → 502 (o gateway re-entrega).
   */
  extendMembersForCycle?: (
    lead: Lead,
    paymentId: string,
    paidAtIso?: string,
    billingPeriod?: BillingPeriod,
  ) => Promise<void>
  log?: (msg: string, meta?: Record<string, unknown>) => void
  /**
   * P1-05: pedido familiar V2. Pagamento de um pedido confirma o financiamento dos componentes e
   * abre a entrega; cobrança encerrada libera o crédito e a família. `not_order` segue o fluxo
   * antigo de lead, que só consulta `adoptPayment` quando também não reconhece o pagamento.
   * Falha → 502 (o gateway reentrega).
   */
  familyOrders?: Pick<
    FamilyOrderService,
    'handlePayment' | 'handleClosed' | 'adoptPayment' | 'handleRefund'
  >
  /**
   * Decisão 5 (24/12/2026): estorno. O total revoga só o que o pagamento concedeu (pedido familiar
   * pelo `familyOrders`, lead pelo `revokeLead`) e a marca segura a confirmação atrasada do mesmo
   * pagamento; a devolução parcial não revoga, fica para conferência. Sem isto, o estorno só é
   * reconhecido (o comportamento antigo).
   */
  refunds?: Readonly<{
    store: PaymentRefundStore
    /** Fluxo antigo: o Members revoga (`/members/webhooks/refund`). Falha → lança (502). */
    revokeLead: (input: RefundMembersInput) => Promise<{ outcome: string; reason: string | null }>
    clock?: () => Date
  }>
}

const REFUND_REVIEW_PARTIAL =
  'Devolução parcial: o acesso não é revogado. Conferir se a parte devolvida pede outra ação.'

/**
 * Decisão 5: o estorno que chegou do Payments. `null` = processado; `Response` = falha a devolver.
 * Grava a notícia antes (a marca do total), revoga e registra o desfecho.
 */
async function handleRefundEvent(
  deps: WebhookDeps,
  refunds: NonNullable<WebhookDeps['refunds']>,
  event: Readonly<{
    eventName: string
    paymentId: string
    subscriptionId: string | null
    data: Record<string, unknown>
  }>,
): Promise<Response | null> {
  const now = () => (refunds.clock ?? (() => new Date()))()
  if (event.eventName === 'payment.partially_refunded') {
    const partialId =
      typeof event.data.partialRefundId === 'string' ? event.data.partialRefundId : ''
    if (!partialId) return jsonError('partialRefundId ausente.', 400, 'BAD_REQUEST')
    const id = `${event.paymentId}:partial:${partialId}`
    await refunds.store.begin({ id, paymentId: event.paymentId, kind: 'partial' }, now())
    await refunds.store.finish(
      id,
      {
        flow: 'unknown',
        state: 'review',
        reason: REFUND_REVIEW_PARTIAL,
        details: {
          amountInCents: event.data.amountInCents ?? null,
          settledRefundedInCents: event.data.settledRefundedInCents ?? null,
          paidAmountInCents: event.data.paidAmountInCents ?? null,
        },
      },
      now(),
    )
    deps.log?.('payment_refund.partial_review', { paymentId: event.paymentId })
    return null
  }
  const id = event.paymentId
  // A marca vem ANTES de revogar: a confirmação do mesmo pagamento que chegar depois não concede.
  await refunds.store.begin({ id, paymentId: event.paymentId, kind: 'full' }, now())
  if (deps.familyOrders) {
    const familyOrders = deps.familyOrders
    let outcome: Awaited<ReturnType<typeof familyOrders.handleRefund>>
    try {
      outcome = await familyOrders.handleRefund({ paymentId: event.paymentId })
    } catch (error) {
      deps.log?.('family_order.refund_failed', {
        paymentId: event.paymentId,
        message: error instanceof Error ? error.message : String(error),
      })
      return jsonError('Estorno do pedido pendente; reentregar.', 502, 'REFUND_RETRY')
    }
    if (outcome !== 'not_order') {
      await refunds.store.finish(
        id,
        {
          flow: 'family_order',
          state: outcome.review ? 'review' : 'applied',
          reason: outcome.review,
          details: { results: outcome.results },
        },
        now(),
      )
      return null
    }
  }
  let lead = await deps.repo.findLeadByPayment(event.paymentId)
  if (!lead && event.subscriptionId)
    lead = await deps.repo.findLeadBySubscription(event.subscriptionId)
  if (!lead) {
    await refunds.store.finish(
      id,
      { flow: 'unknown', state: 'not_found', reason: null, details: null },
      now(),
    )
    deps.log?.('payment_refund.not_found', { paymentId: event.paymentId })
    return null
  }
  let access: SubscriptionCycleAccess | null
  try {
    access = readSubscriptionCycleAccess(event.data.cycleAccess)
  } catch {
    access = null
  }
  let result: { outcome: string; reason: string | null }
  try {
    result = await refunds.revokeLead({
      paymentId: event.paymentId,
      subscriptionId: event.subscriptionId ?? lead.subscriptionId ?? null,
      period: access?.kind === 'VERIFIED_PERIOD' ? access.period : null,
    })
  } catch (error) {
    if (error instanceof RefundRetryError)
      return jsonError('Estorno no Members pendente; reentregar.', 502, 'REFUND_RETRY')
    throw error
  }
  await refunds.store.finish(
    id,
    {
      flow: 'lead',
      state: result.outcome === 'review' ? 'review' : 'applied',
      reason: result.reason,
      details: { leadId: lead.id, outcome: result.outcome },
    },
    now(),
  )
  deps.log?.('payment_refund.lead', {
    leadId: lead.id,
    paymentId: event.paymentId,
    outcome: result.outcome,
  })
  return null
}

/** Executa um passo do pedido familiar; `null` = falhou e o evento precisa ser reentregue. */
async function familyOrderStep(
  deps: WebhookDeps,
  paymentId: string | null,
  step: () => Promise<'handled' | 'not_order'>,
): Promise<'handled' | 'not_order' | null> {
  try {
    return await step()
  } catch (error) {
    deps.log?.('family_order.webhook_failed', {
      paymentId,
      message: error instanceof Error ? error.message : String(error),
    })
    return null
  }
}

function familyOrderRetry() {
  return jsonError('Pedido familiar indisponível; reentregar.', 502, 'FAMILY_ORDER_RETRY')
}

/**
 * POST /api/webhooks/payments — recebe `payment.paid` ENCAMINHADO pelo gateway
 * (que já validou a assinatura HMAC do payments). Confere o token interno do
 * gateway, deduplica por `x-delivery-id` e marca o lead como pago.
 */
export async function handlePaymentWebhook(request: Request, deps: WebhookDeps): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken)) {
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  }

  const raw = await request.text()
  let payload: {
    id?: unknown
    event?: string
    data?: {
      paymentId?: string
      subscriptionId?: string | null
      paidAt?: string
      cycleAccess?: unknown
      cancellationOrigin?: unknown
    }
  }
  try {
    payload = JSON.parse(raw) as typeof payload
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }

  // MP-56: a assinatura do Payments cobre só o CORPO, que já leva o id da entrega. O cabeçalho
  // `x-delivery-id` não é assinado: diferente do corpo, é outra entrega se passando por esta (a
  // mesma notícia repetida com outro id escaparia da deduplicação).
  const headerDeliveryId = request.headers.get('x-delivery-id')
  const signedDeliveryId = typeof payload.id === 'string' && payload.id ? payload.id : null
  if (headerDeliveryId && signedDeliveryId && headerDeliveryId !== signedDeliveryId)
    return jsonError('Entrega diferente da assinada.', 400, 'DELIVERY_ID_MISMATCH')
  const deliveryId = signedDeliveryId ?? headerDeliveryId
  const eventName = payload.event ?? request.headers.get('x-event-type') ?? ''
  const paymentId = payload.data?.paymentId ?? null
  const subscriptionId =
    typeof payload.data?.subscriptionId === 'string' ? payload.data.subscriptionId : null

  // Dedupe (entrega ≥1 vez): checa ANTES de processar, mas só registra a entrega
  // DEPOIS de processar com sucesso — assim uma falha transitória não faz o retry
  // do gateway ser descartado. markPaid é idempotente (UPDATE … WHERE paid_at IS
  // NULL), então reprocessar é seguro e o polling do checkout é a rede extra.
  if (deliveryId && (await deps.repo.isWebhookProcessed(deliveryId))) {
    return json({ ok: true, deduped: true })
  }

  // Cobrança encerrada de um pedido familiar. Na assinatura, uma recusa (`payment.failed`) ainda
  // pode ser recuperada pela operadora: só o evento da própria assinatura encerra.
  const familyOrders = deps.familyOrders
  if (familyOrders) {
    const closed =
      paymentId &&
      !subscriptionId &&
      (eventName === 'payment.failed' || eventName === 'payment.expired')
        ? ({ kind: 'payment', paymentId } as const)
        : subscriptionId &&
            (eventName === 'subscription.canceled' || eventName === 'subscription.expired')
          ? ({
              kind: 'subscription',
              subscriptionId,
              cancellationOrigin:
                eventName === 'subscription.canceled' &&
                typeof payload.data?.cancellationOrigin === 'string'
                  ? payload.data.cancellationOrigin
                  : null,
            } as const)
          : null
    if (closed) {
      const outcome = await familyOrderStep(deps, paymentId, () =>
        familyOrders.handleClosed(closed),
      )
      if (outcome === null) return familyOrderRetry()
      if (outcome === 'handled') {
        if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
        return json({ ok: true })
      }
    }
  }

  // Decisão 5: estorno total ou devolução parcial.
  if (
    deps.refunds &&
    (eventName === 'payment.refunded' || eventName === 'payment.partially_refunded')
  ) {
    if (typeof paymentId !== 'string' || !paymentId)
      return jsonError('paymentId ausente.', 400, 'BAD_REQUEST')
    const failed = await handleRefundEvent(deps, deps.refunds, {
      eventName,
      paymentId,
      subscriptionId,
      data: payload.data ?? {},
    })
    if (failed) return failed
    if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
    return json({ ok: true })
  }

  // Payments owns renewal recovery and its notice clock. Acknowledge failure
  // deliveries without another sender or changes to the already paid access.
  if (eventName === 'payment.failed' && subscriptionId) {
    if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
    return json({ ok: true })
  }

  if (eventName === 'payment.paid' || eventName === 'payment.subscription_period_confirmed') {
    let access: SubscriptionCycleAccess | null
    try {
      access = readSubscriptionCycleAccess(payload.data?.cycleAccess)
    } catch {
      return jsonError('Período da renovação inválido.', 400, 'INVALID_CYCLE_PERIOD')
    }
    if (eventName === 'payment.subscription_period_confirmed' && access?.kind !== 'VERIFIED_PERIOD')
      return jsonError('Conferência da renovação ausente.', 400, 'INVALID_CYCLE_PERIOD')
    if (typeof paymentId !== 'string' || !paymentId) {
      return jsonError('paymentId ausente.', 400, 'BAD_REQUEST')
    }
    // Decisão 5: o pagamento já foi estornado (o estorno chegou antes desta confirmação). Nada
    // é concedido nem confirmado; a entrega acabou.
    if (deps.refunds && (await deps.refunds.store.isRefunded(paymentId))) {
      deps.log?.('webhook.paid_after_refund', { paymentId })
      if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
      return json({ ok: true, refunded: true })
    }
    const familyPayment = {
      paymentId,
      subscriptionId,
      paidAt: paymentApprovedAt(payload.data?.paidAt),
      access,
    }
    if (familyOrders) {
      const outcome = await familyOrderStep(deps, paymentId, () =>
        familyOrders.handlePayment(familyPayment),
      )
      if (outcome === null) return familyOrderRetry()
      if (outcome === 'handled') {
        // O estorno que correu junto com esta confirmação já gravou a marca, mas pode ter lido as
        // entregas antes de elas existirem: o mesmo estorno roda de novo (idempotente).
        if (deps.refunds && (await deps.refunds.store.isRefunded(paymentId))) {
          const failed = await handleRefundEvent(deps, deps.refunds, {
            eventName: 'payment.refunded',
            paymentId,
            subscriptionId,
            data: {},
          })
          if (failed) return failed
        }
        if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
        return json({ ok: true })
      }
    }
    let lead = await deps.repo.findLeadByPayment(paymentId)

    // Cobrança DESCONHECIDA de uma assinatura conhecida = ciclo criado no payments
    // (renovação — a 1ª notícia é este webhook) OU a 1ª cobrança de uma criação cuja
    // resposta se perdeu. Resolve o lead pela assinatura e linka a cobrança ao
    // histórico; a decisão renovação × 1ª compra é UNIFICADA logo abaixo (cobre
    // também a REENTREGA de um ciclo cujo extend falhou — aí o findLeadByPayment
    // já o acha pelo histórico e este bloco nem roda).
    if (!lead && subscriptionId) {
      const bySub = await deps.repo.findLeadBySubscription(subscriptionId)
      if (bySub) {
        await deps.repo.linkCyclePayment(bySub.id, paymentId)
        lead = bySub
      }
    }

    // Nem pedido nem lead: pode ser a cobrança de um pedido cuja resposta de criação se perdeu.
    if (!lead && familyOrders) {
      const outcome = await familyOrderStep(deps, paymentId, () =>
        familyOrders.adoptPayment(familyPayment),
      )
      if (outcome === null) return familyOrderRetry()
      if (outcome === 'handled') {
        if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
        return json({ ok: true })
      }
    }

    if (!lead) {
      // Não marca o delivery como processado: o mapeamento pode aparecer logo
      // depois de uma corrida entre criação da cobrança e entrega do webhook.
      return jsonError('Pagamento ainda não mapeado; reentregar.', 502, 'PAYMENT_NOT_MAPPED')
    }

    // RENOVAÇÃO: ciclo de assinatura de lead JÁ pago (cobrança ≠ da 1ª compra) →
    // SÓ estende a matrícula no members. Nada dos one-shots de 1ª compra
    // (markPaid/fulfill/welcome/cupom); a reentrega do MESMO ciclo é inócua (o
    // members não move a validade p/ trás). A 1ª cobrança reentregue
    // (paymentId == lead.paymentId) segue o fluxo normal — é o backstop dos
    // one-shots (todos idempotentes/gateados).
    if (
      subscriptionId &&
      lead.subscriptionId === subscriptionId &&
      lead.paidAt &&
      lead.paymentId !== paymentId
    ) {
      if (access?.kind === 'REVIEW_REQUIRED') {
        deps.log?.('webhook.cycle_access_review', { leadId: lead.id, paymentId })
        if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
        return json({ ok: true, renewal: true, accessReviewRequired: true })
      }
      if (deps.extendMembersForCycle) {
        try {
          if (access?.kind === 'VERIFIED_PERIOD')
            await deps.extendMembersForCycle(lead, paymentId, payload.data?.paidAt, access.period)
          else await deps.extendMembersForCycle(lead, paymentId, payload.data?.paidAt)
        } catch (err) {
          if (err instanceof GrantRetryError) {
            return jsonError('Extensão do ciclo pendente; reentregar.', 502, 'GRANT_RETRY')
          }
          throw err
        }
      }
      deps.log?.('webhook.cycle_extended', { leadId: lead.id, paymentId })
      if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
      return json({ ok: true, renewal: true })
    }
    if (access?.kind === 'REVIEW_REQUIRED') {
      deps.log?.('webhook.cycle_access_review', { leadId: lead.id, paymentId })
      if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
      return json({ ok: true, accessReviewRequired: true })
    }
    if (
      eventName === 'payment.subscription_period_confirmed' &&
      (!subscriptionId || lead.subscriptionId !== subscriptionId)
    )
      return jsonError('Conferência não corresponde a uma renovação.', 409, 'NOT_A_RENEWAL')

    // Cobrança ANTIGA paga (o lead já aponta p/ uma mais nova, ainda não paga):
    // re-aponta o ponteiro p/ a cobrança que DE FATO foi paga antes de marcar —
    // o grant/admin passam a referenciar a cobrança certa. Se o lead já está
    // pago, o ponteiro fica como está (a cobrança paga é a referência).
    if (lead.paymentId !== paymentId && !lead.paidAt) {
      await deps.repo.setPayment(lead.id, paymentId)
      lead.paymentId = paymentId
    }
    if (!lead.paidAt) {
      try {
        lead = await applyPaymentContextToLead(deps.repo, lead, paymentId)
      } catch (err) {
        if (err instanceof InvalidPurchasedOfferSnapshotError) {
          return jsonError('Contrato da compra inválido; reentregar.', 502, 'SNAPSHOT_RETRY')
        }
        throw err
      }
    }
    const newlyPaid = await deps.repo.markPaid(
      lead.id,
      paymentApprovedAt(payload.data?.paidAt),
      paymentId,
    )
    if (newlyPaid) {
      await deps.repo.insertEvent(lead.id, 'pagamento_confirmado', 'webhook')
      // Registra o uso do cupom só na transição p/ pago (exactly-once via
      // markPaid), lendo o cupom DA COBRANÇA PAGA (lead_payments) — o
      // `lead.couponCode` é o contexto do ÚLTIMO checkout e podia estar
      // obsoleto (re-cotação sem cupom; boleto antigo com cupom pago depois).
      if (deps.redeemCoupon) {
        await deps.redeemCoupon(await deps.repo.couponForPayment(paymentId), paymentId)
      }
    }

    // Registra o comprador no IdP (auth). Falha transitória → devolve 502 e NÃO
    // marca a entrega como processada, para o gateway re-entregar (recuperação
    // durável, inclusive p/ boleto, que não tem polling de tela). markPaid é
    // idempotente, então reprocessar a reentrega é seguro.
    const fresh = await deps.repo.getLead(lead.id)
    if (fresh) {
      try {
        await deps.fulfill(fresh)
      } catch (err) {
        if (err instanceof FulfillmentRetryError) {
          return jsonError('Registro do comprador pendente; reentregar.', 502, 'FULFILL_RETRY')
        }
        throw err
      }
    }

    // Concede o acesso na área de membros. Roda DEPOIS do registro (relê o lead p/
    // pegar o `buyer_user_id` recém-gravado). Falha → 502 sem marcar a entrega como
    // processada → o gateway re-entrega e a concessão (idempotente) é retentada.
    if (deps.grantMembers || deps.sendWelcome) {
      const registered = await deps.repo.getLead(lead.id)
      if (registered?.buyerUserId) {
        if (deps.grantMembers) {
          try {
            if (access?.kind === 'VERIFIED_PERIOD')
              await deps.grantMembers(registered, access.period)
            else await deps.grantMembers(registered)
          } catch (err) {
            if (err instanceof GrantRetryError) {
              return jsonError('Concessão de acesso pendente; reentregar.', 502, 'GRANT_RETRY')
            }
            throw err
          }
        }

        // Boas-vindas (e-mail + WhatsApp) + link de definir senha (1º acesso ao
        // app community). BEST-EFFORT: o handler já engole falhas (e o cinto
        // extra aqui garante que as mensagens NUNCA mudam o status do webhook);
        // idempotente no replay via Idempotency-Key por canal (`welcome-<leadId>`
        // / `welcome-wa-<leadId>` — o messaging deduplica).
        if (deps.sendWelcome) {
          try {
            await deps.sendWelcome(registered)
          } catch {
            // nunca propaga — boas-vindas não é crítico (fallback: "esqueci minha senha")
          }
        }
      }
    }
  }

  if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, paymentId)
  return json({ ok: true })
}
