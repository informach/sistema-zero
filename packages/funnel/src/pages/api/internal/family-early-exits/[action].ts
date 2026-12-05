import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { gatewayEarlyExitHumanAuthority } from '../../../../server/family-order/early-exit-authority.gateway'
import { handleEarlyExitAction } from '../../../../server/family-order/early-exit-http'
import { familyEarlyExits } from '../../../../server/family-order/wiring'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env, log } = getDeps()
  return handleEarlyExitAction(request, params.action ?? '', {
    authority: gatewayEarlyExitHumanAuthority(gateway),
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    exits: familyEarlyExits(getDb(), gateway, log),
  })
}
