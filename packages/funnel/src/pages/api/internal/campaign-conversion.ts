import type { APIRoute } from 'astro'
import {
  campaignConversion,
  handleCampaignConversion,
} from '../../../analytics/campaign-conversion'
import { getDb } from '../../../db/client'
import { getEnv } from '../../../lib/env'

export const prerender = false
/** Visitas e compras por origem para os Indicadores do admin (melhoria do admin, Lote 12). */
export const POST: APIRoute = ({ request }) =>
  handleCampaignConversion(request, {
    internalToken: getEnv().FUNNEL_INTERNAL_TOKEN,
    report: (input) => campaignConversion(getDb(), input),
  })
