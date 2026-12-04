import {
  type CheckoutTerms,
  type CommerceCatalogOffer,
  CommerceCatalogOfferSchema,
  type CommerceOrigin,
  offerAllowsPaymentMethod,
} from '@sistemazero/core/commerce'
import {
  EXTRA_PROFILE_OFFER_SLUG,
  type FamilyPlanAccessItem,
  type FamilyPlanCheckoutChange,
  type FamilyPlanCurrent,
  type FamilyPlanOfferSummary,
  type FamilyPlanOptionsView,
  type FamilyPlanSubscriptionFacts,
  isExtraProfileOffer,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
  type OldPlanCancelState,
  type PlanChangeView,
  type PlanTargetQuote,
  type PlanTargetReason,
  planTargetQuote,
  resolveFamilyPlanCurrent,
} from '@sistemazero/core/family-plan'
import {
  CODE_PLAN_DEFAULT_OFFER_SLUG,
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
  EXTRA_PROFILE_PRODUCT_SKU,
  familyPlanGroupOf,
  isFamilyPlanProductSku,
} from '@sistemazero/core/family-tier'
import { addUtcCalendarMonths, saoPauloDayKey } from '@sistemazero/core/time'
import { z } from 'zod'
import {
  EXTRA_PROFILE_TERMS_PATH,
  EXTRA_PROFILE_TERMS_VERSION,
} from '../content/termos-perfil-extra'
import type { FunnelRepo, Lead } from '../db/repo'
import {
  type GatewayClient,
  type GatewayResult,
  PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS,
} from '../lib/gateway-client'
import { json, jsonError } from '../lib/http'
import { readExtraProfileSlots } from './extra-profile-slots'
import type { ClaimReplacement } from './member-commerce-claim'
import { FAMILY_PLAN_CLAIM_KEY } from './member-commerce-plan-group'
import type {
  MemberCheckout,
  MemberCommerceStore,
  NewPlanChange,
  PlanChangeRow,
  PlanChangeStore,
} from './member-commerce-store'
import { primaryOfferSlug } from './page-offer'

/**
 * Conta e Planos no funil (29/11/2026, Famílias e Escolas, lote 15; contrato
 * `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 3, 4, 6 e 8.3).
 *
 * O funil é QUEM DECIDE e QUEM COBRA: lê o estado do plano da família da conta (members, catálogo,
 * payments; desde o E1, sem o `institutions`), cota cada oferta do grupo com a régua do core
 * (`planTargetQuote`) e:
 * - na troca na hora (só para subir), cobra a assinatura nova com o crédito do período pago e só
 *   DEPOIS de ela ser paga cancela a antiga (`makeCompletePlanChanges`, o `afterGrant`);
 * - no pedido guardado, cancela a renovação da antiga na hora do pedido e libera a compra nova no
 *   `available_on` (o ciclo `plan-change-cycle.ts` manda o e-mail e repete o que falhou);
 * - renova os 6 meses antes de vencer, com o período novo começando no fim do atual;
 * - vende o perfil extra por vaga numerada.
 *
 * ⚠️ Dinheiro: nenhuma chamada HTTP acontece dentro da trava da conta (`withProductLock`) nem dentro
 * de transação. As guardas leem tudo ANTES; a trava só grava no banco.
 */

type Log = (event: string, meta?: Record<string, unknown>) => void

/** O prazo TOTAL da leitura do estado antes de qualquer trava (molde do lote 13). */
export const FAMILY_PLAN_FACTS_DEADLINE_MS = 3_000

/** Espera entre as tentativas de cancelar a antiga: 10 min, 20, 40, 80… até 2 h. */
export function oldCancelBackoffMs(attempts: number): number {
  return Math.min(10 * 60_000 * 2 ** Math.max(0, attempts - 1), 2 * 60 * 60_000)
}

/** Por quanto tempo o cancelamento da antiga é repetido antes de virar `failed` (seção 4.2). */
export const OLD_CANCEL_RETRY_WINDOW_MS = 48 * 60 * 60_000

/** As frases da seção 9.3 (o painel e a tela mostram a frase do servidor). */
export const PLAN_CHANGE_MESSAGES = {
  PLAN_CHANGE_STALE: 'Seu plano mudou desde que você abriu esta tela. Confira o valor de novo.',
  PLAN_CHANGE_BUSY:
    'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.',
  PLAN_CHANGE_OPEN:
    'Você já tem uma troca guardada. Mude a escolha ou desista dela antes de pedir outra.',
  PLAN_CHANGE_SCHEDULE_REQUIRED:
    'Esta troca acontece no fim do período pago. Guarde o pedido na tela Planos.',
  PLAN_CHANGE_NOT_FOUND: 'Não encontramos esta troca.',
  PLAN_CHANGE_NOW: 'Esta troca é feita na hora, pelo pagamento na tela Planos.',
  CODE_PLAN_NOT_ELIGIBLE:
    'O plano pelo código é para famílias inscritas numa escola ou instituição que oferece o código.',
  FAMILY_PLAN_REQUIRED: 'Não encontramos um plano da família ativo nesta conta.',
  EXTRA_PROFILE_SLOT_TAKEN: 'Este perfil extra já foi incluído. Confira em Conta.',
  EXTRA_PROFILE_LIMIT:
    'A sua família já tem o número máximo de perfis extras por aqui. Para mais crianças, fale com o Atendimento.',
  EXTRA_PROFILE_REQUIRES_PLANOS: 'O perfil extra é incluído na tela Planos, em Conta.',
  ORIGIN_OFFER_MISMATCH: 'Esta compra não aceita esta oferta.',
  UNAVAILABLE: 'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
  OFFER_UNAVAILABLE: 'Oferta não disponível.',
  PLAN_CHANGE_CANCEL_FAILED:
    'Não conseguimos parar a renovação do plano atual agora. Nada mudou: tente de novo em instantes ou fale com o Atendimento.',
} as const

/** As frases do `PLAN_CHANGE_NOT_ALLOWED` por motivo (seção 9.3). */
const NOT_ALLOWED_MESSAGES: Partial<Record<PlanTargetReason, string>> = {
  'same-plan': 'Este já é o seu plano.',
  'manual-plan': 'O seu plano foi liberado pela nossa equipe. Para trocar, fale com o Atendimento.',
  'renew-elsewhere': 'Perto do fim, mandamos o lembrete para renovar o anual.',
  'period-unknown': 'Não conseguimos conferir o período pago agora. Tente de novo mais tarde.',
  unknown: 'Não conseguimos conferir o período pago agora. Tente de novo mais tarde.',
}

type UnavailableCode = 'CATALOG_UNAVAILABLE' | 'PAYMENTS_UNAVAILABLE' | 'INSTITUTIONS_UNAVAILABLE'

function planError(
  code: string,
  status: number,
  message: string,
  details?: Record<string, unknown>,
): Response {
  return json({ error: { code, message, ...(details ? { details } : {}) } }, status)
}

function unavailable(code: UnavailableCode): Response {
  return planError(code, 503, PLAN_CHANGE_MESSAGES.UNAVAILABLE)
}

// ── Datas de São Paulo ──────────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000
const MONTH_LONG = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

function noonOf(day: string): Date {
  return new Date(`${day}T12:00:00.000Z`)
}

export function addDays(day: string, days: number): string {
  return new Date(noonOf(day).getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

/** "3 de outubro"; com o ano quando não é o de hoje ("3 de setembro de 2027"). */
export function formatPlanDay(day: string, today: string = saoPauloDayKey()): string {
  const text = MONTH_LONG.format(noonOf(day))
  return day.slice(0, 4) === today.slice(0, 4) ? text : `${text} de ${day.slice(0, 4)}`
}

/** O dia de São Paulo de um instante (ou o próprio `AAAA-MM-DD`). */
function dayOf(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  return saoPauloDayKey(typeof value === 'string' ? new Date(value) : value)
}

// ── A leitura do estado (seção 3.2) ─────────────────────────────────────────────────────────

const accessSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().nullable().optional(),
      offerId: z.string().nullable().optional(),
      subscriptionId: z.string().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
      grantedAt: z.string().nullable().optional(),
      kind: z.enum(['gift', 'manual', 'paid']),
      accessType: z.string().nullable().optional(),
      // Lote 16: a origem de instituição (a cortesia vira o estado `manual` com `courtesy`).
      origin: z.string().nullable().optional(),
    }),
  ),
})
const offerSkuSchema = z.object({ product: z.object({ sku: z.string() }) })

/**
 * A leitura da assinatura para a régua (`GET /subscriptions/:id`, com `billing` e
 * `pendingOperation`, seção 8.2). Sem os dois campos (o payments anterior), a assinatura conta como
 * sem resposta: o estado fica `unknown` e nada é cobrado no escuro.
 */
const subscriptionViewSchema = z.object({
  id: z.string(),
  status: z.string(),
  intervalMonths: z.number().int().positive(),
  amountInCents: z.union([z.string().regex(/^\d{1,12}$/), z.number().int().nonnegative()]),
  card: z.object({ brand: z.string(), last4: z.string() }),
  cancelRequestedAt: z.string().nullable(),
  billing: z.object({
    fundingBusy: z.boolean().optional(),
    nextExecution: z.string().nullable(),
    paidPeriod: z.object({ startsAt: z.string(), endsAt: z.string() }).nullable(),
    paidCycle: z
      .object({
        paymentId: z.string(),
        amountInCents: z.number().int().nonnegative(),
        paidAt: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
  pendingOperation: z.object({ kind: z.string(), state: z.string() }).nullable(),
})
type SubscriptionView = z.infer<typeof subscriptionViewSchema>

export function subscriptionFacts(view: SubscriptionView): FamilyPlanSubscriptionFacts {
  const paidCycle = view.billing.paidCycle ?? null
  return {
    status: view.status,
    cancelRequestedAt: view.cancelRequestedAt,
    amountCents: Number(view.amountInCents),
    intervalMonths: view.intervalMonths,
    card: { brand: view.card.brand, last4: view.card.last4 },
    paidPeriod: view.billing.paidPeriod,
    paidCycle: paidCycle
      ? { paymentId: paidCycle.paymentId, amountCents: paidCycle.amountInCents }
      : null,
    nextExecution: view.billing.nextExecution,
    pendingOperation: view.pendingOperation !== null || view.billing.fundingBusy === true,
  }
}

type Eligibility = FamilyPlanOptionsView['eligibility']

/**
 * De onde vem a elegibilidade ao preço do código de uma conta. E1 do Sistema Zero Escola
 * (04/12/2026): o código das instituições, a inscrição pelo código e a rota interna que lia a
 * elegibilidade no `institutions` saíram, e a produção não tem fonte nenhuma: nenhuma conta é
 * elegível e o plano pelo código não é vendido nem renovado pela tela Planos (a régua do core
 * responde `not-eligible`). A régua do plano pelo código continua no core; os testes da troca de
 * plano a exercitam com uma fonte própria.
 */
export type CodePlanEligibilitySource = (accountId: string) => Promise<Eligibility>

/** A elegibilidade sem fonte (a produção desde o E1): ninguém é elegível. */
export const NO_CODE_PLAN_ELIGIBILITY: Eligibility = { codePlan: 'no', institutions: [] }

/** A oferta do catálogo como a régua e a tela a leem. */
export function offerSummary(offer: CommerceCatalogOffer): FamilyPlanOfferSummary {
  return {
    id: offer.id,
    slug: offer.slug,
    name: offer.name,
    productSku: offer.product.sku,
    priceCents: offer.priceCents,
    pricingMode: offer.pricingMode,
    billingIntervalMonths: offer.billingIntervalMonths,
    accessDurationValue: offer.accessDurationValue,
    accessDurationUnit: offer.accessDurationUnit,
    paymentMethods: offer.content?.paymentMethods ?? null,
    guaranteeDays: offer.guaranteeDays ?? null,
  }
}

export interface ExtraProfileFacts {
  /** Perfis extras ativos (o cancelado e ainda valendo conta até vencer). */
  active: number
  /** `false` = alguma assinatura do perfil extra ficou sem resposta do payments. */
  known: boolean
  subscriptions: { subscriptionId: string; renewing: boolean; paidUntil: string | null }[]
}

export interface FamilyPlanFacts {
  current: FamilyPlanCurrent
  /** Por que o estado ficou desconhecido (o código do 503); `null` = leitura completa. */
  unavailable: UnavailableCode | null
  eligibility: Eligibility
  extraProfiles: ExtraProfileFacts
}

type PlanRead =
  | { ok: false; code: UnavailableCode }
  | {
      ok: true
      current: FamilyPlanCurrent
      failedPayments: boolean
      extraProfiles: ExtraProfileFacts
    }

async function readPlan(
  gateway: Pick<GatewayClient, 'getCommerceAccess' | 'getOffer' | 'getSubscription'>,
  accountId: string,
  now: Date,
): Promise<PlanRead> {
  const facts = await gateway.getCommerceAccess(accountId)
  const access = accessSchema.safeParse(facts.body)
  // O members fora tem a frase dos planos (o código do lote 13).
  if (facts.status !== 200 || !access.success) return { ok: false, code: 'CATALOG_UNAVAILABLE' }
  const items: FamilyPlanAccessItem[] = access.data.items.map((item) => ({
    productId: item.productId ?? '',
    offerId: item.offerId ?? null,
    subscriptionId: item.subscriptionId ?? null,
    expiresAt: item.expiresAt ?? null,
    grantedAt: item.grantedAt ?? null,
    kind: item.kind,
    accessType: item.accessType ?? null,
    origin: item.origin ?? null,
  }))
  const offerIds = [
    ...new Set(
      items.flatMap((item) => (item.kind !== 'gift' && item.offerId ? [item.offerId] : [])),
    ),
  ]
  const results = await Promise.all(offerIds.map((offerId) => gateway.getOffer(offerId)))
  const offerSkus = new Map<string, string | null>()
  const offers = new Map<string, FamilyPlanOfferSummary>()
  for (const [index, result] of results.entries()) {
    const offerId = offerIds[index]
    if (offerId === undefined) continue
    if (result.status === 404) {
      offerSkus.set(offerId, null)
      continue
    }
    const sku = offerSkuSchema.safeParse(result.body)
    if (result.status !== 200 || !sku.success) return { ok: false, code: 'CATALOG_UNAVAILABLE' }
    offerSkus.set(offerId, sku.data.product.sku)
    if (isFamilyPlanProductSku(sku.data.product.sku)) {
      const full = CommerceCatalogOfferSchema.safeParse(result.body)
      if (!full.success) return { ok: false, code: 'CATALOG_UNAVAILABLE' }
      offers.set(offerId, offerSummary(full.data))
    }
  }
  const groupSubscriptions = new Set<string>()
  const extraSubscriptions = new Set<string>()
  const extraKeys = new Set<string>()
  const extraExpiry = new Map<string, string | null>()
  for (const item of items) {
    if (item.kind === 'gift' || !item.offerId) continue
    const sku = offerSkus.get(item.offerId)
    if (isFamilyPlanProductSku(sku) && item.subscriptionId)
      groupSubscriptions.add(item.subscriptionId)
    if (sku === EXTRA_PROFILE_PRODUCT_SKU) {
      const key = item.subscriptionId ?? `item:${item.offerId}:${item.expiresAt ?? ''}`
      extraKeys.add(key)
      if (item.subscriptionId) {
        extraSubscriptions.add(item.subscriptionId)
        const known = extraExpiry.get(item.subscriptionId) ?? null
        const next = item.expiresAt ?? null
        extraExpiry.set(
          item.subscriptionId,
          known === null || (next !== null && Date.parse(next) > Date.parse(known)) ? next : known,
        )
      }
    }
  }
  const ids = [...new Set([...groupSubscriptions, ...extraSubscriptions])]
  const views = await Promise.all(ids.map((id) => gateway.getSubscription(id)))
  const subscriptions = new Map<string, FamilyPlanSubscriptionFacts | null>()
  for (const [index, result] of views.entries()) {
    const id = ids[index]
    if (id === undefined) continue
    const parsed = subscriptionViewSchema.safeParse(result.body)
    subscriptions.set(
      id,
      result.status === 200 && parsed.success && parsed.data.id === id
        ? subscriptionFacts(parsed.data)
        : null,
    )
  }
  const groupFacts = new Map<string, FamilyPlanSubscriptionFacts | null>()
  for (const id of groupSubscriptions) groupFacts.set(id, subscriptions.get(id) ?? null)
  const failedPayments = [...groupFacts.values()].some((value) => value === null)
  const current = resolveFamilyPlanCurrent({
    items,
    offerSkus,
    offers,
    subscriptions: groupFacts,
    now,
  })
  let known = true
  const extra = [...extraSubscriptions].map((subscriptionId) => {
    const sub = subscriptions.get(subscriptionId) ?? null
    if (sub === null) known = false
    return {
      subscriptionId,
      // Sem resposta do payments, conta como renovando: quem pede para cancelar tenta de novo (o
      // cancelamento é idempotente), e nada deixa de ser cancelado por falta de leitura.
      renewing: sub === null ? true : sub.status === 'ACTIVE' && sub.cancelRequestedAt === null,
      paidUntil:
        sub === null ? null : (sub.paidPeriod?.endsAt ?? extraExpiry.get(subscriptionId) ?? null),
    }
  })
  return {
    ok: true,
    current,
    failedPayments,
    extraProfiles: { active: extraKeys.size, known, subscriptions: extra },
  }
}

async function withDeadline<T>(task: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms)
  })
  try {
    return await Promise.race([task.catch(() => null), deadline])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * O estado do plano da família da conta (seção 3.2), lido ANTES de qualquer trava, com prazo total
 * curto: os acessos ativos no members, o SKU da oferta de cada um (e o resumo das ofertas do grupo)
 * no catálogo, cada assinatura do grupo e do perfil extra no payments, e a elegibilidade ao preço
 * do código pela fonte dada (sem fonte, desde o E1, "não"). Decide pela função pura do core
 * (`resolveFamilyPlanCurrent`). Leitura incompleta = `unknown`: quem decide nunca libera no escuro.
 */
export async function readFamilyPlanFacts(
  gateway: Pick<GatewayClient, 'getCommerceAccess' | 'getOffer' | 'getSubscription'>,
  accountId: string,
  opts: { now: Date; deadlineMs?: number; eligibility?: CodePlanEligibilitySource },
): Promise<FamilyPlanFacts> {
  const ms = opts.deadlineMs ?? FAMILY_PLAN_FACTS_DEADLINE_MS
  const source = opts.eligibility
  const [plan, eligibility] = await Promise.all([
    withDeadline(readPlan(gateway, accountId, opts.now), ms),
    source ? withDeadline(source(accountId), ms) : Promise.resolve(NO_CODE_PLAN_ELIGIBILITY),
  ])
  const elig: Eligibility = eligibility ?? { codePlan: 'unknown', institutions: [] }
  const noExtras: ExtraProfileFacts = { active: 0, known: false, subscriptions: [] }
  if (!plan)
    return {
      current: { state: 'unknown' },
      unavailable: 'CATALOG_UNAVAILABLE',
      eligibility: elig,
      extraProfiles: noExtras,
    }
  if (!plan.ok)
    return {
      current: { state: 'unknown' },
      unavailable: plan.code,
      eligibility: elig,
      extraProfiles: noExtras,
    }
  return {
    current: plan.current,
    unavailable:
      plan.current.state === 'unknown'
        ? plan.failedPayments
          ? 'PAYMENTS_UNAVAILABLE'
          : 'CATALOG_UNAVAILABLE'
        : null,
    eligibility: elig,
    extraProfiles: plan.extraProfiles,
  }
}

// ── A cotação ───────────────────────────────────────────────────────────────────────────────

/**
 * As cotações de uma oferta do grupo. A anual da Comunidade aceita cartão E Pix (à vista): a
 * cotação da oferta como vem do catálogo é a do CARTÃO; a do Pix é a mesma oferta com
 * `paymentMethods: ['pix']` (só a assinatura anual que aceita o Pix, a régua do checkout).
 */
export function familyPlanQuotes(input: {
  now: Date
  current: FamilyPlanCurrent
  target: FamilyPlanOfferSummary
  codeEligibility: Eligibility['codePlan']
}): { card: PlanTargetQuote; pix: PlanTargetQuote | null } {
  const card = planTargetQuote(input)
  const annualPix =
    input.target.pricingMode === 'subscription' &&
    input.target.billingIntervalMonths === 12 &&
    offerAllowsPaymentMethod(input.target.paymentMethods, 'pix')
  return {
    card,
    pix: annualPix
      ? planTargetQuote({ ...input, target: { ...input.target, paymentMethods: ['pix'] } })
      : null,
  }
}

/** A recusa de uma cotação que não deixa seguir (seção 9.3). */
function quoteRefusal(quote: PlanTargetQuote, facts: FamilyPlanFacts, today: string): Response {
  const reason = quote.reason
  if (quote.mode === 'scheduled')
    return planError(
      'PLAN_CHANGE_SCHEDULE_REQUIRED',
      409,
      PLAN_CHANGE_MESSAGES.PLAN_CHANGE_SCHEDULE_REQUIRED,
      {
        reason,
        availableOn: quote.availableOn,
      },
    )
  if (quote.mode !== 'not-allowed')
    return planError('PLAN_CHANGE_NOT_ALLOWED', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_NOW, {
      reason,
      mode: quote.mode,
    })
  if (reason === 'not-eligible')
    return planError('CODE_PLAN_NOT_ELIGIBLE', 409, PLAN_CHANGE_MESSAGES.CODE_PLAN_NOT_ELIGIBLE)
  if (reason === 'eligibility-unknown') return unavailable('INSTITUTIONS_UNAVAILABLE')
  if (reason === 'busy')
    return planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY)
  if (reason === 'unknown' && facts.unavailable) return unavailable(facts.unavailable)
  if (reason === 'not-yet' && quote.availableOn)
    return planError(
      'PLAN_CHANGE_NOT_ALLOWED',
      409,
      `A renovação abre em ${formatPlanDay(quote.availableOn, today)}.`,
      { reason, availableOn: quote.availableOn },
    )
  return planError(
    'PLAN_CHANGE_NOT_ALLOWED',
    409,
    (reason && NOT_ALLOWED_MESSAGES[reason]) ?? NOT_ALLOWED_MESSAGES.unknown ?? '',
    { reason },
  )
}

// ── As guardas do mini checkout (antes da trava) ────────────────────────────────────────────

/** A linha a gravar na trava na troca na hora (o resto vem da compra: id, `paying`, lead). */
export type NowPlanChangeValues = Omit<
  NewPlanChange,
  | 'id'
  | 'status'
  | 'newLeadId'
  | 'mode'
  | 'fromKind'
  | 'fromSubscriptionId'
  | 'fromPaidPaymentId'
  | 'creditCents'
  | 'firstChargeCents'
> & {
  mode: 'now'
  fromKind: 'subscription'
  fromSubscriptionId: string
  fromPaidPaymentId: string
  creditCents: number
  firstChargeCents: number
}

/**
 * O que as guardas do lote 15 decidiram para esta compra (lido ANTES da trava). A trava só grava.
 */
export interface FamilyPlanGuard {
  kind: 'family-plan' | 'extra-profile'
  /** A reivindicação do grupo é da compra do plano trocado (`canReleaseProductClaim`). */
  replacing: ClaimReplacement | null
  /** Troca na hora: a primeira cobrança com o crédito (`prepareSubscription`). */
  firstChargeCents: number | null
  /** Renovação antecipada dos 6 meses: o período novo começa no fim do atual. */
  stack: boolean
  planChange:
    | { kind: 'now'; values: NowPlanChangeValues; checkout: FamilyPlanCheckoutChange }
    | { kind: 'scheduled'; changeId: string }
    | null
  /**
   * O checkout já pago desta oferta dá lugar a um novo mesmo com o acesso dele ainda valendo (a
   * renovação antecipada dos 6 meses e a vaga seguinte do perfil extra). As outras compras seguem a
   * régua de sempre do `inspect` (assinatura antiga `CANCELED`/`EXPIRED` ou prazo vencido).
   */
  replacePaidCheckout: boolean
  /** O checkout novo recomeça só com a chave desta origem (a vaga do perfil extra). */
  resetOriginKeys: boolean
  /** Prova da fonte encerrada, comparada ao claim atual sob o lock da vaga. */
  extraProfileSlot?: { slot: number; claimLeadId: string | null; claimCheckoutId: string | null }
}

export type FamilyPlanGuardOutcome = { refused: Response } | { guard: FamilyPlanGuard | null }

/** O que o cancelamento da antiga precisa (o `afterGrant` e o ciclo passam só a tabela da troca). */
export interface OldCancelDeps {
  gateway: Pick<GatewayClient, 'cancelSubscriptionForPlanChange' | 'getSubscription'>
  store: { planChanges: Pick<PlanChangeStore, 'transition'> }
  log?: Log
  alert?: Log
}

/** O que a conclusão da troca (`afterGrant`) precisa. */
export interface CompletePlanChangesDeps extends OldCancelDeps {
  store: { planChanges: Pick<PlanChangeStore, 'transition' | 'completeForLead' | 'byNewLead'> }
  now?: () => Date
  /**
   * O prazo do cancelamento da antiga. Padrão: o curto (`PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS`),
   * porque o `afterGrant` roda dentro do `pay`/`status` do mini checkout (45 s na borda, com a
   * confirmação das inscrições antes). O ciclo passa o cheio.
   */
  cancelTimeoutMs?: number
}

export interface FamilyPlanDeps {
  gateway: GatewayClient
  repo: Pick<FunnelRepo, 'findLeadBySubscription' | 'getLead'>
  store: Pick<MemberCommerceStore, 'withProductLock' | 'planChanges' | 'extraProfileClaims'>
  log?: Log
  /** Falha de dinheiro: sai como erro alertável (acerto 3). Sem ele, vai ao `log`. */
  alert?: Log
  now?: () => Date
  deadlineMs?: number
  /** A fonte da elegibilidade ao preço do código (sem ela, desde o E1, ninguém é elegível). */
  codePlanEligibility?: CodePlanEligibilitySource
}

/** O lead da compra de uma assinatura do plano atual, só se for desta conta. */
async function subscriptionLead(
  repo: Pick<FunnelRepo, 'findLeadBySubscription'>,
  subscriptionId: string,
  accountId: string,
): Promise<Lead | null> {
  const lead = await repo.findLeadBySubscription(subscriptionId)
  return lead && lead.buyerUserId === accountId ? lead : null
}

/**
 * As guardas do lote 15 no mini checkout, ANTES da trava (ao lado do `codePlanOriginGuard`, nas
 * mesmas ações: `inspect`, `pay` sem `resume`, `restart` e `quote`):
 * 1. o perfil extra por outra origem → 403 `EXTRA_PROFILE_REQUIRES_PLANOS`;
 * 2. a origem `extra-profile` (`extraProfileOriginGuard`);
 * 3. a origem `family-plan` (`familyPlanOriginGuard`).
 * Qualquer outra compra passa sem ler nada (nenhuma chamada a mais).
 */
export async function familyPlanGuards(
  deps: FamilyPlanDeps,
  input: {
    action: string
    origin: CommerceOrigin
    offer: CommerceCatalogOffer
    account: { userId: string; email: string; name: string }
    data?: Record<string, unknown>
  },
): Promise<FamilyPlanGuardOutcome> {
  const extra = isExtraProfileOffer(input.offer)
  if (extra && input.origin.kind !== 'extra-profile')
    return {
      refused: planError(
        'EXTRA_PROFILE_REQUIRES_PLANOS',
        403,
        PLAN_CHANGE_MESSAGES.EXTRA_PROFILE_REQUIRES_PLANOS,
      ),
    }
  if (input.origin.kind === 'extra-profile')
    return extraProfileOriginGuard(deps, { ...input, origin: input.origin })
  if (input.origin.kind === 'family-plan')
    return familyPlanOriginGuard(deps, { ...input, origin: input.origin })
  return { guard: null }
}

/**
 * O perfil extra (seção 6.2): a oferta certa, um plano da família ativo, menos de
 * `MAX_EXTRA_PROFILES_PER_ACCOUNT` perfis extras ativos e a vaga = ativos + 1 (aba velha: aquela vaga
 * já foi comprada). A vaga seguinte troca o checkout pago da anterior, com as chaves recomeçando.
 */
export async function extraProfileOriginGuard(
  deps: FamilyPlanDeps,
  input: {
    origin: Extract<CommerceOrigin, { kind: 'extra-profile' }>
    offer: CommerceCatalogOffer
    account: { userId: string }
  },
): Promise<FamilyPlanGuardOutcome> {
  if (!isExtraProfileOffer(input.offer))
    return {
      refused: planError('ORIGIN_OFFER_MISMATCH', 403, PLAN_CHANGE_MESSAGES.ORIGIN_OFFER_MISMATCH),
    }
  const now = deps.now?.() ?? new Date()
  const facts = await readFamilyPlanFacts(deps.gateway, input.account.userId, {
    now,
    deadlineMs: deps.deadlineMs,
    eligibility: deps.codePlanEligibility,
  })
  if (facts.current.state === 'unknown')
    return { refused: unavailable(facts.unavailable ?? 'CATALOG_UNAVAILABLE') }
  if (facts.current.state === 'none')
    return {
      refused: planError('FAMILY_PLAN_REQUIRED', 409, PLAN_CHANGE_MESSAGES.FAMILY_PLAN_REQUIRED),
    }
  const active = facts.extraProfiles.active
  if (active >= MAX_EXTRA_PROFILES_PER_ACCOUNT)
    return {
      refused: planError('EXTRA_PROFILE_LIMIT', 409, PLAN_CHANGE_MESSAGES.EXTRA_PROFILE_LIMIT),
    }
  const slots = await extraProfileSlots(deps, input.account.userId, facts)
  const requestedSlot = slots?.slots.find((slot) => slot.slot === input.origin.slot)
  // Uma aba velha pediu uma fonte comprovadamente ocupada. A incerteza de OUTRA vaga não
  // transforma esse conflito conhecido em indisponibilidade da operadora.
  if (requestedSlot?.state === 'occupied')
    return {
      refused: planError(
        'EXTRA_PROFILE_SLOT_TAKEN',
        409,
        PLAN_CHANGE_MESSAGES.EXTRA_PROFILE_SLOT_TAKEN,
        { nextSlot: slots?.nextSlot ?? null },
      ),
    }
  if (!slots?.known) return { refused: unavailable('PAYMENTS_UNAVAILABLE') }
  if (input.origin.slot !== slots.nextSlot)
    return {
      refused: planError(
        'EXTRA_PROFILE_SLOT_TAKEN',
        409,
        PLAN_CHANGE_MESSAGES.EXTRA_PROFILE_SLOT_TAKEN,
        { nextSlot: slots.nextSlot },
      ),
    }
  return {
    guard: {
      kind: 'extra-profile',
      replacing: null,
      firstChargeCents: null,
      stack: false,
      planChange: null,
      replacePaidCheckout: true,
      resetOriginKeys: true,
      extraProfileSlot: {
        slot: input.origin.slot,
        claimLeadId: requestedSlot?.claim?.leadId ?? null,
        claimCheckoutId: requestedSlot?.claim?.checkoutId ?? null,
      },
    },
  }
}

async function extraProfileSlots(deps: FamilyPlanDeps, accountId: string, facts: FamilyPlanFacts) {
  return withDeadline(
    readExtraProfileSlots({
      accountId,
      store: deps.store,
      repo: deps.repo,
      gateway: deps.gateway,
      active: facts.extraProfiles.active,
      known: facts.extraProfiles.known,
      activeSubscriptionIds: facts.extraProfiles.subscriptions.map((item) => item.subscriptionId),
    }).catch(() => null),
    deps.deadlineMs ?? FAMILY_PLAN_FACTS_DEADLINE_MS,
  )
}

/**
 * A tela Planos (seções 3.4, 4 e 5). Sem `changeId`: a régua decide
 * - `purchase` (sem plano): a compra comum, pelo preço cheio;
 * - `now`: a troca na hora, com o crédito; no `pay`, a cotação de agora tem de bater com o
 *   `expectedPriceCents` da tela (senão 409 `PLAN_CHANGE_STALE`: a antiga renovou no meio, ou virou o
 *   dia);
 * - `renew-early`: a renovação dos 6 meses, com o período novo começando no fim do atual;
 * - `scheduled` → 409 `PLAN_CHANGE_SCHEDULE_REQUIRED`; `not-allowed` → a recusa do motivo.
 * Com `changeId`: a compra do pedido guardado (`scheduledPurchaseGuard`).
 */
export async function familyPlanOriginGuard(
  deps: FamilyPlanDeps,
  input: {
    action: string
    origin: Extract<CommerceOrigin, { kind: 'family-plan' }>
    offer: CommerceCatalogOffer
    account: { userId: string; email: string; name: string }
    data?: Record<string, unknown>
  },
): Promise<FamilyPlanGuardOutcome> {
  const { origin, offer, account } = input
  if (
    !familyPlanGroupOf(offer.product.sku) ||
    (origin.offerRef !== offer.slug && origin.offerRef !== offer.id)
  )
    return {
      refused: planError('ORIGIN_OFFER_MISMATCH', 403, PLAN_CHANGE_MESSAGES.ORIGIN_OFFER_MISMATCH),
    }
  const now = deps.now?.() ?? new Date()
  const today = saoPauloDayKey(now)
  const facts = await readFamilyPlanFacts(deps.gateway, account.userId, {
    now,
    deadlineMs: deps.deadlineMs,
    eligibility: deps.codePlanEligibility,
  })
  const target = offerSummary(offer)
  if (origin.changeId)
    return scheduledPurchaseGuard(deps, { changeId: origin.changeId, offer, account, facts, today })
  const quotes = familyPlanQuotes({
    now,
    current: facts.current,
    target,
    codeEligibility: facts.eligibility.codePlan,
  })
  const method = input.data?.method
  const ok = (quote: PlanTargetQuote) =>
    quote.mode === 'purchase' || quote.mode === 'now' || quote.mode === 'renew-early'
  // No `pay` o meio decide a cotação (a anual no Pix é a outra); sem o meio, vale a que deixa seguir.
  const candidates =
    method === 'pix'
      ? [quotes.pix ?? quotes.card]
      : method === 'card'
        ? [quotes.card]
        : [quotes.card, ...(quotes.pix ? [quotes.pix] : [])]
  const quote = candidates.find(ok)
  if (!quote) {
    const first = candidates[0] ?? quotes.card
    const scheduled = candidates.find((q) => q.mode === 'scheduled')
    return { refused: quoteRefusal(scheduled ?? first, facts, today) }
  }
  const current = facts.current
  if (quote.mode === 'purchase')
    return {
      guard: {
        kind: 'family-plan',
        replacing: null,
        firstChargeCents: null,
        stack: false,
        planChange: null,
        replacePaidCheckout: false,
        resetOriginKeys: false,
      },
    }
  if (current.state !== 'active')
    return {
      refused: quoteRefusal({ ...quote, mode: 'not-allowed', reason: 'unknown' }, facts, today),
    }
  if (quote.mode === 'renew-early')
    return {
      guard: {
        kind: 'family-plan',
        replacing: { replacingOfferSlug: current.offerSlug, replacingSku: current.sku },
        firstChargeCents: null,
        stack: true,
        planChange: null,
        replacePaidCheckout: true,
        resetOriginKeys: false,
      },
    }
  // A troca na hora: só numa assinatura com o ciclo pago conhecido (a régua garante).
  const billing = current.billing
  if (
    billing.kind !== 'subscription' ||
    billing.paidCycle === null ||
    quote.firstChargeCents === null ||
    quote.recurringFrom === null ||
    (quote.reason !== 'upgrade' && quote.reason !== 'reactivate') ||
    !isFamilyPlanProductSku(target.productSku)
  )
    return {
      refused: quoteRefusal({ ...quote, mode: 'not-allowed', reason: 'unknown' }, facts, today),
    }
  if (input.action === 'pay' && input.data?.expectedPriceCents !== quote.firstChargeCents)
    return {
      refused: planError('PLAN_CHANGE_STALE', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_STALE, {
        firstChargeCents: quote.firstChargeCents,
      }),
    }
  const fromLead = await subscriptionLead(deps.repo, billing.subscriptionId, account.userId)
  return {
    guard: {
      kind: 'family-plan',
      replacing: {
        replacingLeadIds: fromLead ? [fromLead.id] : [],
        replacingOfferSlug: current.offerSlug,
        replacingSku: current.sku,
      },
      firstChargeCents: quote.firstChargeCents,
      stack: false,
      planChange: {
        kind: 'now',
        values: {
          accountId: account.userId,
          mode: 'now',
          reason: quote.reason,
          fromSku: current.sku,
          toSku: target.productSku,
          fromOfferSlug: current.offerSlug,
          toOfferSlug: target.slug,
          toOfferId: target.id,
          fromKind: 'subscription',
          fromSubscriptionId: billing.subscriptionId,
          fromLeadId: fromLead?.id ?? null,
          fromPaidPaymentId: billing.paidCycle.paymentId,
          fromPaidUntil: new Date(current.paidUntil),
          toPriceCents: quote.priceCents,
          creditCents: quote.creditCents,
          firstChargeCents: quote.firstChargeCents,
          availableOn: null,
          // A antiga só é cancelada DEPOIS de a nova ser paga (o `afterGrant`). Já cancelada
          // (voltar a assinar, ou subir de uma que não renova): nada a cancelar.
          oldCancel: billing.renewing ? 'pending' : 'not-needed',
          contactName: account.name.slice(0, 200),
          contactEmail: account.email.slice(0, 254),
        },
        checkout: {
          changeId: null,
          creditCents: quote.creditCents,
          firstChargeCents: quote.firstChargeCents,
          listPriceCents: quote.priceCents,
          recurringFrom: quote.recurringFrom,
          fromOfferSlug: current.offerSlug,
        },
      },
      replacePaidCheckout: false,
      resetOriginKeys: false,
    },
  }
}

/**
 * A compra do pedido guardado (seção 4.2, passo 4): a linha é da conta, está `scheduled` (ou
 * `paying` desta mesma compra), o alvo é a oferta pedida e o dia chegou. O plano pelo código
 * confere a elegibilidade de novo. A compra é pelo preço cheio, sem crédito. A antiga ainda
 * renovando (o cancelamento não passou) segura a compra: seria cobrança dobrada.
 */
async function scheduledPurchaseGuard(
  deps: FamilyPlanDeps,
  input: {
    changeId: string
    offer: CommerceCatalogOffer
    account: { userId: string }
    facts: FamilyPlanFacts
    today: string
  },
): Promise<FamilyPlanGuardOutcome> {
  const { facts, today } = input
  const row = await deps.store.planChanges.get(input.changeId, input.account.userId)
  if (!row || (row.status !== 'scheduled' && row.status !== 'paying'))
    return {
      refused: planError('PLAN_CHANGE_NOT_FOUND', 404, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_NOT_FOUND),
    }
  if (row.toOfferSlug !== input.offer.slug)
    return {
      refused: planError('ORIGIN_OFFER_MISMATCH', 403, PLAN_CHANGE_MESSAGES.ORIGIN_OFFER_MISMATCH),
    }
  if (row.availableOn === null || row.availableOn > today)
    return {
      refused: planError(
        'PLAN_CHANGE_NOT_ALLOWED',
        409,
        row.availableOn
          ? `A troca fica pronta em ${formatPlanDay(row.availableOn, today)}.`
          : PLAN_CHANGE_MESSAGES.PLAN_CHANGE_NOT_FOUND,
        { reason: 'not-yet', availableOn: row.availableOn },
      ),
    }
  if (row.toSku === CODE_PLAN_PRODUCT_SKU && facts.eligibility.codePlan !== 'yes')
    return {
      refused:
        facts.eligibility.codePlan === 'no'
          ? planError('CODE_PLAN_NOT_ELIGIBLE', 409, PLAN_CHANGE_MESSAGES.CODE_PLAN_NOT_ELIGIBLE)
          : unavailable('INSTITUTIONS_UNAVAILABLE'),
    }
  const current = facts.current
  if (current.state === 'unknown')
    return { refused: unavailable(facts.unavailable ?? 'CATALOG_UNAVAILABLE') }
  // O cancelamento da antiga PEDIDO e ainda não confirmado pela Efí (o `renewing` já fica falso com o
  // `cancelRequestedAt`) ainda pode renovar: a compra nova espera (revisão do lote 15).
  if (row.oldCancel === 'pending' || row.oldCancel === 'requested')
    return { refused: planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY) }
  // A janela do ciclo é operacional, nunca prova de encerramento financeiro. A matrícula
  // antiga já pode ter vencido e sumido de facts.current, enquanto a assinatura segue ativa.
  // Retomar a compra exige consultar a fonte persistida do pedido, inclusive sem acesso atual.
  let sourceClosedNow = false
  if (row.fromSubscriptionId && row.oldCancel === 'failed') {
    let result: GatewayResult
    try {
      result = await deps.gateway.getSubscription(row.fromSubscriptionId)
    } catch {
      return { refused: unavailable('PAYMENTS_UNAVAILABLE') }
    }
    const source = z.object({ id: z.string(), status: z.string() }).safeParse(result.body)
    if (result.status !== 200 || !source.success || source.data.id !== row.fromSubscriptionId)
      return { refused: unavailable('PAYMENTS_UNAVAILABLE') }
    if (!['CANCELED', 'EXPIRED'].includes(source.data.status))
      return { refused: planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY) }
    const confirmed = await deps.store.planChanges.transition(
      row.id,
      { accountId: input.account.userId, status: ['scheduled', 'paying'], oldCancel: ['failed'] },
      { oldCancel: 'confirmed', leaseUntil: null },
    )
    if (!confirmed)
      return { refused: planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY) }
    sourceClosedNow = true
  }
  if (current.state === 'active' && current.billing.kind === 'subscription') {
    const isConfirmedSource =
      sourceClosedNow && current.billing.subscriptionId === row.fromSubscriptionId
    if (current.billing.busy && !isConfirmedSource)
      return { refused: planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY) }
    if (current.billing.renewing && !isConfirmedSource)
      return {
        refused:
          current.billing.subscriptionId === row.fromSubscriptionId
            ? planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY)
            : planError('PLAN_CHANGE_STALE', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_STALE),
      }
  }
  return {
    guard: {
      kind: 'family-plan',
      replacing: {
        replacingLeadIds: row.fromLeadId ? [row.fromLeadId] : [],
        replacingOfferSlug: row.fromOfferSlug,
        replacingSku: row.fromSku,
      },
      firstChargeCents: null,
      stack: false,
      planChange: { kind: 'scheduled', changeId: row.id },
      replacePaidCheckout: false,
      resetOriginKeys: false,
    },
  }
}

// ── A troca na tela e no checkout ───────────────────────────────────────────────────────────

export function planChangeView(row: PlanChangeRow): PlanChangeView {
  return {
    id: row.id,
    status: row.status,
    mode: row.mode,
    reason: row.reason,
    fromSku: row.fromSku,
    fromOfferSlug: row.fromOfferSlug,
    toSku: row.toSku,
    toOfferSlug: row.toOfferSlug,
    creditCents: row.creditCents,
    firstChargeCents: row.firstChargeCents,
    availableOn: row.availableOn,
    oldCancel: row.oldCancel,
    createdAt: row.createdAt.toISOString(),
  }
}

/**
 * O `planChange` do estado do checkout depois do `pay` (a troca na hora gravada na trava): lido da
 * linha pelo lead da compra. Só para o checkout da tela Planos (chave `family-plan:`); as outras
 * compras não consultam a tabela.
 */
export async function checkoutPlanChange(
  planChanges: Pick<PlanChangeStore, 'byNewLead'>,
  checkout: MemberCheckout,
): Promise<FamilyPlanCheckoutChange | null> {
  if (!checkout.originKeys.some((key) => key.startsWith('family-plan:'))) return null
  const row = await planChanges.byNewLead(checkout.leadId)
  if (
    row?.mode !== 'now' ||
    row.firstChargeCents === null ||
    (row.status !== 'paying' && row.status !== 'completed')
  )
    return null
  const interval = checkout.presentation.offer.billingIntervalMonths
  const startDay = dayOf(row.createdAt)
  return {
    changeId: row.id,
    creditCents: row.creditCents,
    firstChargeCents: row.firstChargeCents,
    listPriceCents: row.toPriceCents,
    recurringFrom:
      interval && interval > 0
        ? addUtcCalendarMonths(noonOf(startDay), interval).toISOString().slice(0, 10)
        : startDay,
    fromOfferSlug: row.fromOfferSlug,
  }
}

// ── A ação `plan-options` ───────────────────────────────────────────────────────────────────

type GroupOffers = FamilyPlanOptionsView['offers']

/** Uma oferta do grupo, só se existe, está à venda e é do produto e do tipo esperados. */
async function readGroupOffer(
  gateway: Pick<GatewayClient, 'getOffer'>,
  ref: string | null | undefined,
  check: (offer: CommerceCatalogOffer) => boolean,
): Promise<CommerceCatalogOffer | null> {
  if (!ref) return null
  const result = await gateway.getOffer(ref)
  const parsed = CommerceCatalogOfferSchema.safeParse(result.body)
  if (result.status !== 200 || !parsed.success) return null
  const offer = parsed.data
  return offer.isAvailable &&
    offer.product.status === 'active' &&
    offer.product.audience === 'kids' &&
    check(offer)
    ? offer
    : null
}

/**
 * As cinco ofertas da tela (seção 3.1), sempre do catálogo: a mensal do plano pelo código e a irmã
 * do alternador dela (os 6 meses no Pix), a principal da Comunidade Kids e a irmã anual dela, e o
 * perfil extra. A que não existe (ou não está à venda) vem `null`.
 */
async function readGroupOffers(
  gateway: Pick<GatewayClient, 'getOffer' | 'getProductBySku'>,
  log?: Log,
): Promise<GroupOffers> {
  const subscriptionOf = (sku: string, months: number) => (offer: CommerceCatalogOffer) =>
    offer.product.sku === sku &&
    offer.pricingMode === 'subscription' &&
    offer.billingIntervalMonths === months
  const [codeMonthly, communityMonthly, extraProfile] = await Promise.all([
    readGroupOffer(gateway, CODE_PLAN_DEFAULT_OFFER_SLUG, subscriptionOf(CODE_PLAN_PRODUCT_SKU, 1)),
    primaryOfferSlug(gateway, COMMUNITY_KIDS_PRODUCT_SKU, { log }).then((slug) =>
      readGroupOffer(gateway, slug, subscriptionOf(COMMUNITY_KIDS_PRODUCT_SKU, 1)),
    ),
    readGroupOffer(gateway, EXTRA_PROFILE_OFFER_SLUG, (offer) => isExtraProfileOffer(offer)),
  ])
  const [codeSixMonths, communityAnnual] = await Promise.all([
    readGroupOffer(
      gateway,
      codeMonthly?.content?.altOffer?.slug,
      (offer) =>
        offer.product.sku === CODE_PLAN_PRODUCT_SKU &&
        offer.pricingMode === 'one_time' &&
        offer.accessMode === 'fixed',
    ),
    readGroupOffer(
      gateway,
      communityMonthly?.content?.altOffer?.slug,
      subscriptionOf(COMMUNITY_KIDS_PRODUCT_SKU, 12),
    ),
  ])
  const summary = (offer: CommerceCatalogOffer | null) => (offer ? offerSummary(offer) : null)
  return {
    codeMonthly: summary(codeMonthly),
    codeSixMonths: summary(codeSixMonths),
    communityMonthly: summary(communityMonthly),
    communityAnnual: summary(communityAnnual),
    extraProfile: summary(extraProfile),
  }
}

/**
 * A ação `plan-options` (a tela Planos e a Conta): o estado, a elegibilidade, as ofertas do
 * catálogo, a cotação de cada oferta do grupo (a anual pela do cartão; a do Pix a tela calcula com
 * o core), o pedido aberto e os perfis extras.
 */
export async function planOptions(
  deps: FamilyPlanDeps,
  account: { userId: string },
): Promise<FamilyPlanOptionsView> {
  const now = deps.now?.() ?? new Date()
  const [facts, offers, open] = await Promise.all([
    readFamilyPlanFacts(deps.gateway, account.userId, {
      now,
      deadlineMs: deps.deadlineMs,
      eligibility: deps.codePlanEligibility,
    }),
    readGroupOffers(deps.gateway, deps.log),
    deps.store.planChanges.open(account.userId),
  ])
  const targets = [
    offers.codeMonthly,
    offers.codeSixMonths,
    offers.communityMonthly,
    offers.communityAnnual,
  ].flatMap((target) =>
    target
      ? [
          planTargetQuote({
            now,
            current: facts.current,
            target,
            codeEligibility: facts.eligibility.codePlan,
          }),
        ]
      : [],
  )
  const active = facts.extraProfiles.active
  const slots = await extraProfileSlots(deps, account.userId, facts)
  const hasPlan = facts.current.state === 'active' || facts.current.state === 'manual'
  const reason: FamilyPlanOptionsView['extraProfiles']['reason'] =
    facts.current.state === 'unknown'
      ? 'unknown'
      : !hasPlan
        ? 'no-plan'
        : !offers.extraProfile
          ? 'no-offer'
          : active >= MAX_EXTRA_PROFILES_PER_ACCOUNT
            ? 'limit'
            : !slots?.known
              ? 'unknown'
              : slots.nextSlot === null
                ? 'limit'
                : null
  return {
    current: facts.current,
    eligibility: facts.eligibility,
    offers,
    targets,
    openChange: open ? planChangeView(open) : null,
    extraProfiles: {
      active,
      max: MAX_EXTRA_PROFILES_PER_ACCOUNT,
      nextSlot: active < MAX_EXTRA_PROFILES_PER_ACCOUNT ? (slots?.nextSlot ?? null) : null,
      canBuy: reason === null,
      reason,
      subscriptions: facts.extraProfiles.subscriptions,
    },
    checkedAt: now.toISOString(),
  }
}

// ── A ação `plan-change` (o pedido guardado) ────────────────────────────────────────────────

export const PlanChangeDataSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('schedule'), toOfferSlug: z.string().min(1).max(140) }),
  z.strictObject({
    op: z.literal('retarget'),
    changeId: z.uuid(),
    toOfferSlug: z.string().min(1).max(140),
  }),
  z.strictObject({ op: z.literal('cancel'), changeId: z.uuid() }),
])
export type PlanChangeData = z.infer<typeof PlanChangeDataSchema>

/** A oferta-alvo do pedido: do grupo, Kids e à venda. `Response` = a recusa. */
async function targetOffer(
  gateway: Pick<GatewayClient, 'getOffer'>,
  slug: string,
): Promise<CommerceCatalogOffer | Response> {
  const result = await gateway.getOffer(slug)
  if (result.status === 404)
    return jsonError(PLAN_CHANGE_MESSAGES.OFFER_UNAVAILABLE, 404, 'OFFER_UNAVAILABLE')
  const parsed = CommerceCatalogOfferSchema.safeParse(result.body)
  if (result.status !== 200 || !parsed.success) return unavailable('CATALOG_UNAVAILABLE')
  const offer = parsed.data
  if (
    !familyPlanGroupOf(offer.product.sku) ||
    offer.product.audience !== 'kids' ||
    offer.product.status !== 'active' ||
    !offer.isAvailable ||
    offer.slug !== slug
  )
    return jsonError(PLAN_CHANGE_MESSAGES.OFFER_UNAVAILABLE, 404, 'OFFER_UNAVAILABLE')
  return offer
}

/** O resultado de pedir o cancelamento da assinatura antiga (seção 4.1, passo 6). */
export interface OldCancelOutcome {
  state: OldPlanCancelState
  status: number
  code: string | null
  /** A assinatura já está cancelada: a leitura da view devolvida (para conferir o ciclo pago). */
  view: unknown
}

function errorCode(body: unknown): string | null {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code : null
}

const cancelViewSchema = z.object({ status: z.string() })

/**
 * Pede ao payments o cancelamento da assinatura antiga (`POST /subscriptions/:id/cancel`, origem
 * `PLAN_CHANGE`). Nunca lança:
 * - 200 `CANCELED`/`EXPIRED` → `confirmed`; outro status (o pedido ficou com o worker) → `requested`;
 * - 409 `SUBSCRIPTION_CANCELLATION_PENDING` → `requested` (o worker do payments termina);
 * - rede, tempo, 5xx, 408 e 429 → `pending` (o ciclo repete);
 * - 404 e os outros 4xx → `failed` (definitivo).
 */
export async function requestOldCancel(
  gateway: Pick<GatewayClient, 'cancelSubscriptionForPlanChange'>,
  row: Pick<PlanChangeRow, 'id' | 'accountId' | 'fromSubscriptionId'>,
  timeoutMs?: number,
): Promise<OldCancelOutcome> {
  if (!row.fromSubscriptionId) return { state: 'not-needed', status: 0, code: null, view: null }
  let result: GatewayResult
  try {
    result = await gateway.cancelSubscriptionForPlanChange(
      row.fromSubscriptionId,
      { accountId: row.accountId, planChangeId: row.id },
      timeoutMs === undefined ? undefined : { timeoutMs },
    )
  } catch {
    return { state: 'pending', status: 0, code: 'THROWN', view: null }
  }
  const code = errorCode(result.body)
  if (result.status === 200) {
    const view = cancelViewSchema.safeParse(result.body)
    if (!view.success) return { state: 'pending', status: 200, code: 'BAD_BODY', view: null }
    return {
      state: ['CANCELED', 'EXPIRED'].includes(view.data.status) ? 'confirmed' : 'requested',
      status: 200,
      code: null,
      view: result.body,
    }
  }
  if (result.status === 409 && code === 'SUBSCRIPTION_CANCELLATION_PENDING')
    return { state: 'requested', status: 409, code, view: null }
  if (result.status >= 500 || result.status === 408 || result.status === 429 || result.status < 400)
    return { state: 'pending', status: result.status, code, view: null }
  return { state: 'failed', status: result.status, code, view: null }
}

/**
 * Cancela a antiga e grava o resultado na linha (`old_cancel`, as tentativas e a espera até a
 * próxima). Falha sai como erro alertável (acerto 3), com o id da troca, a conta e a assinatura,
 * sem dado pessoal. Confirmado na troca na hora: confere se a antiga renovou no meio (risco 10.1).
 * - `status`: o estado da linha depois (o `scheduling` vira `scheduled`);
 * - `failedStatus`: o estado quando o cancelamento falha de vez (`failed`): o pedido guardado que
 *   não conseguiu parar a renovação da antiga é fechado (`canceled`), nunca fica guardado com a
 *   antiga renovando;
 * - `timeoutMs`: o prazo curto dentro de uma requisição da família (sem ele, o cheio, 35 s).
 */
export async function cancelOldAndRecord(
  deps: OldCancelDeps,
  row: PlanChangeRow,
  now: Date,
  extra: {
    status?: PlanChangeRow['status']
    failedStatus?: PlanChangeRow['status']
    timeoutMs?: number
  } = {},
): Promise<PlanChangeRow | null> {
  const outcome = await requestOldCancel(deps.gateway, row, extra.timeoutMs)
  const attempts = row.cancelAttempts + 1
  const meta = {
    changeId: row.id,
    accountId: row.accountId,
    subscriptionId: row.fromSubscriptionId,
    status: outcome.status,
    code: outcome.code,
    attempts,
  }
  const alert = deps.alert ?? deps.log
  const closes = outcome.state === 'failed' && extra.failedStatus !== undefined
  if (outcome.state === 'pending') alert?.('funnel.plan_change.old_cancel_attempt_failed', meta)
  else if (outcome.state === 'failed')
    alert?.('funnel.plan_change.old_cancel_failed', {
      ...meta,
      ...(closes ? { closed: extra.failedStatus } : {}),
    })
  else deps.log?.('funnel.plan_change.old_cancel', { ...meta, state: outcome.state })
  const status = closes ? extra.failedStatus : extra.status
  const updated = await deps.store.planChanges.transition(
    row.id,
    { oldCancel: [row.oldCancel] },
    {
      ...(status ? { status } : {}),
      oldCancel: outcome.state,
      cancelAttempts: attempts,
      leaseUntil:
        outcome.state === 'pending' || outcome.state === 'requested'
          ? new Date(now.getTime() + oldCancelBackoffMs(attempts))
          : null,
    },
  )
  if (outcome.state === 'confirmed' && row.mode === 'now' && updated?.status === 'completed')
    await checkOldRenewal(deps, row)
  return updated
}

/**
 * A antiga renovou entre o pagamento da nova e o cancelamento? (risco 10.1, a janela irredutível de
 * segundos.) Um ciclo pago diferente do usado no crédito vira erro alertável
 * `funnel.plan_change.old_renewed_after_switch`, e o Atendimento estorna.
 */
async function checkOldRenewal(
  deps: Pick<OldCancelDeps, 'gateway' | 'log' | 'alert'>,
  row: PlanChangeRow,
): Promise<void> {
  if (!row.fromSubscriptionId || !row.fromPaidPaymentId) return
  const result = await deps.gateway.getSubscription(row.fromSubscriptionId)
  const parsed = subscriptionViewSchema.safeParse(result.body)
  if (result.status !== 200 || !parsed.success) return
  const paid = parsed.data.billing.paidCycle?.paymentId ?? null
  if (paid !== null && paid !== row.fromPaidPaymentId)
    (deps.alert ?? deps.log)?.('funnel.plan_change.old_renewed_after_switch', {
      changeId: row.id,
      accountId: row.accountId,
      subscriptionId: row.fromSubscriptionId,
    })
}

/**
 * "Guardar o pedido" (seção 4.2, passo 1): a cotação de antes da trava tem de ser `scheduled` (a
 * anual da Comunidade vale pela do cartão OU pela do Pix); na trava do grupo, a linha `scheduling`
 * (um pedido aberto por conta: 409 `PLAN_CHANGE_OPEN`); FORA da trava, a assinatura antiga que
 * renova (ou com a cobrança em aberto) é cancelada NA HORA, para a Efí não cobrar a renovação que a
 * família pediu para trocar. Plano avulso: nada a cancelar.
 */
export async function schedulePlanChange(
  deps: FamilyPlanDeps,
  account: { userId: string; email: string; name: string },
  toOfferSlug: string,
): Promise<Response> {
  const now = deps.now?.() ?? new Date()
  const today = saoPauloDayKey(now)
  const offer = await targetOffer(deps.gateway, toOfferSlug)
  if (offer instanceof Response) return offer
  const facts = await readFamilyPlanFacts(deps.gateway, account.userId, {
    now,
    deadlineMs: deps.deadlineMs,
    eligibility: deps.codePlanEligibility,
  })
  const target = offerSummary(offer)
  const quotes = familyPlanQuotes({
    now,
    current: facts.current,
    target,
    codeEligibility: facts.eligibility.codePlan,
  })
  const chosen = [quotes.card, quotes.pix].find((quote) => quote?.mode === 'scheduled')
  const current = facts.current
  if (
    !chosen ||
    chosen.reason === null ||
    chosen.availableOn === null ||
    current.state !== 'active' ||
    !isFamilyPlanProductSku(target.productSku)
  )
    return quoteRefusal(chosen ?? quotes.card, facts, today)
  const billing = current.billing
  const subscription = billing.kind === 'subscription' ? billing : null
  const fromLead = subscription
    ? await subscriptionLead(deps.repo, subscription.subscriptionId, account.userId)
    : null
  const values: NewPlanChange = {
    accountId: account.userId,
    status: 'scheduling',
    mode: 'scheduled',
    reason: chosen.reason,
    fromSku: current.sku,
    toSku: target.productSku,
    fromOfferSlug: current.offerSlug,
    toOfferSlug: target.slug,
    toOfferId: target.id,
    fromKind: subscription ? 'subscription' : 'one-time',
    fromSubscriptionId: subscription?.subscriptionId ?? null,
    fromLeadId: fromLead?.id ?? null,
    fromPaidPaymentId: subscription?.paidCycle?.paymentId ?? null,
    fromPaidUntil: new Date(current.paidUntil),
    toPriceCents: target.priceCents,
    creditCents: 0,
    firstChargeCents: null,
    availableOn: chosen.availableOn,
    // A renovação da antiga para AGORA (regra adotada 25); a cobrança em aberto também encerra.
    oldCancel: subscription?.renewing ? 'pending' : 'not-needed',
    contactName: account.name.slice(0, 200),
    contactEmail: account.email.slice(0, 254),
  }
  const saved = await deps.store.withProductLock(
    account.userId,
    FAMILY_PLAN_CLAIM_KEY,
    async (unit): Promise<{ row: PlanChangeRow } | { conflict: string | null }> => {
      const open = await unit.planChanges.open()
      if (open) return { conflict: open.id }
      const row = await unit.planChanges.insert(values)
      return row ? { row } : { conflict: (await unit.planChanges.open())?.id ?? null }
    },
  )
  if (!('row' in saved))
    return planError('PLAN_CHANGE_OPEN', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_OPEN, {
      changeId: saved.conflict,
    })
  const row = saved.row
  deps.log?.('funnel.plan_change.scheduled', {
    changeId: row.id,
    accountId: row.accountId,
    reason: row.reason,
    oldCancel: row.oldCancel,
  })
  // Prazo curto (o pedido inteiro cabe nos 45 s da borda): estourou ou deu rede/5xx, a linha fica
  // `pending` e o ciclo termina; a tela já diz que a renovação para. Falha DEFINITIVA (404, 4xx): a
  // antiga continua renovando, então o pedido é fechado e a família recebe o erro.
  const done =
    row.oldCancel === 'pending'
      ? await cancelOldAndRecord(deps, row, now, {
          status: 'scheduled',
          failedStatus: 'canceled',
          timeoutMs: PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS,
        })
      : await deps.store.planChanges.transition(
          row.id,
          { status: ['scheduling'] },
          { status: 'scheduled' },
        )
  const fresh = done ?? (await deps.store.planChanges.get(row.id, account.userId)) ?? row
  if (fresh.oldCancel === 'failed')
    return planError(
      'PLAN_CHANGE_CANCEL_FAILED',
      // 424 e não 502: todo 5xx do funil conta no disjuntor da borda contra o serviço inteiro.
      424,
      PLAN_CHANGE_MESSAGES.PLAN_CHANGE_CANCEL_FAILED,
      {
        changeId: fresh.id,
      },
    )
  return json({ change: planChangeView(fresh) })
}

/**
 * "Mudar a escolha" (seção 4.2, passo 6): só em `scheduled`; troca o alvo e mantém o dia. O plano
 * pelo código confere a elegibilidade de novo. O motivo segue a cotação nova quando ela também é um
 * pedido guardado.
 */
export async function retargetPlanChange(
  deps: FamilyPlanDeps,
  account: { userId: string },
  changeId: string,
  toOfferSlug: string,
): Promise<Response> {
  const now = deps.now?.() ?? new Date()
  const row = await deps.store.planChanges.get(changeId, account.userId)
  const refusal = notScheduledRefusal(row)
  if (refusal || !row) return refusal ?? notFound()
  const offer = await targetOffer(deps.gateway, toOfferSlug)
  if (offer instanceof Response) return offer
  const target = offerSummary(offer)
  if (!isFamilyPlanProductSku(target.productSku)) return notFound()
  const facts = await readFamilyPlanFacts(deps.gateway, account.userId, {
    now,
    deadlineMs: deps.deadlineMs,
    eligibility: deps.codePlanEligibility,
  })
  if (target.productSku === CODE_PLAN_PRODUCT_SKU && facts.eligibility.codePlan !== 'yes')
    return facts.eligibility.codePlan === 'no'
      ? planError('CODE_PLAN_NOT_ELIGIBLE', 409, PLAN_CHANGE_MESSAGES.CODE_PLAN_NOT_ELIGIBLE)
      : unavailable('INSTITUTIONS_UNAVAILABLE')
  const quotes = familyPlanQuotes({
    now,
    current: facts.current,
    target,
    codeEligibility: facts.eligibility.codePlan,
  })
  const scheduled = [quotes.card, quotes.pix].find((quote) => quote?.mode === 'scheduled')
  const updated = await deps.store.planChanges.transition(
    row.id,
    { accountId: account.userId, status: ['scheduled'] },
    {
      toSku: target.productSku,
      toOfferSlug: target.slug,
      toOfferId: target.id,
      toPriceCents: target.priceCents,
      reason: scheduled?.reason ?? row.reason,
    },
  )
  if (!updated) return planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY)
  return json({ change: planChangeView(updated) })
}

/**
 * "Desistir da troca" (seção 4.2, passo 6): só em `scheduled`, sem chamar o payments. ⚠️ Não
 * desfaz o cancelamento da assinatura antiga (a Efí não reativa): a família assina de novo quando
 * quiser.
 */
export async function cancelPlanChange(
  deps: FamilyPlanDeps,
  account: { userId: string },
  changeId: string,
): Promise<Response> {
  const row = await deps.store.planChanges.get(changeId, account.userId)
  const refusal = notScheduledRefusal(row)
  if (refusal || !row) return refusal ?? notFound()
  const updated = await deps.store.planChanges.transition(
    row.id,
    { accountId: account.userId, status: ['scheduled'] },
    { status: 'canceled' },
  )
  if (!updated) return planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY)
  deps.log?.('funnel.plan_change.canceled', { changeId: row.id, accountId: row.accountId })
  return json({ change: planChangeView(updated) })
}

function notFound(): Response {
  return planError('PLAN_CHANGE_NOT_FOUND', 404, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_NOT_FOUND)
}

/** Mudar e desistir valem só em `scheduled`: em andamento é 409; encerrado ou de outra conta, 404. */
function notScheduledRefusal(row: PlanChangeRow | null): Response | null {
  if (!row) return notFound()
  if (row.status === 'scheduled') return null
  if (row.status === 'scheduling' || row.status === 'paying')
    return planError('PLAN_CHANGE_BUSY', 409, PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY)
  return notFound()
}

/** A ação `plan-change`: `schedule`, `retarget` ou `cancel`. */
export function handlePlanChange(
  deps: FamilyPlanDeps,
  account: { userId: string; email: string; name: string },
  data: PlanChangeData,
): Promise<Response> {
  if (data.op === 'schedule') return schedulePlanChange(deps, account, data.toOfferSlug)
  if (data.op === 'retarget')
    return retargetPlanChange(deps, account, data.changeId, data.toOfferSlug)
  return cancelPlanChange(deps, account, data.changeId)
}

// ── O `afterGrant`: concluir a troca depois de a nova ser paga ──────────────────────────────

/**
 * O passo depois da concessão (seção 4.1, passo 6), composto com a confirmação das inscrições
 * (`composeAfterGrant`). Acha a troca `paying` desta compra e a conclui ATÔMICA (`completed`: só uma
 * chamada vence, o webhook e a consulta da tela podem chegar juntos); na troca na hora, cancela a
 * assinatura antiga (`PLAN_CHANGE`). O pedido guardado já cancelou a antiga no pedido: só repete se
 * aquele cancelamento ficou `pending`.
 *
 * ⚠️ Falha ao cancelar NÃO lança (a família não fica presa em "processando"): sai como erro
 * alertável e o ciclo repete por 48 h. Pagamento que chega depois de a troca ter sido devolvida
 * pelo ciclo (26 h) ainda conclui a troca pela compra deste lead (`funnel.plan_change.late_payment`).
 */
export function makeCompletePlanChanges(
  deps: CompletePlanChangesDeps,
): (lead: Lead) => Promise<void> {
  return async (lead) => {
    const now = deps.now?.() ?? new Date()
    let row = await deps.store.planChanges.completeForLead(lead.id, now)
    if (!row) {
      const late = await deps.store.planChanges.byNewLead(lead.id)
      if (
        !late ||
        (late.status !== 'scheduled' && late.status !== 'canceled') ||
        lead.offerRef !== late.toOfferSlug
      )
        return
      row = await deps.store.planChanges.transition(
        late.id,
        { status: [late.status] },
        {
          status: 'completed',
          completedAt: now,
          // A troca na hora devolvida tinha deixado a antiga de lado: a família pediu a troca e a
          // nova foi paga, então a antiga é cancelada agora.
          ...(late.mode === 'now' && late.fromSubscriptionId && late.oldCancel === 'not-needed'
            ? { oldCancel: 'pending' as const }
            : {}),
        },
      )
      ;(deps.alert ?? deps.log)?.('funnel.plan_change.late_payment', {
        changeId: late.id,
        accountId: late.accountId,
        leadId: lead.id,
        from: late.status,
      })
      if (!row) return
    }
    deps.log?.('funnel.plan_change.completed', {
      changeId: row.id,
      accountId: row.accountId,
      mode: row.mode,
      oldCancel: row.oldCancel,
    })
    if (row.oldCancel === 'pending' && row.fromSubscriptionId) {
      try {
        await cancelOldAndRecord(deps, row, now, {
          timeoutMs: deps.cancelTimeoutMs ?? PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS,
        })
      } catch (error) {
        ;(deps.alert ?? deps.log)?.('funnel.plan_change.old_cancel_attempt_failed', {
          changeId: row.id,
          accountId: row.accountId,
          subscriptionId: row.fromSubscriptionId,
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
  }
}

// ── Textos e termos ─────────────────────────────────────────────────────────────────────────

/**
 * O Termo do perfil extra no mini checkout (seção 6.6): a oferta do perfil extra não tem
 * `checkoutTerms` nem página no registry. Só no público Kids. `null` = não é o perfil extra.
 */
export function extraProfileTermsFor(
  offer: { product: { sku: string } },
  audience: 'kids' | 'adult',
  publicUrl: string,
): CheckoutTerms | null {
  if (audience !== 'kids' || !isExtraProfileOffer(offer)) return null
  return {
    url: new URL(EXTRA_PROFILE_TERMS_PATH, publicUrl).href,
    version: EXTRA_PROFILE_TERMS_VERSION,
  }
}

/** O SKU de um plano do grupo como o nome que a família lê ("plano de R$ 97", "plano pelo código"). */
export function planDisplayName(
  sku: string,
  communityMonthlyCents: number | null,
  formatPrice: (cents: number) => string,
): string {
  if (sku === CODE_PLAN_PRODUCT_SKU) return 'plano pelo código'
  return communityMonthlyCents ? `plano de ${formatPrice(communityMonthlyCents)}` : 'plano completo'
}
