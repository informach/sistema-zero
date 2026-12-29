import type { APIRoute } from 'astro'
import { quoteCheckout } from '../../../server/checkout'
import { getDeps } from '../../../server/deps'
import { makeResolveOffer } from '../../../server/offer'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const { repo, gateway, env, log } = getDeps()
  return quoteCheckout(request, {
    gateway,
    repo,
    familyPackage: env.FAMILY_COMMERCE_ENABLED,
    resolveOffer: makeResolveOffer(gateway, log),
  })
}
