import type { APIRoute } from 'astro'
import { getDb } from '../../../db/client'
import { getDeps } from '../../../server/deps'
import { handleEarlyExitIntentSource } from '../../../server/family-order/early-exit-intent-http'
export const prerender = false
export const POST: APIRoute = ({ request }) =>
  handleEarlyExitIntentSource(request, {
    db: getDb(),
    internalToken: getDeps().env.FUNNEL_INTERNAL_TOKEN,
  })
