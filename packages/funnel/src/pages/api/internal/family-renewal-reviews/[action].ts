import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { gatewayFamilyOperationsAuthority } from '../../../../server/family-order/family-operations-authority.gateway'
import { handleRenewalReviewAction } from '../../../../server/family-order/renewal-review-http'
import { createFamilyRenewalReviewStore } from '../../../../server/family-order/renewal-review-store'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env } = getDeps()
  return handleRenewalReviewAction(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    authority: gatewayFamilyOperationsAuthority(gateway),
    reviews: createFamilyRenewalReviewStore(getDb()),
  })
}
