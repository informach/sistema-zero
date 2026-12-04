import { PublishedActivityLibraryAnswerSchema } from '@sistemazero/core/activity-library'
import {
  ComponentFulfillmentReceiptSchema,
  CreditApplicationReceiptSchema,
  ProfileSelectionReceiptSchema,
  SubscriptionEndReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyPricingQuoteSchema,
  FamilyQuoteLibraryScopeSchema,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'

export { gatewayFamilyAuthority } from './family-authority.adapter'

import type { GatewayClient, GatewayResult } from '../../lib/gateway-client'
import { readPaymentError } from '../payment-creation'
import {
  type CatalogQuotes,
  type ChargeResult,
  CreditRefusedError,
  type CreditsPort,
  DeliveryRefusedError,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  type LibraryDirectory,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  type PayerData,
  type PaymentsPort,
} from './ports'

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
      return read(
        'catalog',
        await gateway.claimFamilyQuote(quoteId, input),
        z.object({ quote: FamilyPricingQuoteSchema }).transform((value) => value.quote),
      )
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

export function gatewayCredits(gateway: GatewayClient): CreditsPort {
  function receipt(result: GatewayResult) {
    const { code } = readPaymentError(result.status, result.body)
    if (result.status === 422 && code === 'CREDIT_RESERVATION_REFUSED')
      throw new CreditRefusedError('not_available', 'Crédito insuficiente para este pedido.')
    if (result.status === 409 && code === 'CREDIT_APPLICATION_CONFLICT')
      throw new CreditRefusedError('conflict', 'A aplicação de crédito precisa de revisão.')
    const parsed = CreditApplicationReceiptSchema.safeParse(result.body)
    if (result.status < 200 || result.status >= 300 || !parsed.success)
      throw new OrderDependencyUnavailableError('payments', 'Crédito não pôde ser conferido.')
    return parsed.data
  }
  async function transition(applicationId: string, action: 'apply' | 'release') {
    const value = receipt(
      await gateway.postSigned(
        `/payments/credit-applications/${encodeURIComponent(applicationId)}/${action}`,
        {},
      ),
    )
    if (value.application.id !== applicationId)
      throw new OrderDependencyUnavailableError('payments', 'Recibo de crédito divergente.')
    return value
  }
  return {
    async reserve(command) {
      const value = receipt(await gateway.postSigned('/payments/credit-applications', command))
      const application = value.application
      if (
        application.operationId !== command.operationId ||
        application.accountId !== command.accountId ||
        application.orderId !== command.orderId ||
        application.amountCents !== command.amountCents
      )
        throw new OrderDependencyUnavailableError('payments', 'Recibo de crédito divergente.')
      return value
    },
    apply: (applicationId) => transition(applicationId, 'apply'),
    release: (applicationId) => transition(applicationId, 'release'),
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
const CanonicalPaymentLookup = PaymentWithOrigin.extend({
  consumerId: z.literal('funnel'),
  currency: z.literal('BRL'),
  amountInCents: z.string().regex(/^[1-9]\d{0,11}$/),
  status: z.enum(['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED']),
  paidAt: z.iso.datetime().nullable(),
})

function customer({ address, ...payer }: PayerData) {
  const { complement, ...required } = address
  return { ...payer, address: complement ? { ...required, complement } : required }
}

export function gatewayPayments(gateway: GatewayClient): PaymentsPort {
  return {
    async lookupPaidOneTime(idempotencyKey) {
      const result = await gateway.postSigned('/payments/lookup', { idempotencyKey })
      if (result.status === 404) return null
      const parsed = result.status === 200 ? CanonicalPaymentLookup.safeParse(result.body) : null
      if (!parsed?.success)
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
