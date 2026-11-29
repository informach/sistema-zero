import {
  commerceOriginKey,
  institutionEnrollmentIdsFromKeys,
} from '../../src/server/member-commerce-origin'
import { commerceClaimKey } from '../../src/server/member-commerce-plan-group'
import type {
  MemberCheckout,
  MemberCommerceStore,
  MemberCustomer,
  MemberProductClaim,
} from '../../src/server/member-commerce-store'
import type { FakeRepoState } from './fake-db'

/**
 * A loja do mini checkout em memória, fiel à de Postgres (`createMemberCommerceStore`): um
 * checkout por conta e oferta, as chaves de origem pelo `commerceOriginKey` (as mesmas da loja
 * real), a trava da conta em fila e a reivindicação por chave (`commerceClaimKey`).
 */
export function createFakeMemberCommerceStore(state: FakeRepoState): {
  store: MemberCommerceStore
  checkouts: Map<string, MemberCheckout>
} {
  const checkouts = new Map<string, MemberCheckout>()
  let customer: MemberCustomer | null = null
  const claims = new Map<string, MemberProductClaim>()
  let queue = Promise.resolve()
  const store: MemberCommerceStore = {
    async customer() {
      return customer
    },
    async prepare(i) {
      const existing = [...checkouts.values()].find(
        (c) => c.accountId === i.accountId && c.offerId === i.offerId,
      )
      const originKey = commerceOriginKey(i.origin)
      if (existing && i.replaceCheckoutId !== existing.id) {
        existing.originKeys = [...new Set([...existing.originKeys, originKey])]
        return structuredClone(existing)
      }
      const lead = await state.repo.createLead(`${i.context.audience}/member-commerce`)
      await state.repo.updateLead(lead.id, {
        nome: i.contact.nome,
        email: i.contact.email,
        offerRef: i.offerRef,
        buyerUserId: i.accountId,
        buyerIsNew: false,
        buyerRegisteredAt: new Date(),
        memberContext: i.context,
      })
      const checkout: MemberCheckout = {
        id: crypto.randomUUID(),
        accountId: i.accountId,
        offerId: i.offerId,
        offerRef: i.offerRef,
        leadId: lead.id,
        origin: i.origin,
        originKeys: [...new Set([...(existing?.originKeys ?? []), originKey])],
        presentation: i.presentation,
        pendingRequest: null,
        dispatchPlan: null,
        attemptPhase: 'ready',
        cardAttemptId: crypto.randomUUID(),
        createdAt: new Date(),
      }
      if (existing) checkouts.delete(existing.id)
      checkouts.set(checkout.id, checkout)
      return structuredClone(checkout)
    },
    async owned(id, account) {
      const c = checkouts.get(id)
      return c?.accountId === account ? structuredClone(c) : null
    },
    async recover(account, audience, origin) {
      const c = [...checkouts.values()]
        .reverse()
        .find(
          (c) =>
            c.accountId === account &&
            c.presentation.offer.product.audience === audience &&
            (c.originKeys.includes(commerceOriginKey(origin)) ||
              JSON.stringify(c.origin) === JSON.stringify(origin) ||
              ((origin.kind === 'promotion' || origin.kind === 'offer') &&
                c.offerRef === origin.offerRef)) &&
            (c.pendingRequest !== null ||
              c.dispatchPlan !== null ||
              Boolean(state.leads.get(c.leadId)?.paymentId) ||
              Boolean(state.leads.get(c.leadId)?.subscriptionId)) &&
            !(state.leads.get(c.leadId)?.paidAt && state.leads.get(c.leadId)?.membersGrantedAt),
        )
      return c ? structuredClone(c) : null
    },
    async pending(account, audience) {
      return [...checkouts.values()].filter(
        (c) =>
          c.accountId === account &&
          c.presentation.offer.product.audience === audience &&
          (c.pendingRequest ||
            state.leads.get(c.leadId)?.paymentId ||
            state.leads.get(c.leadId)?.subscriptionId) &&
          !(state.leads.get(c.leadId)?.paidAt && state.leads.get(c.leadId)?.membersGrantedAt),
      )
    },
    async withProductLock(account, product, task) {
      const before = queue
      let release!: () => void
      queue = new Promise<void>((resolve) => {
        release = resolve
      })
      await before
      try {
        return await task({
          repo: state.repo,
          claim: structuredClone(claims.get(`${account}:${product}`) ?? null),
          owned: (id) => store.owned(id, account),
          async registerOrigins(checkout, keys) {
            const current = checkouts.get(checkout.id)
            if (!current) throw new Error('Compra não encontrada.')
            current.originKeys = [...new Set([...current.originKeys, ...keys])]
            return structuredClone(current)
          },
          async savePlan(checkout, pendingRequest, dispatchPlan, value) {
            const c = {
              ...checkout,
              pendingRequest,
              dispatchPlan,
              attemptPhase: 'dispatched' as const,
            }
            checkouts.set(c.id, structuredClone(c))
            claims.set(`${account}:${product}`, {
              accountId: account,
              productId: product,
              checkoutId: c.id,
              leadId: c.leadId,
              createdAt: new Date(),
            })
            customer = {
              accountId: account,
              contact: value.contact,
              birth: value.birth ?? null,
              address: value.address ?? null,
              updatedAt: new Date(),
            }
            return structuredClone(c)
          },
        })
      } finally {
        release()
      }
    },
    async rejectPlan(id, account, planId) {
      const c = checkouts.get(id)
      if (c?.accountId !== account || c.dispatchPlan?.id !== planId) return
      c.pendingRequest = null
      c.dispatchPlan = null
      c.attemptPhase = 'rejected'
      c.cardAttemptId = crypto.randomUUID()
      const key = `${account}:${commerceClaimKey(c.presentation.offer.product)}`
      if (claims.get(key)?.checkoutId === id) claims.delete(key)
    },
    async clearRecordedPlan(id, account, planId) {
      const c = checkouts.get(id)
      if (c?.accountId !== account || c.dispatchPlan?.id !== planId) return
      c.pendingRequest = null
      c.dispatchPlan = null
      c.attemptPhase = 'recorded'
    },
    async institutionEnrollmentsForLead(leadId) {
      const own = [...checkouts.values()].filter((c) => c.leadId === leadId)
      return {
        enrollmentIds: institutionEnrollmentIdsFromKeys(
          own.flatMap((c) => [...c.originKeys, commerceOriginKey(c.origin)]),
        ),
        // Como a real: o SKU do produto da oferta gravada na apresentação do checkout.
        productSku: own[0]?.presentation.offer.product.sku ?? null,
      }
    },
  }
  return { store, checkouts }
}
