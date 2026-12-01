import {
  ComponentFulfillmentReceiptSchema,
  CreditApplicationReceiptSchema,
  ProfileSelectionReceiptSchema,
} from '@sistemazero/core/commerce/family-order'
import { FamilyPricingQuoteSchema } from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import type { GatewayClient, GatewayResult } from '../../lib/gateway-client'
import {
  type CatalogQuotes,
  type ChargeResult,
  type CreditsPort,
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  type PaymentsPort,
} from './ports'

type Dependency = OrderDependencyUnavailableError['dependency']

function message(body: unknown, fallback: string) {
  if (body && typeof body === 'object' && 'error' in body) {
    const error = (body as { error?: { message?: unknown } }).error
    if (typeof error?.message === 'string') return error.message
  }
  if (body && typeof body === 'object' && 'message' in body) {
    const text = (body as { message?: unknown }).message
    if (typeof text === 'string') return text
  }
  return fallback
}

/** 2xx validado pelo contrato; 409 conflito; outros 4xx inválido; 5xx/rede indisponível. */
function read<T>(dependency: Dependency, result: GatewayResult, schema: z.ZodType<T>): T {
  if (result.status >= 200 && result.status < 300) {
    const parsed = schema.safeParse(result.body)
    if (parsed.success) return parsed.data
    throw new OrderDependencyUnavailableError(dependency, 'Resposta fora do contrato.')
  }
  if (result.status === 409)
    throw new FamilyOrderConflictError(message(result.body, 'Conflito na operação.'))
  if (result.status >= 400 && result.status < 500 && result.status !== 429)
    throw new FamilyOrderValidationError(message(result.body, 'Pedido recusado.'))
  throw new OrderDependencyUnavailableError(
    dependency,
    message(result.body, 'Serviço indisponível.'),
  )
}

export function gatewayCatalogQuotes(gateway: GatewayClient): CatalogQuotes {
  return {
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

export function gatewayMembersDelivery(gateway: GatewayClient): MembersDelivery {
  return {
    async fulfill(command) {
      return read(
        'members',
        await gateway.postSigned('/members/internal/commerce/fulfillments', command),
        ComponentFulfillmentReceiptSchema,
      )
    },
    async selectProfiles(command) {
      return read(
        'members',
        await gateway.postSigned('/members/internal/commerce/profile-selections', command),
        ProfileSelectionReceiptSchema,
      )
    },
  }
}

export function gatewayCredits(gateway: GatewayClient): CreditsPort {
  return {
    async reserve(command) {
      return read(
        'payments',
        await gateway.postSigned('/payments/credit-applications', command),
        CreditApplicationReceiptSchema,
      )
    },
    async apply(applicationId) {
      return read(
        'payments',
        await gateway.postSigned(
          `/payments/credit-applications/${encodeURIComponent(applicationId)}/apply`,
          {},
        ),
        CreditApplicationReceiptSchema,
      )
    },
    async release(applicationId) {
      return read(
        'payments',
        await gateway.postSigned(
          `/payments/credit-applications/${encodeURIComponent(applicationId)}/release`,
          {},
        ),
        CreditApplicationReceiptSchema,
      )
    },
  }
}

function charge(result: GatewayResult, subscription: boolean): ChargeResult {
  const body = (result.body ?? {}) as {
    id?: unknown
    status?: unknown
    firstPayment?: { id?: unknown; status?: unknown }
    paymentCreation?: unknown
  }
  if (result.status === 201 || result.status === 202 || result.status === 200) {
    const paymentId = subscription ? body.firstPayment?.id : body.id
    if (typeof paymentId !== 'string') return { state: 'unknown' }
    return {
      state: 'recorded',
      paymentId,
      subscriptionId: subscription && typeof body.id === 'string' ? body.id : null,
      paid: (subscription ? body.firstPayment?.status : body.status) === 'PAID',
    }
  }
  if (result.status >= 400 && result.status < 500 && body.paymentCreation === 'not_started')
    return { state: 'rejected', reason: message(result.body, 'Pagamento recusado.') }
  return { state: 'unknown' }
}

export function gatewayPayments(gateway: GatewayClient): PaymentsPort {
  return {
    async createOneTime(input) {
      return charge(
        await gateway.createPayment(
          {
            amountInCents: input.amountCents,
            method: input.method.kind === 'pix' ? 'PIX' : 'CREDIT_CARD',
            description: input.description,
            customer: { ...input.payer },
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
        false,
      )
    },
    async createSubscription(input) {
      return charge(
        await gateway.createSubscription(
          {
            amountInCents: input.amountCents,
            intervalMonths: input.intervalMonths,
            description: input.description,
            customer: { ...input.payer, address: { ...input.payer.address } },
            card: input.card,
            metadata: input.metadata,
          },
          input.idempotencyKey,
        ),
        true,
      )
    },
  }
}
