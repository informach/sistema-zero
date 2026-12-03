import type { APIRoute } from 'astro'
import { getDb } from '../../../db/client'
import { redeemCouponBestEffort } from '../../../server/catalog'
import { makeCheckoutDelivery } from '../../../server/checkout-delivery'
import { getDeps } from '../../../server/deps'
import { familyOrderService } from '../../../server/family-order/wiring'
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
    familyOrders: familyOrderService(getDb(), gateway, log),
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    ...makeCheckoutDelivery(deps),
    redeemCoupon: (code, paymentId) => redeemCouponBestEffort(gateway, code, paymentId, log),
    extendMembersForCycle: makeExtendMembersForCycle(grantDeps),
    log,
  })
}
