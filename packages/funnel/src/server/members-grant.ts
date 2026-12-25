import type { BillingPeriod } from '@sistemazero/core/billing'
import { z } from 'zod'
import type { FunnelRepo, Lead } from '../db/repo'
import type { GatewayClient, GrantMembersInput, RefundMembersInput } from '../lib/gateway-client'
import { parsePurchasedOfferSnapshot } from './purchased-offer-snapshot'

export interface GrantMembersDeps {
  gateway: GatewayClient
  /**
   * Resolve a oferta pelo funil do lead — usado SÓ como fallback quando o lead não
   * tem `offer_ref` gravado (leads antigos). A oferta efetivamente comprada vem do
   * `lead.offerRef` (gravado no checkout). Lead legado sem funil cai no default;
   * chave desconhecida continua lançando (não inventa oferta).
   */
  resolveOffer: (
    funnel: string | null,
  ) => { offerSlug: string } | null | Promise<{ offerSlug: string } | null>
  /** Marca a concessão concluída (one-shot) — poll repetido após pago não re-chama o members. */
  repo: Pick<FunnelRepo, 'setMembersGranted' | 'accessPeriodForPayment' | 'paymentContext'>
  log?: (msg: string, meta?: Record<string, unknown>) => void
  /**
   * O passo depois da concessão (29/11/2026, Famílias e Escolas, lote 14): chamado depois do
   * 200/201 do members e ANTES de `setMembersGranted`. Hoje é a conclusão da troca de plano (lote
   * 15, `makeCompletePlanChanges`), por `composeAfterGrant` (E1: a confirmação das inscrições pelo
   * código de instituição saiu). Erro dentro dele vira `GrantRetryError(502)`: o
   * `membersGrantedAt` não é gravado e o webhook (502 → reentrega) ou a consulta da tela repetem
   * o grant (idempotente no members) e o passo. Só na 1ª concessão, nunca no ciclo de renovação.
   */
  afterGrant?: (lead: Lead) => Promise<void>
}

/**
 * Os passos depois da concessão, em ordem (lote 15: a conclusão da troca de plano; a confirmação
 * das inscrições pelo código saiu no E1). Todos rodam, mesmo que um falhe antes. O primeiro erro é
 * relançado depois (o grant repete; os passos são idempotentes).
 */
export function composeAfterGrant(
  ...steps: ReadonlyArray<((lead: Lead) => Promise<void>) | undefined>
): (lead: Lead) => Promise<void> {
  return async (lead) => {
    let failure: unknown = null
    let failed = false
    for (const step of steps) {
      if (!step) continue
      try {
        await step(lead)
      } catch (error) {
        if (!failed) {
          failure = error
          failed = true
        }
      }
    }
    if (failed) throw failure
  }
}

/** O Members não respondeu ao estorno do fluxo antigo; o gateway reentrega (decisão 5). */
export class RefundRetryError extends Error {
  constructor(readonly httpStatus: number) {
    super(`estorno no Members falhou (status ${httpStatus})`)
    this.name = 'RefundRetryError'
  }
}

const RefundMembersResultSchema = z.object({
  ok: z.literal(true),
  outcome: z.enum(['revoked', 'cut', 'unchanged', 'review', 'not_found']),
  reason: z.string().nullable(),
})

/**
 * Decisão 5: o estorno total de um pagamento do fluxo antigo no Members, que revoga só o que o
 * pagamento concedeu e grava a marca. Qualquer resposta que não seja o desfecho válido → retry.
 */
export function makeRevokeLeadRefund(
  gateway: Pick<GatewayClient, 'refundMembersPayment'>,
  log?: (msg: string, meta?: Record<string, unknown>) => void,
): (input: RefundMembersInput) => Promise<{ outcome: string; reason: string | null }> {
  return async (input) => {
    const { status, body } = await gateway.refundMembersPayment(input)
    const parsed = RefundMembersResultSchema.safeParse(body)
    if (status !== 200 || !parsed.success) {
      log?.('refund.members_failed', { paymentId: input.paymentId, status })
      throw new RefundRetryError(status === 200 ? 502 : status)
    }
    return { outcome: parsed.data.outcome, reason: parsed.data.reason }
  }
}

/** Falha (transitória) na concessão → o chamador (webhook) deve permitir retry. */
export class GrantRetryError extends Error {
  constructor(readonly httpStatus: number) {
    super(`concessão de acesso falhou (status ${httpStatus})`)
    this.name = 'GrantRetryError'
  }
}

/**
 * Monta o corpo do grant RAMIFICADO pelo tipo de compra do lead/cobrança.
 * `paidAtIso`: `undefined` = usa o `paidAt` do lead (compra original); `null` =
 * NÃO envia (o members usa "agora"); string = data explícita (ciclo do webhook).
 */
async function buildGrantInput(
  deps: GrantMembersDeps,
  lead: Lead,
  paymentId: string,
  paidAtIso?: string | null,
): Promise<GrantMembersInput> {
  const leadPaidAt = lead.paidAt ? lead.paidAt.toISOString() : undefined
  // Oferta efetivamente comprada (gravada no checkout); fallback: a principal da página do funil.
  const offerRef = lead.offerRef ?? (await deps.resolveOffer(lead.funnel))?.offerSlug
  // Sem oferta (página sem principal marcada): retry, nunca uma concessão sem oferta.
  if (!offerRef) throw new GrantRetryError(503)
  const input: GrantMembersInput = {
    userId: lead.buyerUserId as string,
    offerRef,
    paymentId,
    paidAt: paidAtIso === null ? undefined : (paidAtIso ?? leadPaidAt),
  }
  const paymentContext = await deps.repo.paymentContext(paymentId)
  const rawSnapshot = paymentContext?.offerSnapshot ?? null
  const purchased = parsePurchasedOfferSnapshot(rawSnapshot)
  if (rawSnapshot !== null && !purchased) throw new GrantRetryError(502)
  if (purchased) {
    input.offerRef = purchased.offerSlug
    input.accessPolicy = {
      mode: purchased.accessMode,
      durationValue: purchased.accessDurationValue,
      durationUnit: purchased.accessDurationUnit,
    }
    // Lote 15: a renovação antecipada dos 6 meses ancora o período novo no fim do atual.
    if (purchased.stackOnActiveSameOffer === true) input.stackOnActiveSameOffer = true
  }
  if (lead.subscriptionId) {
    // ASSINATURA recorrente: o members cria/estende com validade = ciclo + carência.
    input.subscription = {
      subscriptionId: lead.subscriptionId,
      intervalMonths: lead.subscriptionIntervalMonths ?? null,
    }
    return input
  }
  // Compatibilidade para cobranças anteriores ao snapshot comercial versionado.
  if (purchased) return input
  const months = await deps.repo.accessPeriodForPayment(paymentId)
  if (months && months > 0) input.accessPeriodMonths = months
  return input
}

/**
 * Concede o acesso (área de membros) ao comprador JÁ REGISTRADO. Requer
 * `buyerUserId` (comprador novo → 201 do auth) + `paymentId`. Comprador recorrente
 * (409, sem id retornado) é pulado — concessão p/ recorrente é follow-up. A área
 * de membros é idempotente (chave derivada do pagamento), então reentregar é seguro.
 *
 * ONE-SHOT (`membersGrantedAt`, full review 06/2026): concessão concluída não é
 * re-chamada — cada poll pós-pago disparava um S2S real ao members (idempotente
 * lá, mas custo repetido aqui). Corrida webhook × polling pode chamar 2× (ambas
 * antes do marcador — inócuo, o members deduplica); o marcador corta as
 * repetições seguintes. Falha NÃO marca → o retry (reentrega/poll) continua.
 */
export function makeGrantMembers(
  deps: GrantMembersDeps,
): (lead: Lead, billingPeriod?: BillingPeriod) => Promise<void> {
  return async (lead: Lead, billingPeriod) => {
    if (!lead.buyerUserId || !lead.paymentId) return
    if (lead.membersGrantedAt) return
    const input = await buildGrantInput(deps, lead, lead.paymentId)
    if (billingPeriod && input.subscription) input.subscription.billingPeriod = billingPeriod
    const { status } = await deps.gateway.grantMembersAccess(input)
    if (status !== 200 && status !== 201) {
      deps.log?.('grant.failed', { leadId: lead.id, status })
      throw new GrantRetryError(status)
    }
    if (deps.afterGrant) {
      try {
        await deps.afterGrant(lead)
      } catch (error) {
        if (error instanceof GrantRetryError) throw error
        deps.log?.('grant.after_grant_failed', {
          leadId: lead.id,
          error: error instanceof Error ? error.name : 'unknown',
        })
        throw new GrantRetryError(502)
      }
    }
    await deps.repo.setMembersGranted(lead.id, new Date())
    deps.log?.('grant.done', { leadId: lead.id, userId: lead.buyerUserId })
  }
}

/**
 * ESTENDE a matrícula por um CICLO de renovação de assinatura (webhook
 * `payment.paid` com `subscriptionId` de lead já pago). SEM o gate one-shot
 * `membersGrantedAt` — cada renovação PRECISA re-chamar o members (que deduplica
 * pelo ciclo e só move a validade p/ frente). Falha → GrantRetryError (o gateway
 * re-entrega a delivery).
 */
export function makeExtendMembersForCycle(
  deps: GrantMembersDeps,
): (
  lead: Lead,
  cyclePaymentId: string,
  cyclePaidAtIso?: string,
  billingPeriod?: BillingPeriod,
) => Promise<void> {
  return async (lead, cyclePaymentId, cyclePaidAtIso, billingPeriod) => {
    if (!lead.buyerUserId || !lead.subscriptionId) return
    // O `paidAt` é o do CICLO (payload do webhook; ausente → o members usa "agora")
    // — o do lead é a compra ORIGINAL e não moveria a validade da renovação.
    const input = await buildGrantInput(deps, lead, cyclePaymentId, cyclePaidAtIso ?? null)
    if (billingPeriod && input.subscription) input.subscription.billingPeriod = billingPeriod
    const { status } = await deps.gateway.grantMembersAccess(input)
    if (status !== 200 && status !== 201) {
      deps.log?.('grant.cycle_failed', { leadId: lead.id, status, paymentId: cyclePaymentId })
      throw new GrantRetryError(status)
    }
    deps.log?.('grant.cycle_done', { leadId: lead.id, paymentId: cyclePaymentId })
  }
}
