import {
  FAMILY_PAUSE_BODY_LIMIT,
  FamilyPauseReturnRequestSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { json } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import type { createPaidFamilyBasePresence } from './paid-base-presence'
import { type PauseReturnWindow, pauseReturnWindow } from './pause-return-window'

/** Token interno + produtor autenticado/injetado pela rota HMAC exclusiva do Gateway. */
export async function handlePaidFamilyBasePresence(
  request: Request,
  deps: {
    internalToken: string
    source: ReturnType<typeof createPaidFamilyBasePresence>
    clock?: () => Date
  },
  originalWindow?: PauseReturnWindow,
) {
  const headers = { 'cache-control': 'private, no-store' }
  const reply = (status: number, code: string) =>
    json({ code, message: 'Consulta de retorno familiar indisponível.' }, status, headers)
  const window = originalWindow ?? pauseReturnWindow(deps.clock ?? (() => new Date()))
  const token = request.headers.get('x-internal-token')
  if (!token || !deps.internalToken || !safeEqual(token, deps.internalToken))
    return reply(401, 'UNAUTHORIZED')
  if (request.headers.get('x-funnel-internal-consumer') !== 'payments')
    return reply(403, 'FORBIDDEN')
  let humanHeaders = false
  request.headers.forEach((_, key) => {
    if (key === 'authorization' || key.startsWith('x-auth-')) humanHeaders = true
  })
  if (request.method !== 'POST' || new URL(request.url).search || humanHeaders)
    return reply(400, 'INVALID_REQUEST')
  try {
    const body = await readJsonBodyWithLimit(
      request,
      FAMILY_PAUSE_BODY_LIMIT,
      AbortSignal.timeout(window.remainingMs()),
    )
    const input = FamilyPauseReturnRequestSchema.safeParse(body)
    if (!input.success) return reply(400, 'INVALID_REQUEST')
    const answer = await deps.source.read(input.data, window)
    window.assertCurrent()
    return json(answer, 200, headers)
  } catch (error) {
    if (error instanceof InvalidJsonBodyError) return reply(400, 'INVALID_JSON')
    if (error instanceof RequestBodyTooLargeError) return reply(413, 'PAYLOAD_TOO_LARGE')
    return reply(503, 'FAMILY_PAUSE_RETURN_UNAVAILABLE')
  }
}
