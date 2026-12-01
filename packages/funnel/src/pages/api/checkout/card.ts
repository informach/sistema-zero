import type { APIRoute } from 'astro'
import { startCard } from '../../../server/checkout'
import { makeCheckoutDelivery } from '../../../server/checkout-delivery'
import { getDeps } from '../../../server/deps'
import { makeResolveOffer } from '../../../server/offer'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const deps = getDeps(),
    { repo, gateway, log } = deps
  return startCard(request, {
    repo,
    gateway,
    resolveOffer: makeResolveOffer(gateway, log),
    ...makeCheckoutDelivery(deps),
    log,
  })
}
