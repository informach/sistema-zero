import type { APIRoute } from 'astro'
import { redeemCouponBestEffort } from '../../../server/catalog'
import { makeCheckoutDelivery } from '../../../server/checkout-delivery'
import { getDeps } from '../../../server/deps'
import { makeExtendMembersForCycle } from '../../../server/members-grant'
import { makeResolveOffer } from '../../../server/offer'
import { handleGatewayPaymentWebhook } from '../../../server/webhook'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const deps = getDeps(),
    { repo, gateway, env, log } = deps
  const grantDeps = { gateway, resolveOffer: makeResolveOffer(gateway, log), repo, log }
  return handleGatewayPaymentWebhook(request, {
    repo,
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    ...makeCheckoutDelivery(deps),
    redeemCoupon: (code, paymentId) => redeemCouponBestEffort(gateway, code, paymentId, log),
    extendMembersForCycle: makeExtendMembersForCycle(grantDeps),
    log,
  })
}
