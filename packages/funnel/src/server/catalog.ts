import {
  isOfferPaymentMethodList,
  type OfferPaymentMethod,
  type PurchaseFulfillmentSnapshot,
  PurchaseFulfillmentSnapshotSchema,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { GatewayClient } from '../lib/gateway-client'

export type CatalogPricingMode = 'one_time' | 'subscription'
export type CatalogAccessMode = 'lifetime' | 'fixed' | 'billing_cycle'
export type CatalogAccessDurationUnit = 'days' | 'months'
export type CatalogLog = (event: string, meta?: Record<string, unknown>) => void

/**
 * Acesso ao catálogo (@sistemazero/catalog) via gateway. O catálogo é a FONTE DA
 * VERDADE do preço e do que está incluído. O valor cobrado no checkout vem SEMPRE
 * da cotação (servidor, autoritativo) — nunca de preço vindo do cliente.
 */

/** Resumo da oferta ativa para exibição (preço, inclusos, condições). */
export interface CatalogOfferView {
  offerId: string
  slug: string
  name: string
  priceCents: number
  compareAtPriceCents: number | null
  currency: string
  guaranteeDays: number | null
  installmentsMax: number | null
  productName: string
  /** SKU do produto da oferta: a página que a vende é a do mesmo produto (25/11/2026). */
  productSku: string
  /** Opt-in (de `offer.content.allowsCoupon`): se o checkout deve exibir o cupom. */
  allowsCoupon: boolean
  /** `one_time` (pagamento único) ou `subscription` (recorrente). */
  pricingMode: CatalogPricingMode
  /** Regra de validade do acesso, publicada pelo catálogo junto com o preço. */
  accessMode: CatalogAccessMode
  accessDurationValue: number | null
  accessDurationUnit: CatalogAccessDurationUnit | null
  /** Periodicidade da assinatura em meses (mensal=1, anual=12); null em one_time. */
  billingIntervalMonths: number | null
  /** Oferta IRMÃ do alternador mensal↔anual (de `content.altOffer`); null = sem alternador. */
  altOffer: { slug: string; label: string | null } | null
  /**
   * `content.pageSellable` (25/11/2026): a oferta pode ser vendida na página do produto pelo
   * `?oferta=` (além da principal e da irmã do alternador). Oferta de presente fica sem a marca.
   */
  pageSellable: boolean
  /**
   * `content.paymentMethods` (29/11/2026, Famílias e Escolas, lote 13): só estes meios de
   * pagamento; `null` = todos os de hoje. Os handlers de cobrança conferem ANTES de criar a
   * cobrança (página e mini checkout passam por eles).
   */
  paymentMethods: OfferPaymentMethod[] | null
  includes: { name: string; isPrimary: boolean }[]
}

/**
 * Plano de assinatura exibido na PÁGINA DE VENDAS (principal + irmã do alternador,
 * já resolvidos pela rota da oferta). `intervalMonths` 1 = mensal, 12 = anual; o
 * body normaliza por intervalo (sem assumir qual das duas é a principal da env).
 */
export interface OfferPlan {
  slug: string
  priceCents: number
  intervalMonths: number | null
  label: string | null
}
export interface OfferPlans {
  main: OfferPlan
  alt: OfferPlan | null
}

export interface ResolvedCharge {
  purchaseFulfillment: PurchaseFulfillmentSnapshot
  amountInCents: number
  offerId: string
  offerSlug: string
  couponCode: string | null
  listPriceCents: number
  discountCents: number
  currency: 'BRL'
  pricingMode: CatalogPricingMode
  billingIntervalMonths: number | null
  guaranteeDays: number | null
  accessMode: CatalogAccessMode
  accessDurationValue: number | null
  accessDurationUnit: CatalogAccessDurationUnit | null
}

export type ChargeResolution =
  | ({ ok: true } & ResolvedCharge)
  | { ok: false; status: number; code: string; message: string }

/** Cotação para PREVIEW na UI (cupom): preço cheio, desconto e final. */
export interface QuotePreview {
  ok: boolean
  priceCents: number
  discountCents: number
  finalPriceCents: number
  couponCode: string | null
  code?: string
  message?: string
}

/**
 * Resolve o valor AUTORITATIVO a cobrar (preço da oferta ativa, com cupom opcional).
 * Cupom informado mas inválido → erro 422 (o usuário vê "cupom inválido"); catálogo
 * fora/oferta inexistente → 502.
 */
export async function resolveCharge(
  gateway: Pick<GatewayClient, 'purchaseQuote'>,
  offerSlug: string,
  couponCode?: string,
): Promise<ChargeResolution> {
  const code = couponCode?.trim() || undefined
  const { status, body } = await gateway.purchaseQuote(offerSlug, code)
  if (status === 200) {
    const q = body as {
      purchaseFulfillment?: unknown
      offerId?: unknown
      offerSlug?: unknown
      priceCents?: unknown
      discountCents?: unknown
      finalPriceCents?: unknown
      currency?: unknown
      pricingMode?: unknown
      billingIntervalMonths?: unknown
      guaranteeDays?: unknown
      accessMode?: unknown
      accessDurationValue?: unknown
      accessDurationUnit?: unknown
      coupon?: { code?: string } | null
    }
    const pricingMode = parsePricingMode(q.pricingMode)
    const fulfillment = PurchaseFulfillmentSnapshotSchema.safeParse(q.purchaseFulfillment)
    const offerId = IdentityUuidSchema.safeParse(q.offerId)
    const accessPolicy = parseAccessPolicy(
      q as unknown as Record<string, unknown>,
      pricingMode ?? 'one_time',
    )
    const coupon = parseQuotedCoupon(q.coupon)
    const billingIntervalMonths =
      q.billingIntervalMonths === null ||
      (Number.isInteger(q.billingIntervalMonths) && (q.billingIntervalMonths as number) > 0)
        ? (q.billingIntervalMonths as number | null)
        : undefined
    const guaranteeDays =
      q.guaranteeDays === null ||
      (Number.isInteger(q.guaranteeDays) && (q.guaranteeDays as number) > 0)
        ? (q.guaranteeDays as number | null)
        : undefined
    if (
      !fulfillment.success ||
      !offerId.success ||
      fulfillment.data.offerId !== offerId.data ||
      fulfillment.data.offerSlug !== q.offerSlug ||
      typeof q.offerId !== 'string' ||
      !q.offerId ||
      typeof q.offerSlug !== 'string' ||
      !q.offerSlug ||
      !positiveInteger(q.priceCents) ||
      !nonNegativeInteger(q.discountCents) ||
      !positiveInteger(q.finalPriceCents) ||
      q.priceCents - q.discountCents !== q.finalPriceCents ||
      coupon === undefined ||
      (q.discountCents > 0 && coupon === null) ||
      Boolean(code) !== Boolean(coupon) ||
      (code !== undefined && coupon !== null && coupon.toUpperCase() !== code.toUpperCase()) ||
      q.currency !== 'BRL' ||
      !pricingMode ||
      !accessPolicy ||
      billingIntervalMonths === undefined ||
      guaranteeDays === undefined ||
      (pricingMode === 'one_time' && billingIntervalMonths !== null) ||
      (pricingMode === 'subscription' && billingIntervalMonths === null)
    ) {
      return {
        ok: false,
        status: 502,
        code: 'CATALOG_ERROR',
        message: 'Resposta inválida do catálogo.',
      }
    }
    return {
      ok: true,
      purchaseFulfillment: fulfillment.data,
      amountInCents: q.finalPriceCents,
      offerId: offerId.data,
      offerSlug: q.offerSlug,
      couponCode: coupon,
      listPriceCents: q.priceCents,
      discountCents: q.discountCents,
      currency: q.currency,
      pricingMode,
      billingIntervalMonths,
      guaranteeDays,
      ...accessPolicy,
    }
  }
  const errorCode = readErrorCode(body)
  // Oferta pausada/arquivada/fora da janela: o catálogo recusa a cotação (gate de
  // cobrança). Não é erro de cupom nem falha de infra — é "venda indisponível".
  if (errorCode === 'OFFER_NOT_AVAILABLE') {
    return {
      ok: false,
      status: 409,
      code: 'OFFER_UNAVAILABLE',
      message: 'Esta oferta não está disponível no momento.',
    }
  }
  if (code && status < 500 && status !== 401 && status !== 403 && errorCode !== 'OFFER_NOT_FOUND') {
    return { ok: false, status: 422, code: 'INVALID_COUPON', message: couponMessage(errorCode) }
  }
  return {
    ok: false,
    status: 502,
    code: 'CATALOG_ERROR',
    message: 'Não foi possível obter o preço da oferta.',
  }
}

function parseQuotedCoupon(value: unknown): string | null | undefined {
  if (value === null) return null
  if (!value || typeof value !== 'object') return undefined
  const code = (value as { code?: unknown }).code
  return typeof code === 'string' && code ? code : undefined
}

function positiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0
}

function nonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0
}

/** Cotação de PREVIEW (endpoint do cupom na UI). Cupom inválido → ok:false + message. */
export async function quotePreview(
  gateway: GatewayClient,
  offerSlug: string,
  couponCode?: string,
): Promise<{ status: number; preview: QuotePreview } | { status: number; error: string }> {
  const code = couponCode?.trim() || undefined
  const { status, body } = await gateway.quoteOffer(offerSlug, code)
  if (status === 200) {
    const q = body as {
      priceCents?: unknown
      discountCents?: unknown
      finalPriceCents?: unknown
      coupon?: { code?: string } | null
    }
    const coupon = parseQuotedCoupon(q.coupon)
    if (
      !positiveInteger(q.priceCents) ||
      !nonNegativeInteger(q.discountCents) ||
      !positiveInteger(q.finalPriceCents) ||
      q.priceCents - q.discountCents !== q.finalPriceCents ||
      coupon === undefined ||
      (q.discountCents > 0 && coupon === null) ||
      Boolean(code) !== Boolean(coupon) ||
      (code !== undefined && coupon !== null && coupon.toUpperCase() !== code.toUpperCase())
    ) {
      return { status: 502, error: 'Não foi possível cotar a oferta.' }
    }
    return {
      status: 200,
      preview: {
        ok: true,
        priceCents: q.priceCents,
        discountCents: q.discountCents,
        finalPriceCents: q.finalPriceCents,
        couponCode: coupon,
      },
    }
  }
  const errorCode = readErrorCode(body)
  const errorMessage = readErrorMessage(body)
  if (status >= 500 || status === 401 || status === 403) {
    return { status: 502, error: 'Não foi possível validar o cupom agora.' }
  }
  if (errorCode === 'OFFER_NOT_AVAILABLE') {
    return { status: 409, error: 'Esta oferta não está disponível no momento.' }
  }
  if (code && errorCode !== 'OFFER_NOT_FOUND') {
    return {
      status: 200,
      preview: {
        ok: false,
        priceCents: 0,
        discountCents: 0,
        finalPriceCents: 0,
        couponCode: null,
        code: errorCode ?? 'INVALID_COUPON',
        message: couponMessage(errorCode, errorMessage),
      },
    }
  }
  return { status: 502, error: 'Não foi possível cotar a oferta.' }
}

// Cache simples da oferta ativa (exibição), isolado por slug. TTL curto — dados
// de catálogo mudam raramente. O isolamento por oferta evita servir preço/copy de
// outro funil quando o catálogo falha para um slug específico.
const offerCache = new Map<string, { view: CatalogOfferView; at: number }>()

/** Limpa o cache da oferta ativa (hook de TESTE — configs por slug mudam entre casos). */
export function clearOfferCache(): void {
  offerCache.clear()
}

/**
 * Busca a oferta ativa (com cache TTL). Em falha do catálogo, serve a última
 * conhecida (stale) ou null — a página de checkout cai para os rótulos do env.
 */
export async function getActiveOffer(
  gateway: Pick<GatewayClient, 'getOffer'>,
  offerSlug: string,
  opts?: { ttlMs?: number; now?: number; log?: CatalogLog },
): Promise<CatalogOfferView | null> {
  const ttlMs = opts?.ttlMs ?? 60_000
  const now = opts?.now ?? Date.now()
  const cached = offerCache.get(offerSlug)
  if (cached && now - cached.at < ttlMs) {
    return cached.view
  }
  const { status, body } = await gateway.getOffer(offerSlug)
  if (status !== 200) return cached?.view ?? null
  const view = parseCatalogOffer(body, { log: opts?.log })
  if (!view) {
    // Uma resposta autoritativa 200 dizendo que a oferta está indisponível ou
    // incoerente não pode ressuscitar a cópia antiga. Falha transitória (status
    // não-200) continua usando stale acima.
    offerCache.delete(offerSlug)
    return null
  }
  offerCache.set(offerSlug, { view, at: now })
  return view
}

export function parseCatalogOffer(
  body: unknown,
  opts?: { log?: CatalogLog },
): CatalogOfferView | null {
  if (!body || typeof body !== 'object') return null
  const o = body as Record<string, unknown>
  if (typeof o.id !== 'string' || typeof o.priceCents !== 'number') return null
  if (o.isAvailable !== true) return null
  const pricingMode = parsePricingMode(o.pricingMode)
  if (!pricingMode) return null
  const accessPolicy = parseAccessPolicy(o, pricingMode, opts?.log)
  if (!accessPolicy) return null
  const product = (o.product ?? {}) as Record<string, unknown>
  const content = (o.content ?? {}) as Record<string, unknown>
  const includesRaw = Array.isArray(o.includes) ? (o.includes as Record<string, unknown>[]) : []
  const altRaw = (content.altOffer ?? null) as Record<string, unknown> | null
  const altOffer =
    altRaw && typeof altRaw === 'object' && typeof altRaw.slug === 'string' && altRaw.slug
      ? { slug: altRaw.slug, label: typeof altRaw.label === 'string' ? altRaw.label : null }
      : null
  // Lote 13: a lista de meios é regra de DINHEIRO. Ausente = todos (as ofertas de hoje); presente e
  // fora do formato = a oferta não é lida (falha fechada: nunca cobrar num meio que ela recusa).
  let paymentMethods: OfferPaymentMethod[] | null = null
  if (content.paymentMethods !== undefined && content.paymentMethods !== null) {
    if (!isOfferPaymentMethodList(content.paymentMethods)) return null
    paymentMethods = [...content.paymentMethods]
  }
  return {
    offerId: o.id,
    slug: typeof o.slug === 'string' ? o.slug : '',
    name: typeof o.name === 'string' ? o.name : '',
    priceCents: o.priceCents,
    compareAtPriceCents: typeof o.compareAtPriceCents === 'number' ? o.compareAtPriceCents : null,
    currency: typeof o.currency === 'string' ? o.currency : 'BRL',
    guaranteeDays: typeof o.guaranteeDays === 'number' ? o.guaranteeDays : null,
    installmentsMax: typeof o.installmentsMax === 'number' ? o.installmentsMax : null,
    productName: typeof product.name === 'string' ? product.name : '',
    productSku: typeof product.sku === 'string' ? product.sku : '',
    allowsCoupon: content.allowsCoupon === true,
    pricingMode,
    ...accessPolicy,
    billingIntervalMonths:
      typeof o.billingIntervalMonths === 'number' ? o.billingIntervalMonths : null,
    altOffer,
    pageSellable: content.pageSellable === true,
    paymentMethods,
    includes: includesRaw.map((i) => ({
      name: typeof i.name === 'string' ? i.name : '',
      isPrimary: i.isPrimary === true,
    })),
  }
}

function parsePricingMode(value: unknown): CatalogPricingMode | null {
  return value === 'one_time' || value === 'subscription' ? value : null
}

function parseAccessPolicy(
  offer: Record<string, unknown>,
  pricingMode: CatalogPricingMode,
  log?: CatalogLog,
): Pick<CatalogOfferView, 'accessMode' | 'accessDurationValue' | 'accessDurationUnit'> | null {
  const hasMode = Object.hasOwn(offer, 'accessMode')
  const hasDurationValue = Object.hasOwn(offer, 'accessDurationValue')
  const hasDurationUnit = Object.hasOwn(offer, 'accessDurationUnit')

  if (!hasMode) {
    // Compatibilidade de deploy: o catálogo antigo não enviava nenhum dos três
    // campos. Resposta parcial não é legado válido e falha fechada.
    if (hasDurationValue || hasDurationUnit) return null
    const fallbackAccessMode: CatalogAccessMode =
      pricingMode === 'subscription' ? 'billing_cycle' : 'lifetime'
    const warn =
      log ??
      ((event: string, meta?: Record<string, unknown>) => {
        console.warn(event, meta ?? {})
      })
    warn('catalog.offer_access_policy_legacy_fallback', {
      offerId: offer.id,
      offerSlug: typeof offer.slug === 'string' ? offer.slug : '',
      pricingMode,
      fallbackAccessMode,
    })
    return {
      accessMode: fallbackAccessMode,
      accessDurationValue: null,
      accessDurationUnit: null,
    }
  }

  const accessMode = offer.accessMode
  const durationValue = offer.accessDurationValue
  const durationUnit = offer.accessDurationUnit
  if (accessMode === 'billing_cycle') {
    return pricingMode === 'subscription' && durationValue === null && durationUnit === null
      ? { accessMode, accessDurationValue: null, accessDurationUnit: null }
      : null
  }
  if (accessMode === 'lifetime') {
    return pricingMode === 'one_time' && durationValue === null && durationUnit === null
      ? { accessMode, accessDurationValue: null, accessDurationUnit: null }
      : null
  }
  if (accessMode !== 'fixed' || pricingMode !== 'one_time') return null
  if (!Number.isInteger(durationValue) || (durationValue as number) <= 0) return null
  if (durationUnit !== 'days' && durationUnit !== 'months') return null
  return {
    accessMode,
    accessDurationValue: durationValue as number,
    accessDurationUnit: durationUnit,
  }
}

function couponMessage(code: string | null, detail?: string | null): string {
  if (code === 'COUPON_EXPIRED')
    return 'Este cupom expirou. Você ainda pode comprar pelo preço normal.'
  switch (code) {
    case 'COUPON_EXHAUSTED':
      return 'Os resgates disponíveis para este evento terminaram.'
    case 'COUPON_NOT_APPLICABLE':
      return detail?.toLowerCase().includes('expir')
        ? 'A validade deste cupom terminou.'
        : 'Este cupom não está disponível para esta compra agora. Você pode continuar pelo preço normal.'
    default:
      return 'Não encontramos esse cupom para esta oferta. Confira o código.'
  }
}

function readErrorCode(body: unknown): string | null {
  if (body && typeof body === 'object' && 'error' in body) {
    const err = (body as { error?: unknown }).error
    if (err && typeof err === 'object' && 'code' in err) {
      const code = (err as { code?: unknown }).code
      if (typeof code === 'string') return code
    }
  }
  return null
}

function readErrorMessage(body: unknown): string | null {
  if (body && typeof body === 'object' && 'error' in body) {
    const err = (body as { error?: unknown }).error
    if (err && typeof err === 'object' && 'message' in err) {
      const message = (err as { message?: unknown }).message
      if (typeof message === 'string') return message
    }
  }
  return null
}

/** Marca um uso do cupom (best-effort, na confirmação). Erros são engolidos. */
export async function redeemCouponBestEffort(
  gateway: GatewayClient,
  couponCode: string | null,
  idempotencyKey?: string,
  log?: (msg: string, meta?: Record<string, unknown>) => void,
): Promise<void> {
  if (!couponCode) return
  try {
    const { status } = await gateway.redeemCoupon(couponCode, idempotencyKey)
    log?.('coupon.redeem', { couponCode, idempotencyKey, status })
  } catch {
    /* contagem de uso é best-effort; o desconto já foi aplicado na cobrança */
  }
}

/** Lê um `couponCode` opcional de um corpo JSON arbitrário. */
export function readCouponCode(body: unknown): string | undefined {
  if (body && typeof body === 'object' && 'couponCode' in body) {
    const code = (body as { couponCode?: unknown }).couponCode
    if (typeof code === 'string' && code.trim()) return code.trim()
  }
  return undefined
}
