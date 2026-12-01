import { type OfferPaymentMethod, offerAllowsPaymentMethod } from '@sistemazero/core/commerce'
import type { PlanChangeCreditInput } from '@sistemazero/core/family-plan'
import {
  PAYMENT_ORIGIN_CODE_KEY,
  PAYMENT_ORIGIN_PLACE_KEY,
  PAYMENT_ORIGIN_SOURCE_KEY,
  sanitizeOriginSource,
} from '@sistemazero/core/referrals'
import { AcceptedPurchaseConflictError, acceptedPurchaseId } from './accepted-purchase'
import type {
  AcceptedPaymentNotice,
  AcceptedPurchaseDeliveryAuthority,
} from './accepted-purchase-delivery'
import { executeCheckoutPlan } from './checkout-dispatch'
import { runPostPayment } from './checkout-fulfillment'
import type { CheckoutPlan } from './checkout-plan'
import { reserveCheckoutPurchaseContract } from './checkout-purchase-contract'

export { runPostPayment } from './checkout-fulfillment'

import type { FunnelRepo, Lead, LeadUpdate } from '../db/repo'
import { type FunnelOfferContract, getFunnelByKey } from '../funnels/registry'
import {
  type AddressFormInput,
  BoletoFormSchema,
  CardChargeSchema,
  type CheckoutContactInput,
  fieldErrors,
  PixChargeSchema,
  pathErrors,
  SubscriptionChargeSchema,
} from '../lib/checkout-schema'
import type { GatewayClient } from '../lib/gateway-client'
import { json, jsonError, safeJson } from '../lib/http'
import {
  originCookieValue,
  originFromRequest,
  sameOrigin,
  sanitizeLeadOrigin,
} from '../lib/lead-origin'
import { getLeadId } from '../lib/lead-session'
import {
  type CatalogOfferView,
  getActiveOffer,
  quotePreview,
  readCouponCode,
  redeemCouponBestEffort,
  resolveCharge,
} from './catalog'
import { checkOfferContract } from './offer-contract'
import { isPageOffer } from './page-offer'
import { paymentApprovedAt } from './payment-approved-at'
import { applyPaymentContextToLead } from './payment-context'
import {
  createPurchasedOfferSnapshot,
  InvalidPurchasedOfferSnapshotError,
  purchasedOfferFingerprint,
  termsVersionForFunnel,
} from './purchased-offer-snapshot'

/** Oferta resolvida (slug/nome/sku) que o checkout cobra para um dado funil. */
export interface ResolvedOffer {
  offerSlug: string
  productName: string
  productSku: string
  offerContract?: FunnelOfferContract
}

export interface CheckoutDeps {
  /** Identificador resolvido por entrada S2S autenticada; ausente mantém o cookie do funil. */
  leadId?: string
  termsVersion?: string
  expectedPriceCents?: number
  /**
   * Lote 15 (troca na hora, mini checkout da conta): a PRIMEIRA cobrança da assinatura nova, já com
   * o crédito do período pago do plano trocado (`planTargetQuote` do core). Só no
   * `prepareSubscription`: recusa cupom, confere o `expectedPriceCents` contra ela e manda
   * `firstChargeAmountInCents` só quando é menor que o preço (o payments exige estritamente menor).
   */
  planChangeCredit?: PlanChangeCreditInput
  firstChargeCents?: number
  /** Lote 15: o id da troca (`funil.plan_changes`), no metadata da cobrança (`planChangeId`). */
  planChangeId?: string
  /** Lote 15 (renovação antecipada dos 6 meses, no Pix ou no cartão): vai ao retrato da compra. */
  stackOnActiveSameOffer?: boolean
  repo: FunnelRepo
  gateway: GatewayClient
  /** Complete financially verified delivery for accepted contracts; no legacy fallback. */
  deliverAcceptedPurchase?: (
    notice: AcceptedPaymentNotice,
    authority: AcceptedPurchaseDeliveryAuthority,
  ) => Promise<void>
  /**
   * Resolve a oferta a cobrar a partir do funil do lead (`leads.funnel`). `null`
   * (lead legado/sem funil) cai no funil default/env. Permite vender mais de um
   * produto sem trocar o handler — o slug do preço autoritativo sai daqui.
   */
  /** A oferta PRINCIPAL da página do lead (catálogo); null = página sem oferta principal. */
  resolveOffer(funnel: string | null): ResolvedOffer | null | Promise<ResolvedOffer | null>
  /**
   * Registra o comprador no IdP após o pagamento confirmado. Best-effort nos
   * caminhos de polling/cartão (o webhook é o backstop durável). Opcional para
   * não exigir mudança em chamadas/testes antigos.
   */
  fulfill?: (lead: Lead) => Promise<void>
  /**
   * Concede o acesso na área de membros após o registro. Best-effort nos caminhos
   * de polling/cartão (o webhook é o backstop durável) — roda DEPOIS do `fulfill`
   * (relê o lead p/ o `buyer_user_id` recém-gravado). Idempotente do lado do members.
   */
  grantMembers?: (lead: Lead) => Promise<void>
  /**
   * Boas-vindas (e-mail + WhatsApp) com o link de definir senha. Best-effort nos
   * caminhos síncronos (cartão/polling), espelhando o webhook — o handler nunca
   * lança e o messaging deduplica por Idempotency-Key, então o replay do webhook
   * NÃO duplica as mensagens.
   */
  sendWelcome?: (lead: Lead) => Promise<void>
  /**
   * Log de diagnóstico (status+code+message do gateway em falha de pagamento —
   * antes o 502 genérico engolia o erro real). Opcional p/ não exigir mudança em
   * chamadas/testes antigos; injetado pela rota (handler permanece puro).
   */
  log?: (msg: string, meta?: Record<string, unknown>) => void
}

interface PixData {
  txid: string
  copiaECola: string
  imagemQrcodeBase64?: string
  expiresAt: string | null
}
interface BoletoData {
  barcode: string
  digitableLine: string
  pdfUrl: string
  expiresAt: string | null
}
interface CardData {
  brand: string
  last4: string
  installments: number
}
interface PaymentView {
  id: string
  status: string
  paidAt?: string | null
  pix?: PixData | null
  boleto?: BoletoData | null
  card?: CardData | null
}

/** Normaliza o endereço validado para o formato do payments (omite complemento vazio). */
function cleanAddress(a: AddressFormInput): Record<string, string> {
  const out: Record<string, string> = {
    street: a.street,
    number: a.number,
    neighborhood: a.neighborhood,
    zipcode: a.zipcode.replace(/\D/g, ''),
    city: a.city,
    state: a.state.toUpperCase(),
  }
  const complement = a.complement?.trim()
  if (complement) out.complement = complement
  return out
}

/**
 * Metadata comum das cobranças (rastreia origem/lead/oferta no payments e no recibo). Com
 * `withOrigin`, leva as chaves planas da origem que o referrals lê para gravar a aquisição
 * (`origemCodigo`, `origemLugar`, `origemFonte`). O boleto vai sem elas: a chave de
 * idempotência dele é fixa por lead, e uma origem nova mudaria o payload (409 no reenvio).
 */
function leadMetadata(
  lead: Lead,
  sku: string,
  charge: { offerId: string; couponCode: string | null },
  withOrigin = true,
): Record<string, unknown> {
  const meta: Record<string, unknown> = {
    leadId: lead.id,
    sku,
    offerId: charge.offerId,
    nome: lead.nome,
    email: lead.email,
    telefone: lead.telefone,
  }
  if (lead.memberContext) {
    meta.accountUserId = lead.memberContext.accountId
    meta.billingAudience = lead.memberContext.audience
    meta.billingAudienceSource = 'member-commerce-v1'
    meta.commerceOrigin = lead.memberContext.origin
  }
  // Authority is the registered server-side lead origin, never a browser field,
  // product label, SKU prefix or the current default funnel for legacy purchases.
  const funnel = getFunnelByKey(lead.funnel)
  if (funnel && !lead.memberContext) {
    meta.billingAudience = funnel.audience === 'kids' ? 'kids' : 'adult'
    meta.billingAudienceSource = 'funnel-registry-v1'
    meta.billingFunnelKey = funnel.key
  }
  if (charge.couponCode) meta.couponCode = charge.couponCode
  if (withOrigin) {
    const origin = sanitizeLeadOrigin(lead.origin)
    if (origin?.code) meta[PAYMENT_ORIGIN_CODE_KEY] = origin.code
    if (origin?.place) meta[PAYMENT_ORIGIN_PLACE_KEY] = origin.place
    const source = sanitizeOriginSource(lead.attribution?.utmSource)
    if (source) meta[PAYMENT_ORIGIN_SOURCE_KEY] = source
  }
  return meta
}

/**
 * A origem do cookie (último link de indicação ou botão da plataforma) passa ao lead antes da
 * cobrança: é ela que vai ao metadata. Sem cookie, fica a que o lead já tinha.
 */
async function syncLeadOrigin(deps: CheckoutDeps, lead: Lead, request: Request): Promise<Lead> {
  const fromCookie = originFromRequest(request)
  if (!fromCookie || sameOrigin(fromCookie, sanitizeLeadOrigin(lead.origin))) return lead
  await deps.repo.updateLead(lead.id, { origin: fromCookie })
  return { ...lead, origin: fromCookie }
}

/** Extrai o envelope de erro do gateway/payments (`{ error: { code, message } }`). */
function gatewayError(body: unknown): { code?: string; message?: string } {
  const e = (body as { error?: { code?: string; message?: string } } | null)?.error
  return { code: e?.code, message: e?.message }
}

/**
 * Falha na criação do pagamento via gateway: LOGA o erro real (status/code/message
 * — antes era engolido pelo 502 genérico) e distingue a cobrança ainda em
 * processamento (`409 IDEMPOTENCY_IN_FLIGHT` do payments — ex.: retry logo após um
 * timeout da Efí, enquanto a reserva de idempotência não expira) do erro genérico:
 * a UI orienta "aguarde" + re-tenta sozinha em vez de pintar erro.
 */
function paymentCreateError(
  deps: CheckoutDeps,
  ctx: { event: string; leadId: string; waitMessage: string; failMessage: string },
  status: number,
  body: unknown,
): Response {
  const { code, message } = gatewayError(body)
  deps.log?.(ctx.event, { leadId: ctx.leadId, status, code, message })
  if (status === 409 && code === 'IDEMPOTENCY_IN_FLIGHT') {
    return jsonError(ctx.waitMessage, 409, 'PAYMENT_IN_PROGRESS')
  }
  return jsonError(ctx.failMessage, 502, 'GATEWAY_ERROR')
}

/**
 * Persiste o contexto do checkout no lead: a OFERTA vendida (`offerRef`, p/ a
 * concessão de acesso usar a oferta certa em vez do env estático) + o cupom
 * aplicado. Roda nos 3 métodos de pagamento. O cupom é SEMPRE sobrescrito
 * (null limpa): re-cotação sem cupom não pode deixar o cupom velho no lead.
 * (O redeem da confirmação lê o cupom POR COBRANÇA em `lead_payments` — aqui é
 * só o contexto do último checkout, exibição/diagnóstico.)
 */
async function persistCheckoutContext(
  deps: CheckoutDeps,
  leadId: string,
  offerSlug: string,
  couponCode: string | null,
): Promise<void> {
  const set: LeadUpdate = { offerRef: offerSlug, couponCode }
  await deps.repo.updateLead(leadId, set)
}

/**
 * Persiste os "Dados pessoais" do checkout no lead (nome/e-mail/CPF — fonte de
 * verdade do que foi enviado à Efí) e devolve o lead mesclado, para a cobrança
 * e a metadata usarem o contato FRESCO em vez do estado anterior do banco.
 */
async function applyContact(
  deps: CheckoutDeps,
  lead: Lead,
  contact: CheckoutContactInput,
): Promise<Lead> {
  const document = contact.cpf.replace(/\D/g, '')
  // O checkout é a FONTE DA VERDADE do contato: grava nome/e-mail/telefone/CPF do
  // form no lead a cada envio (preenche o que estava em branco e corrige o resto).
  await deps.repo.updateLead(lead.id, {
    nome: contact.nome,
    email: contact.email,
    telefone: contact.telefone,
    document,
  })
  return {
    ...lead,
    nome: contact.nome,
    email: contact.email,
    telefone: contact.telefone,
    document,
  }
}

/** Resposta 400 com os erros de validação achatados por caminho (`contact.cpf`…). */
function invalidBody(error: Parameters<typeof pathErrors>[0]): Response {
  return json(
    { error: { code: 'BAD_REQUEST', message: 'Dados inválidos.' }, fields: pathErrors(error) },
    400,
  )
}

/** Oferta escolhida no checkout (alternador mensal↔anual validado no servidor). */
type ChosenOffer =
  | {
      ok: true
      offerSlug: string
      productName: string
      productSku: string
      /** View do catálogo da oferta ESCOLHIDA (modo/intervalo); null = catálogo fora. */
      offer: CatalogOfferView | null
      offerContract?: FunnelOfferContract
    }
  | { ok: false; response: Response }

/**
 * Resolve a oferta que o checkout vai cobrar: a PRINCIPAL do funil ou, quando o
 * corpo traz `offerSlug`, a oferta IRMÃ do alternador — validada contra o link
 * `content.altOffer` da principal (ANTI-FORJA: um slug qualquer no corpo não
 * cobra uma oferta não linkada; forjado → 400). O nome exibido/na cobrança da
 * irmã vem do catálogo (a principal usa o nome do funil, como sempre).
 */
async function resolveChosenOffer(
  deps: Pick<CheckoutDeps, 'gateway' | 'resolveOffer' | 'log'>,
  funnel: string | null,
  requestedSlug: string | undefined,
): Promise<ChosenOffer> {
  const principal = await deps.resolveOffer(funnel)
  if (!principal)
    return {
      ok: false,
      response: jsonError(
        'Esta oferta está temporariamente indisponível.',
        503,
        'OFFER_UNAVAILABLE',
      ),
    }
  if (!requestedSlug || requestedSlug === principal.offerSlug) {
    const offer = await getActiveOffer(deps.gateway, principal.offerSlug, { log: deps.log })
    const contractError = checkoutContractError(principal.offerContract, offer, deps.log)
    if (contractError) return { ok: false, response: contractError }
    return { ok: true, ...principal, offer }
  }
  // A irmã do alternador OU outra oferta do MESMO produto MARCADA para a página (`pageSellable`)
  // e dentro do contrato: a MESMA régua da página (`isPageOffer`). Slug qualquer no corpo (uma
  // oferta de presente, de campanha, de outro produto) continua 400.
  const principalOffer = await getActiveOffer(deps.gateway, principal.offerSlug, { log: deps.log })
  const funnelDef = getFunnelByKey(funnel)
  const allowed =
    principalOffer?.altOffer?.slug === requestedSlug ||
    (funnelDef !== null &&
      (await isPageOffer(deps.gateway, funnelDef, requestedSlug, { log: deps.log })))
  if (!allowed) {
    return {
      ok: false,
      response: jsonError('Oferta inválida para este checkout.', 400, 'INVALID_OFFER'),
    }
  }
  const offer = await getActiveOffer(deps.gateway, requestedSlug, { log: deps.log })
  return {
    ok: true,
    offerSlug: requestedSlug,
    productName: offer?.productName || principal.productName,
    productSku: principal.productSku,
    offer,
    // O contrato da página vale também para a outra oferta (a cotação final confere de novo).
    offerContract: principal.offerContract,
  }
}

function checkoutContractError(
  contract: FunnelOfferContract | undefined,
  offer: Parameters<typeof checkOfferContract>[1],
  log?: CheckoutDeps['log'],
): Response | null {
  const check = checkOfferContract(contract, offer)
  if (check.ok) return null
  log?.('checkout.offer_contract_mismatch', {
    reason: check.reason,
    expected: check.expected,
    actual: check.actual,
  })
  return jsonError('Esta oferta está temporariamente indisponível.', 503, 'OFFER_CONTRACT_MISMATCH')
}

const PAYMENT_METHOD_NAMES: Record<OfferPaymentMethod, string> = {
  pix: 'no Pix',
  card: 'no cartão',
  boleto: 'no boleto',
}

/**
 * Lote 13 (Famílias e Escolas): a oferta limita o meio de pagamento (`content.paymentMethods`)?
 * Conferido AQUI, no servidor, antes de cotar e de criar qualquer cobrança: a página do funil e o
 * mini checkout da conta passam por estes handlers, e o payments não conhece a oferta. Oferta sem a
 * lista (todas as de hoje) aceita todos os meios, como antes.
 */
export function paymentMethodError(
  offer: Pick<CatalogOfferView, 'slug' | 'paymentMethods'>,
  method: OfferPaymentMethod,
  log?: CheckoutDeps['log'],
): Response | null {
  if (offerAllowsPaymentMethod(offer.paymentMethods, method)) return null
  log?.('checkout.payment_method_not_allowed', { offerSlug: offer.slug, method })
  const only = offer.paymentMethods?.length === 1 ? offer.paymentMethods[0] : undefined
  return jsonError(
    only
      ? `Esta compra é paga só ${PAYMENT_METHOD_NAMES[only]}.`
      : `Esta compra não aceita pagamento ${PAYMENT_METHOD_NAMES[method]}.`,
    409,
    'PAYMENT_METHOD_NOT_ALLOWED',
  )
}

/** A oferta escolhida é uma ASSINATURA (recorrente) com intervalo conhecido? */
function subscriptionInterval(offer: CatalogOfferView | null): number | null {
  if (offer?.pricingMode !== 'subscription') return null
  return offer.billingIntervalMonths && offer.billingIntervalMonths > 0
    ? offer.billingIntervalMonths
    : null
}

/**
 * Fingerprint (12 hex) do CONTEÚDO da cobrança Pix p/ compor a Idempotency-Key.
 * O payments rejeita a MESMA chave com payload diferente (409 IDEMPOTENCY_CONFLICT)
 * — antes, mudar cupom/dados pessoais no mesmo lead travava o Pix p/ sempre.
 * Com o fingerprint: payload idêntico → mesma chave → MESMA cobrança (retry não
 * duplica transação); payload diferente → chave nova → cobrança nova (a antiga
 * só expira). Campos: valor, cupom, nome, e-mail, CPF e, quando há, a origem (código,
 * lugar do botão e fonte de mídia). ⚠️ NÃO entram o telefone, a oferta (`offerId`), o nome
 * do produto nem o contexto da conta (`memberContext`): mudar SÓ um deles no mesmo lead
 * reusa a chave com outro corpo e o payments responde 409 IDEMPOTENCY_CONFLICT. Hoje isso
 * não acontece no fluxo normal (o lead nasce numa página, para uma oferta e um contexto, e o
 * valor costuma mudar junto com a oferta); quem precisar trocar esses campos no mesmo lead
 * tem de pô-los aqui, sabendo que a chave dos Pix já gerados muda.
 */
export async function pixContentFingerprint(input: {
  amountInCents: number
  couponCode: string | null
  contact: CheckoutContactInput
  /** A origem que vai ao metadata: outra origem = outro payload = outra chave. */
  origin?: string | null
  purchaseContractHash?: string
}): Promise<string> {
  const parts: (string | number)[] = [
    input.amountInCents,
    input.couponCode ?? '',
    input.contact.nome,
    input.contact.email,
    input.contact.cpf.replace(/\D/g, ''),
  ]
  // Sem origem a chave fica a de sempre (Pix já gerado antes do deploy segue o mesmo).
  if (input.origin) parts.push(input.origin)
  if (input.purchaseContractHash) parts.push(input.purchaseContractHash)
  const canonical = parts.join('|')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))
  return [...new Uint8Array(digest)]
    .slice(0, 6)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * POST /api/checkout/pix — cria a cobrança Pix via gateway (BFF) e devolve o QR.
 * O corpo EXIGE os "Dados pessoais" (nome/e-mail/CPF): eles atualizam o lead e
 * viram o `customer` da cobrança (devedor da cob na Efí). O QR só é gerado por
 * clique explícito no checkout (nunca automático).
 */
export async function preparePix(
  request: Request,
  deps: CheckoutDeps,
): Promise<CheckoutPlan | Response> {
  const leadId = deps.leadId ?? getLeadId(request)
  if (!leadId) return jsonError('Sem lead na sessão.', 401, 'NO_LEAD')
  let lead = await deps.repo.getLead(leadId)
  if (!lead) return jsonError('Lead não encontrado.', 404, 'NOT_FOUND')
  // Lead já pago não inicia OUTRA cobrança (a página de checkout cria um lead
  // novo p/ recompra; pelo endpoint direto seria pagar 2x pela mesma entrega).
  if (lead.paidAt) return jsonError('Esta compra já foi confirmada.', 409, 'ALREADY_PAID')

  const parsed = PixChargeSchema.safeParse(await safeJson(request))
  if (!parsed.success) return invalidBody(parsed.error)
  const c = parsed.data
  lead = await applyContact(deps, lead, c.contact)
  lead = await syncLeadOrigin(deps, lead, request)

  // Oferta escolhida (principal do funil OU a irmã do alternador, validada).
  const chosen = await resolveChosenOffer(deps, lead.funnel, c.offerSlug)
  if (!chosen.ok) return chosen.response
  const { offerSlug, productName, productSku, offer, offerContract } = chosen
  if (!offer) return jsonError('Não foi possível validar a oferta.', 502, 'CATALOG_ERROR')
  const methodError = paymentMethodError(offer, 'pix', deps.log)
  if (methodError) return methodError

  // Assinatura à vista (Pix) SÓ existe no ANUAL: 12 meses de acesso pagos de uma
  // vez + lembrete de renovação. Mensal via Pix seria renovação manual todo mês
  // (churn por fricção) — só cartão recorrente.
  const interval = subscriptionInterval(offer)
  if (offer.pricingMode === 'subscription' && interval !== 12) {
    return jsonError('Assinatura mensal é só no cartão.', 409, 'SUBSCRIPTION_CARD_ONLY')
  }
  // Preço AUTORITATIVO (catálogo) + cupom opcional do corpo.
  const charge = await resolveCharge(deps.gateway, offerSlug, c.couponCode)
  if (!charge.ok) return jsonError(charge.message, charge.status, charge.code)
  if (deps.expectedPriceCents !== undefined && charge.amountInCents !== deps.expectedPriceCents)
    return jsonError('O preço mudou. Confira a oferta antes de confirmar.', 409, 'OFFER_CHANGED')
  const contractError = checkoutContractError(offerContract, charge, deps.log)
  if (contractError) return contractError
  const annualUpfront = charge.pricingMode === 'subscription' && charge.billingIntervalMonths === 12
  if (charge.pricingMode === 'subscription' && !annualUpfront) {
    return jsonError('Assinatura mensal é só no cartão.', 409, 'SUBSCRIPTION_CARD_ONLY')
  }
  const offerSnapshot = createPurchasedOfferSnapshot(charge, {
    termsVersion: deps.termsVersion ?? termsVersionForFunnel(lead.funnel),
    annualUpfront,
    // Lote 15: a renovação antecipada dos 6 meses (o members ancora o período novo no fim do atual).
    ...(deps.stackOnActiveSameOffer && !annualUpfront ? { stackOnActiveSameOffer: true } : {}),
  })
  const purchaseContractHash = await purchasedOfferFingerprint(offerSnapshot)
  await persistCheckoutContext(deps, lead.id, offerSlug, charge.couponCode)

  // Idempotência determinística por lead+CONTEÚDO → retry com os mesmos dados
  // aponta p/ a MESMA cobrança Pix (não duplica transação); dados diferentes
  // (cupom novo, CPF corrigido) geram cobrança nova em vez de 409 CONFLICT.
  // A origem que vai ao metadata entra na chave (código, lugar e fonte de mídia); o que fica
  // de fora está no comentário do `pixContentFingerprint`.
  const leadOrigin = sanitizeLeadOrigin(lead.origin)
  const originKey = [
    leadOrigin ? originCookieValue(leadOrigin) : '',
    sanitizeOriginSource(lead.attribution?.utmSource) ?? '',
  ]
    .filter(Boolean)
    .join('|')
  const fingerprint = await pixContentFingerprint({
    amountInCents: charge.amountInCents,
    couponCode: charge.couponCode,
    contact: c.contact,
    origin: originKey || null,
    purchaseContractHash,
  })
  const idempotencyKey = `funil-${lead.id}-${fingerprint}`
  const purchaseContractId = await acceptedPurchaseId(idempotencyKey)
  const input = {
    amountInCents: charge.amountInCents,
    method: 'PIX',
    description: productName,
    payerMessage: `Pagamento de ${productName}`,
    customer: {
      name: c.contact.nome,
      email: c.contact.email,
      document: c.contact.cpf.replace(/\D/g, ''),
      // Telefone vem do FORMULÁRIO do checkout (fonte da verdade), já gravado no lead.
      phone: c.contact.telefone.replace(/\D/g, ''),
    },
    metadata: {
      ...leadMetadata(lead, productSku, charge),
      purchaseContractHash,
      purchaseContractId,
    },
  }

  return {
    id: crypto.randomUUID(),
    kind: 'pix',
    leadId: lead.id,
    offerRef: offerSlug,
    couponCode: charge.couponCode,
    idempotencyKey,
    bodyJson: JSON.stringify(input),
    paymentContext: {
      offerRef: offerSlug,
      nome: lead.nome,
      email: lead.email,
      telefone: lead.telefone,
      document: lead.document,
      offerSnapshot,
      ...(annualUpfront ? { accessPeriodMonths: 12 } : {}),
    },
    intervalMonths: null,
  }
}

export async function startPix(request: Request, deps: CheckoutDeps): Promise<Response> {
  const plan = await preparePix(request, deps)
  return plan instanceof Response ? plan : (await executeCheckoutPlan(plan, deps)).response
}

/**
 * POST /api/checkout/boleto — gera o boleto via gateway (BFF). O boleto exige
 * CPF + endereço (coletados no form) e telefone (do lead). Confirma depois, via
 * webhook (o comprador deixa a página). Idempotência por lead+método.
 */
export async function startBoleto(request: Request, deps: CheckoutDeps): Promise<Response> {
  const leadId = deps.leadId ?? getLeadId(request)
  if (!leadId) return jsonError('Sem lead na sessão.', 401, 'NO_LEAD')
  const lead = await deps.repo.getLead(leadId)
  if (!lead) return jsonError('Lead não encontrado.', 404, 'NOT_FOUND')
  if (lead.paidAt) return jsonError('Esta compra já foi confirmada.', 409, 'ALREADY_PAID')
  if (!lead.email) return jsonError('Finalize seus dados antes de pagar.', 409, 'NO_CONTACT')
  if (!lead.telefone) return jsonError('Telefone é obrigatório para boleto.', 409, 'NO_CONTACT')

  const parsed = BoletoFormSchema.safeParse(await safeJson(request))
  if (!parsed.success) {
    return json(
      {
        error: { code: 'BAD_REQUEST', message: 'Dados inválidos.' },
        fields: fieldErrors(parsed.error),
      },
      400,
    )
  }
  const form = parsed.data

  // Mesmas regras do Pix: alternador validado; assinatura à vista só no ANUAL.
  const chosen = await resolveChosenOffer(deps, lead.funnel, form.offerSlug)
  if (!chosen.ok) return chosen.response
  const { offerSlug, productName, productSku, offer, offerContract } = chosen
  if (!offer) return jsonError('Não foi possível validar a oferta.', 502, 'CATALOG_ERROR')
  const methodError = paymentMethodError(offer, 'boleto', deps.log)
  if (methodError) return methodError
  const interval = subscriptionInterval(offer)
  if (offer.pricingMode === 'subscription' && interval !== 12) {
    return jsonError('Assinatura mensal é só no cartão.', 409, 'SUBSCRIPTION_CARD_ONLY')
  }

  const charge = await resolveCharge(deps.gateway, offerSlug, form.couponCode)
  if (!charge.ok) return jsonError(charge.message, charge.status, charge.code)
  if (deps.expectedPriceCents !== undefined && charge.amountInCents !== deps.expectedPriceCents)
    return jsonError('O preço mudou. Confira a oferta antes de confirmar.', 409, 'OFFER_CHANGED')
  const contractError = checkoutContractError(offerContract, charge, deps.log)
  if (contractError) return contractError
  const annualUpfront = charge.pricingMode === 'subscription' && charge.billingIntervalMonths === 12
  if (charge.pricingMode === 'subscription' && !annualUpfront) {
    return jsonError('Assinatura mensal é só no cartão.', 409, 'SUBSCRIPTION_CARD_ONLY')
  }
  const offerSnapshot = createPurchasedOfferSnapshot(charge, {
    termsVersion: deps.termsVersion ?? termsVersionForFunnel(lead.funnel),
    annualUpfront,
  })
  const purchaseContractHash = await purchasedOfferFingerprint(offerSnapshot)
  await persistCheckoutContext(deps, lead.id, offerSlug, charge.couponCode)

  const idempotencyKey = `funil-${lead.id}-boleto`
  const purchaseContractId = await acceptedPurchaseId(idempotencyKey)
  const input = {
    amountInCents: charge.amountInCents,
    method: 'BOLETO',
    description: productName,
    customer: {
      name: lead.nome ?? 'Cliente',
      email: lead.email,
      document: form.cpf.replace(/\D/g, ''),
      phone: lead.telefone.replace(/\D/g, ''),
      address: cleanAddress(form.address),
    },
    boleto: { expiresInDays: 3, message: `Pagamento de ${productName}` },
    metadata: {
      ...leadMetadata(lead, productSku, charge, false),
      purchaseContractHash,
      purchaseContractId,
    },
  }

  let accepted: Awaited<ReturnType<typeof reserveCheckoutPurchaseContract>>
  try {
    accepted = await reserveCheckoutPurchaseContract(deps.repo, {
      leadId: lead.id,
      idempotencyKey,
      kind: 'boleto',
      bodyJson: JSON.stringify(input),
      paymentContext: {
        offerRef: offerSlug,
        nome: lead.nome,
        email: lead.email,
        telefone: lead.telefone,
        document: form.cpf.replace(/\D/g, ''),
        ...(annualUpfront ? { accessPeriodMonths: 12 } : {}),
        offerSnapshot,
      },
    })
  } catch (error) {
    if (error instanceof AcceptedPurchaseConflictError)
      return jsonError(error.message, 409, error.code)
    throw error
  }
  const { status, body } = await deps.gateway.createPayment(input, idempotencyKey)
  if (status !== 201 && status !== 202) {
    return paymentCreateError(
      deps,
      {
        event: 'checkout.boleto.gateway_error',
        leadId: lead.id,
        waitMessage: 'Já estamos gerando seu boleto, aguarde alguns segundos.',
        failMessage: 'Não foi possível gerar o boleto.',
      },
      status,
      body,
    )
  }
  const view = body as PaymentView
  if (accepted)
    await deps.repo.recordAcceptedPurchaseSource({
      id: accepted.id,
      leadId: lead.id,
      paymentId: view.id,
    })
  if (!accepted)
    await deps.repo.setPayment(lead.id, view.id, charge.couponCode, {
      offerRef: offerSlug,
      nome: lead.nome,
      email: lead.email,
      telefone: lead.telefone,
      document: form.cpf.replace(/\D/g, ''),
      ...(annualUpfront ? { accessPeriodMonths: 12 } : {}),
      offerSnapshot,
    })
  await deps.repo.insertEvent(lead.id, 'pagamento_iniciado', 'checkout_boleto')

  return json({ paymentId: view.id, status: view.status, boleto: view.boleto ?? null })
}

/**
 * POST /api/checkout/card — cobra no cartão via gateway (BFF). O cartão chega já
 * TOKENIZADO no browser (PCI: PAN/cvv/validade nunca tocam o servidor). É
 * SÍNCRONO (approved→PAID): se voltar PAID, marca pago e registra o comprador na
 * hora; o webhook continua sendo o backstop durável.
 */
export async function prepareCard(
  request: Request,
  deps: CheckoutDeps,
): Promise<CheckoutPlan | Response> {
  const leadId = deps.leadId ?? getLeadId(request)
  if (!leadId) return jsonError('Sem lead na sessão.', 401, 'NO_LEAD')
  let lead = await deps.repo.getLead(leadId)
  if (!lead) return jsonError('Lead não encontrado.', 404, 'NOT_FOUND')
  if (lead.paidAt) return jsonError('Esta compra já foi confirmada.', 409, 'ALREADY_PAID')

  const parsed = CardChargeSchema.safeParse(await safeJson(request))
  if (!parsed.success) return invalidBody(parsed.error)
  const c = parsed.data
  // Telefone vem do FORMULÁRIO (obrigatório no schema) — fonte da verdade, não o lead.
  const phoneDigits = c.contact.telefone.replace(/\D/g, '')
  lead = await applyContact(deps, lead, c.contact)
  lead = await syncLeadOrigin(deps, lead, request)

  const chosen = await resolveChosenOffer(deps, lead.funnel, c.offerSlug)
  if (!chosen.ok) return chosen.response
  const { offerSlug, productName, productSku, offer: activeOffer, offerContract } = chosen
  if (!activeOffer) return jsonError('Não foi possível validar a oferta.', 502, 'CATALOG_ERROR')
  // Cartão em oferta de ASSINATURA é SEMPRE recorrente (um caminho de cartão por
  // oferta): o cliente deve usar POST /api/checkout/subscription.
  if (activeOffer.pricingMode === 'subscription') {
    return jsonError('Esta oferta é uma assinatura recorrente.', 409, 'USE_SUBSCRIPTION')
  }
  const methodError = paymentMethodError(activeOffer, 'card', deps.log)
  if (methodError) return methodError

  const charge = await resolveCharge(deps.gateway, offerSlug, c.couponCode)
  if (!charge.ok) return jsonError(charge.message, charge.status, charge.code)
  if (deps.expectedPriceCents !== undefined && charge.amountInCents !== deps.expectedPriceCents)
    return jsonError('O preço mudou. Confira a oferta antes de confirmar.', 409, 'OFFER_CHANGED')
  const contractError = checkoutContractError(offerContract, charge, deps.log)
  if (contractError) return contractError
  if (charge.pricingMode === 'subscription') {
    return jsonError('Esta oferta é uma assinatura recorrente.', 409, 'USE_SUBSCRIPTION')
  }
  const offerSnapshot = createPurchasedOfferSnapshot(charge, {
    termsVersion: deps.termsVersion ?? termsVersionForFunnel(lead.funnel),
    // Lote 15: a renovação antecipada dos 6 meses também no cartão (a oferta pode ganhar o cartão
    // pelo Admin): o members ancora o período novo no fim do atual.
    ...(deps.stackOnActiveSameOffer ? { stackOnActiveSameOffer: true } : {}),
  })
  const purchaseContractHash = await purchasedOfferFingerprint(offerSnapshot)
  await persistCheckoutContext(deps, lead.id, offerSlug, charge.couponCode)

  // Limite de parcelas é da OFERTA (catálogo) — autoritativo no servidor (o seletor do
  // cliente é burlável). `installmentsMax` nulo = sem teto. Clampa em vez de recusar.
  const installments = activeOffer.installmentsMax
    ? Math.min(c.installments, activeOffer.installmentsMax)
    : c.installments

  // Nonce por tentativa → cartão recusado pode re-tentar sem replay da resposta.
  const idempotencyKey = `funil-${lead.id}-card-${c.attemptId}`
  const purchaseContractId = await acceptedPurchaseId(idempotencyKey)
  const input = {
    amountInCents: charge.amountInCents,
    method: 'CREDIT_CARD',
    description: productName,
    customer: {
      name: c.contact.nome,
      email: c.contact.email,
      document: c.contact.cpf.replace(/\D/g, ''),
      phone: phoneDigits,
      // Endereço é opcional no cartão (a Efí aceita sem) — só envia se coletado.
      ...(c.address ? { address: cleanAddress(c.address) } : {}),
    },
    card: { token: c.token, brand: c.brand, last4: c.last4, installments },
    metadata: {
      ...leadMetadata(lead, productSku, charge),
      purchaseContractHash,
      purchaseContractId,
    },
  }

  return {
    id: crypto.randomUUID(),
    kind: 'card',
    leadId: lead.id,
    offerRef: offerSlug,
    couponCode: charge.couponCode,
    idempotencyKey,
    bodyJson: JSON.stringify(input),
    paymentContext: {
      offerRef: offerSlug,
      nome: lead.nome,
      email: lead.email,
      telefone: lead.telefone,
      document: lead.document,
      offerSnapshot,
    },
    intervalMonths: null,
  }
}

export async function startCard(request: Request, deps: CheckoutDeps): Promise<Response> {
  const plan = await prepareCard(request, deps)
  return plan instanceof Response ? plan : (await executeCheckoutPlan(plan, deps)).response
}

/** Resposta de `POST /subscriptions` do payments (campos que o funil consome). */

/**
 * POST /api/checkout/subscription — cria a ASSINATURA de cartão recorrente via
 * gateway (payments → Efí gerencia a recorrência). SÍNCRONA (o payment_token é
 * de vida curta): plano + assinatura + 1ª cobrança numa chamada. Exige o pagador
 * COMPLETO (contato + nascimento + endereço — a Efí valida). Sem parcelas, sem
 * cupom (regras da oferta de assinatura).
 */
export async function prepareSubscription(
  request: Request,
  deps: CheckoutDeps,
): Promise<CheckoutPlan | Response> {
  const leadId = deps.leadId ?? getLeadId(request)
  if (!leadId) return jsonError('Sem lead na sessão.', 401, 'NO_LEAD')
  let lead = await deps.repo.getLead(leadId)
  if (!lead) return jsonError('Lead não encontrado.', 404, 'NOT_FOUND')
  if (lead.paidAt) return jsonError('Esta compra já foi confirmada.', 409, 'ALREADY_PAID')

  const parsed = SubscriptionChargeSchema.safeParse(await safeJson(request))
  if (!parsed.success) return invalidBody(parsed.error)
  const c = parsed.data
  // Telefone vem do FORMULÁRIO (obrigatório no schema) — fonte da verdade, não o lead.
  const phoneDigits = c.contact.telefone.replace(/\D/g, '')
  lead = await applyContact(deps, lead, c.contact)
  lead = await syncLeadOrigin(deps, lead, request)

  const chosen = await resolveChosenOffer(deps, lead.funnel, c.offerSlug)
  if (!chosen.ok) return chosen.response
  const { offerSlug, productName, productSku, offer, offerContract } = chosen
  if (!offer) return jsonError('Não foi possível validar a oferta.', 502, 'CATALOG_ERROR')
  const interval = subscriptionInterval(offer)
  if (!interval) {
    return jsonError('Esta oferta não é uma assinatura.', 409, 'NOT_SUBSCRIPTION')
  }
  // A assinatura recorrente é cobrada no cartão: a lista da oferta precisa aceitar o cartão.
  const methodError = paymentMethodError(offer, 'card', deps.log)
  if (methodError) return methodError

  // Lote 15: a troca na hora não aceita cupom (a primeira cobrança já leva o crédito do plano
  // trocado, e o desconto do cupom viraria o valor de outro ciclo).
  const planChange = deps.firstChargeCents !== undefined
  if (planChange && c.couponCode)
    return jsonError('Esta oferta não aceita cupom.', 422, 'COUPON_NOT_ALLOWED')

  // Quote authorizes the first charge. Recurrence always receives the undiscounted price.
  const charge = await resolveCharge(deps.gateway, offerSlug, c.couponCode)
  if (!charge.ok) return jsonError(charge.message, charge.status, charge.code)
  // Na troca, a primeira cobrança é a da cotação da troca (preço da oferta menos o crédito).
  const firstCharge = deps.firstChargeCents ?? charge.amountInCents
  if (
    planChange &&
    (!Number.isSafeInteger(firstCharge) || firstCharge <= 0 || firstCharge > charge.amountInCents)
  )
    return jsonError('O preço mudou. Confira a oferta antes de confirmar.', 409, 'OFFER_CHANGED')
  if (deps.expectedPriceCents !== undefined && firstCharge !== deps.expectedPriceCents)
    return jsonError('O preço mudou. Confira a oferta antes de confirmar.', 409, 'OFFER_CHANGED')
  const contractError = checkoutContractError(offerContract, charge, deps.log)
  if (contractError) return contractError
  if (charge.pricingMode !== 'subscription' || charge.billingIntervalMonths === null) {
    return jsonError('Esta oferta não é uma assinatura.', 409, 'NOT_SUBSCRIPTION')
  }
  const authoritativeInterval = charge.billingIntervalMonths
  const creditCents = planChange ? charge.amountInCents - firstCharge : 0
  const offerSnapshot = createPurchasedOfferSnapshot(charge, {
    termsVersion: deps.termsVersion ?? termsVersionForFunnel(lead.funnel),
    ...(creditCents > 0 ? { planChangeCreditCents: creditCents } : {}),
  })
  const purchaseContractHash = await purchasedOfferFingerprint(offerSnapshot)
  await persistCheckoutContext(deps, lead.id, offerSlug, charge.couponCode)

  // Nonce por tentativa (como o cartão avulso): recusa pode re-tentar sem replay.
  const idempotencyKey = `funil-${lead.id}-sub-${c.attemptId}`
  const purchaseContractId = await acceptedPurchaseId(idempotencyKey)
  const metadata: Record<string, unknown> = {
    ...leadMetadata(lead, productSku, charge),
    purchaseContractHash,
    purchaseContractId,
  }
  if (deps.planChangeId) metadata.planChangeId = deps.planChangeId
  const input = {
    ...(deps.planChangeCredit ? { planChangeCredit: deps.planChangeCredit } : {}),
    amountInCents: charge.listPriceCents,
    // A primeira cobrança diferente da recorrente: o cupom (checkout público) ou o crédito da troca
    // (lote 15). Só quando é MENOR que o preço; crédito zero vai pelo preço cheio.
    ...(firstCharge < charge.listPriceCents ? { firstChargeAmountInCents: firstCharge } : {}),
    intervalMonths: authoritativeInterval,
    description: productName,
    customer: {
      name: c.contact.nome,
      email: c.contact.email,
      document: c.contact.cpf.replace(/\D/g, ''),
      phone: phoneDigits,
      birth: c.birth,
      address: cleanAddress(c.address),
    },
    card: { token: c.token, brand: c.brand, last4: c.last4 },
    metadata,
  }

  return {
    id: crypto.randomUUID(),
    kind: 'subscription',
    leadId: lead.id,
    offerRef: offerSlug,
    couponCode: charge.couponCode,
    idempotencyKey,
    bodyJson: JSON.stringify(input),
    paymentContext: {
      offerRef: offerSlug,
      nome: lead.nome,
      email: lead.email,
      telefone: lead.telefone,
      document: lead.document,
      offerSnapshot,
    },
    intervalMonths: authoritativeInterval,
  }
}

export async function startSubscription(request: Request, deps: CheckoutDeps): Promise<Response> {
  const plan = await prepareSubscription(request, deps)
  return plan instanceof Response ? plan : (await executeCheckoutPlan(plan, deps)).response
}

/** GET /api/checkout/:paymentId — consulta status via gateway; marca pago no polling. */
export async function pixStatus(
  request: Request,
  paymentId: string,
  deps: CheckoutDeps,
): Promise<Response> {
  const leadId = deps.leadId ?? getLeadId(request)
  if (!leadId) return jsonError('Sem lead na sessão.', 401, 'NO_LEAD')
  let lead = await deps.repo.getLead(leadId)
  if (!lead || lead.paymentId !== paymentId) {
    return jsonError('Pagamento não encontrado.', 404, 'NOT_FOUND')
  }

  const { status, body } = await deps.gateway.getPayment(paymentId)
  if (status !== 200) {
    const { code, message } = gatewayError(body)
    deps.log?.('checkout.status.gateway_error', { leadId: lead.id, status, code, message })
    return jsonError('Falha ao consultar o pagamento.', 502, 'GATEWAY_ERROR')
  }
  const view = body as PaymentView

  if (view.status === 'PAID') {
    if (!lead.paidAt) {
      try {
        lead = await applyPaymentContextToLead(deps.repo, lead, paymentId)
      } catch (err) {
        if (err instanceof InvalidPurchasedOfferSnapshotError) {
          return jsonError('Contrato da compra pendente de validação.', 502, 'SNAPSHOT_RETRY')
        }
        throw err
      }
    }
    const newlyPaid = await deps.repo.markPaid(lead.id, paymentApprovedAt(view.paidAt), paymentId)
    if (newlyPaid) {
      await deps.repo.insertEvent(lead.id, 'pagamento_confirmado', 'checkout_polling')
      // Registra o uso do cupom só na transição p/ pago (exactly-once via
      // markPaid), lendo o cupom DA COBRANÇA PAGA (lead_payments) — o
      // `lead.couponCode` é só o contexto do último checkout e podia estar
      // obsoleto (cupom removido numa re-cotação, cobrança antiga etc.).
      await redeemCouponBestEffort(
        deps.gateway,
        await deps.repo.couponForPayment(paymentId),
        paymentId,
        deps.log,
      )
    }
    await runPostPayment(lead.id, deps)
  }

  return json({
    status: view.status,
    paidAt: view.paidAt ?? null,
    pix: view.pix ?? null,
    boleto: view.boleto ?? null,
    card: view.card ?? null,
  })
}

/**
 * POST /api/checkout/quote — valida um cupom contra a oferta ativa e devolve o
 * preço/desconto/total (preview para a UI). Cupom inválido → 200 com `ok:false`
 * + mensagem (a UI mantém o preço cheio). Catálogo fora → 502.
 */
export async function quoteCheckout(
  request: Request,
  deps: Pick<CheckoutDeps, 'gateway' | 'repo' | 'resolveOffer'>,
): Promise<Response> {
  const body = await safeJson(request)
  const couponCode = readCouponCode(body)
  const requestedSlug =
    body && typeof body === 'object' && 'offerSlug' in body ? body.offerSlug : undefined
  if (
    requestedSlug !== undefined &&
    (typeof requestedSlug !== 'string' || !requestedSlug || requestedSlug.length > 200)
  )
    return jsonError('Oferta inválida para este checkout.', 400, 'INVALID_OFFER')
  // A oferta a cotar vem do FUNIL do lead (cookie); sem lead → funil default.
  const leadId = getLeadId(request)
  const lead = leadId ? await deps.repo.getLead(leadId) : null
  const chosen = await resolveChosenOffer(deps, lead?.funnel ?? null, requestedSlug)
  if (!chosen.ok) return chosen.response
  const { offerSlug } = chosen
  const result = await quotePreview(deps.gateway, offerSlug, couponCode)
  if ('error' in result) {
    const code = result.status === 409 ? 'OFFER_UNAVAILABLE' : 'CATALOG_ERROR'
    return jsonError(result.error, result.status, code)
  }
  return json(result.preview)
}
