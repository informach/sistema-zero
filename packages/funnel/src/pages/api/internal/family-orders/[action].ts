import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { handleFamilyOrderAction } from '../../../../server/family-order/http'
import { familyOrderService, familyRecurringRiders } from '../../../../server/family-order/wiring'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env, log } = getDeps()
  return handleFamilyOrderAction(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    orders: familyOrderService(getDb(), gateway, log),
    riders: familyRecurringRiders(getDb(), gateway, log),
  })
}
