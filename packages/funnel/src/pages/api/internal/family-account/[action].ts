import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { handleFamilyAccountAction } from '../../../../server/family-order/account-http'
import { familyRecurringRiders } from '../../../../server/family-order/wiring'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env, log } = getDeps()
  return handleFamilyAccountAction(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    riders: familyRecurringRiders(getDb(), gateway, log),
  })
}
