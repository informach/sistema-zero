import type { ConfirmInstitutionEnrollmentInput } from '@sistemazero/core/institutions'
import type { GiftAudience } from '@sistemazero/core/referrals'
import type {
  AuthTokens,
  AuthUser,
  GatewayClient,
  GatewayResult,
  RegisterBuyerInput,
  SendMessageInput,
} from '../../src/lib/gateway-client'
import { fakeCatalogId, fakePurchaseFulfillment } from './purchase-fulfillment'

interface FakePix {
  txid: string
  copiaECola: string
  imagemQrcodeBase64?: string
  expiresAt: string | null
}
interface FakeBoleto {
  barcode: string
  digitableLine: string
  pdfUrl: string
  expiresAt: string | null
}
interface FakeCard {
  brand: string
  last4: string
  installments: number
}

/** Config por SLUG da oferta falsa (modo/intervalo/alternador — checkout de assinatura). */
export interface FakeOfferConfig {
  priceCents?: number
  pricingMode?: 'one_time' | 'subscription'
  accessMode?: 'lifetime' | 'fixed' | 'billing_cycle'
  accessDurationValue?: number | null
  accessDurationUnit?: 'days' | 'months' | null
  billingIntervalMonths?: number | null
  altOffer?: { slug: string; label?: string } | null
  isAvailable?: boolean
  /** SKU do produto da oferta (a página que a vende é a do mesmo produto). */
  productSku?: string
  /** `content.pageSellable`: pode ser vendida na página do produto pelo `?oferta=`. */
  pageSellable?: boolean
  /** `content.paymentMethods` (lote 13): só estes meios de pagamento. */
  paymentMethods?: unknown
}

export interface FakeGatewayState {
  gateway: GatewayClient
  calls: {
    create: Array<{ input: unknown; idempotencyKey: string }>
    createSubscription: Array<{ input: unknown; idempotencyKey: string }>
    get: string[]
    ensureBuyer: Array<{ input: RegisterBuyerInput }>
    quote: Array<{ slug: string; couponCode?: string }>
    redeem: Array<{ code: string; idempotencyKey?: string }>
    grant: Array<{ input: unknown }>
    login: Array<{ email: string }>
    logout: string[]
    passwordTokens: string[]
    messages: Array<{ input: SendMessageInput; idempotencyKey: string }>
    resolveCode: string[]
    ambassadorByToken: string[]
    invites: Array<{
      token: string
      input: {
        name: string
        email: string
        audience?: GiftAudience
        offer?: string
        kind?: 'gift' | 'referral'
      }
    }>
    redemptions: Array<{ input: { code: string; name: string; email: string; phone?: string } }>
    pixUpdates: Array<{ token: string; pixKey: string }>
    links: Array<{
      code: string
      offerSlug: string | null
      checkout: boolean
      kind?: 'gift' | 'referral'
      skus?: string[]
    }>
    products: string[]
    redirects: number
    /** Lote 14: as chamadas ao serviço `institutions`. */
    institutionLookups: string[]
    institutionChecks: Array<{ enrollmentId: string; accountId: string }>
    institutionConfirms: Array<{ input: ConfirmInstitutionEnrollmentInput }>
    /** Lote 15: a elegibilidade ao preço do código e o cancelamento da troca. */
    codePlanEligibility: string[]
    planChangeCancels: Array<{
      id: string
      input: { accountId: string; planChangeId: string }
      /** O prazo pedido pela chamada (`undefined` = o cheio do cliente, 35 s). */
      timeoutMs?: number
    }>
  }
  /** Tokens válidos do auth falso (use p/ montar os cookies `admin_access`/`admin_refresh`). */
  auth: { access: string; refresh: string; password: string; email: string }
  /** Status HTTP devolvido por grantMembersAccess (default 200). */
  setGrantStatus: (status: number) => void
  setStatus: (status: string) => void
  /** Sobrescreve a resposta de createPayment (default 201 + view do método). */
  setCreateResult: (status: number, body?: unknown) => void
  /** Status HTTP + corpo devolvidos por ensureBuyer (default 201 + `{userId,created:true}`). */
  setEnsureBuyerStatus: (status: number, body?: unknown) => void
  /** Preço da oferta ativa (default 3700). */
  setOfferPrice: (priceCents: number) => void
  /** Config por SLUG (modo/intervalo/altOffer) — checkout de assinatura/alternador. */
  setOfferConfig: (slug: string, config: FakeOfferConfig) => void
  /** Sobrescreve a resposta de createSubscription (default 201 ACTIVE + 1º ciclo PAID). */
  setSubscriptionResult: (status: number, body?: unknown) => void
  /** Cadastra um cupom de desconto FIXO (centavos) reconhecido pelo quote. */
  addCoupon: (code: string, discountCents: number) => void
  /** Sobrescreve o usuário do auth falso (ex.: role `customer` p/ testar 403). */
  setAuthUser: (patch: Partial<AuthUser>) => void
  /** Status devolvido por createPasswordToken (default 201). */
  setPasswordTokenStatus: (status: number) => void
  /** Status devolvido por sendMessage (default 202). */
  setSendMessageStatus: (status: number) => void
  /** Resposta de resolveReferralCode (default 200 + view do código). */
  setReferralCodeResult: (status: number, body?: unknown) => void
  /** Resposta de getAmbassadorByToken (default 200 + view da página). */
  setAmbassadorResult: (status: number, body?: unknown) => void
  /** Resposta de createAmbassadorInvite (default 202). */
  setInviteResult: (status: number, body?: unknown) => void
  /** Resposta de redeemScholarship (default 201 completed). */
  setRedeemResult: (status: number, body?: unknown) => void
  /** Resposta de updateAmbassadorPix (default 200). */
  setPixResult: (status: number, body?: unknown) => void
  /**
   * Oferta principal da página do produto (SKU → slug; null = sem principal). Sem registro, o
   * produto responde 404.
   */
  setProductPrimary: (sku: string, slug: string | null) => void
  /** Força o status da leitura do produto (ex.: 503 = catálogo fora); null volta ao normal. */
  setProductResult: (status: number | null) => void
  /** Resposta de resolveReferralLink (default 404). */
  setLinkResult: (status: number, body?: unknown) => void
  /** Resposta de resolveCampaignRedirects (default 200 sem endereços). */
  setRedirectResult: (status: number, body?: unknown) => void
  /** Resposta de lookupInstitutionCode (default 404 `INSTITUTION_CODE_NOT_FOUND`). */
  setInstitutionCodeResult: (status: number, body?: unknown) => void
  /**
   * Resposta de checkInstitutionEnrollment. Default: 200 pagável, ecoando o id pedido (clínica,
   * `aguardando_pagamento`). `null` volta ao default.
   */
  setInstitutionCheckResult: (result: { status: number; body?: unknown } | null) => void
  /**
   * Resposta de confirmInstitutionEnrollment. Default: 200 `{ outcome: 'confirmada', enrollment:
   * null }`. `null` volta ao default.
   */
  setInstitutionConfirmResult: (result: { status: number; body?: unknown } | null) => void
  /**
   * Resposta de getCodePlanEligibility (lote 15). Default: 404 genérico da borda (a rota ausente,
   * como em produção): quem lê trata como "desconhecido". `null` volta ao default.
   */
  setCodePlanEligibilityResult: (result: { status: number; body?: unknown } | null) => void
  /**
   * Resposta de cancelSubscriptionForPlanChange (lote 15). Default: 200 com a view `CANCELED` da
   * assinatura pedida. `null` volta ao default.
   */
  setPlanChangeCancelResult: (
    result:
      | { status: number; body?: unknown }
      | ((id: string) => { status: number; body?: unknown })
      | null,
  ) => void
}

/** Gateway falso em memória (não verifica HMAC; usado nos testes de checkout). */
export function createFakeGateway(): FakeGatewayState {
  const pix: FakePix = {
    txid: 'TX123',
    copiaECola: '00020126...br.gov.bcb.pix...6304ABCD',
    imagemQrcodeBase64: 'iVBORw0KGgo=',
    expiresAt: null,
  }
  const boleto: FakeBoleto = {
    barcode: '34191790010104351004791020150008291070026000',
    digitableLine: '34191.79001 01043.510047 91020.150008 2 91070026000',
    pdfUrl: 'https://efi.example/boleto/pay-1.pdf',
    expiresAt: null,
  }
  const card: FakeCard = { brand: 'visa', last4: '0087', installments: 1 }

  const view = { id: 'pay-1', status: 'PENDING', paidAt: null as string | null }
  const calls: FakeGatewayState['calls'] = {
    create: [],
    createSubscription: [],
    get: [],
    ensureBuyer: [],
    quote: [],
    redeem: [],
    grant: [],
    login: [],
    logout: [],
    passwordTokens: [],
    messages: [],
    resolveCode: [],
    ambassadorByToken: [],
    invites: [],
    redemptions: [],
    pixUpdates: [],
    links: [],
    products: [],
    redirects: 0,
    institutionLookups: [],
    institutionChecks: [],
    institutionConfirms: [],
    codePlanEligibility: [],
    planChangeCancels: [],
  }
  let ensureBuyerStatus = 201
  let ensureBuyerBody: unknown = { userId: 'user-1', created: true }
  let grantStatus = 200
  let createResult: { status: number; body: unknown } | null = null
  let subscriptionResult: { status: number; body: unknown } | null = null
  let passwordTokenStatus = 201
  let sendMessageStatus = 202
  let referralCodeResult: { status: number; body: unknown } = {
    status: 200,
    body: {
      code: 'vo-x7k2',
      ownerKind: 'ambassador',
      displayName: 'Vó Cida',
      giftAvailable: true,
      audience: 'kids',
    },
  }
  let ambassadorResult: { status: number; body: unknown } = {
    status: 200,
    body: {
      name: 'Vó Cida',
      code: 'vo-x7k2',
      shareUrl: 'https://sistemazero.com.br/bolsa/vo-x7k2',
      shareUrls: {
        kids: 'https://sistemazero.com.br/bolsa/vo-x7k2',
        adult: 'https://sistemazero.com.br/bolsa/vo-a9x4',
      },
      stats: { redemptionsCompleted: 2, invitesSent: 5 },
    },
  }
  let inviteResult: { status: number; body: unknown } = { status: 202, body: { ok: true } }
  let redeemResult: { status: number; body: unknown } = {
    status: 201,
    body: { status: 'completed' },
  }
  let pixResult: { status: number; body: unknown } = { status: 200, body: { ok: true } }
  const notFound = { error: { code: 'NOT_FOUND', message: 'Não encontrado' } }
  const notFoundResult = (): GatewayResult => ({ status: 404, body: notFound })
  let linkResult: { status: number; body: unknown } = { status: 404, body: notFound }
  let redirectResult: { status: number; body: unknown } = { status: 200, body: { items: [] } }
  let offerPriceCents = 3700
  const coupons = new Map<string, number>() // code (UPPER) → discountCents
  const offerConfigs = new Map<string, FakeOfferConfig>() // slug → config (default one_time)
  const productPrimary = new Map<string, string | null>() // sku → slug da oferta principal
  let productStatus: number | null = null
  let institutionCodeResult: { status: number; body: unknown } = {
    status: 404,
    body: {
      error: { code: 'INSTITUTION_CODE_NOT_FOUND', message: 'Não encontramos este código.' },
    },
  }
  let institutionCheckResult: { status: number; body?: unknown } | null = null
  let institutionConfirmResult: { status: number; body?: unknown } | null = null
  let codePlanEligibilityResult: { status: number; body?: unknown } | null = null
  let planChangeCancelResult:
    | { status: number; body?: unknown }
    | ((id: string) => { status: number; body?: unknown })
    | null = null

  // ── Auth falso (IdP) — login/me/refresh/logout do admin ──────────────────
  const AUTH_PASSWORD = 'segredo'
  const VALID_ACCESS = 'fake-access-token'
  const VALID_REFRESH = 'fake-refresh-token'
  let authUser: AuthUser = {
    id: 'u-admin',
    email: 'admin@sistemazero.dev',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    status: 'active',
  }
  const authTokens: AuthTokens = {
    accessToken: VALID_ACCESS,
    refreshToken: VALID_REFRESH,
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 1_209_600,
  }
  const unauthorized = (): GatewayResult => ({
    status: 401,
    body: { error: { code: 'INVALID_CREDENTIALS', message: 'Não autenticado' } },
  })

  function bodyForMethod(method: string): Record<string, unknown> {
    const base: Record<string, unknown> = { id: view.id, status: view.status, paidAt: view.paidAt }
    if (method === 'BOLETO') base.boleto = boleto
    else if (method === 'CREDIT_CARD') base.card = card
    else base.pix = pix
    return base
  }

  const paymentIdentities = new Map<string, string>(),
    subscriptionIdentities = new Map<string, number>()
  const gateway: GatewayClient = {
    async readCurrentFinancialSource() {
      // Generic checkout fixtures do not manufacture authority for first grants either.
      return { status: 503, body: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } }
    },
    async observeFinancialSource() {
      // Generic checkout fixtures do not manufacture financial authority.
      return { status: 503, body: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } }
    },
    async getSubscription() {
      return { status: 200, body: { status: 'PENDING' } }
    },
    async createPayment(input, idempotencyKey): Promise<GatewayResult> {
      calls.create.push({ input, idempotencyKey })
      if (createResult) return createResult
      const method = (input as { method?: string }).method ?? 'PIX'
      let id = paymentIdentities.get(idempotencyKey)
      if (!id) {
        id = `pay-${paymentIdentities.size + 1}`
        paymentIdentities.set(idempotencyKey, id)
      }
      return { status: 201, body: { ...bodyForMethod(method), id } }
    },
    async getPayment(paymentId): Promise<GatewayResult> {
      calls.get.push(paymentId)
      return {
        status: 200,
        body: { id: paymentId, status: view.status, paidAt: view.paidAt, pix, boleto, card },
      }
    },
    async getCommerceAccess(): Promise<GatewayResult> {
      return { status: 200, body: { items: [] } }
    },
    async getProductBySku(sku): Promise<GatewayResult> {
      calls.products.push(sku)
      if (productStatus !== null) return { status: productStatus, body: null }
      if (!productPrimary.has(sku))
        return { status: 404, body: { error: { code: 'PRODUCT_NOT_FOUND' } } }
      return { status: 200, body: { sku, primaryOfferSlug: productPrimary.get(sku) } }
    },
    async getOffer(slug): Promise<GatewayResult> {
      const cfg = offerConfigs.get(slug)
      const pricingMode = cfg?.pricingMode ?? 'one_time'
      const accessMode =
        cfg?.accessMode ?? (pricingMode === 'subscription' ? 'billing_cycle' : 'lifetime')
      return {
        status: 200,
        body: {
          id: fakeCatalogId(slug),
          slug,
          name: 'Oferta padrão',
          priceCents: cfg?.priceCents ?? offerPriceCents,
          compareAtPriceCents: null,
          currency: 'BRL',
          guaranteeDays: 7,
          installmentsMax: 12,
          pricingMode,
          accessMode,
          accessDurationValue: cfg?.accessDurationValue ?? null,
          accessDurationUnit: cfg?.accessDurationUnit ?? null,
          billingIntervalMonths: cfg?.billingIntervalMonths ?? null,
          isAvailable: cfg?.isAvailable ?? true,
          product: { name: 'Curso de teste', sku: cfg?.productSku ?? 'curso-qa' },
          content: {
            ...(cfg?.altOffer ? { altOffer: cfg.altOffer } : {}),
            ...(cfg?.pageSellable ? { pageSellable: true } : {}),
            ...(cfg?.paymentMethods !== undefined ? { paymentMethods: cfg.paymentMethods } : {}),
          },
          includes: [{ name: 'Curso de teste', isPrimary: true }],
        },
      }
    },
    async createSubscription(input, idempotencyKey): Promise<GatewayResult> {
      calls.createSubscription.push({ input, idempotencyKey })
      if (subscriptionResult) return subscriptionResult
      let id = subscriptionIdentities.get(idempotencyKey)
      if (!id) {
        id = subscriptionIdentities.size + 1
        subscriptionIdentities.set(idempotencyKey, id)
      }
      const interval = (input as { intervalMonths?: number }).intervalMonths ?? 1
      return {
        status: 201,
        body: {
          id: `sub-${id}`,
          status: 'ACTIVE',
          intervalMonths: interval,
          firstPayment: { id: `pay-sub-${id}`, status: 'PAID' },
        },
      }
    },
    async quoteOffer(slug, couponCode): Promise<GatewayResult> {
      calls.quote.push({ slug, couponCode })
      const cfg = offerConfigs.get(slug)
      const price = cfg?.priceCents ?? offerPriceCents
      const pricingMode = cfg?.pricingMode ?? 'one_time'
      const base = {
        offerId: fakeCatalogId(slug),
        offerSlug: slug,
        currency: 'BRL',
        priceCents: price,
        pricingMode,
        billingIntervalMonths: cfg?.billingIntervalMonths ?? null,
        guaranteeDays: 7,
        accessMode:
          cfg?.accessMode ?? (pricingMode === 'subscription' ? 'billing_cycle' : 'lifetime'),
        accessDurationValue: cfg?.accessDurationValue ?? null,
        accessDurationUnit: cfg?.accessDurationUnit ?? null,
      }
      if (!couponCode) {
        return {
          status: 200,
          body: { ...base, discountCents: 0, finalPriceCents: price, coupon: null },
        }
      }
      const code = couponCode.toUpperCase()
      const discountCents = coupons.get(code)
      if (discountCents === undefined) {
        return {
          status: 404,
          body: { error: { code: 'COUPON_NOT_FOUND', message: 'Cupom inválido' } },
        }
      }
      const discount = Math.min(discountCents, price)
      return {
        status: 200,
        body: {
          ...base,
          discountCents: discount,
          finalPriceCents: price - discount,
          coupon: { code, type: 'fixed', percentOff: null, amountOffCents: discountCents },
        },
      }
    },
    async purchaseQuote(slug, couponCode): Promise<GatewayResult> {
      const result = await gateway.quoteOffer(slug, couponCode)
      if (result.status !== 200) return result
      return {
        ...result,
        body: {
          ...(result.body as Record<string, unknown>),
          purchaseFulfillment: fakePurchaseFulfillment(slug),
        },
      }
    },
    async redeemCoupon(code, idempotencyKey): Promise<GatewayResult> {
      calls.redeem.push({ code, idempotencyKey })
      return { status: 200, body: { ok: true } }
    },
    async ensureBuyer(input): Promise<GatewayResult> {
      calls.ensureBuyer.push({ input })
      return { status: ensureBuyerStatus, body: ensureBuyerBody }
    },
    async recordFinancialSource(): Promise<GatewayResult> {
      throw new Error('Financial notification transport must be explicitly configured in this test')
    },
    async grantMembersAccess(input): Promise<GatewayResult> {
      calls.grant.push({ input })
      return { status: grantStatus, body: { ok: true, granted: 1 } }
    },
    async loginAuth(email, password): Promise<GatewayResult> {
      calls.login.push({ email })
      if (email !== authUser.email || password !== AUTH_PASSWORD) return unauthorized()
      return { status: 200, body: { user: authUser, tokens: authTokens } }
    },
    async getMe(accessToken): Promise<GatewayResult> {
      if (accessToken !== VALID_ACCESS) return unauthorized()
      return { status: 200, body: { user: authUser } }
    },
    async refreshAuth(refreshToken): Promise<GatewayResult> {
      if (refreshToken !== VALID_REFRESH) return unauthorized()
      return { status: 200, body: { tokens: authTokens } }
    },
    async logoutAuth(refreshToken): Promise<GatewayResult> {
      calls.logout.push(refreshToken)
      return { status: 200, body: { ok: true } }
    },
    async createPasswordToken(email): Promise<GatewayResult> {
      calls.passwordTokens.push(email)
      if (passwordTokenStatus !== 201) {
        return { status: passwordTokenStatus, body: { error: { code: 'USER_NOT_FOUND' } } }
      }
      return {
        status: 201,
        body: { token: 'fake-pw-token', expiresAt: new Date(Date.now() + 3_600_000).toISOString() },
      }
    },
    async sendMessage(input, idempotencyKey): Promise<GatewayResult> {
      calls.messages.push({ input, idempotencyKey })
      if (sendMessageStatus !== 202) {
        return { status: sendMessageStatus, body: { error: { code: 'PROVIDER_ERROR' } } }
      }
      return { status: 202, body: { messageId: 'msg-1', status: 'QUEUED' } }
    },
    async resolveReferralLink(code, offerSlug, checkout, kind): Promise<GatewayResult> {
      calls.links.push({ code, offerSlug, checkout, ...(kind ? { kind } : {}) })
      return linkResult
    },
    async resolveReferralLinkForProduct(code, kind, skus, checkout): Promise<GatewayResult> {
      calls.links.push({ code, offerSlug: null, checkout, kind, skus })
      return linkResult
    },
    async resolveCampaignRedirects(): Promise<GatewayResult> {
      calls.redirects++
      return redirectResult
    },
    async resolveReferralCode(code, offer): Promise<GatewayResult> {
      calls.resolveCode.push(offer ? `${code}?offer=${offer}` : code)
      return referralCodeResult
    },
    async getAmbassadorByToken(token): Promise<GatewayResult> {
      calls.ambassadorByToken.push(token)
      return ambassadorResult
    },
    async createAmbassadorInvite(token, input): Promise<GatewayResult> {
      calls.invites.push({ token, input })
      return inviteResult
    },
    async redeemScholarship(input): Promise<GatewayResult> {
      calls.redemptions.push({ input })
      return redeemResult
    },
    async updateAmbassadorPix(token, pixKey): Promise<GatewayResult> {
      calls.pixUpdates.push({ token, pixKey })
      return pixResult
    },
    async lookupInstitutionCode(code): Promise<GatewayResult> {
      calls.institutionLookups.push(code)
      return institutionCodeResult
    },
    async checkInstitutionEnrollment(input): Promise<GatewayResult> {
      calls.institutionChecks.push(input)
      if (institutionCheckResult)
        return { status: institutionCheckResult.status, body: institutionCheckResult.body ?? null }
      return {
        status: 200,
        body: {
          enrollment: {
            id: input.enrollmentId,
            status: 'aguardando_pagamento',
            institutionKind: 'clinica',
          },
          payable: true,
          reason: null,
        },
      }
    },
    async confirmInstitutionEnrollment(input): Promise<GatewayResult> {
      calls.institutionConfirms.push({ input })
      if (institutionConfirmResult)
        return {
          status: institutionConfirmResult.status,
          body: institutionConfirmResult.body ?? null,
        }
      return { status: 200, body: { outcome: 'confirmada', enrollment: null } }
    },
    async getCodePlanEligibility(accountId): Promise<GatewayResult> {
      calls.codePlanEligibility.push(accountId)
      if (codePlanEligibilityResult)
        return {
          status: codePlanEligibilityResult.status,
          body: codePlanEligibilityResult.body ?? null,
        }
      return notFoundResult()
    },
    async cancelSubscriptionForPlanChange(id, input, opts): Promise<GatewayResult> {
      calls.planChangeCancels.push({
        id,
        input,
        ...(opts?.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
      })
      const result =
        typeof planChangeCancelResult === 'function'
          ? planChangeCancelResult(id)
          : planChangeCancelResult
      if (result) return { status: result.status, body: result.body ?? null }
      return { status: 200, body: { id, status: 'CANCELED', cancelRequestedAt: null } }
    },
  }

  return {
    gateway,
    calls,
    auth: {
      access: VALID_ACCESS,
      refresh: VALID_REFRESH,
      password: AUTH_PASSWORD,
      email: authUser.email,
    },
    setAuthUser: (patch: Partial<AuthUser>) => {
      authUser = { ...authUser, ...patch }
    },
    setStatus: (status: string) => {
      view.status = status
      if (status === 'PAID') view.paidAt = new Date().toISOString()
    },
    setEnsureBuyerStatus: (status: number, body?: unknown) => {
      ensureBuyerStatus = status
      if (body !== undefined) ensureBuyerBody = body
    },
    setGrantStatus: (status: number) => {
      grantStatus = status
    },
    setCreateResult: (status: number, body?: unknown) => {
      createResult = { status, body: body ?? null }
    },
    setOfferPrice: (priceCents: number) => {
      offerPriceCents = priceCents
    },
    setOfferConfig: (slug: string, config: FakeOfferConfig) => {
      offerConfigs.set(slug, config)
    },
    setSubscriptionResult: (status: number, body?: unknown) => {
      subscriptionResult = { status, body: body ?? null }
    },
    addCoupon: (code: string, discountCents: number) => {
      coupons.set(code.toUpperCase(), discountCents)
    },
    setPasswordTokenStatus: (status: number) => {
      passwordTokenStatus = status
    },
    setSendMessageStatus: (status: number) => {
      sendMessageStatus = status
    },
    setReferralCodeResult: (status: number, body?: unknown) => {
      referralCodeResult = { status, body: body ?? null }
    },
    setAmbassadorResult: (status: number, body?: unknown) => {
      ambassadorResult = { status, body: body ?? null }
    },
    setInviteResult: (status: number, body?: unknown) => {
      inviteResult = { status, body: body ?? null }
    },
    setRedeemResult: (status: number, body?: unknown) => {
      redeemResult = { status, body: body ?? null }
    },
    setPixResult: (status: number, body?: unknown) => {
      pixResult = { status, body: body ?? null }
    },
    setProductPrimary: (sku: string, slug: string | null) => {
      productPrimary.set(sku, slug)
    },
    setProductResult: (status: number | null) => {
      productStatus = status
    },
    setLinkResult: (status: number, body?: unknown) => {
      linkResult = { status, body: body ?? null }
    },
    setRedirectResult: (status: number, body?: unknown) => {
      redirectResult = { status, body: body ?? null }
    },
    setInstitutionCodeResult: (status: number, body?: unknown) => {
      institutionCodeResult = { status, body: body ?? null }
    },
    setInstitutionCheckResult: (result) => {
      institutionCheckResult = result
    },
    setInstitutionConfirmResult: (result) => {
      institutionConfirmResult = result
    },
    setCodePlanEligibilityResult: (result) => {
      codePlanEligibilityResult = result
    },
    setPlanChangeCancelResult: (result) => {
      planChangeCancelResult = result
    },
  }
}
