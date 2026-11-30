import type { APIRoute } from 'astro'
import { getDeps } from '../../../server/deps'
import { handleFinancialRefresh } from '../../../server/financial-refresh-http'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const { repo, gateway, env, log } = getDeps()
  return handleFinancialRefresh(request, {
    repo,
    gateway,
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    log,
  })
}
