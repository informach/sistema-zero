import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import { readBoundedJsonResponse } from '@sistemazero/core/http'
import type { GatewayClient } from '../lib/gateway-client'
import { json } from '../lib/http'
import { safeEqual } from '../lib/safe-equal'
import type { AcceptedPurchasesPort } from './accepted-purchase'
import {
  AcceptedPurchaseFinancialRefreshError,
  makeAcceptedPurchaseFinancialRefresh,
} from './accepted-purchase-financial-refresh'

/** Private Gateway ingress; never exposed to browser JWTs or a caller-selected Payments identity. */
export async function handleFinancialRefresh(
  request: Request,
  deps: {
    internalToken: string
    repo: Pick<AcceptedPurchasesPort, 'acceptedPurchase'>
    gateway: Pick<GatewayClient, 'observeFinancialSource'>
    clock?: () => Date
    log?: (message: string) => void
  },
): Promise<Response> {
  const reply = (body: unknown, status = 200) => json(body, status, { 'cache-control': 'no-store' })
  if (!deps.internalToken) return reply({ error: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } }, 503)
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return reply({ error: { code: 'UNAUTHORIZED' } }, 401)
  const expectedConsumerId = request.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)
  if (
    !expectedConsumerId ||
    expectedConsumerId.length > 1024 ||
    !/^[\x21-\x7e]+$/.test(expectedConsumerId)
  )
    return reply({ error: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } }, 503)

  let input: unknown
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(new DOMException('request body timeout', 'TimeoutError')),
    2000,
  )
  try {
    input = await readBoundedJsonResponse(
      new Response(request.body, { headers: request.headers }),
      4096,
      AbortSignal.any([controller.signal, request.signal]),
    )
  } catch {
    return reply({ error: { code: 'FINANCIAL_SOURCE_INVALID_REQUEST' } }, 400)
  } finally {
    clearTimeout(timer)
  }
  try {
    const observation = await makeAcceptedPurchaseFinancialRefresh({
      ...deps,
      expectedConsumerId,
    })(input, { signal: request.signal })
    return reply(observation)
  } catch (error) {
    if (error instanceof AcceptedPurchaseFinancialRefreshError)
      return reply({ error: { code: 'FINANCIAL_SOURCE_REFRESH_FAILED' } }, error.status)
    deps.log?.('financial_refresh.failed')
    return reply({ error: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } }, 503)
  }
}
