import { getDb } from '../db/client'
import { makeAcceptedPurchaseDelivery } from './accepted-purchase-delivery'
import type { Deps } from './deps'
import { makeCompletePlanChanges } from './family-plan'
import { makeFulfill } from './fulfillment'
import { createMemberCommerceStore, type MemberCommerceStore } from './member-commerce-store'
import { composeAfterGrant, makeGrantMembers } from './members-grant'
import { makeResolveOffer } from './offer'
import { makeSendWelcome } from './welcome-email'

/** The same complete delivery hooks for immediate checkout, polling and the webhook backstop. */
export function makeCheckoutDelivery(
  deps: Pick<Deps, 'repo' | 'gateway' | 'log' | 'alert'> & {
    env: Pick<Deps['env'], 'COMMUNITY_URL' | 'KIDS_COMMUNITY_URL'>
  },
  store: MemberCommerceStore = createMemberCommerceStore(getDb()),
) {
  const { repo, gateway, env, log, alert } = deps,
    // E1 (04/12/2026): a confirmação das inscrições pelo código de instituição saiu; a primeira
    // concessão só conclui a troca de plano desta compra (lote 15).
    afterGrant = composeAfterGrant(makeCompletePlanChanges({ gateway, store, log, alert })),
    sendWelcome = makeSendWelcome({
      gateway,
      communityUrl: env.COMMUNITY_URL,
      kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
      repo,
      log,
    })
  return {
    recordFinancialSource: gateway.recordFinancialSource,
    readCurrentFinancialSource: gateway.readCurrentFinancialSource,
    deliverAcceptedPurchase: makeAcceptedPurchaseDelivery({
      repo,
      gateway,
      afterGrant,
      sendWelcome,
      log,
    }),
    fulfill: makeFulfill({ repo, gateway, log }),
    grantMembers: makeGrantMembers({
      gateway,
      resolveOffer: makeResolveOffer(gateway, log),
      repo,
      log,
      afterGrant,
    }),
    sendWelcome,
  }
}
