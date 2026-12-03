import {
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  FinancialSourceReferenceSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { ForbiddenError, PayloadTooLargeError, UnauthorizedError } from '@sistemazero/core/http'
import { safeEqual } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../domain/entitlement/financial-source.errors'
import { PurchaseContractInvalidError } from '../../domain/entitlement/purchase-contract'
import { getRawBody } from './raw-body'

/** Only after the exact body HMAC. An event schedules work; it is never a financial authority. */
export function readFinancialNotificationInput(input: {
  request: Request
  deliveryId: string
  internalToken?: string
}) {
  const raw = getRawBody(input.request)
  if (new TextEncoder().encode(raw).byteLength > FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES)
    throw new PayloadTooLargeError()
  if (!input.internalToken) throw new FinancialSourceUnavailableError()
  if (!safeEqual(input.request.headers.get('x-internal-token') ?? '', input.internalToken))
    throw new UnauthorizedError()
  const expectedConsumerId = input.request.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)
  if (
    !expectedConsumerId ||
    expectedConsumerId.length > 1024 ||
    expectedConsumerId !== input.request.headers.get('x-consumer-id')
  )
    throw new UnauthorizedError()
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    throw new PurchaseContractInvalidError()
  }
  const parsed = FinancialSourceReferenceSchema.safeParse(body)
  if (!parsed.success || parsed.data.eventId !== input.deliveryId)
    throw new PurchaseContractInvalidError()
  if (parsed.data.consumerId !== expectedConsumerId) throw new ForbiddenError()
  return { reference: parsed.data, expectedConsumerId }
}
