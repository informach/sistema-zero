import type { APIRoute } from 'astro'
import { getDb } from '../../../db/client'
import { makeAcceptedPurchaseDelivery } from '../../../server/accepted-purchase-delivery'
import { redeemCouponBestEffort } from '../../../server/catalog'
import { getDeps } from '../../../server/deps'
import { makeCompletePlanChanges } from '../../../server/family-plan'
import { makeFulfill } from '../../../server/fulfillment'
import { makeConfirmInstitutionEnrollments } from '../../../server/institution-enrollment'
import { createMemberCommerceStore } from '../../../server/member-commerce-store'
import {
  composeAfterGrant,
  makeExtendMembersForCycle,
  makeGrantMembers,
} from '../../../server/members-grant'
import { makeResolveOffer } from '../../../server/offer'
import { handlePaymentWebhook } from '../../../server/webhook'
import { makeSendWelcome } from '../../../server/welcome-email'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const { repo, gateway, env, log, alert } = getDeps()
  const grantDeps = { gateway, resolveOffer: makeResolveOffer(gateway, log), repo, log }
  // Lote 14: a 1ª concessão confirma as inscrições pelo código que esperavam a compra (a compra
  // da conta passa por aqui e pelo mini checkout). Compra sem checkout da conta: uma consulta a
  // mais e nada muda. O ciclo de renovação não confirma nada. Lote 15: a 1ª concessão também
  // conclui a troca de plano desta compra (a nova paga, a antiga cancelada).
  const store = createMemberCommerceStore(getDb())
  const afterGrant = composeAfterGrant(
    makeConfirmInstitutionEnrollments({ gateway, store, repo, log }),
    makeCompletePlanChanges({ gateway, store, log, alert }),
  )
  const sendWelcome = makeSendWelcome({
    gateway,
    communityUrl: env.COMMUNITY_URL,
    kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
    repo,
    log,
  })
  return handlePaymentWebhook(request, {
    repo,
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    expectedConsumerId: env.FUNNEL_CONSUMER_ID,
    deliverAcceptedPurchase: makeAcceptedPurchaseDelivery({
      repo,
      gateway,
      afterGrant,
      sendWelcome,
      log,
    }),
    fulfill: makeFulfill({ repo, gateway, log }),
    redeemCoupon: (code, paymentId) => redeemCouponBestEffort(gateway, code, paymentId, log),
    grantMembers: makeGrantMembers({ ...grantDeps, afterGrant }),
    extendMembersForCycle: makeExtendMembersForCycle(grantDeps),
    sendWelcome,
    log,
  })
}
