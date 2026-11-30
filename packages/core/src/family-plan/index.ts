/**
 * Conta e Planos (29/11/2026, Famílias e Escolas, lote 15): o estado do plano da família de uma
 * conta, o crédito da troca e a régua que diz, para cada oferta do grupo, se a família compra,
 * troca na hora, guarda o pedido para o fim do período pago, renova antes ou não pode.
 *
 * Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 3 e 11.3. O funil decide
 * com estas funções antes de cobrar; o member-shell e o Kids desenham a tela Planos com elas.
 *
 * ⚠️ SEM zod e sem importar `../commerce`: o navegador importa VALORES daqui (a tela Planos do
 * Kids). Só `../family-tier` e `../time` (o teste confere). Por isso o
 * `MAX_EXTRA_PROFILES_PER_ACCOUNT` nasce AQUI, e o `@sistemazero/core/commerce` o reexporta (a
 * origem `extra-profile` usa o mesmo número).
 *
 * Datas de negócio em dia civil de São Paulo (`AAAA-MM-DD`, `saoPauloDayKey`). Funções puras: quem
 * chama lê o members, o catálogo, o payments e o `institutions`, e decide aqui.
 */

import {
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
  COURTESY_GRACE_DAYS,
  EXTRA_PROFILE_PRODUCT_SKU,
  type FamilyPlanProductSku,
  type InstitutionEntitlementOrigin,
  isFamilyPlanProductSku,
} from '../family-tier'
import { addUtcCalendarMonths, saoPauloDayKey } from '../time'

/**
 * Perfis extras por conta pela tela Planos (regra adotada 32): mais que isso, pelo Atendimento. O
 * limite evita assinaturas por engano. É também o teto da vaga (`slot`) da origem `extra-profile`.
 */
export const MAX_EXTRA_PROFILES_PER_ACCOUNT = 3

/**
 * A menor primeira cobrança que vai à Efí numa troca com crédito (o payments exige no mínimo R$ 3
 * no `firstChargeAmountInCents`). Abaixo disso, a troca vira pedido guardado (`credit-exceeds`).
 */
export const PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS = 300

/**
 * Dias até a próxima cobrança da assinatura atual (renovando) abaixo dos quais a troca na hora vira
 * pedido guardado (`renewal-close`): a nova sairia correndo contra a renovação automática da antiga.
 */
export const PLAN_CHANGE_RENEWAL_MARGIN_DAYS = 2

/** A renovação antecipada dos 6 meses abre nos últimos 30 dias do período pago (regra adotada 28). */
export const CODE_PLAN_EARLY_RENEWAL_DAYS = 30

/** O lembrete da troca pronta sai de novo 2 dias depois do primeiro e-mail (regra adotada 25). */
export const PLAN_CHANGE_REMINDER_AFTER_DAYS = 2

/** O pedido guardado sem compra vence 30 dias depois do dia em que ficou pronto (regra adotada 25). */
export const PLAN_CHANGE_EXPIRES_AFTER_DAYS = 30

/** A oferta do perfil extra (seed do catálogo do lote 13), a única que a origem `extra-profile` aceita. */
export const EXTRA_PROFILE_OFFER_SLUG = 'perfil-extra-mensal'

/** Crédito legado de troca: a captura e o destino ficam vinculados pelo Payments antes do efeito. */
export interface PlanChangeCreditInput {
  sourcePaymentId: string
  changeId: string
  accountId: string
  targetLeadId: string
  /** E-mail da conta autenticada, nunca do contato editável de cobrança. */
  accountEmail: string
  creditCents: number
}

/** A oferta é do perfil extra? Pelo SKU do produto da oferta (`perfil-extra`). */
export function isExtraProfileOffer(offer: { product: { sku: string } }): boolean {
  return offer.product.sku === EXTRA_PROFILE_PRODUCT_SKU
}

/** plano pelo código 1, Comunidade 2. */
export function familyPlanRank(sku: FamilyPlanProductSku): 1 | 2 {
  return sku === CODE_PLAN_PRODUCT_SKU ? 1 : 2
}

/**
 * Os estados do pedido de troca (`funil.plan_changes.status`, CHECK no banco do funil):
 * - `scheduling`: gravado na trava, cancelando a assinatura antiga;
 * - `scheduled`: guardado, esperando o dia (`available_on`) e a compra;
 * - `paying`: a compra do plano novo em andamento;
 * - `completed`, `canceled` (desistiu ou o cartão foi recusado na troca na hora) e `expired`
 *   (30 dias sem compra depois do dia): finais.
 * Valor novo exige migration no funil.
 */
export const PLAN_CHANGE_STATUSES = [
  'scheduling',
  'scheduled',
  'paying',
  'completed',
  'canceled',
  'expired',
] as const
export type PlanChangeStatus = (typeof PLAN_CHANGE_STATUSES)[number]

/** Os abertos: no máximo um por conta (o índice único parcial do funil). */
export const PLAN_CHANGE_OPEN_STATUSES = ['scheduling', 'scheduled', 'paying'] as const

/** O cancelamento da assinatura antiga (`old_cancel`, CHECK no banco do funil). */
export const OLD_PLAN_CANCEL_STATES = [
  'not-needed',
  'pending',
  'requested',
  'confirmed',
  'failed',
] as const
export type OldPlanCancelState = (typeof OLD_PLAN_CANCEL_STATES)[number]

/**
 * O que a família pode fazer com uma oferta do grupo:
 * - `purchase`: compra comum (sem plano);
 * - `now`: troca na hora, com o crédito do período pago (só para subir, no cartão);
 * - `scheduled`: pedido guardado para `availableOn`;
 * - `renew-early`: renovar os 6 meses antes de vencer, com o período novo em `startsOn`;
 * - `not-allowed`: nada, pelo `reason`.
 */
export const PLAN_TARGET_MODES = [
  'purchase',
  'now',
  'scheduled',
  'renew-early',
  'not-allowed',
] as const
export type PlanTargetMode = (typeof PLAN_TARGET_MODES)[number]

/** Os motivos da régua (seção 3.4 do contrato). Também viram CHECK no funil (`reason`). */
export const PLAN_TARGET_REASONS = [
  'upgrade',
  'reactivate',
  'downgrade',
  'prepaid',
  'pix-target',
  'overdue',
  'renewal-close',
  'credit-exceeds',
  'same-plan',
  'not-eligible',
  'eligibility-unknown',
  'manual-plan',
  'busy',
  'period-unknown',
  'not-yet',
  'renew-elsewhere',
  'unknown',
] as const
export type PlanTargetReason = (typeof PLAN_TARGET_REASONS)[number]

/** A oferta do grupo como a régua e a tela a leem (do catálogo; nenhum preço escrito à mão). */
export interface FamilyPlanOfferSummary {
  id: string
  slug: string
  name: string
  productSku: string
  priceCents: number
  pricingMode: 'one_time' | 'subscription'
  billingIntervalMonths: number | null
  accessDurationValue: number | null
  accessDurationUnit: string | null
  paymentMethods: ('pix' | 'card' | 'boleto')[] | null
  guaranteeDays: number | null
}

/**
 * O plano da família da conta agora (seção 3.2), lido pelo funil antes de qualquer trava.
 *
 * `manual` = plano que ninguém pagou: a Comunidade concedida à mão pela equipe ou, desde o lote 16,
 * a cortesia da instituição (`sku` `plano-familia-codigo` com `courtesy.accessUntil`, a maior
 * validade das matrículas da cortesia, ISO). Nos dois, a troca de plano é pelo Atendimento.
 */
export type FamilyPlanCurrent =
  | { state: 'none' }
  | { state: 'unknown' }
  | { state: 'manual'; sku: FamilyPlanProductSku; courtesy?: { accessUntil: string } }
  | {
      state: 'active'
      sku: FamilyPlanProductSku
      offerId: string
      offerSlug: string
      paidUntil: string // ISO, fim do período pago (sem a carência)
      billing:
        | {
            kind: 'subscription'
            subscriptionId: string
            renewing: boolean
            amountCents: number
            intervalMonths: number
            card: { brand: string; last4: string }
            paidPeriod: { startsAt: string; endsAt: string } | null
            paidCycle: { paymentId: string; amountCents: number } | null
            nextChargeOn: string | null // AAAA-MM-DD
            overdue: boolean
            busy: boolean
          }
        | { kind: 'one-time'; purchasedAt: string | null }
    }

/** A cotação de uma oferta do grupo (`planTargetQuote`). */
export interface PlanTargetQuote {
  offerSlug: string
  mode: PlanTargetMode
  reason: PlanTargetReason | null
  priceCents: number
  creditCents: number
  firstChargeCents: number | null // só em 'now'
  recurringFrom: string | null // 'now'
  /** 'scheduled' (o dia da troca); em `not-allowed`/`not-yet`, o dia em que a renovação abre. */
  availableOn: string | null
  startsOn: string | null // 'renew-early'
}

/** O pedido de troca como a tela o lê (uma linha de `funil.plan_changes`). */
export interface PlanChangeView {
  id: string
  status: PlanChangeStatus
  mode: 'now' | 'scheduled'
  reason: PlanTargetReason
  fromSku: FamilyPlanProductSku
  fromOfferSlug: string
  toSku: FamilyPlanProductSku
  toOfferSlug: string
  creditCents: number
  firstChargeCents: number | null
  availableOn: string | null
  oldCancel: OldPlanCancelState
  createdAt: string
}

/** A resposta da ação `plan-options` do funil (a tela Planos e a Conta). */
export interface FamilyPlanOptionsView {
  current: FamilyPlanCurrent
  eligibility: {
    codePlan: 'yes' | 'no' | 'unknown'
    institutions: { id: string; name: string; kind: 'escola' | 'clinica' | 'parceira' }[]
  }
  offers: {
    codeMonthly: FamilyPlanOfferSummary | null
    codeSixMonths: FamilyPlanOfferSummary | null
    communityMonthly: FamilyPlanOfferSummary | null
    communityAnnual: FamilyPlanOfferSummary | null
    extraProfile: FamilyPlanOfferSummary | null
  }
  targets: PlanTargetQuote[] // uma por oferta do grupo existente
  openChange: PlanChangeView | null
  extraProfiles: {
    active: number
    max: number
    nextSlot: number | null
    canBuy: boolean
    reason: null | 'no-plan' | 'limit' | 'unknown' | 'no-offer'
    subscriptions: { subscriptionId: string; renewing: boolean; paidUntil: string | null }[]
  }
  checkedAt: string
}

/** No estado do checkout (inspect/pay/status) da troca na hora. */
export interface FamilyPlanCheckoutChange {
  changeId: string | null
  creditCents: number
  firstChargeCents: number
  listPriceCents: number
  recurringFrom: string
  fromOfferSlug: string
}

/** Um item do `GET /members/internal/commerce/access` (matrícula ATIVA), como a régua o lê. */
export interface FamilyPlanAccessItem {
  productId: string
  offerId?: string | null
  subscriptionId?: string | null
  expiresAt: string | null
  grantedAt?: string | null
  kind: string
  accessType?: string | null
  /**
   * Lote 16 (só acréscimo): a origem de instituição da matrícula (`institutionEntitlementOrigin`
   * do `sourceId`): `institution-courtesy` (a cortesia), `institution` (as vagas do lote 29) ou
   * `null`. Ausente = resposta antiga do members, igual a `null`.
   */
  origin?: string | null
}

/** O que a régua lê de uma assinatura (`GET /subscriptions/:id` do payments, com `billing`). */
export interface FamilyPlanSubscriptionFacts {
  status: string
  cancelRequestedAt: string | null
  amountCents: number
  intervalMonths: number
  card: { brand: string; last4: string }
  paidPeriod: { startsAt: string; endsAt: string } | null
  paidCycle: { paymentId: string; amountCents: number } | null
  nextExecution: string | null
  pendingOperation: boolean
}

// ── Dias civis de São Paulo ─────────────────────────────────────────────────────────────────

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000

/** `AAAA-MM-DD` de verdade (sem 31/02). */
function isDayKey(value: string): boolean {
  if (!DAY_KEY.test(value)) return false
  const date = new Date(`${value}T12:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/**
 * O dia civil de São Paulo de um instante ISO. Um `AAAA-MM-DD` já é o dia (não passa pela meia-noite
 * UTC, que em São Paulo ainda é o dia anterior). `null` quando não é data.
 */
function dayOf(value: string): string | null {
  if (DAY_KEY.test(value)) return isDayKey(value) ? value : null
  const at = Date.parse(value)
  return Number.isFinite(at) ? saoPauloDayKey(new Date(at)) : null
}

/** Meio-dia UTC do dia: somar dias ou meses inteiros nunca cruza a borda do dia. */
function noonOf(day: string): Date {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d, 12))
}

/** Dias entre dois dias civis (`b − a`). */
function daysBetween(a: string, b: string): number {
  return Math.round((noonOf(b).getTime() - noonOf(a).getTime()) / DAY_MS)
}

function addDays(day: string, days: number): string {
  return new Date(noonOf(day).getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

/** A régua do calendário do members (`addUtcCalendarMonths`): 31/1 + 1 mês = 28 ou 29/2. */
function addMonths(day: string, months: number): string {
  return addUtcCalendarMonths(noonOf(day), months).toISOString().slice(0, 10)
}

// ── O crédito (seção 3.3) ───────────────────────────────────────────────────────────────────

/**
 * O crédito da troca na hora: proporcional aos dias que faltam do período pago, sobre o valor que a
 * família PAGOU no ciclo em curso (`billing.paidCycle.amountInCents`, nunca o preço de tabela),
 * arredondado para CIMA (a favor da família) e nunca maior que o valor pago (regra adotada 23).
 *
 * ```
 * diasDoPeríodo = diaDoFim − diaDoInício (≥ 1)
 * diasQueFaltam = max(0, diaDoFim − hoje)
 * crédito = min(valorPago, ⌈valorPago × diasQueFaltam ÷ diasDoPeríodo⌉)
 * ```
 *
 * Os dias são de São Paulo. Lança `RangeError` com período inválido (data que não é data, fim antes
 * do início) ou valor que não é centavo inteiro não negativo: não se inventa crédito (a régua trata
 * como `period-unknown`).
 */
export function planChangeCredit(input: {
  paidCents: number
  periodStartsAt: string
  periodEndsAt: string
  now: Date
}): { totalDays: number; remainingDays: number; creditCents: number } {
  const startDay = dayOf(input.periodStartsAt)
  const endDay = dayOf(input.periodEndsAt)
  if (
    startDay === null ||
    endDay === null ||
    endDay < startDay ||
    !Number.isSafeInteger(input.paidCents) ||
    input.paidCents < 0 ||
    !Number.isFinite(input.now.getTime())
  )
    throw new RangeError('Período pago ou valor pago inválido para o crédito da troca.')
  const today = saoPauloDayKey(input.now)
  const totalDays = Math.max(1, daysBetween(startDay, endDay))
  const remainingDays = Math.max(0, daysBetween(today, endDay))
  // Divisão inteira arredondada para cima, sem ponto flutuante no resto.
  const numerator = input.paidCents * remainingDays
  const rounded = Math.trunc(numerator / totalDays) + (numerator % totalDays === 0 ? 0 : 1)
  return { totalDays, remainingDays, creditCents: Math.min(input.paidCents, rounded) }
}

// ── A régua (seção 3.4) ─────────────────────────────────────────────────────────────────────

/**
 * O alvo é pago adiantado (avulso no Pix)? A oferta avulsa (C-6) ou a assinatura que não aceita o
 * cartão. A anual da Comunidade aceita os dois meios: a cotação dela é a do CARTÃO; a do Pix sai da
 * mesma oferta com `paymentMethods: ['pix']`.
 */
function isPaidUpfrontTarget(target: FamilyPlanOfferSummary): boolean {
  return (
    target.pricingMode === 'one_time' ||
    (target.paymentMethods !== null && !target.paymentMethods.includes('card'))
  )
}

/** O intervalo da oferta em meses, para comparar (assinatura: o ciclo; avulsa: a validade). */
function targetIntervalMonths(target: FamilyPlanOfferSummary): number | null {
  if (target.pricingMode === 'subscription')
    return target.billingIntervalMonths !== null && target.billingIntervalMonths > 0
      ? target.billingIntervalMonths
      : null
  const value = target.accessDurationValue
  if (value === null || value <= 0) return null
  if (target.accessDurationUnit === 'months') return value
  if (target.accessDurationUnit === 'days') return value / 30
  return null
}

/**
 * O último dia do mês liberado da cortesia, tirado da validade (`courtesy.accessUntil` = 00:00 de
 * São Paulo do dia 1º do mês seguinte mais `COURTESY_GRACE_DAYS`, a `courtesyAccessUntil` do
 * `institutions`). O caminho é robusto a um desvio pequeno da validade: o último dia com acesso
 * (validade − 1 ms) menos a folga e mais um dia de margem cai DENTRO do mês liberado, e o fim desse
 * mês é a resposta (validade 3/12 00:00 → 2/12 → 29/11 → 30/11). `null` quando não é data.
 */
function courtesyGrantedLastDay(accessUntil: string): string | null {
  const until = Date.parse(accessUntil)
  if (!Number.isFinite(until)) return null
  const lastDayWithAccess = saoPauloDayKey(new Date(until - 1))
  const insideGrantedMonth = addDays(lastDayWithAccess, -(COURTESY_GRACE_DAYS + 1))
  const [year, month] = insideGrantedMonth.split('-').map(Number) as [number, number]
  // Dia 0 do mês seguinte = o último dia do mês liberado.
  return new Date(Date.UTC(year, month, 0, 12)).toISOString().slice(0, 10)
}

/**
 * A cortesia está terminando sem renovar? (revisão do lote 16) `true` com o estado `manual` da
 * cortesia quando o dia de São Paulo de hoje é o último dia do mês liberado ou depois (a folga).
 *
 * Por que isso basta: a renovação acontece nos últimos 5 dias do mês liberado e estende a validade
 * para o mês SEGUINTE (`courtesyRenewalDecision`). Se no último dia a validade ainda é a deste mês,
 * a cortesia não renovou e não vai renovar (é o dia do e-mail de fim, que manda a família à tela
 * Planos). Daí até a matrícula vencer (00:00 do dia 3), a régua cota como se a conta não tivesse
 * plano: sem isso a família ficava sem acesso antes de conseguir comprar. Se a contagem voltar nos
 * dias de folga e a cortesia renovar, a validade passa para o mês seguinte e volta o `manual-plan`.
 */
export function courtesyPlanEnding(current: FamilyPlanCurrent, now: Date): boolean {
  if (current.state !== 'manual' || current.courtesy === undefined) return false
  const lastDay = courtesyGrantedLastDay(current.courtesy.accessUntil)
  return lastDay !== null && saoPauloDayKey(now) >= lastDay
}

/**
 * A cotação de UMA oferta do grupo para a conta (seção 3.4). A primeira linha que casa decide:
 *
 * 1. estado `unknown` → `not-allowed` (`unknown`);
 * 2. alvo é o plano pelo código e a elegibilidade não é `yes` → `not-allowed` (`not-eligible` /
 *    `eligibility-unknown`);
 * 3. sem plano → `purchase`; também a cortesia terminando sem renovar (`courtesyPlanEnding`: do
 *    último dia do mês liberado até vencer), a mesma resposta;
 * 4. plano `manual` → `not-allowed` (`manual-plan`);
 * 5. assinatura `busy` → `not-allowed` (`busy`);
 * 6. mesma oferta: (a) assinatura renovando → `same-plan`; (b) assinatura que não renova e ainda vale
 *    → `now` com crédito (`reactivate`) ou `scheduled` (`credit-exceeds`); (c) os 6 meses valendo →
 *    `renew-early` nos últimos 30 dias, senão `not-yet`; (d) a anual paga no Pix → `renew-elsewhere`;
 * 7. plano atual pago adiantado → `scheduled` (`prepaid`) no dia do fim;
 * 8. assinatura `overdue` → `scheduled` (`overdue`) hoje;
 * 9. alvo desce (ordem menor, ou mesma ordem com intervalo menor) → `scheduled` (`downgrade`);
 * 10. alvo pago adiantado (Pix) → `scheduled` (`pix-target`);
 * 11. alvo sobe no cartão → `now` com crédito (`upgrade`), ou `period-unknown`, `renewal-close`
 *     (renovando com menos de 2 dias) e `credit-exceeds` (1ª cobrança abaixo de R$ 3).
 *
 * O "dia do fim" é o dia de São Paulo do `paidUntil`; se ele já passou (a carência), a troca fica
 * para HOJE (`availableOn` nunca fica no passado). Na mesma ordem e no mesmo intervalo (troca de
 * lado, que o catálogo de hoje não tem) ou com o intervalo do alvo desconhecido, fica o lado seguro:
 * `scheduled` (`downgrade`), sem crédito.
 *
 * A anual da Comunidade aceita cartão e Pix: a cotação com a oferta como vem do catálogo é a do
 * cartão; a do Pix é a mesma oferta com `paymentMethods: ['pix']`.
 */
export function planTargetQuote(input: {
  now: Date
  current: FamilyPlanCurrent
  target: FamilyPlanOfferSummary
  codeEligibility: 'yes' | 'no' | 'unknown'
}): PlanTargetQuote {
  const { now, current, target, codeEligibility } = input
  const today = saoPauloDayKey(now)
  const quote = (
    mode: PlanTargetMode,
    reason: PlanTargetReason | null,
    extra: Partial<
      Pick<
        PlanTargetQuote,
        'creditCents' | 'firstChargeCents' | 'recurringFrom' | 'availableOn' | 'startsOn'
      >
    > = {},
  ): PlanTargetQuote => ({
    offerSlug: target.slug,
    mode,
    reason,
    priceCents: target.priceCents,
    creditCents: 0,
    firstChargeCents: null,
    recurringFrom: null,
    availableOn: null,
    startsOn: null,
    ...extra,
  })

  // 1. Quem decide nunca libera no escuro.
  if (current.state === 'unknown') return quote('not-allowed', 'unknown')
  const targetSku = target.productSku
  // Oferta fora do grupo não é alvo da régua (erro de quem chama): recusa como desconhecido.
  if (!isFamilyPlanProductSku(targetSku)) return quote('not-allowed', 'unknown')

  // 2. O preço do código pede a elegibilidade (regra adotada 30), inclusive para voltar e renovar.
  if (targetSku === CODE_PLAN_PRODUCT_SKU && codeEligibility !== 'yes')
    return quote('not-allowed', codeEligibility === 'no' ? 'not-eligible' : 'eligibility-unknown')

  // 3 e 4. A cortesia que não renovou (no último dia a validade ainda é a do mês liberado) cota
  // como sem plano até vencer: a família compra antes de perder o acesso. Antes disso, e na
  // Comunidade manual, a troca é pelo Atendimento.
  if (current.state === 'none' || courtesyPlanEnding(current, now)) return quote('purchase', null)
  if (current.state === 'manual') return quote('not-allowed', 'manual-plan')

  const billing = current.billing
  // 5. Troca de cartão, nova tentativa de cobrança ou cancelamento sem confirmar em andamento.
  if (billing.kind === 'subscription' && billing.busy) return quote('not-allowed', 'busy')

  const endDay = dayOf(current.paidUntil)
  if (endDay === null) return quote('not-allowed', 'unknown')
  const onEndDay = endDay < today ? today : endDay

  /** Troca na hora com o crédito do período pago (linhas 6b e 11). */
  const switchNow = (
    reason: 'upgrade' | 'reactivate',
    sub: Extract<typeof billing, { kind: 'subscription' }>,
  ): PlanTargetQuote => {
    if (sub.paidPeriod === null || sub.paidCycle === null)
      return quote('not-allowed', 'period-unknown')
    let credit: ReturnType<typeof planChangeCredit>
    try {
      credit = planChangeCredit({
        paidCents: sub.paidCycle.amountCents,
        periodStartsAt: sub.paidPeriod.startsAt,
        periodEndsAt: sub.paidPeriod.endsAt,
        now,
      })
    } catch {
      return quote('not-allowed', 'period-unknown')
    }
    if (sub.renewing && credit.remainingDays < PLAN_CHANGE_RENEWAL_MARGIN_DAYS)
      return quote('scheduled', 'renewal-close', { availableOn: onEndDay })
    const firstChargeCents = target.priceCents - credit.creditCents
    if (credit.creditCents > 0 && firstChargeCents < PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS)
      return quote('scheduled', 'credit-exceeds', { availableOn: onEndDay })
    const intervalMonths = targetIntervalMonths(target)
    if (target.pricingMode !== 'subscription' || intervalMonths === null)
      return quote('not-allowed', 'unknown')
    return quote('now', reason, {
      creditCents: credit.creditCents,
      firstChargeCents,
      recurringFrom: addMonths(today, intervalMonths),
    })
  }

  // 6. A mesma oferta.
  if (target.id === current.offerId || target.slug === current.offerSlug) {
    if (billing.kind === 'subscription') {
      if (billing.renewing) return quote('not-allowed', 'same-plan')
      // A anual cancelada que a família quer pagar no Pix: no fim do período, pelo link.
      if (isPaidUpfrontTarget(target))
        return quote('scheduled', 'pix-target', { availableOn: onEndDay })
      return switchNow('reactivate', billing)
    }
    if (target.pricingMode === 'one_time') {
      const opensOn = addDays(endDay, -CODE_PLAN_EARLY_RENEWAL_DAYS)
      return today >= opensOn
        ? quote('renew-early', null, { startsOn: endDay })
        : quote('not-allowed', 'not-yet', { availableOn: opensOn })
    }
    // A anual da Comunidade paga no Pix renova pelo lembrete de sempre (regra adotada 40).
    return quote('not-allowed', 'renew-elsewhere')
  }

  // 7. Plano atual pago adiantado (os 6 meses, a anual no Pix): troca no fim, nada a cancelar.
  if (billing.kind === 'one-time') return quote('scheduled', 'prepaid', { availableOn: onEndDay })

  // 8. Cobrança em aberto: a antiga é encerrada primeiro e o link sai hoje (regra adotada 27).
  if (billing.overdue) return quote('scheduled', 'overdue', { availableOn: today })

  // 9 a 11. Para onde vai: pela ordem do plano e, na mesma ordem, pelo intervalo.
  const currentRank = familyPlanRank(current.sku)
  const targetRank = familyPlanRank(targetSku)
  const targetInterval = targetIntervalMonths(target)
  const up =
    targetRank > currentRank ||
    (targetRank === currentRank &&
      targetInterval !== null &&
      targetInterval > billing.intervalMonths)
  const down =
    targetRank < currentRank ||
    (targetRank === currentRank &&
      targetInterval !== null &&
      targetInterval < billing.intervalMonths)
  if (down) return quote('scheduled', 'downgrade', { availableOn: onEndDay })
  if (isPaidUpfrontTarget(target))
    return quote('scheduled', 'pix-target', { availableOn: onEndDay })
  if (!up) return quote('scheduled', 'downgrade', { availableOn: onEndDay })
  return switchNow('upgrade', billing)
}

// ── O estado da conta (seção 3.2) ───────────────────────────────────────────────────────────

/** O `accessType` da chave-mestra da vitrine Kids (a Comunidade concedida à mão vem sem oferta). */
const KIDS_MASTER_ACCESS_TYPE = 'all_kids_courses'

/** As origens de instituição que a régua do estado lê (lote 16). */
const COURTESY_ORIGIN: InstitutionEntitlementOrigin = 'institution-courtesy'
const INSTITUTION_ORIGIN: InstitutionEntitlementOrigin = 'institution'

/** Os estados da assinatura que a régua entende sem desconfiar (`PENDING` e o resto = `busy`). */
const SETTLED_SUBSCRIPTION_STATUSES: readonly string[] = ['ACTIVE', 'CANCELED', 'EXPIRED']

type ActivePlan = Extract<FamilyPlanCurrent, { state: 'active' }>

function nonEmpty(value: string | null | undefined): string | null {
  return typeof value === 'string' && value !== '' ? value : null
}

/** O maior instante ISO da lista; `null` com a lista vazia, um item sem data ou data inválida. */
function latestInstant(values: readonly (string | null)[]): string | null {
  let latest: string | null = null
  for (const value of values) {
    if (value === null || !Number.isFinite(Date.parse(value))) return null
    if (latest === null || Date.parse(value) > Date.parse(latest)) latest = value
  }
  return latest
}

/** Quem vence entre dois planos com acesso ativo: renovando, depois o que termina mais tarde. */
function better(a: ActivePlan, b: ActivePlan): ActivePlan {
  const renewing = (plan: ActivePlan) =>
    plan.billing.kind === 'subscription' && plan.billing.renewing
  if (renewing(a) !== renewing(b)) return renewing(a) ? a : b
  const endA = Date.parse(a.paidUntil)
  const endB = Date.parse(b.paidUntil)
  if (endA !== endB) return endA > endB ? a : b
  return familyPlanRank(b.sku) > familyPlanRank(a.sku) ? b : a
}

/**
 * O plano da família da conta agora (seção 3.2). Função pura: o funil lê o members (os itens
 * ATIVOS do `commerce/access`), o catálogo (o SKU do produto da oferta de cada item e o resumo das
 * ofertas do grupo) e o payments (cada assinatura do grupo) e decide aqui.
 *
 * - Presente (`kind: 'gift'`) não conta.
 * - Matrícula sem oferta com `all_kids_courses` (a equipe concedeu à mão) = `manual` (a Comunidade).
 *   Um plano PAGO ativo vence o manual: a tela mostra e deixa cuidar do que a família paga.
 * - Dos planos com acesso ativo, vence o que tem assinatura RENOVANDO (`ACTIVE` sem pedido de
 *   cancelamento); sem assinatura renovando, o que termina mais tarde (empate: o plano maior).
 * - `paidUntil`: na assinatura, o `paidPeriod.endsAt` (sem a carência); sem o período pago (ciclo
 *   `REVIEW_REQUIRED`), a validade da matrícula, que embute a carência, e a troca na hora fica
 *   recusada (`period-unknown`). Na avulsa, o maior `expiresAt` dos itens daquela oferta.
 * - `overdue`: assinatura `ACTIVE` cujo período pago terminou num dia ANTERIOR ao de hoje em São
 *   Paulo (no próprio dia da renovação a cobrança ainda pode estar a caminho).
 * - `busy`: `pendingOperation`, pedido de cancelamento sem confirmar (`cancelRequestedAt` com
 *   `ACTIVE`) e, do lado seguro, assinatura fora de `ACTIVE`/`CANCELED`/`EXPIRED` (`PENDING`).
 * - Leitura incompleta = `unknown`: `offerSkus` nulo, oferta de item que conta sem SKU lido, oferta
 *   do grupo sem resumo, assinatura do grupo sem resposta do payments (`null` ou ausente) ou plano
 *   sem validade.
 * - Lote 16, pela `origin` do item: a cortesia (`institution-courtesy`) fica FORA dos planos pagos
 *   (a oferta dela é a do plano pelo código, mas ninguém pagou) e não precisa da leitura da oferta.
 *   Sem plano pago e sem a Comunidade manual, o estado é `manual` com o SKU do plano pelo código e
 *   `courtesy.accessUntil` (a maior validade das matrículas da cortesia). Plano pago vence; a
 *   Comunidade manual vence a cortesia. Cortesia sem validade, quando é ela que decide, =
 *   `unknown`. Item `institution` (as vagas do lote 29) é ignorado.
 */
export function resolveFamilyPlanCurrent(input: {
  items: readonly FamilyPlanAccessItem[]
  offerSkus: ReadonlyMap<string, string | null> | null
  offers: ReadonlyMap<string, FamilyPlanOfferSummary> // pelo id da oferta
  subscriptions: ReadonlyMap<string, FamilyPlanSubscriptionFacts | null> // null = o payments não respondeu
  now: Date
}): FamilyPlanCurrent {
  const unknown: FamilyPlanCurrent = { state: 'unknown' }
  const { items, offerSkus, offers, subscriptions, now } = input
  if (offerSkus === null) return unknown
  const today = saoPauloDayKey(now)

  let manual = false
  /** A validade de cada matrícula da cortesia (lote 16). */
  const courtesyExpiresAt: (string | null)[] = []
  const bySubscription = new Map<
    string,
    { offer: FamilyPlanOfferSummary; sku: FamilyPlanProductSku; expiresAt: (string | null)[] }
  >()
  const byOneTimeOffer = new Map<
    string,
    {
      offer: FamilyPlanOfferSummary
      sku: FamilyPlanProductSku
      expiresAt: (string | null)[]
      grantedAt: (string | null)[]
    }
  >()

  for (const item of items) {
    if (item.kind === 'gift') continue
    // A vaga paga pela escola (lote 29) não é plano da família.
    if (item.origin === INSTITUTION_ORIGIN) continue
    // A cortesia: plano liberado, nunca plano pago (o SKU vem do contrato, sem ler a oferta).
    if (item.origin === COURTESY_ORIGIN) {
      courtesyExpiresAt.push(item.expiresAt)
      continue
    }
    const offerId = nonEmpty(item.offerId)
    if (offerId === null) {
      if (item.accessType === KIDS_MASTER_ACCESS_TYPE) manual = true
      continue
    }
    if (!offerSkus.has(offerId)) return unknown
    const sku = offerSkus.get(offerId)
    if (!isFamilyPlanProductSku(sku)) continue
    const offer = offers.get(offerId)
    if (offer === undefined) return unknown
    const subscriptionId = nonEmpty(item.subscriptionId)
    if (subscriptionId !== null) {
      const group = bySubscription.get(subscriptionId) ?? { offer, sku, expiresAt: [] }
      group.expiresAt.push(item.expiresAt)
      bySubscription.set(subscriptionId, group)
    } else {
      const group = byOneTimeOffer.get(offerId) ?? { offer, sku, expiresAt: [], grantedAt: [] }
      group.expiresAt.push(item.expiresAt)
      group.grantedAt.push(nonEmpty(item.grantedAt))
      byOneTimeOffer.set(offerId, group)
    }
  }

  const plans: ActivePlan[] = []
  for (const [subscriptionId, group] of bySubscription) {
    const facts = subscriptions.get(subscriptionId)
    if (facts === undefined || facts === null) return unknown
    const paidUntil = facts.paidPeriod?.endsAt ?? latestInstant(group.expiresAt)
    if (paidUntil === null || !Number.isFinite(Date.parse(paidUntil))) return unknown
    const active = facts.status === 'ACTIVE'
    const periodEndDay = facts.paidPeriod === null ? null : dayOf(facts.paidPeriod.endsAt)
    const renewing = active && facts.cancelRequestedAt === null
    plans.push({
      state: 'active',
      sku: group.sku,
      offerId: group.offer.id,
      offerSlug: group.offer.slug,
      paidUntil,
      billing: {
        kind: 'subscription',
        subscriptionId,
        renewing,
        amountCents: facts.amountCents,
        intervalMonths: facts.intervalMonths,
        card: { brand: facts.card.brand, last4: facts.card.last4 },
        paidPeriod:
          facts.paidPeriod === null
            ? null
            : { startsAt: facts.paidPeriod.startsAt, endsAt: facts.paidPeriod.endsAt },
        paidCycle:
          facts.paidCycle === null
            ? null
            : { paymentId: facts.paidCycle.paymentId, amountCents: facts.paidCycle.amountCents },
        nextChargeOn:
          renewing && facts.nextExecution !== null && isDayKey(facts.nextExecution)
            ? facts.nextExecution
            : null,
        overdue: active && periodEndDay !== null && periodEndDay < today,
        busy:
          facts.pendingOperation ||
          (active && facts.cancelRequestedAt !== null) ||
          !SETTLED_SUBSCRIPTION_STATUSES.includes(facts.status),
      },
    })
  }
  for (const [offerId, group] of byOneTimeOffer) {
    const paidUntil = latestInstant(group.expiresAt)
    if (paidUntil === null) return unknown
    const granted = group.grantedAt.filter(
      (value): value is string => value !== null && Number.isFinite(Date.parse(value)),
    )
    plans.push({
      state: 'active',
      sku: group.sku,
      offerId,
      offerSlug: group.offer.slug,
      paidUntil,
      billing: { kind: 'one-time', purchasedAt: latestInstant(granted) },
    })
  }

  const [first, ...rest] = plans
  if (first !== undefined) return rest.reduce(better, first)
  if (manual) return { state: 'manual', sku: COMMUNITY_KIDS_PRODUCT_SKU }
  if (courtesyExpiresAt.length > 0) {
    const accessUntil = latestInstant(courtesyExpiresAt)
    if (accessUntil === null) return unknown
    return { state: 'manual', sku: CODE_PLAN_PRODUCT_SKU, courtesy: { accessUntil } }
  }
  return { state: 'none' }
}
