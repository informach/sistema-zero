import type { APIRoute } from 'astro'
import { getDeps } from '../../../server/deps'
import { handleFinancialRecovery } from '../../../server/financial-recovery-http'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const { repo, gateway, env, log } = getDeps()
  return handleFinancialRecovery(request, {
    repo,
    gateway,
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    log,
  })
}
