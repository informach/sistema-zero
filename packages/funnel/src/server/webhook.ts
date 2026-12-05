import {
  type BillingPeriod,
  readSubscriptionCycleAccess,
  type SubscriptionCycleAccess,
} from '@sistemazero/core/billing'
import {
  FINANCIAL_SOURCE_CHANGED_EVENT,
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  FinancialSourceReferenceSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { RequestBodyTooLargeError, readTextBodyWithLimit } from '@sistemazero/core/http'
import type { FunnelRepo, Lead } from '../db/repo'
import type { GatewayClient } from '../lib/gateway-client'
import { json, jsonError } from '../lib/http'
import { safeEqual } from '../lib/safe-equal'
import type {
  AcceptedPaymentNotice,
  AcceptedPurchaseDeliveryAuthority,
} from './accepted-purchase-delivery'
import type { FamilyOrderService } from './checkout-components'
import { FulfillmentRetryError } from './fulfillment'
import { GrantRetryError } from './members-grant'
import { paymentApprovedAt } from './payment-approved-at'
import { applyPaymentContextToLead } from './payment-context'
import { PurchasePaymentRecoveryError, recoverAcceptedPayment } from './purchase-payment-recovery'
import { InvalidPurchasedOfferSnapshotError } from './purchased-offer-snapshot'

export interface WebhookDeps {
  repo: FunnelRepo
  internalToken: string
  /** Financial owner attested by the authenticated Gateway, not the Funnel edge consumer. */
  expectedConsumerId?: string
  readCurrentFinancialSource?: GatewayClient['readCurrentFinancialSource']
  recordFinancialSource?: GatewayClient['recordFinancialSource']
  clock?: () => Date
  deliverAcceptedPurchase?: (
    notice: AcceptedPaymentNotice,
    authority: AcceptedPurchaseDeliveryAuthority,
  ) => Promise<void>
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
  familyOrders?: Pick<FamilyOrderService, 'handlePayment' | 'handleClosed' | 'adoptPayment'>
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

/** Production ingress: the verified Gateway attests its Payments-side identity. */
export function handleGatewayPaymentWebhook(
  request: Request,
  deps: Omit<WebhookDeps, 'expectedConsumerId'>,
) {
  return handlePaymentWebhook(request, {
    ...deps,
    expectedConsumerId: request.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER) ?? undefined,
  })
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

  let raw: string
  try {
    raw = await readTextBodyWithLimit(request, 128 * 1024, request.signal)
  } catch (error) {
    return jsonError(
      'Corpo da notificação inválido.',
      error instanceof RequestBodyTooLargeError ? 413 : 400,
      'BAD_REQUEST',
    )
  }
  let payload: {
    id?: unknown
    event?: string
    data?: {
      paymentId?: string
      subscriptionId?: string | null
      paidAt?: string
      cycleAccess?: unknown
      consumerId?: unknown
      purchaseContract?: unknown
      cancellationOrigin?: unknown
    }
  }
  try {
    payload = JSON.parse(raw) as typeof payload
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    return jsonError('Notificação inválida.', 400, 'BAD_REQUEST')

  const deliveryId = request.headers.get('x-delivery-id')
  const eventName = payload.event ?? request.headers.get('x-event-type') ?? ''
  if (eventName === FINANCIAL_SOURCE_CHANGED_EVENT) {
    if (new TextEncoder().encode(raw).byteLength > FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES)
      return jsonError('Notificação financeira excede o limite.', 413, 'PAYLOAD_TOO_LARGE')
    const reference = FinancialSourceReferenceSchema.safeParse(payload.data)
    if (!reference.success || !deliveryId || deliveryId.length > 200 || payload.id !== deliveryId)
      return jsonError('Referência financeira inválida.', 400, 'BAD_REQUEST')
    if (!deps.expectedConsumerId || reference.data.consumerId !== deps.expectedConsumerId)
      return jsonError('Origem financeira não autorizada.', 403, 'FORBIDDEN')
    if (!deps.recordFinancialSource)
      return jsonError(
        'Conferência financeira indisponível; reentregar.',
        503,
        'FINANCIAL_SOURCE_RETRY',
      )
    try {
      const result = await deps.recordFinancialSource(reference.data)
      if (
        result.status !== 202 ||
        !result.body ||
        typeof result.body !== 'object' ||
        !('ok' in result.body) ||
        result.body.ok !== true ||
        !('eventId' in result.body) ||
        result.body.eventId !== reference.data.eventId ||
        !('duplicate' in result.body) ||
        typeof result.body.duplicate !== 'boolean'
      )
        return jsonError(
          'Notificação financeira não persistida; reentregar.',
          503,
          'FINANCIAL_SOURCE_RETRY',
        )
      // The queue is the ONLY delivery ledger. Generic legacy dedupe must not hide financial work.
      return json({ ok: true }, 202)
    } catch {
      return jsonError(
        'Notificação financeira não persistida; reentregar.',
        503,
        'FINANCIAL_SOURCE_RETRY',
      )
    }
  }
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
    try {
      const recovered = await recoverAcceptedPayment({
        repo: deps.repo,
        expectedConsumerId: deps.expectedConsumerId,
        readCurrentFinancialSource: deps.readCurrentFinancialSource,
        clock: deps.clock,
        consumerId: payload.data?.consumerId,
        reference: payload.data?.purchaseContract,
        paymentId,
        subscriptionId: payload.data?.subscriptionId,
        paidAt: payload.data?.paidAt,
      })
      if (recovered) {
        if (!deps.deliverAcceptedPurchase) throw new PurchasePaymentRecoveryError(503)
        if (access?.kind === 'REVIEW_REQUIRED') {
          if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, recovered.paymentId)
          return json({ ok: true, accessReviewRequired: true })
        }
        await deps.deliverAcceptedPurchase(
          {
            ...recovered,
            ...(access?.kind === 'VERIFIED_PERIOD' ? { billingPeriod: access.period } : {}),
          },
          { expectedConsumerId: deps.expectedConsumerId },
        )
        if (recovered.isInitialPayment && deps.redeemCoupon)
          await deps.redeemCoupon(
            await deps.repo.couponForPayment(recovered.paymentId),
            recovered.paymentId,
          )
        if (deliveryId) await deps.repo.markWebhookProcessed(deliveryId, recovered.paymentId)
        return json({ ok: true })
      }
    } catch (error) {
      if (error instanceof PurchasePaymentRecoveryError)
        return jsonError(error.message, error.status, 'PURCHASE_CONTRACT_RETRY')
      throw error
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
      if (deps.grantMembers && !registered?.buyerUserId)
        return jsonError('Registro do comprador pendente; reentregar.', 502, 'FULFILL_RETRY')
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
