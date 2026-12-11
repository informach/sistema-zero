import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { gatewayFamilyOperationsAuthority } from '../../../../server/family-order/family-operations-authority.gateway'
import { handleRiderReviewAction } from '../../../../server/family-order/rider-review-http'
import { familyRecurringRiders } from '../../../../server/family-order/wiring'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env, log } = getDeps()
  return handleRiderReviewAction(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    riders: familyRecurringRiders(getDb(), gateway, log),
    authority: gatewayFamilyOperationsAuthority(gateway),
  })
}
