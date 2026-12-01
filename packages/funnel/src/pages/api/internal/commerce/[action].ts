import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { FUNNEL_KEYS, getFunnelByKey } from '../../../../funnels/registry'
import { makeCheckoutDelivery } from '../../../../server/checkout-delivery'
import { getDeps } from '../../../../server/deps'
import { extraProfileTermsFor } from '../../../../server/family-plan'
import { codePlanTermsFor } from '../../../../server/institution-enrollment'
import { handleMemberCommerce } from '../../../../server/member-commerce'
import { createMemberCommerceStore } from '../../../../server/member-commerce-store'
import { primaryOfferSlug } from '../../../../server/page-offer'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const deps = getDeps(),
    { repo, gateway, env, log, alert } = deps
  const store = createMemberCommerceStore(getDb())
  const publicUrl = process.env.FUNNEL_PUBLIC_URL ?? request.url
  return handleMemberCommerce(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    repo,
    gateway,
    store,
    alert,
    funnelUrl: process.env.FUNNEL_PUBLIC_URL ?? new URL(request.url).origin,
    // A oferta da Comunidade do público: a principal da página dela, no catálogo.
    defaultOfferRef: async (audience) => {
      const f = getFunnelByKey(`${audience === 'kids' ? 'kids' : 'pro'}/comunidade-dos-criadores`)
      return f ? ((await primaryOfferSlug(gateway, f.productSku, { log })) ?? undefined) : undefined
    },
    // O Termo é o da página do PRODUTO da oferta. O plano pelo código (lote 14) não tem página:
    // o termo dele mora em `/termos/plano-pelo-codigo`; o do perfil extra (lote 15), em
    // `/termos/perfil-extra`.
    termsForOffer: (offer, audience) => {
      const codePlan = codePlanTermsFor(offer, audience, publicUrl)
      if (codePlan) return codePlan
      const extraProfile = extraProfileTermsFor(offer, audience, publicUrl)
      if (extraProfile) return extraProfile
      const key = FUNNEL_KEYS.find((k) => getFunnelByKey(k)?.productSku === offer.product.sku)
      const funnel = key ? getFunnelByKey(key) : null
      if (!funnel || (funnel.audience === 'kids' ? 'kids' : 'adult') !== audience) return null
      return {
        url: new URL(`${funnel.basePath}/termos`, publicUrl).href,
        version: funnel.legal.termsVersion,
      }
    },
    checkout: {
      log,
      ...makeCheckoutDelivery(deps, store),
    },
  })
}
