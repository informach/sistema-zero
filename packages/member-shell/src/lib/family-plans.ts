import {
  type FamilyPlanCheckoutChange,
  type FamilyPlanOptionsView,
  PLAN_CHANGE_STATUSES,
  PLAN_TARGET_MODES,
  type PlanChangeView,
} from '@sistemazero/core/family-plan'

/**
 * A leitura da tela Planos e da Conta no Kids (29/11/2026, Famílias e Escolas, lote 15; contrato em
 * `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 8.9 e 11.3). Puro e sem `zod` (o
 * Kids usa no navegador): o BFF, a leitura do servidor e as telas só confiam no que passa por aqui.
 * A forma é a do `@sistemazero/core/family-plan`; quem decide cada número é o funil.
 */

/** A frase de quando a leitura dos planos falha (9.3: `PAYMENTS_UNAVAILABLE` e vizinhos). */
export const FAMILY_PLAN_READ_FAILED =
  'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.'

/** A sessão de suporte olha a tela Planos, mas não muda nada (9.3, `SUPPORT_SESSION`). */
export const SUPPORT_SESSION_MESSAGE =
  'A sessão de suporte só olha. Peça à família para fazer a mudança.'

/** O que o "Cancelar o plano" fez com cada assinatura (`POST /api/parents/planos/cancelar`). */
export type FamilyPlanCancelOutcome = 'canceled' | 'pending' | 'failed'
export interface FamilyPlanCancelResult {
  /** O plano: cancelado, pedido recebido, nada a cancelar (sem assinatura renovando) ou falhou. */
  plan: FamilyPlanCancelOutcome | 'none'
  /** Os perfis extras, só os que a família marcou. */
  extras: { subscriptionId: string; result: FamilyPlanCancelOutcome }[]
  /** O pedido guardado desfeito antes (ou nenhum). */
  change: 'canceled' | null
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}
const text = (value: unknown): value is string => typeof value === 'string'
const textOrNull = (value: unknown): value is string | null => value === null || text(value)
const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const countOrNull = (value: unknown): value is number | null => value === null || count(value)

const CURRENT_STATES: readonly unknown[] = ['none', 'unknown', 'manual', 'active']
const ELIGIBILITY: readonly unknown[] = ['yes', 'no', 'unknown']
const EXTRA_REASONS: readonly unknown[] = [null, 'no-plan', 'limit', 'unknown', 'no-offer']
const OFFER_KEYS = [
  'codeMonthly',
  'codeSixMonths',
  'communityMonthly',
  'communityAnnual',
  'extraProfile',
] as const

function isOfferSummary(value: unknown): boolean {
  const v = record(value)
  return (
    v !== null &&
    text(v.id) &&
    text(v.slug) &&
    text(v.name) &&
    text(v.productSku) &&
    count(v.priceCents) &&
    (v.pricingMode === 'one_time' || v.pricingMode === 'subscription') &&
    countOrNull(v.billingIntervalMonths)
  )
}

/**
 * A forma do plano atual: o estado e, no `active`, a cobrança que a tela desenha. Lote 16: o
 * `manual` traz o `sku` (a tela marca o cartão do plano) e, na cortesia da instituição,
 * `courtesy.accessUntil` (o fim do acesso, com a folga).
 */
function isCurrent(value: unknown): boolean {
  const v = record(value)
  if (!v || !CURRENT_STATES.includes(v.state)) return false
  if (v.state === 'manual') {
    const courtesy = v.courtesy === undefined ? null : record(v.courtesy)
    return (
      text(v.sku) &&
      (v.courtesy === undefined ||
        (courtesy !== null &&
          text(courtesy.accessUntil) &&
          Number.isFinite(Date.parse(courtesy.accessUntil))))
    )
  }
  if (v.state !== 'active') return true
  const billing = record(v.billing)
  if (!text(v.sku) || !text(v.offerId) || !text(v.offerSlug) || !text(v.paidUntil) || !billing)
    return false
  if (billing.kind === 'one-time') return textOrNull(billing.purchasedAt)
  const card = record(billing.card)
  return (
    billing.kind === 'subscription' &&
    text(billing.subscriptionId) &&
    typeof billing.renewing === 'boolean' &&
    count(billing.amountCents) &&
    card !== null &&
    text(card.brand) &&
    text(card.last4) &&
    textOrNull(billing.nextChargeOn) &&
    typeof billing.overdue === 'boolean' &&
    typeof billing.busy === 'boolean'
  )
}

function isTarget(value: unknown): boolean {
  const v = record(value)
  return (
    v !== null &&
    text(v.offerSlug) &&
    (PLAN_TARGET_MODES as readonly unknown[]).includes(v.mode) &&
    textOrNull(v.reason) &&
    count(v.priceCents) &&
    count(v.creditCents) &&
    countOrNull(v.firstChargeCents) &&
    textOrNull(v.recurringFrom) &&
    textOrNull(v.availableOn) &&
    textOrNull(v.startsOn)
  )
}

/** O pedido de troca como o funil devolve (`openChange` e a resposta do `plan-change`). */
export function isPlanChangeView(value: unknown): value is PlanChangeView {
  const v = record(value)
  return (
    v !== null &&
    text(v.id) &&
    (PLAN_CHANGE_STATUSES as readonly unknown[]).includes(v.status) &&
    (v.mode === 'now' || v.mode === 'scheduled') &&
    text(v.reason) &&
    text(v.fromSku) &&
    text(v.fromOfferSlug) &&
    text(v.toSku) &&
    text(v.toOfferSlug) &&
    count(v.creditCents) &&
    countOrNull(v.firstChargeCents) &&
    textOrNull(v.availableOn) &&
    text(v.oldCancel) &&
    text(v.createdAt)
  )
}

/** A resposta do `plan-options` do funil tem a forma que a tela desenha? */
export function isFamilyPlanOptionsView(value: unknown): value is FamilyPlanOptionsView {
  const v = record(value)
  if (!v) return false
  const eligibility = record(v.eligibility)
  const offers = record(v.offers)
  const extras = record(v.extraProfiles)
  return (
    isCurrent(v.current) &&
    eligibility !== null &&
    ELIGIBILITY.includes(eligibility.codePlan) &&
    Array.isArray(eligibility.institutions) &&
    eligibility.institutions.every((item) => {
      const i = record(item)
      return i !== null && text(i.id) && text(i.name) && text(i.kind)
    }) &&
    offers !== null &&
    OFFER_KEYS.every((key) => offers[key] === null || isOfferSummary(offers[key])) &&
    Array.isArray(v.targets) &&
    v.targets.every(isTarget) &&
    (v.openChange === null || isPlanChangeView(v.openChange)) &&
    extras !== null &&
    count(extras.active) &&
    count(extras.max) &&
    countOrNull(extras.nextSlot) &&
    typeof extras.canBuy === 'boolean' &&
    EXTRA_REASONS.includes(extras.reason) &&
    Array.isArray(extras.subscriptions) &&
    extras.subscriptions.every((item) => {
      const s = record(item)
      return (
        s !== null &&
        text(s.subscriptionId) &&
        typeof s.renewing === 'boolean' &&
        textOrNull(s.paidUntil)
      )
    }) &&
    text(v.checkedAt)
  )
}

/** O valor da troca na hora no estado do checkout (`planChange`); fora da forma, nada. */
export function readPlanChange(value: unknown): FamilyPlanCheckoutChange | null {
  const v = record(value)
  if (
    !v ||
    !textOrNull(v.changeId) ||
    !count(v.creditCents) ||
    !count(v.firstChargeCents) ||
    !count(v.listPriceCents) ||
    !text(v.recurringFrom) ||
    !text(v.fromOfferSlug)
  )
    return null
  return {
    changeId: v.changeId,
    creditCents: v.creditCents,
    firstChargeCents: v.firstChargeCents,
    listPriceCents: v.listPriceCents,
    recurringFrom: v.recurringFrom,
    fromOfferSlug: v.fromOfferSlug,
  }
}

/** O código e a frase de um envelope `{error: {code, message}}` (o que não for texto fica de fora). */
export function upstreamError(body: unknown): { code?: string; message?: string } {
  const error = record(record(body)?.error)
  const code = error?.code
  const message = error?.message
  return { code: text(code) ? code : undefined, message: text(message) ? message : undefined }
}
