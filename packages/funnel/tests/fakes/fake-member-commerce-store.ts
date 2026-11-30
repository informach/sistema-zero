import {
  EXTRA_PROFILE_OFFER_SLUG,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
  PLAN_CHANGE_OPEN_STATUSES,
  PLAN_CHANGE_REMINDER_AFTER_DAYS,
} from '@sistemazero/core/family-plan'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  commerceOriginKey,
  institutionEnrollmentIdsFromKeys,
} from '../../src/server/member-commerce-origin'
import { commerceClaimKey, extraProfileClaimKey } from '../../src/server/member-commerce-plan-group'
import type {
  MemberCheckout,
  MemberCommerceStore,
  MemberCustomer,
  MemberProductClaim,
  NewPlanChange,
  PlanChangeCondition,
  PlanChangePatch,
  PlanChangeRow,
  PlanChangeStore,
} from '../../src/server/member-commerce-store'
import type { FakeRepoState } from './fake-db'

const OPEN: readonly string[] = PLAN_CHANGE_OPEN_STATUSES

function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T12:00:00.000Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

/**
 * A troca de plano em memória (lote 15), fiel à de Postgres (`createPlanChangeStore`): o índice
 * único parcial (um pedido aberto por conta), as transições condicionais (`where status = …`), a
 * conclusão atômica por lead e a reivindicação do ciclo com `lease_until`.
 */
export function createFakePlanChangeStore(): {
  planChanges: PlanChangeStore
  rows: Map<string, PlanChangeRow>
  insert(values: NewPlanChange): PlanChangeRow | null
  openFor(accountId: string): PlanChangeRow | null
  transition(id: string, when: PlanChangeCondition, set: PlanChangePatch): PlanChangeRow | null
} {
  const rows = new Map<string, PlanChangeRow>()
  const openFor = (accountId: string) =>
    [...rows.values()].find((row) => row.accountId === accountId && OPEN.includes(row.status)) ??
    null
  const insert = (values: NewPlanChange): PlanChangeRow | null => {
    const status = values.status
    if (OPEN.includes(status) && openFor(values.accountId)) return null
    const now = new Date()
    const row: PlanChangeRow = {
      id: values.id ?? crypto.randomUUID(),
      accountId: values.accountId,
      status,
      mode: values.mode,
      reason: values.reason,
      fromSku: values.fromSku,
      toSku: values.toSku,
      fromOfferSlug: values.fromOfferSlug,
      toOfferSlug: values.toOfferSlug,
      toOfferId: values.toOfferId,
      fromKind: values.fromKind,
      fromSubscriptionId: values.fromSubscriptionId ?? null,
      fromLeadId: values.fromLeadId ?? null,
      fromPaidPaymentId: values.fromPaidPaymentId ?? null,
      fromPaidUntil: values.fromPaidUntil,
      toPriceCents: values.toPriceCents,
      creditCents: values.creditCents ?? 0,
      firstChargeCents: values.firstChargeCents ?? null,
      availableOn: values.availableOn ?? null,
      oldCancel: values.oldCancel ?? 'not-needed',
      cancelAttempts: values.cancelAttempts ?? 0,
      newLeadId: values.newLeadId ?? null,
      contactName: values.contactName,
      contactEmail: values.contactEmail,
      notifiedAt: values.notifiedAt ?? null,
      remindedAt: values.remindedAt ?? null,
      leaseUntil: values.leaseUntil ?? null,
      completedAt: values.completedAt ?? null,
      createdAt: now,
      updatedAt: now,
    }
    // Os CHECKs do banco que pegam erro de quem grava.
    if ((row.mode === 'now') !== (row.firstChargeCents !== null))
      throw new Error('plan_changes_first_charge_check')
    if ((row.mode === 'scheduled') !== (row.availableOn !== null))
      throw new Error('plan_changes_available_on_check')
    rows.set(row.id, row)
    return structuredClone(row)
  }
  const transition = (
    id: string,
    when: PlanChangeCondition,
    set: PlanChangePatch,
  ): PlanChangeRow | null => {
    const row = rows.get(id)
    if (!row) return null
    if (when.accountId && row.accountId !== when.accountId) return null
    if (when.status && !when.status.includes(row.status)) return null
    if (when.oldCancel && !when.oldCancel.includes(row.oldCancel)) return null
    // Como a real: só soltar a reivindicação não mexe em `updated_at`.
    const touches = Object.keys(set).some((key) => key !== 'leaseUntil')
    const next = { ...row, ...set, updatedAt: touches ? new Date() : row.updatedAt }
    if (OPEN.includes(next.status) && !OPEN.includes(row.status) && openFor(row.accountId) !== null)
      throw new Error('plan_changes_open_uq')
    rows.set(id, next)
    return structuredClone(next)
  }
  const planChanges: PlanChangeStore = {
    async open(accountId) {
      const row = openFor(accountId)
      return row ? structuredClone(row) : null
    },
    async get(id, accountId) {
      const row = rows.get(id)
      return row?.accountId === accountId ? structuredClone(row) : null
    },
    async byNewLead(leadId) {
      const row = [...rows.values()]
        .filter((r) => r.newLeadId === leadId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
      return row ? structuredClone(row) : null
    },
    async transition(id, when, set) {
      return transition(id, when, set)
    },
    async completeForLead(leadId, at) {
      const row = [...rows.values()].find((r) => r.newLeadId === leadId && r.status === 'paying')
      if (!row) return null
      return transition(row.id, { status: ['paying'] }, { status: 'completed', completedAt: at })
    },
    async releasePaying(leadId) {
      for (const row of [...rows.values()])
        if (row.newLeadId === leadId && row.status === 'paying')
          transition(
            row.id,
            { status: ['paying'] },
            row.mode === 'now'
              ? { status: 'canceled', oldCancel: 'not-needed' }
              : { status: 'scheduled' },
          )
    },
    async claimForCycle(input) {
      const schedulingStale = input.now.getTime() - input.schedulingStaleMs
      const payingStale = input.now.getTime() - input.payingStaleMs
      const due = (row: PlanChangeRow) => {
        const cancelRetry =
          (row.oldCancel === 'pending' || row.oldCancel === 'requested') &&
          row.fromSubscriptionId !== null &&
          (row.mode === 'scheduled' || row.status === 'completed') &&
          (row.status !== 'scheduling' || row.updatedAt.getTime() < schedulingStale)
        const scheduling = row.status === 'scheduling' && row.updatedAt.getTime() < schedulingStale
        const paying = row.status === 'paying' && row.updatedAt.getTime() < payingStale
        const email =
          input.emailsDue &&
          row.status === 'scheduled' &&
          row.availableOn !== null &&
          row.availableOn <= input.today &&
          (row.notifiedAt === null ||
            (row.remindedAt === null &&
              addDays(saoPauloDayKey(row.notifiedAt), PLAN_CHANGE_REMINDER_AFTER_DAYS) <=
                input.today))
        return cancelRetry || scheduling || paying || email
      }
      const leaseUntil = new Date(input.now.getTime() + input.leaseMs)
      const claimed = [...rows.values()]
        .filter(
          (row) =>
            (row.leaseUntil === null || row.leaseUntil.getTime() < input.now.getTime()) && due(row),
        )
        .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime())
        .slice(0, input.limit)
      for (const row of claimed) rows.set(row.id, { ...row, leaseUntil })
      return claimed.map((row) => structuredClone({ ...row, leaseUntil }))
    },
    async expireScheduled(before, at) {
      let count = 0
      for (const row of [...rows.values()])
        if (row.status === 'scheduled' && row.availableOn !== null && row.availableOn < before) {
          rows.set(row.id, { ...row, status: 'expired', updatedAt: at })
          count++
        }
      return count
    },
  }
  return { planChanges, rows, insert, openFor, transition }
}

/**
 * A loja do mini checkout em memória, fiel à de Postgres (`createMemberCommerceStore`): um
 * checkout por conta e oferta, as chaves de origem pelo `commerceOriginKey` (as mesmas da loja
 * real), a trava da conta em fila e a reivindicação por chave (`commerceClaimKey`, com a origem:
 * a vaga do perfil extra, lote 15).
 */
export function createFakeMemberCommerceStore(state: FakeRepoState): {
  store: MemberCommerceStore
  checkouts: Map<string, MemberCheckout>
  claims: Map<string, MemberProductClaim>
  planChangeRows: Map<string, PlanChangeRow>
} {
  const checkouts = new Map<string, MemberCheckout>()
  let customer: MemberCustomer | null = null
  const claims = new Map<string, MemberProductClaim>()
  const plan = createFakePlanChangeStore()
  let queue = Promise.resolve()
  const store: MemberCommerceStore = {
    async extraProfileClaims(accountId) {
      const keys = new Set(
        Array.from({ length: MAX_EXTRA_PROFILES_PER_ACCOUNT }, (_, index) =>
          extraProfileClaimKey(index + 1),
        ),
      )
      return [...claims.values()]
        .filter(
          (claim) =>
            claim.accountId === accountId &&
            (keys.has(claim.productId) ||
              (state.leads.get(claim.leadId)?.buyerUserId === accountId &&
                state.leads.get(claim.leadId)?.offerRef === EXTRA_PROFILE_OFFER_SLUG)),
        )
        .map((claim) => structuredClone(claim))
    },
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
        originKeys:
          i.resetOriginKeys && existing
            ? [originKey]
            : [...new Set([...(existing?.originKeys ?? []), originKey])],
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
              ((origin.kind === 'promotion' ||
                origin.kind === 'offer' ||
                origin.kind === 'family-plan') &&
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
          planChanges: {
            async open() {
              const row = plan.openFor(account)
              return row ? structuredClone(row) : null
            },
            async insert(values) {
              if (values.accountId !== account) throw new Error('Troca de outra conta.')
              return plan.insert(values)
            },
            async transition(id, when, set) {
              return plan.transition(id, { ...when, accountId: account }, set)
            },
          },
          async registerOrigins(checkout, keys) {
            const current = checkouts.get(checkout.id)
            if (!current) throw new Error('Compra não encontrada.')
            current.originKeys = [...new Set([...current.originKeys, ...keys])]
            return structuredClone(current)
          },
          async savePlan(checkout, pendingRequest, dispatchPlan, value) {
            if (
              checkout.accountId !== account ||
              commerceClaimKey(checkout.presentation.offer.product, checkout.origin) !== product
            )
              throw new Error('Compra incompatível com o produto.')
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
      const key = `${account}:${commerceClaimKey(c.presentation.offer.product, c.origin)}`
      if (claims.get(key)?.checkoutId === id) claims.delete(key)
      // Como a real: a recusa fecha a troca desta compra na mesma transação.
      await plan.planChanges.releasePaying(c.leadId)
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
    planChanges: plan.planChanges,
  }
  return { store, checkouts, claims, planChangeRows: plan.rows }
}
