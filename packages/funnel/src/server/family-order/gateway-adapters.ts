import { PublishedActivityLibraryAnswerSchema } from '@sistemazero/core/activity-library'
import {
  ComponentFulfillmentReceiptSchema,
  FamilyLibraryOfferListSchema,
  FamilyLibraryOfferLookupRequestSchema,
  FamilyLibraryOfferLookupViewSchema,
  FamilyLibraryOfferPageQuerySchema,
  familyLibraryOfferScopeText,
  LicenseEarlyEndReceiptSchema,
  PartialRefundReceiptSchema,
  ProfileSelectionReceiptSchema,
  PurchaseRefundReceiptSchema,
  RecurringAmountReceiptSchema,
  SubscriptionEndReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  type CourseCreditReceipt,
  CourseCreditReceiptSchema,
  CourseCreditSourcesResponseSchema,
  FamilyPricingQuoteSchema,
  FamilyQuoteLibraryScopeSchema,
  familyOfferSlug,
  StandaloneCoursePurchasesResponseSchema,
} from '@sistemazero/core/family-commerce'
import {
  LiveCanceledPurchasesSchema,
  LiveGroupHoldViewSchema,
  LiveGroupWithdrawalResultSchema,
  LiveSeatHoldViewSchema,
} from '@sistemazero/core/live'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'

export { gatewayFamilyAuthority } from './family-authority.adapter'

import type { GatewayClient, GatewayResult } from '../../lib/gateway-client'
import { readPaymentError } from '../payment-creation'
import {
  type CatalogQuotes,
  type ChargeResult,
  type CourseCreditFacts,
  CreditRefusedError,
  type CreditsPort,
  DeliveryRefusedError,
  FAMILY_PACKAGE_UNAVAILABLE,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  type FamilyPackageCatalog,
  FamilyQuoteExpiredError,
  type LibraryDirectory,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  PartialRefundRefusedError,
  type PartialRefunds,
  type PayerData,
  type PaymentsPort,
  type PixCharges,
  type RecurringAmounts,
  type WorkshopGroupWithdrawals,
  type WorkshopHolds,
} from './ports'
import type { WorkshopCancellationSource } from './workshop-cancellation'

type Dependency = OrderDependencyUnavailableError['dependency']

/** Credencial, rota ou limite: problema entre serviços, não do pedido. Tenta de novo. */
const BETWEEN_SERVICES = new Set([401, 403, 408, 425, 429])

/** 2xx validado pelo contrato; 409 conflito; outros 4xx inválido; entre serviços/5xx/rede: indisponível. */
function read<T>(dependency: Dependency, result: GatewayResult, schema: z.ZodType<T>): T {
  if (result.status >= 200 && result.status < 300) {
    const parsed = schema.safeParse(result.body)
    if (parsed.success) return parsed.data
    throw new OrderDependencyUnavailableError(dependency, 'Resposta fora do contrato.')
  }
  if (result.status === 409) throw new FamilyOrderConflictError('Conflito na operação.')
  if (result.status >= 400 && result.status < 500 && !BETWEEN_SERVICES.has(result.status))
    throw new FamilyOrderValidationError('Pedido recusado.')
  throw new OrderDependencyUnavailableError(dependency, 'Serviço indisponível.')
}

export function gatewayCatalogQuotes(gateway: GatewayClient): CatalogQuotes {
  return {
    async scope(quoteId, checkoutContextId) {
      const scope = read(
        'catalog',
        await gateway.postSigned(`/catalog/internal/family-prices/quotes/${quoteId}/scope`, {
          checkoutContextId,
        }),
        FamilyQuoteLibraryScopeSchema,
      )
      if (scope.quoteId !== quoteId || scope.checkoutContextId !== checkoutContextId)
        throw new OrderDependencyUnavailableError('catalog', 'Escopo de cotação divergente.')
      return scope
    },
    async claim(quoteId, input) {
      // A reserva devolve `{quote, claim}`; o preço vem da cotação persistida no Catalog.
      const result = await gateway.claimFamilyQuote(quoteId, input)
      // Cotação vencida tem nome próprio (a criança extra devolve o motivo à família); continua
      // sendo um conflito para os outros pedidos.
      if (
        result.status === 409 &&
        CatalogRefusalSchema.safeParse(result.body).data?.error.code === 'FAMILY_QUOTE_EXPIRED'
      )
        throw new FamilyQuoteExpiredError()
      return read(
        'catalog',
        result,
        z.object({ quote: FamilyPricingQuoteSchema }).transform((value) => value.quote),
      )
    },
  }
}

const CatalogOfferRefSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  status: z.string(),
  content: z.object({ commerceModel: z.string().optional() }).nullable(),
})
const CatalogRefusalSchema = z.object({
  error: z.object({ code: z.string(), message: z.string().min(1).max(300) }),
})

/**
 * O pacote da família no Catalog. A oferta é lida pela rota pública (`GET /catalog/offers/:slug`,
 * rascunho = 404) e só vale ativa, do modelo `family_v2` e com o código pedido. A recusa da
 * cotação (`FAMILY_QUOTE_NOT_ELIGIBLE`: plano vigente, renovação fora da janela, teto de extras)
 * chega à família com a frase do Catalog; venda desligada ou preço fora do ar, como "ainda não
 * disponível".
 */
export function gatewayFamilyPackageCatalog(gateway: GatewayClient): FamilyPackageCatalog {
  return {
    async offerId(code) {
      const result = await gateway.getOffer(familyOfferSlug(code))
      if (result.status === 404) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const offer = read('catalog', result, CatalogOfferRefSchema)
      if (offer.code !== code || offer.content?.commerceModel !== 'family_v2')
        throw new OrderDependencyUnavailableError('catalog', 'Oferta do pacote divergente.')
      if (offer.status !== 'active') throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      return offer.id
    },
    async quote(input) {
      const result = await gateway.postSigned('/catalog/internal/family-prices/quotes', input)
      const refusal = CatalogRefusalSchema.safeParse(result.body)
      if (result.status === 422 && refusal.data?.error.code === 'FAMILY_QUOTE_NOT_ELIGIBLE')
        throw new FamilyOrderValidationError(refusal.data.error.message)
      if (
        result.status === 409 &&
        ['FAMILY_COMMERCE_DISABLED', 'FAMILY_PRICE_UNAVAILABLE'].includes(
          refusal.data?.error.code ?? '',
        )
      )
        throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const quote = read('catalog', result, FamilyPricingQuoteSchema)
      if (
        quote.checkoutContextId !== input.checkoutContextId ||
        quote.snapshot.id !== input.quoteId
      )
        throw new OrderDependencyUnavailableError('catalog', 'Cotação divergente.')
      return quote
    },
    async libraryOffers(input) {
      const query = FamilyLibraryOfferPageQuerySchema.parse(input)
      const result = await gateway.familyLibraryOffers(query)
      const refusal = CatalogRefusalSchema.safeParse(result.body)
      if (
        result.status === 409 &&
        ['FAMILY_COMMERCE_DISABLED', 'FAMILY_PRICE_UNAVAILABLE'].includes(
          refusal.data?.error.code ?? '',
        )
      )
        throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const page = read('catalog', result, FamilyLibraryOfferListSchema)
      if (
        page.items.length > query.limit ||
        (page.nextCursor &&
          page.nextCursor.scopeHash !== sha256Hex(familyLibraryOfferScopeText(query)))
      )
        throw new OrderDependencyUnavailableError(
          'catalog',
          'Página fora da consulta de bibliotecas.',
        )
      return page
    },
    async libraryOffer(input) {
      const request = FamilyLibraryOfferLookupRequestSchema.parse(input)
      const result = read(
        'catalog',
        await gateway.familyLibraryOffer(request),
        FamilyLibraryOfferLookupViewSchema,
      )
      if (result.request.libraryId !== request.libraryId || result.request.slug !== request.slug)
        throw new OrderDependencyUnavailableError('catalog', 'Biblioteca fora da consulta.')
      return result
    },
  }
}

/**
 * P1-10: o Members responde o id só da biblioteca PUBLICADA (com atividade vigente). `null` é
 * resposta de verdade (não publicada); o pedido recusa com a dependência. Qualquer outra coisa
 * (status, corpo fora do contrato, slug trocado) é indisponibilidade, nunca "não publicada".
 */
export function gatewayLibraryDirectory(gateway: GatewayClient): LibraryDirectory {
  return {
    async publishedLibraryId(slug) {
      const result = await gateway.postSigned('/members/internal/activity-libraries/published', {
        slug,
      })
      const parsed =
        result.status === 200 ? PublishedActivityLibraryAnswerSchema.safeParse(result.body) : null
      if (!parsed?.success || parsed.data.slug !== slug)
        throw new OrderDependencyUnavailableError(
          'members',
          'Não foi possível conferir a biblioteca publicada.',
        )
      return parsed.data.libraryId
    },
  }
}

/** A reserva da vaga no Members; o motivo da recusa (turma completa, fora da venda) chega à tela. */
export function gatewayWorkshopHolds(gateway: GatewayClient): WorkshopHolds {
  const call = async (path: string, body: unknown) => {
    const result = await gateway.postSigned(path, body)
    if (result.status === 409 || result.status === 404) {
      const message = (result.body as { error?: { message?: unknown } } | null)?.error?.message
      throw new FamilyOrderConflictError(
        typeof message === 'string' && message.length <= 300
          ? message
          : 'A vaga desta turma não pôde ser reservada agora.',
      )
    }
    return read('members', result, LiveSeatHoldViewSchema)
  }
  const group = async (path: string, body: unknown) => {
    const result = await gateway.postSigned(path, body)
    if (result.status === 409 || result.status === 404) {
      const message = (result.body as { error?: { message?: unknown } } | null)?.error?.message
      throw new FamilyOrderConflictError(
        typeof message === 'string' && message.length <= 300
          ? message
          : 'Esta turma não pôde ser reservada agora.',
      )
    }
    return read('members', result, LiveGroupHoldViewSchema)
  }
  return {
    hold: (input) => call('/members/internal/commerce/workshop-holds', input),
    release: (holdId, operationId) =>
      call(`/members/internal/commerce/workshop-holds/${holdId}/release`, { operationId }),
    holdGroup: (input) => group('/members/internal/commerce/workshop-groups', input),
    releaseGroup: (cohortId, operationId) =>
      group(`/members/internal/commerce/workshop-groups/${cohortId}/release`, { operationId }),
  }
}

/** A desistência da turma exclusiva no Members (o 404 é a turma que não existe mais). */
export function gatewayWorkshopGroupWithdrawals(gateway: GatewayClient): WorkshopGroupWithdrawals {
  return {
    async withdraw(cohortId, command) {
      const result = await gateway.postSigned(
        `/members/internal/commerce/workshop-groups/${cohortId}/withdraw`,
        command,
      )
      if (result.status === 404)
        return { kind: 'refused', reason: 'A turma desta compra não foi encontrada.' }
      return read('members', result, LiveGroupWithdrawalResultSchema)
    },
  }
}

/** As compras pagas das turmas canceladas por não formar, listadas pelo Members. */
export function gatewayWorkshopCancellationSource(
  gateway: GatewayClient,
): WorkshopCancellationSource {
  return {
    async canceledPurchases() {
      const result = await gateway.postSigned(
        '/members/internal/commerce/workshop-cancellations',
        {},
      )
      return read('members', result, LiveCanceledPurchasesSchema).purchases
    },
  }
}

export function gatewayMembersDelivery(gateway: GatewayClient): MembersDelivery {
  return {
    async fulfill(command) {
      const result = await gateway.postSigned('/members/internal/commerce/fulfillments', command)
      // Só 409 e 422 são recusa do comando. Um 400/404 aparece quando as versões dos serviços
      // divergem durante um deploy: continua pendente, visível, e se resolve sozinho.
      if (result.status === 409 || result.status === 422)
        throw new DeliveryRefusedError('Entrega recusada pelo Members.')
      if (result.status >= 400 && result.status < 500)
        throw new OrderDependencyUnavailableError(
          'members',
          `Entrega não aceita pelo Members (${result.status}).`,
        )
      return read('members', result, ComponentFulfillmentReceiptSchema)
    },
    async endSubscription(command) {
      return read(
        'members',
        await gateway.postSigned('/members/internal/commerce/subscription-ends', command),
        SubscriptionEndReceiptSchema,
      )
    },
    async refundPurchase(command) {
      const result = await gateway.postSigned(
        '/members/internal/commerce/purchase-refunds',
        command,
      )
      // 409/422: o Members recusou revogar esta entrega (recibo divergente, oficina da P1-16);
      // vira conferência. O resto (rede, 5xx, versões divergentes no deploy): reentregar.
      if (result.status === 409 || result.status === 422)
        throw new DeliveryRefusedError('Estorno recusado pelo Members.')
      if (result.status >= 400 && result.status < 500)
        throw new OrderDependencyUnavailableError(
          'members',
          `Estorno não aceito pelo Members (${result.status}).`,
        )
      const receipt = read('members', result, PurchaseRefundReceiptSchema)
      if (receipt.operationId !== command.operationId)
        throw new OrderDependencyUnavailableError('members', 'Recibo de estorno divergente.')
      return receipt
    },
    async endLicenseEarly(command, acceptance) {
      const receipt = read(
        'members',
        await gateway.postSigned('/members/internal/commerce/license-early-ends', {
          protocol: 'family_early_exit_v2',
          command,
          acceptanceHash: acceptance.recordHash,
        }),
        LicenseEarlyEndReceiptSchema,
      )
      if (receipt.operationId !== command.operationId)
        throw new OrderDependencyUnavailableError('members', 'Recibo de saída divergente.')
      return receipt
    },
    async selectProfiles(command, accountId) {
      return read(
        'members',
        await gateway.postSigned('/members/internal/commerce/profile-selections', {
          accountId,
          command,
        }),
        ProfileSelectionReceiptSchema,
      )
    },
  }
}

/** Recusas da devolução parcial: a equipe financeira decide; o resto tenta de novo depois. */
const PARTIAL_REFUND_REFUSALS = new Set([
  'PARTIAL_REFUND_CONFLICT',
  'PARTIAL_REFUND_NOT_SUPPORTED',
  'PAYMENT_NOT_FOUND',
])

/**
 * Devolução parcial no Payments (`/payments/partial-refunds`, só o funil). O recibo precisa ser
 * desta chave, deste pagamento e deste valor; qualquer outra coisa é indisponibilidade.
 */
export function gatewayPartialRefunds(gateway: GatewayClient): PartialRefunds {
  return {
    async request(command) {
      const result = await gateway.postSigned('/payments/partial-refunds', command)
      const { code, message } = readPaymentError(result.status, result.body)
      if ([404, 409, 422].includes(result.status) && PARTIAL_REFUND_REFUSALS.has(code))
        throw new PartialRefundRefusedError(message ?? 'Devolução recusada pelo Payments.')
      const parsed = PartialRefundReceiptSchema.safeParse(result.body)
      if (result.status !== 200 || !parsed.success)
        throw new OrderDependencyUnavailableError('payments', 'Devolução ainda sem resposta.')
      const refund = parsed.data.refund
      if (
        refund.key !== command.key ||
        refund.paymentId !== command.paymentId ||
        refund.amountCents !== command.amountCents
      )
        throw new OrderDependencyUnavailableError('payments', 'Recibo de devolução divergente.')
      return parsed.data
    },
  }
}

/**
 * Valor recorrente da assinatura da base (`/payments/subscriptions/:id/recurring-amount`, só o
 * funil, 35 s na borda). O recibo é conferido pela chave e pela assinatura; só código canônico do
 * Payments é recusa.
 */
export function gatewayRecurringAmounts(gateway: GatewayClient): RecurringAmounts {
  return {
    async change(subscriptionId, command) {
      const result = await gateway.postSigned(
        `/payments/subscriptions/${encodeURIComponent(subscriptionId)}/recurring-amount`,
        command,
      )
      const { code, message } = readPaymentError(result.status, result.body)
      if (result.status === 409 && code === 'RECURRING_AMOUNT_CONFLICT')
        return { kind: 'conflict', message: message ?? 'Mudança de valor em conflito.' }
      if (result.status === 409 && code === 'RECURRING_AMOUNT_UNAVAILABLE')
        return { kind: 'unavailable', message: message ?? 'Mudança de valor indisponível agora.' }
      if (result.status === 404 && code === 'SUBSCRIPTION_NOT_FOUND') return { kind: 'not_found' }
      const parsed = RecurringAmountReceiptSchema.safeParse(result.body)
      if (
        result.status !== 200 ||
        !parsed.success ||
        parsed.data.key !== command.key ||
        parsed.data.subscriptionId !== subscriptionId
      )
        throw new OrderDependencyUnavailableError(
          'payments',
          'Mudança da mensalidade ainda sem resposta.',
        )
      return { kind: 'receipt', receipt: parsed.data }
    },
  }
}

/** Recusa do Payments por código canônico; status sozinho nunca prova recusa. */
const COURSE_CREDIT_UNAVAILABLE: Readonly<Record<string, string>> = {
  COURSE_CREDIT_NOT_ELIGIBLE: 'O pagamento do curso não pode mais gerar crédito.',
  COURSE_CREDIT_SOURCE_BUSY: 'O crédito deste curso já está em uso em outro pedido.',
  COURSE_CREDIT_FAMILY_TAKEN: 'A família já usou o crédito de outro curso.',
}

/**
 * Crédito do curso avulso no Payments (`/payments/course-credits*`, só o funil). Todo recibo é
 * conferido contra o pedido por quem chama; aqui só o contrato e a identidade da reserva.
 */
export function gatewayCredits(gateway: GatewayClient): CreditsPort {
  function receipt(result: GatewayResult, claimId?: string): CourseCreditReceipt {
    const { code } = readPaymentError(result.status, result.body)
    const unavailable = COURSE_CREDIT_UNAVAILABLE[code]
    if (unavailable && (result.status === 409 || result.status === 422))
      throw new CreditRefusedError('not_available', unavailable)
    if (
      (result.status === 409 && code === 'COURSE_CREDIT_CONFLICT') ||
      (result.status === 404 && code === 'COURSE_CREDIT_NOT_FOUND')
    )
      throw new CreditRefusedError('conflict', 'A reserva do crédito do curso precisa de revisão.')
    // 503 COURSE_CREDIT_RELEASE_PENDING: as cobranças ainda podem pagar; o ciclo repete depois.
    const parsed = CourseCreditReceiptSchema.safeParse(result.body)
    if (result.status < 200 || result.status >= 300 || !parsed.success)
      throw new OrderDependencyUnavailableError(
        'payments',
        'Crédito do curso não pôde ser conferido.',
      )
    if (claimId !== undefined && parsed.data.claim.id !== claimId)
      throw new OrderDependencyUnavailableError('payments', 'Recibo de crédito divergente.')
    return parsed.data
  }
  const path = (claimId: string, action: 'start' | 'apply' | 'release') =>
    `/payments/course-credits/${encodeURIComponent(claimId)}/${action}`
  return {
    async reserve(command) {
      const value = receipt(await gateway.postSigned('/payments/course-credits', command))
      const claim = value.claim
      if (
        claim.operationId !== command.operationId ||
        claim.orderId !== command.orderId ||
        claim.familyId !== command.familyId ||
        claim.sourcePaymentId !== command.sourcePaymentId ||
        claim.buyerAccountId !== command.buyerAccountId ||
        claim.amountCents !== command.amountCents
      )
        throw new OrderDependencyUnavailableError('payments', 'Recibo de crédito divergente.')
      return value
    },
    start: async (claimId, targets) =>
      receipt(await gateway.postSigned(path(claimId, 'start'), { targets }), claimId),
    apply: async (claimId, zeroCharge) =>
      receipt(await gateway.postSigned(path(claimId, 'apply'), { zeroCharge }), claimId),
    release: async (claimId) =>
      receipt(await gateway.postSigned(path(claimId, 'release'), {}), claimId),
  }
}

/**
 * Fatos do crédito do curso: o curso e o prazo pelo Members, o dinheiro e a reserva pelo Payments.
 * Resposta fora do contrato ou de outra conta é indisponibilidade, nunca "sem curso".
 */
export function gatewayCourseCreditFacts(gateway: GatewayClient): CourseCreditFacts {
  return {
    async purchases(accountIds) {
      const answer = read(
        'members',
        await gateway.postSigned('/members/internal/commerce/standalone-courses', { accountIds }),
        StandaloneCoursePurchasesResponseSchema,
      )
      if (answer.courses.some((course) => !accountIds.includes(course.accountId)))
        throw new OrderDependencyUnavailableError('members', 'Curso de outra conta na resposta.')
      return answer.courses.map((course) => ({
        paymentId: course.paymentId,
        accountId: course.accountId,
        name: course.name,
        accessEndsAt: course.accessEndsAt,
      }))
    },
    async sources(accountIds, paymentIds) {
      const answer = read(
        'payments',
        await gateway.postSigned('/payments/course-credits/sources', { accountIds, paymentIds }),
        CourseCreditSourcesResponseSchema,
      )
      if (
        answer.sources.some(
          (source) =>
            !paymentIds.includes(source.paymentId) || !accountIds.includes(source.ownerAccountId),
        )
      )
        throw new OrderDependencyUnavailableError(
          'payments',
          'Pagamento fora do pedido na resposta.',
        )
      return answer.sources
    },
  }
}

const PaymentReceipt = z.object({ id: z.uuid(), status: z.string() })
const SubscriptionReceipt = z.object({
  id: z.uuid(),
  status: z.string(),
  // O Payments só traz o 1º ciclo quando a operadora o expõe na criação.
  firstPayment: PaymentReceipt.nullish(),
})
const CLOSED_PAYMENT = new Set(['FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED'])
const CLOSED_SUBSCRIPTION = new Set(['CANCELED', 'EXPIRED'])

function refused(result: GatewayResult): ChargeResult {
  const failure = readPaymentError(result.status, result.body)
  return failure.notCreated
    ? { state: 'rejected', reason: failure.message ?? 'Pagamento recusado.' }
    : { state: 'unknown' }
}

function oneTimeResult(result: GatewayResult): ChargeResult {
  if (![200, 201, 202].includes(result.status)) return refused(result)
  const receipt = PaymentReceipt.safeParse(result.body)
  if (!receipt.success) return { state: 'unknown' }
  return {
    state: 'recorded',
    paymentId: receipt.data.id,
    subscriptionId: null,
    outcome: CLOSED_PAYMENT.has(receipt.data.status) ? 'closed' : 'open',
  }
}

function subscriptionResult(result: GatewayResult): ChargeResult {
  if (![200, 201].includes(result.status)) return refused(result)
  const receipt = SubscriptionReceipt.safeParse(result.body)
  if (!receipt.success) return { state: 'unknown' }
  const first = receipt.data.firstPayment
  return {
    state: 'recorded',
    paymentId: first?.id ?? null,
    subscriptionId: receipt.data.id,
    outcome: CLOSED_SUBSCRIPTION.has(receipt.data.status)
      ? 'closed'
      : first && CLOSED_PAYMENT.has(first.status)
        ? 'refused'
        : 'open',
  }
}

const PaymentWithOrigin = z.object({
  id: z.uuid(),
  amountInCents: z.string().regex(/^\d{1,12}$/),
  subscriptionId: z.uuid().nullish(),
  metadata: z.object({ familyOrderId: z.uuid(), chargeId: z.uuid() }),
})
/** O Pix aberto de um pagamento (`GET /payments/:id`, view do consumidor `funnel`). */
const PaymentPix = z.object({
  id: z.uuid(),
  status: z.string().min(1),
  pix: z
    .object({
      copiaECola: z.string().min(1).max(1000),
      imagemQrcodeBase64: z.string().max(200_000).nullish(),
      expiresAt: z.iso.datetime({ offset: true }).nullish(),
    })
    .nullish(),
})
const CanonicalPaymentLookup = PaymentWithOrigin.extend({
  consumerId: z.enum(['gateway', 'funnel']),
  currency: z.literal('BRL'),
  amountInCents: z.string().regex(/^[1-9]\d{0,11}$/),
  status: z.enum(['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED']),
  paidAt: z.iso.datetime().nullable(),
})

function customer({ address, ...payer }: PayerData) {
  const { complement, ...required } = address
  return { ...payer, address: complement ? { ...required, complement } : required }
}

export function gatewayPayments(
  gateway: GatewayClient,
  expectedConsumer: 'gateway' | 'funnel',
): PaymentsPort {
  return {
    async lookupPaidOneTime(idempotencyKey) {
      const result = await gateway.postSigned('/payments/lookup', { idempotencyKey })
      if (result.status === 404) return null
      const parsed = result.status === 200 ? CanonicalPaymentLookup.safeParse(result.body) : null
      if (!parsed?.success || parsed.data.consumerId !== expectedConsumer)
        throw new OrderDependencyUnavailableError(
          'payments',
          'Fonte do pagamento não pôde ser conferida.',
        )
      const payment = parsed.data
      if (payment.subscriptionId)
        throw new OrderDependencyUnavailableError(
          'payments',
          'A fonte não corresponde a uma compra avulsa.',
        )
      if (payment.status !== 'PAID') return null
      if (!payment.paidAt)
        throw new OrderDependencyUnavailableError(
          'payments',
          'Pagamento sem data canônica de confirmação.',
        )
      return {
        paymentId: payment.id,
        orderId: payment.metadata.familyOrderId,
        chargeId: payment.metadata.chargeId,
        amountCents: Number(payment.amountInCents),
        subscriptionId: null,
        paidAt: new Date(payment.paidAt),
      }
    },
    async createOneTime(input) {
      return oneTimeResult(
        await gateway.createPayment(
          {
            amountInCents: input.amountCents,
            method: input.method.kind === 'pix' ? 'PIX' : 'CREDIT_CARD',
            description: input.description,
            customer: customer(input.payer),
            ...(input.method.kind === 'card'
              ? {
                  card: {
                    token: input.method.token,
                    brand: input.method.brand,
                    last4: input.method.last4,
                    installments: 1,
                  },
                }
              : {}),
            metadata: input.metadata,
          },
          input.idempotencyKey,
        ),
      )
    },
    async createSubscription(input) {
      return subscriptionResult(
        await gateway.createSubscription(
          {
            amountInCents: input.amountCents,
            intervalMonths: input.intervalMonths,
            description: input.description,
            customer: customer(input.payer),
            card: input.card,
            metadata: input.metadata,
            ...(input.courseCredit
              ? {
                  firstChargeAmountInCents: input.courseCredit.firstChargeCents,
                  courseCreditId: input.courseCredit.courseCreditId,
                }
              : {}),
          },
          input.idempotencyKey,
        ),
      )
    },
    async origin(paymentId) {
      const result = await gateway.getPayment(paymentId)
      if (result.status === 404) return null
      if (result.status !== 200)
        throw new OrderDependencyUnavailableError('payments', 'Pagamento não pôde ser conferido.')
      const payment = PaymentWithOrigin.safeParse(result.body)
      if (!payment.success || payment.data.id !== paymentId) return null
      return {
        orderId: payment.data.metadata.familyOrderId,
        chargeId: payment.data.metadata.chargeId,
        amountCents: Number(payment.data.amountInCents),
        subscriptionId: payment.data.subscriptionId ?? null,
      }
    },
  }
}

/**
 * O Pix da cobrança única para a conta pagar (proposta Família, assinatura pela conta). Só o
 * pagamento PENDENTE mostra o QR; pago, encerrado ou sem Pix = `null`. Outro id na resposta ou
 * Payments fora do ar = indisponibilidade (a tela tenta de novo), nunca "sem Pix".
 */
export function gatewayPixCharges(gateway: Pick<GatewayClient, 'getPayment'>): PixCharges {
  return {
    async pix(paymentId) {
      const result = await gateway.getPayment(paymentId)
      if (result.status === 404) return null
      if (result.status !== 200)
        throw new OrderDependencyUnavailableError('payments', 'Pagamento não pôde ser lido.')
      const payment = PaymentPix.safeParse(result.body)
      if (!payment.success || payment.data.id !== paymentId)
        throw new OrderDependencyUnavailableError('payments', 'Pagamento fora do contrato.')
      const pix = payment.data.pix
      if (payment.data.status !== 'PENDING' || !pix) return null
      return {
        copiaECola: pix.copiaECola,
        qrCodeBase64: pix.imagemQrcodeBase64 ?? null,
        expiresAt: pix.expiresAt ?? null,
      }
    },
  }
}
