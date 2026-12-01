import {
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  FinancialPurchaseGrantSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { ForbiddenError, PayloadTooLargeError, UnauthorizedError } from '@sistemazero/core/http'
import { safeEqual } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import { PurchaseContractInvalidError } from '../../domain/entitlement/purchase-contract'
import { getRawBody } from './raw-body'

/** Call only after verifying the HMAC over this exact raw body, before generic webhook dedupe. */
export function readFinancialGrantInput(input: {
  request: Request
  deliveryId: string
  internalToken?: string
}) {
  const raw = getRawBody(input.request)
  if (new TextEncoder().encode(raw).byteLength > FINANCIAL_PURCHASE_GRANT_MAX_BYTES)
    throw new PayloadTooLargeError()
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new PurchaseContractInvalidError()
  }
  if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'financialPurchase')) return null
  const parsed = FinancialPurchaseGrantSchema.safeParse(value)
  if (!parsed.success) throw new PurchaseContractInvalidError()
  if (!input.internalToken) throw new FinancialSourceUnavailableError()
  if (!safeEqual(input.request.headers.get('x-internal-token') ?? '', input.internalToken))
    throw new UnauthorizedError('Entrega financeira não autorizada.')
  const expectedConsumerId = input.request.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)
  if (
    !expectedConsumerId ||
    expectedConsumerId.length > 1024 ||
    expectedConsumerId !== input.request.headers.get('x-consumer-id')
  )
    throw new UnauthorizedError('Contexto da entrega financeira inválido.')
  if (parsed.data.financialPurchase.reference.consumerId !== expectedConsumerId)
    throw new ForbiddenError('A origem financeira não pertence ao consumidor autenticado.')
  if (
    input.deliveryId !==
    `grant:${parsed.data.paymentId}:${parsed.data.financialPurchase.reference.eventId}`
  )
    throw new PurchaseContractInvalidError()
  return { grant: parsed.data, expectedConsumerId }
}
