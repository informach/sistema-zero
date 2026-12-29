import type { APIRoute } from 'astro'
import { getDb } from '../../../db/client'
import { redeemCouponBestEffort } from '../../../server/catalog'
import { getDeps } from '../../../server/deps'
import { familyOrderService } from '../../../server/family-order/wiring'
import { makeCompletePlanChanges } from '../../../server/family-plan'
import { makeFulfill } from '../../../server/fulfillment'
import { createMemberCommerceStore } from '../../../server/member-commerce-store'
import {
  composeAfterGrant,
  makeExtendMembersForCycle,
  makeGrantMembers,
  makeRevokeLeadRefund,
} from '../../../server/members-grant'
import { makeResolveOffer } from '../../../server/offer'
import { createPaymentRefundStore } from '../../../server/payment-refunds'
import { handlePaymentWebhook } from '../../../server/webhook'
import { makeSendWelcome } from '../../../server/welcome-email'

export const prerender = false

export const POST: APIRoute = ({ request }) => {
  const { repo, gateway, env, log, alert } = getDeps()
  const grantDeps = { gateway, resolveOffer: makeResolveOffer(gateway, log), repo, log }
  // Lote 15: a 1ª concessão conclui a troca de plano desta compra (a nova paga, a antiga
  // cancelada). O ciclo de renovação não conclui nada. E1 (04/12/2026): a confirmação das
  // inscrições pelo código de instituição (lote 14) saiu.
  const store = createMemberCommerceStore(getDb())
  const afterGrant = composeAfterGrant(makeCompletePlanChanges({ gateway, store, log, alert }))
  return handlePaymentWebhook(request, {
    repo,
    familyOrders: familyOrderService(getDb(), gateway, log),
    // Decisão 5: o estorno revoga só o que o pagamento concedeu; a parcial fica para conferência.
    refunds: {
      store: createPaymentRefundStore(getDb()),
      revokeLead: makeRevokeLeadRefund(gateway, log),
    },
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    fulfill: makeFulfill({ repo, gateway, log }),
    redeemCoupon: (code, paymentId) => redeemCouponBestEffort(gateway, code, paymentId, log),
    grantMembers: makeGrantMembers({ ...grantDeps, afterGrant }),
    extendMembersForCycle: makeExtendMembersForCycle(grantDeps),
    sendWelcome: makeSendWelcome({
      gateway,
      communityUrl: env.COMMUNITY_URL,
      kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
      repo,
      log,
    }),
    log,
  })
}
