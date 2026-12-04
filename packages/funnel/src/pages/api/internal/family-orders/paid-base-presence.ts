import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { handlePaidFamilyBasePresence } from '../../../../server/family-order/paid-base-presence.http'
import { createPaidBasePresenceReader } from '../../../../server/family-order/paid-base-presence.wiring'
import { pauseReturnWindow } from '../../../../server/family-order/pause-return-window'

export const prerender = false
export const POST: APIRoute = async ({ request }) => {
  const window = pauseReturnWindow(() => new Date())
  try {
    const { env } = getDeps()
    return await handlePaidFamilyBasePresence(
      request,
      {
        internalToken: env.FUNNEL_INTERNAL_TOKEN,
        source: createPaidBasePresenceReader(getDb(), {
          gatewayUrl: env.GATEWAY_URL,
          hmacSecret: env.FUNNEL_HMAC_SECRET,
        }),
      },
      window,
    )
  } catch {
    return Response.json(
      {
        code: 'FAMILY_PAUSE_RETURN_UNAVAILABLE',
        message: 'Consulta de retorno familiar indisponível.',
      },
      { status: 503, headers: { 'cache-control': 'private, no-store' } },
    )
  }
}
