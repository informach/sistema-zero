import type { APIRoute } from 'astro'
import { commercialEnabled } from '../../../server/commercial'
import { getDeps } from '../../../server/deps'
import { activeFamilyReferral } from '../../../server/family-referral'
import { referralLinkRedirect } from '../../../server/referral-link'

export const prerender = false
/** Link de indicação `/i/<código>[/<oferta>][/pagamento]` (ver `server/referral-link.ts`). */
export const GET: APIRoute = ({ params, url }) => {
  const { env, gateway, log } = getDeps()
  return referralLinkRedirect(
    url,
    { code: params.codigo, offer: params.oferta, target: params.destino },
    {
      gateway,
      log,
      family: commercialEnabled() ? (code) => activeFamilyReferral(gateway, code) : undefined,
      secureCookie: env.NODE_ENV === 'production',
    },
  )
}
