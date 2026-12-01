import type { APIRoute } from 'astro'
import { pixStatus } from '../../../server/checkout'
import { makeCheckoutDelivery } from '../../../server/checkout-delivery'
import { getDeps } from '../../../server/deps'
import { makeResolveOffer } from '../../../server/offer'

export const prerender = false

export const GET: APIRoute = ({ request, params }) => {
  const deps = getDeps(),
    { repo, gateway, log } = deps
  return pixStatus(request, params.paymentId ?? '', {
    repo,
    gateway,
    resolveOffer: makeResolveOffer(gateway, log),
    ...makeCheckoutDelivery(deps),
    log,
  })
}
