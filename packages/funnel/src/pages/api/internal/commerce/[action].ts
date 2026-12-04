import { CODE_PLAN_PRODUCT_SKU } from '@sistemazero/core/family-tier'
import type { APIRoute } from 'astro'
import {
  CODE_PLAN_TERMS_PATH,
  CODE_PLAN_TERMS_VERSION,
} from '../../../../content/termos-plano-codigo'
import { getDb } from '../../../../db/client'
import { FUNNEL_KEYS, getFunnelByKey } from '../../../../funnels/registry'
import { getDeps } from '../../../../server/deps'
import { extraProfileTermsFor, makeCompletePlanChanges } from '../../../../server/family-plan'
import { makeFulfill } from '../../../../server/fulfillment'
import { handleMemberCommerce } from '../../../../server/member-commerce'
import { createMemberCommerceStore } from '../../../../server/member-commerce-store'
import { composeAfterGrant, makeGrantMembers } from '../../../../server/members-grant'
import { makeResolveOffer } from '../../../../server/offer'
import { primaryOfferSlug } from '../../../../server/page-offer'
import { makeSendWelcome } from '../../../../server/welcome-email'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { repo, gateway, env, log, alert } = getDeps()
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
    // O Termo é o da página do PRODUTO da oferta. O do perfil extra (lote 15) mora em
    // `/termos/perfil-extra`. O do plano pelo código continua publicado (E1): quem tem o plano e a
    // troca já agendada para ele seguem com o termo que aceitaram.
    termsForOffer: (offer, audience) => {
      const extraProfile = extraProfileTermsFor(offer, audience, publicUrl)
      if (extraProfile) return extraProfile
      if (audience === 'kids' && offer.product.sku === CODE_PLAN_PRODUCT_SKU)
        return {
          url: new URL(CODE_PLAN_TERMS_PATH, publicUrl).href,
          version: CODE_PLAN_TERMS_VERSION,
        }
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
      fulfill: makeFulfill({ repo, gateway, log }),
      grantMembers: makeGrantMembers({
        gateway,
        resolveOffer: makeResolveOffer(gateway, log),
        repo,
        log,
        // Lote 15: conclui a troca de plano desta compra (cancela a assinatura antiga). E1: a
        // confirmação das inscrições pelo código (lote 14) saiu.
        afterGrant: composeAfterGrant(makeCompletePlanChanges({ gateway, store, log, alert })),
      }),
      sendWelcome: makeSendWelcome({
        gateway,
        communityUrl: env.COMMUNITY_URL,
        kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
        repo,
        log,
      }),
    },
  })
}
