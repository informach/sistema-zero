import type { BillingPeriod } from '@sistemazero/core/billing'
import {
  FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  FINANCIAL_SOURCE_MAX_BYTES,
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS,
  type FinancialSourceLookupRequest,
  FinancialSourceLookupRequestSchema,
  type FinancialSourceReference,
  FinancialSourceReferenceSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import type { PlanChangeCreditInput } from '@sistemazero/core/family-plan'
import {
  awaitWithSignal,
  InvalidAuthorityResponseError,
  readBoundedJsonResponse,
} from '@sistemazero/core/http'
import type { ConfirmInstitutionEnrollmentInput } from '@sistemazero/core/institutions'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'

// Cliente do funil → api-gateway (BFF). Assina por HMAC de borda exatamente como
// o gateway espera (mensagem canônica "<ts>.<MÉTODO>.<path>.<idempotencyKey>.<corpo>"
// no POST com Idempotency-Key, ou "<ts>.<MÉTODO>.<path>.<corpo>" sem ela — o
// método+path amarrados impedem replay cross-endpoint). O gateway re-assina p/ o
// payments. O funil NUNCA fala com o payments direto.

export interface GatewayClientOptions {
  baseUrl: string
  consumerId: string
  hmacSecret: string
  /** Injetável em testes; default = fetch global. */
  fetchImpl?: typeof fetch
  /** Timeout (ms) das chamadas em geral (leituras + S2S rápidos). Default 10s. */
  timeoutMs?: number
  /**
   * Timeout (ms) da CRIAÇÃO de pagamento. Default 40s: a Efí fria leva ~15-16s
   * (mTLS/OAuth) e o gateway segura a conexão por até 45s (idleTimeout) — um
   * teto menor abortaria cobrança que ainda ia completar.
   */
  paymentTimeoutMs?: number
  /** Financial grants include Auth, a fresh source read and a bounded local commit. */
  financialGrantTimeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 10_000
const PAYMENT_CREATE_TIMEOUT_MS = 40_000
/**
 * O resgate da bolsa encadeia 3 S2S no referrals (conta → grant → e-mail) e o
 * gateway dá 45s à rota — com o default de 10s o funil abortava um resgate VIVO
 * no meio (o lease de 90s ainda seguraria a retomada, mas o usuário via erro).
 */
const REDEEM_TIMEOUT_MS = 45_000
/**
 * A confirmação da inscrição pelo código (lote 14) cria o perfil da criança e o vínculo no auth
 * (até duas chamadas S2S de 5 s cada lá dentro). 15 s por inscrição, e as inscrições de uma compra
 * são confirmadas em paralelo: o `status` do mini checkout cabe nos 45 s da rota `member-commerce`.
 */
export const INSTITUTION_CONFIRM_TIMEOUT_MS = 15_000
/**
 * O cancelamento da assinatura antiga na troca de plano (lote 15): o payments confirma na Efí
 * dentro da chamada (o `CancelSubscriptionService`), e a borda dá 35 s à rota. Rede e tempo viram
 * 502/504 (o ciclo da troca repete).
 */
export const PLAN_CHANGE_CANCEL_TIMEOUT_MS = 35_000
/**
 * O cancelamento da antiga DENTRO de uma requisição da família (o `schedule` e o `afterGrant` do
 * `pay`/`status`, revisão do lote 15): prazo curto para caber nos 45 s da rota `member-commerce` da
 * borda (a oferta, os fatos e a confirmação da inscrição já gastam parte). Estourou: a linha fica
 * `pending` e o ciclo termina com o prazo cheio.
 */
export const PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS = 12_000
/** A elegibilidade ao preço do código (lote 15): leitura curta antes de qualquer trava. */
export const CODE_PLAN_ELIGIBILITY_TIMEOUT_MS = 5_000

export interface GatewayResult<T = unknown> {
  status: number
  body: T
  /** Peer context from an authenticated private financial HTTP response, never its JSON body. */
  financialConsumerId?: string
}

/** Corpo de `POST /auth/internal/ensure-buyer` (gateway → @sistemazero/auth). */
export interface RegisterBuyerInput {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  source?: string
}

/**
 * Resposta de `POST /auth/internal/ensure-buyer`. SEMPRE traz o `userId` (novo OU
 * existente). `created` distingue o comprador NOVO (recebe o e-mail de boas-vindas)
 * do RECORRENTE (já tem credenciais).
 */
export interface EnsureBuyerResult {
  userId: string
  created: boolean
}

/** Usuário retornado pelo auth (`/auth/login` e `/auth/me`). Sem `passwordHash`. */
export interface AuthUser {
  id?: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  phone?: string
}

/** Tokens emitidos pelo auth (access JWT + refresh opaco). */
export interface AuthTokens {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  refreshExpiresIn: number
}

/** Resposta de `POST /auth/internal/password-tokens` (token de 1º acesso). */
export interface PasswordTokenResult {
  token: string
  expiresAt: string
}

/** Resposta de `GET /referrals/internal/codes/:code` (landing /bolsa). */
export interface ReferralCodeView {
  code: string
  ownerKind: 'ambassador' | 'account'
  displayName: string
  giftAvailable: boolean
  /** Público do presente (20/10/2026). Ausente nas respostas antigas: vale `kids`. */
  audience?: import('@sistemazero/core/referrals').GiftAudience
}

/** Resposta de `GET /referrals/internal/ambassadors/by-token/:token` (página do embaixador). */
export interface AmbassadorPageView {
  name: string
  code: string
  /** O link Kids, mantido para o painel anterior a 20/10/2026. */
  shareUrl: string
  /** Um link por público (20/10/2026); `null` enquanto aquele link não existe. */
  shareUrls?: import('@sistemazero/core/referrals').AmbassadorShareUrls
  campaigns?: import('@sistemazero/core/referrals').AmbassadorCampaignPage
  /**
   * Só quantidades (25/11/2026): `people`, `gifts` e `purchases` contam quem entrou pelos links;
   * ausentes (ou `null`) no referrals anterior. Nunca valores de venda.
   */
  stats: {
    redemptionsCompleted: number
    invitesSent: number
    people?: number | null
    gifts?: number | null
    purchases?: number | null
  }
  /** As ofertas das listas do Admin, com os links prontos (25/11/2026). */
  offers?: import('../content/embaixador').OfertaDoEmbaixador[]
}

/** Corpo de `POST /messaging/send` (gateway → @sistemazero/messaging). */
export interface SendMessageInput {
  channel: 'email' | 'whatsapp'
  templateKey: string
  recipient: { name: string; email?: string; phone?: string }
  variables?: Record<string, string>
}

/** Corpo de `POST /members/webhooks/grant` (gateway → @sistemazero/members). */
export interface GrantMembersInput {
  /** Original commercial receipt and fresh current pointer; Members must recheck its authority. */
  financialPurchase?: import('@sistemazero/core/commerce').FinancialPurchaseDelivery
  purchaseFulfillment?: import('@sistemazero/core/commerce').PurchaseFulfillmentSnapshot
  purchaseTermsVersion?: string
  userId: string
  /** Slug ou id da oferta no catálogo (a área de membros resolve o que ela dá direito). */
  offerRef: string
  paymentId: string
  /** ISO-8601 (opcional; a área de membros usa "agora" se ausente). */
  paidAt?: string
  subscription?: {
    subscriptionId: string
    intervalMonths: number | null
    billingPeriod?: BillingPeriod
  }
  /** Compatibilidade legada: compra por período em meses, sem assinatura. */
  accessPeriodMonths?: number
  /** Política imutável aceita na compra; ausente apenas em cobranças legadas/ciclos posteriores. */
  accessPolicy?: {
    mode: 'lifetime' | 'fixed' | 'billing_cycle'
    durationValue: number | null
    durationUnit: 'days' | 'months' | null
  }
  /**
   * Lote 15 (renovação antecipada dos 6 meses): o members ancora o fim do período novo no fim do
   * atual da MESMA oferta (política `fixed`), sem perder dia pago. Ausente = como sempre.
   */
  stackOnActiveSameOffer?: boolean
}

/** Corpo de `POST /subscriptions` (gateway → payments): assinatura de cartão. */
export interface CreateSubscriptionInput {
  planChangeCredit?: PlanChangeCreditInput
  amountInCents: number
  firstChargeAmountInCents?: number
  /** Mensal = 1, anual = 12 (da oferta do catálogo). */
  intervalMonths: number
  description: string
  customer: {
    name: string
    email: string
    document: string
    phone: string
    /** Nascimento AAAA-MM-DD (a Efí exige na assinatura). */
    birth: string
    address: Record<string, string>
  }
  /** Cartão TOKENIZADO no browser (PCI) — sem parcelas (a Efí cobra 1x por ciclo). */
  card: { token: string; brand: string; last4: string }
  metadata?: Record<string, unknown>
}

async function readBody(res: Response): Promise<unknown> {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export function createGatewayClient(opts: GatewayClientOptions) {
  const doFetch = opts.fetchImpl ?? fetch
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const financialGrantTimeoutMs =
    opts.financialGrantTimeoutMs ?? opts.timeoutMs ?? FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS + 1000
  const paymentTimeoutMs = opts.paymentTimeoutMs ?? PAYMENT_CREATE_TIMEOUT_MS

  /**
   * fetch com TIMEOUT que NUNCA lança: timeout → 504 GATEWAY_TIMEOUT; rede/DNS
   * fora → 502 GATEWAY_UNREACHABLE. Os chamadores já tratam por status (retry/
   * best-effort) — sem isto, um gateway pendurado segurava o handler (e o SSR
   * do checkout) para sempre, e uma exceção de rede virava 500 opaco.
   * ⚠️ AbortController + clearTimeout (NÃO `AbortSignal.timeout`): o signal de
   * fábrica não é cancelável — cada chamada deixaria um timer de 10-40s vivo
   * após a resposta (acúmulo em produção; e o bun test fica esperando os
   * timers pendentes drenarem — a suíte inteira pendurava).
   */
  async function requestJson(
    url: string,
    init: RequestInit,
    ms: number,
    maxResponseBytes?: number,
    parentSignal?: AbortSignal,
  ): Promise<GatewayResult> {
    const controller = new AbortController()
    const signal = parentSignal
      ? AbortSignal.any([parentSignal, controller.signal])
      : controller.signal
    // Timer REFERENCIADO de propósito (sem unref): garante que o abort dispara
    // mesmo quando só a promise do fetch segura o loop. O clearTimeout no
    // finally evita acúmulo no caminho feliz.
    const timer = setTimeout(
      () => controller.abort(new DOMException('gateway timeout', 'TimeoutError')),
      ms,
    )
    try {
      const operation = () =>
        doFetch(url, {
          ...init,
          signal,
          redirect: maxResponseBytes === undefined ? init.redirect : 'error',
        })
      const res =
        maxResponseBytes === undefined
          ? await operation()
          : await awaitWithSignal(operation, signal, (lateResponse) => {
              void lateResponse.body?.cancel().catch(() => {})
            })
      const financialConsumerId =
        maxResponseBytes !== undefined && res.status === 200
          ? res.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)
          : null
      if (
        financialConsumerId !== null &&
        (financialConsumerId.length === 0 || financialConsumerId.length > 1024)
      ) {
        void res.body?.cancel().catch(() => {})
        throw new InvalidAuthorityResponseError()
      }
      return {
        status: res.status,
        ...(financialConsumerId !== null ? { financialConsumerId } : {}),
        body:
          maxResponseBytes === undefined
            ? await readBody(res)
            : await readBoundedJsonResponse(res, maxResponseBytes, signal),
      }
    } catch (err) {
      if (err instanceof InvalidAuthorityResponseError)
        return {
          status: 502,
          body: { error: { code: 'FINANCIAL_SOURCE_INVALID_RESPONSE', message: err.message } },
        }
      const timedOut = err instanceof DOMException && err.name === 'TimeoutError'
      return {
        status: timedOut ? 504 : 502,
        body: {
          error: {
            code: timedOut ? 'GATEWAY_TIMEOUT' : 'GATEWAY_UNREACHABLE',
            message:
              maxResponseBytes !== undefined
                ? 'Não foi possível consultar a autoridade financeira.'
                : err instanceof Error
                  ? err.message
                  : String(err),
          },
        },
      }
    } finally {
      clearTimeout(timer)
    }
  }

  function buildHeaders(
    method: string,
    path: string,
    rawBody: string,
    idempotencyKey?: string,
    deliveryId?: string,
  ): Record<string, string> {
    const ts = Math.floor(Date.now() / 1000)
    // O path assinado é o MESMO usado na URL (pathname, sem query) — o gateway
    // verifica com o pathname que recebe na requisição.
    const message = canonicalHmacMessage({
      method,
      path,
      idempotencyKey,
      deliveryId,
      body: rawBody,
    })
    const signature = signHmac(opts.hmacSecret, message, ts)
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-consumer-id': opts.consumerId,
      'x-signature': `t=${ts},v1=${signature}`,
    }
    if (idempotencyKey) headers['idempotency-key'] = idempotencyKey
    if (deliveryId) headers['x-delivery-id'] = deliveryId
    return headers
  }

  return {
    /** Current owner-scoped facts for first delivery. This transport never registers or grants a buyer. */
    async readCurrentFinancialSource(
      input: FinancialSourceLookupRequest,
      call?: { signal?: AbortSignal },
    ): Promise<GatewayResult> {
      const parsed = FinancialSourceLookupRequestSchema.safeParse(input)
      if (!parsed.success)
        return { status: 400, body: { error: { code: 'FINANCIAL_SOURCE_INVALID_REFERENCE' } } }
      const path = '/payments/internal/entitlement-sources/current'
      const rawBody = JSON.stringify(parsed.data)
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody),
          body: rawBody,
          cache: 'no-store',
        },
        Math.min(timeoutMs, DEFAULT_TIMEOUT_MS),
        FINANCIAL_SOURCE_MAX_BYTES + 4096,
        call?.signal,
      )
    },
    /** Transport only: the owning caller must verify consumer, source, hash and original lease. */
    async observeFinancialSource(
      input: FinancialSourceReference,
      call?: { signal?: AbortSignal },
    ): Promise<GatewayResult> {
      const reference = FinancialSourceReferenceSchema.safeParse(input)
      if (!reference.success)
        return { status: 400, body: { error: { code: 'FINANCIAL_SOURCE_INVALID_REFERENCE' } } }
      const path = '/payments/internal/entitlement-sources/observe'
      const rawBody = JSON.stringify(reference.data)
      if (new TextEncoder().encode(rawBody).byteLength > 4096)
        return { status: 400, body: { error: { code: 'FINANCIAL_SOURCE_INVALID_REFERENCE' } } }
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody),
          body: rawBody,
          cache: 'no-store',
        },
        Math.min(timeoutMs, DEFAULT_TIMEOUT_MS),
        FINANCIAL_SOURCE_MAX_BYTES + 4096,
        call?.signal,
      )
    },
    /** POST /payments (via gateway → payments). idempotencyKey determinístico por lead. */
    async createPayment(input: unknown, idempotencyKey: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/payments'
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, idempotencyKey),
          body: rawBody,
        },
        paymentTimeoutMs,
      )
    },

    /**
     * POST /subscriptions (via gateway → payments): cria a ASSINATURA de cartão
     * (plano Efí + assinatura + 1ª cobrança, síncrono — o payment_token é de vida
     * curta). Idempotency-Key com nonce por tentativa (recusa pode re-tentar).
     */
    async createSubscription(
      input: CreateSubscriptionInput,
      idempotencyKey: string,
    ): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/subscriptions'
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, idempotencyKey),
          body: rawBody,
        },
        paymentTimeoutMs,
      )
    },
    async getSubscription(id: string): Promise<GatewayResult> {
      const path = `/subscriptions/${encodeURIComponent(id)}`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /** GET /payments/:id (corpo vazio → assina "<ts>.GET.<path>."). */
    async getPayment(paymentId: string): Promise<GatewayResult> {
      const path = `/payments/${encodeURIComponent(paymentId)}`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /** GET /catalog/offers/:slug (via gateway → catalog). Rota pública (leitura de marketing). */
    async getCommerceAccess(userId: string): Promise<GatewayResult> {
      const path = '/members/internal/commerce/access'
      return requestJson(
        `${opts.baseUrl}${path}?userId=${encodeURIComponent(userId)}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },
    /**
     * GET /catalog/products/by-sku/:sku — produto público pelo SKU (a página de venda do funil),
     * com `primaryOfferSlug`. Rota própria: slug e SKU são espaços de nome separados.
     */
    async getProductBySku(sku: string): Promise<GatewayResult> {
      const path = `/catalog/products/by-sku/${encodeURIComponent(sku)}`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },
    async getOffer(slug: string): Promise<GatewayResult> {
      const path = `/catalog/offers/${encodeURIComponent(slug)}`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /** POST /catalog/offers/:slug/quote — preço autoritativo com cupom opcional. Rota pública. */
    async quoteOffer(slug: string, couponCode?: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify(couponCode ? { couponCode } : {})
      const path = `/catalog/offers/${encodeURIComponent(slug)}/quote`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /** Private accepted-purchase contract. Never exposed by the public coupon preview. */
    async purchaseQuote(slug: string, couponCode?: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify(couponCode ? { couponCode } : {})
      const path = `/catalog/internal/offers/${encodeURIComponent(slug)}/purchase-quote`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /**
     * POST /catalog/coupons/:code/redeem — registra um uso do cupom (na confirmação do
     * pagamento). A rota exige HMAC de borda do funil (por isso assina o corpo).
     */
    async redeemCoupon(code: string, idempotencyKey?: string): Promise<GatewayResult> {
      const rawBody = '{}'
      const path = `/catalog/coupons/${encodeURIComponent(code)}/redeem`
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, idempotencyKey),
          body: rawBody,
        },
        timeoutMs,
      )
    },

    /**
     * POST /auth/internal/ensure-buyer (gateway → @sistemazero/auth). Garante o
     * usuário do comprador (cria se novo, reaproveita se já existe) e SEMPRE devolve
     * o `userId` — é o que destrava a concessão de acesso ao comprador RECORRENTE
     * (que antes recebia 409 no `register` e ficava sem `userId`). Rota interna S2S:
     * assina HMAC de borda (consumer `funnel`); o gateway injeta o token interno do
     * auth. 201 quando criou, 200 quando reaproveitou. Idempotente por e-mail.
     */
    async ensureBuyer(input: RegisterBuyerInput): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/auth/internal/ensure-buyer'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /**
     * Login do ADMIN no IdP (`POST /auth/login` → `{ user, tokens }`). Rota pública
     * + passthrough no gateway (sem HMAC de borda — o IdP é a autoridade). O funil
     * guarda os tokens em cookies HttpOnly e valida via `getMe`.
     */
    async loginAuth(email: string, password: string): Promise<GatewayResult> {
      return requestJson(
        `${opts.baseUrl}/auth/login`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email, password }),
        },
        timeoutMs,
      )
    },

    /** `GET /auth/me` com Bearer — valida o access token e devolve `{ user }` (ou 401). */
    async getMe(accessToken: string): Promise<GatewayResult> {
      return requestJson(
        `${opts.baseUrl}/auth/me`,
        { method: 'GET', headers: { authorization: `Bearer ${accessToken}` } },
        timeoutMs,
      )
    },

    /** `POST /auth/refresh` → `{ tokens }` (rotação no auth). 401 se o refresh não vale. */
    async refreshAuth(refreshToken: string): Promise<GatewayResult> {
      return requestJson(
        `${opts.baseUrl}/auth/refresh`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        },
        timeoutMs,
      )
    },

    /** `POST /auth/logout` — revoga o refresh token (encerra a sessão no auth). */
    async logoutAuth(refreshToken: string): Promise<GatewayResult> {
      return requestJson(
        `${opts.baseUrl}/auth/logout`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        },
        timeoutMs,
      )
    },

    /** P1-05: POST genérico assinado (HMAC do consumer `funnel`) para as rotas do pedido V2. */
    async postSigned(
      path: string,
      input: unknown,
      idempotencyKey?: string,
    ): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, idempotencyKey),
          body: rawBody,
        },
        timeoutMs,
      )
    },

    /** P1-05: reserva da cotação familiar no Catalog (HMAC do funil). */
    async claimFamilyQuote(quoteId: string, input: unknown): Promise<GatewayResult> {
      const path = `/catalog/internal/family-prices/quotes/${encodeURIComponent(quoteId)}/claim`
      const rawBody = JSON.stringify(input)
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /**
     * POST /members/webhooks/grant (gateway → @sistemazero/members). Concede o
     * acesso (matrícula) ao comprador. Assina HMAC de borda (consumer `funnel`); o
     * gateway re-assina como `gateway` e a área de membros verifica. Sem
     * Delivery id determinístico pelo pagamento — a entrega é deduplicável e o
     * header integra a assinatura HMAC de ponta a ponta.
     */
    async recordFinancialSource(input: FinancialSourceReference): Promise<GatewayResult> {
      const reference = FinancialSourceReferenceSchema.parse(input),
        rawBody = JSON.stringify(reference),
        path = '/members/webhooks/financial-source'
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, undefined, reference.eventId),
          body: rawBody,
        },
        FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS,
        FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
      )
    },

    async grantMembersAccess(input: GrantMembersInput): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/members/webhooks/grant'
      const deliveryId = input.financialPurchase
        ? `grant:${input.paymentId}:${input.financialPurchase.reference.eventId}`
        : `grant:${input.paymentId}`
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, undefined, deliveryId),
          body: rawBody,
        },
        input.financialPurchase ? financialGrantTimeoutMs : timeoutMs,
      )
    },

    /**
     * POST /auth/internal/password-tokens (gateway → @sistemazero/auth). Emite o
     * token de DEFINIÇÃO de senha do 1º acesso pós-compra (o funil monta o link
     * `${COMMUNITY_URL}/redefinir-senha?token=...` e envia o e-mail de boas-vindas).
     * HMAC de borda (consumer `funnel`); o gateway injeta o token interno do auth.
     * O token cru só trafega S2S — nunca é persistido no funil.
     */
    async createPasswordToken(email: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify({ email })
      const path = '/auth/internal/password-tokens'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /**
     * POST /messaging/send (gateway → @sistemazero/messaging). Enfileira um envio
     * transacional (202). HMAC de borda + `Idempotency-Key` (o messaging deduplica
     * por consumer+chave → reentrega de webhook NÃO duplica o e-mail).
     */
    async sendMessage(input: SendMessageInput, idempotencyKey: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/messaging/send'
      return requestJson(
        `${opts.baseUrl}${path}`,
        {
          method: 'POST',
          headers: buildHeaders('POST', path, rawBody, idempotencyKey),
          body: rawBody,
        },
        timeoutMs,
      )
    },

    // ── Indicações e bolsas (@sistemazero/referrals, via gateway) ────────────

    /**
     * GET /referrals/internal/codes/:code — resolve o "quem indicou" da landing /bolsa. `offer`:
     * o presente escolhido pelo embaixador (a página da oferta no modo presente).
     */
    async resolveReferralCode(code: string, offer?: string | null): Promise<GatewayResult> {
      const path = `/referrals/internal/codes/${encodeURIComponent(code)}`
      return requestJson(
        `${opts.baseUrl}${path}${offer ? `?offer=${encodeURIComponent(offer)}` : ''}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /**
     * GET /referrals/internal/links/:code[/:oferta][/pagamento] — o que o link `/i/...` abre
     * (25/11/2026): presente ou venda, a oferta, o destino e o estado da campanha.
     */
    async resolveReferralLink(
      code: string,
      offerSlug: string | null,
      checkout: boolean,
      kind?: 'gift' | 'referral',
    ): Promise<GatewayResult> {
      const segments = [code, ...(offerSlug ? [offerSlug] : []), ...(checkout ? ['pagamento'] : [])]
      const path = `/referrals/internal/links/${segments.map(encodeURIComponent).join('/')}`
      // O tipo vai na query, fora do pathname que o HMAC assina (27/11/2026).
      const query = kind && offerSlug && !checkout ? `?kind=${kind}` : ''
      return requestJson(
        `${opts.baseUrl}${path}${query}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /**
     * GET /referrals/internal/links/:code?product=&kind=[&checkout=1] — o link curto por curso
     * (`/i/<código>/<apelido>`): a oferta da lista do tipo pedido cujo produto é um dos `skus`.
     * O HMAC assina o pathname, sem a query.
     */
    async resolveReferralLinkForProduct(
      code: string,
      kind: 'gift' | 'referral',
      skus: string[],
      checkout: boolean,
    ): Promise<GatewayResult> {
      const path = `/referrals/internal/links/${encodeURIComponent(code)}`
      const query = new URLSearchParams({ product: skus.join(','), kind })
      if (checkout) query.set('checkout', '1')
      return requestJson(
        `${opts.baseUrl}${path}?${query.toString()}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /** GET /referrals/internal/redirects — os endereços antigos de campanha ainda no prazo. */
    async resolveCampaignRedirects(): Promise<GatewayResult> {
      const path = '/referrals/internal/redirects'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /** GET /referrals/internal/ambassadors/by-token/:token — página do embaixador (capability URL). */
    async getAmbassadorByToken(token: string, campaignOffset = 0): Promise<GatewayResult> {
      const path = `/referrals/internal/ambassadors/by-token/${encodeURIComponent(token)}`
      return requestJson(
        `${opts.baseUrl}${path}${campaignOffset > 0 ? `?campaignOffset=${campaignOffset}` : ''}`,
        { method: 'GET', headers: buildHeaders('GET', path, '') },
        timeoutMs,
      )
    },

    /**
     * POST …/by-token/:token/invites — a plataforma envia o convite do presente por e-mail.
     * `audience` ausente = `kids` no referrals (o convite anterior a 20/10/2026).
     */
    async createAmbassadorInvite(
      token: string,
      input: {
        name: string
        email: string
        audience?: import('@sistemazero/core/referrals').GiftAudience
        /** A oferta da lista do público (presente escolhido ou indicação, 25/11/2026). */
        offer?: string
        kind?: 'gift' | 'referral'
      },
    ): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = `/referrals/internal/ambassadors/by-token/${encodeURIComponent(token)}/invites`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /** PATCH …/by-token/:token/pix — chave Pix do bônus, cadastrada pelo próprio embaixador. */
    async updateAmbassadorPix(token: string, pixKey: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify({ pixKey })
      const path = `/referrals/internal/ambassadors/by-token/${encodeURIComponent(token)}/pix`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'PATCH', headers: buildHeaders('PATCH', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    // ── Instituições: a inscrição da família pelo código (lote 14, via gateway) ──

    /**
     * POST /institutions/internal/enrollments/check — a conferência da inscrição ANTES de cobrar
     * o plano pelo código (HMAC `funnel`). 200 `InstitutionEnrollmentCheckView`; 404
     * `ENROLLMENT_NOT_FOUND` (inexistente ou de outra conta).
     */
    async checkInstitutionEnrollment(input: {
      enrollmentId: string
      accountId: string
    }): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/institutions/internal/enrollments/check'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        timeoutMs,
      )
    },

    /**
     * POST /institutions/internal/enrollments/confirm — confirma a inscrição depois do plano
     * (pagamento ou plano existente). Idempotente no serviço; 20 s de prazo.
     */
    async confirmInstitutionEnrollment(
      input: ConfirmInstitutionEnrollmentInput,
    ): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/institutions/internal/enrollments/confirm'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        INSTITUTION_CONFIRM_TIMEOUT_MS,
      )
    },

    // ── Conta e Planos (lote 15, via gateway) ───────────────────────────────

    /**
     * POST /institutions/internal/families/code-plan-eligibility — a conta tem inscrição
     * `confirmada` ou `aguardando_crianca` numa instituição que vende o plano pelo código? (HMAC
     * `funnel`, 5 s). 200 `CodePlanEligibilityView`. Sem o módulo das instituições na borda
     * (produção), a rota não existe (404 genérico): quem lê trata como "desconhecido".
     */
    async getCodePlanEligibility(accountId: string): Promise<GatewayResult> {
      const rawBody = JSON.stringify({ accountId })
      const path = '/institutions/internal/families/code-plan-eligibility'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        CODE_PLAN_ELIGIBILITY_TIMEOUT_MS,
      )
    },

    /**
     * POST /subscriptions/:id/cancel — cancela a assinatura antiga na troca de plano (origem
     * `PLAN_CHANGE`, escopada pelo consumidor no payments; idempotente: já cancelada devolve a view).
     * 200 `SubscriptionView`; 404 `SUBSCRIPTION_NOT_FOUND`; 409 `SUBSCRIPTION_CANCELLATION_PENDING`
     * (o worker de cancelamento do payments termina). Rede e tempo: 502/504.
     */
    async cancelSubscriptionForPlanChange(
      id: string,
      input: { accountId: string; planChangeId: string },
      call?: { timeoutMs?: number },
    ): Promise<GatewayResult> {
      const rawBody = JSON.stringify({
        origin: 'PLAN_CHANGE',
        accountId: input.accountId,
        planChangeId: input.planChangeId,
      })
      const path = `/subscriptions/${encodeURIComponent(id)}/cancel`
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        call?.timeoutMs ?? PLAN_CHANGE_CANCEL_TIMEOUT_MS,
      )
    },

    /**
     * POST /referrals/internal/redemptions — resgate da bolsa (cria conta +
     * concede o curso + boas-vindas, tudo no referrals; retomável por etapas).
     */
    async redeemScholarship(input: {
      code: string
      name: string
      email: string
      phone?: string
      /** O presente escolhido pelo embaixador (slug da lista do público). */
      offer?: string
      attribution?: import('@sistemazero/core/referrals').GiftAttribution | null
    }): Promise<GatewayResult> {
      const rawBody = JSON.stringify(input)
      const path = '/referrals/internal/redemptions'
      return requestJson(
        `${opts.baseUrl}${path}`,
        { method: 'POST', headers: buildHeaders('POST', path, rawBody), body: rawBody },
        REDEEM_TIMEOUT_MS,
      )
    },
  }
}

export type GatewayClient = ReturnType<typeof createGatewayClient>
