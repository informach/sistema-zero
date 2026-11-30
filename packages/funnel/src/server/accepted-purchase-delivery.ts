import { randomBytes } from 'node:crypto'
import { type BillingPeriod, readBillingPeriod } from '@sistemazero/core/billing'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { FunnelRepo, Lead } from '../db/repo'
import type { GatewayClient, GrantMembersInput } from '../lib/gateway-client'
import { normalizePhone, splitName } from './fulfillment'
import { PurchasePaymentRecoveryError } from './purchase-payment-recovery'

export interface AcceptedPaymentNotice {
  contractId: string
  paymentId: string
  subscriptionId: string | null
  paidAt: string
  billingPeriod?: BillingPeriod
}
const buyerResponse = z.object({ userId: IdentityUuidSchema, created: z.boolean() })

/** This path has per-contract ownership and receipts; mutable lead pointers are only a UI mirror. */
export function makeAcceptedPurchaseDelivery(deps: {
  repo: FunnelRepo
  gateway: Pick<GatewayClient, 'ensureBuyer' | 'grantMembersAccess'>
  afterGrant?: (lead: Lead) => Promise<void>
  sendWelcome?: (lead: Lead) => Promise<void>
  log?: (message: string, meta?: Record<string, unknown>) => void
}) {
  return async (notice: AcceptedPaymentNotice) => {
    let stored = await deps.repo.acceptedPurchase(notice.contractId)
    if (
      !stored?.paymentId ||
      (stored.kind === 'subscription'
        ? stored.subscriptionId !== notice.subscriptionId
        : notice.subscriptionId !== null || stored.paymentId !== notice.paymentId)
    )
      throw new PurchasePaymentRecoveryError(409)
    const snapshot = stored.context.offerSnapshot
    // New subscription contracts only consume a period confirmed by Payments.
    let period: BillingPeriod | null = null
    if (notice.subscriptionId) {
      try {
        period = readBillingPeriod(notice.billingPeriod)
      } catch {
        throw new PurchasePaymentRecoveryError(502)
      }
    }
    if (!stored.buyer) {
      const email = stored.context.email
      if (!email) throw new PurchasePaymentRecoveryError(502)
      const names = splitName(stored.context.nome ?? null),
        phone = normalizePhone(stored.context.telefone ?? null)
      const response = await deps.gateway.ensureBuyer({
        email,
        password: randomBytes(18).toString('base64url'),
        ...names,
        ...(phone ? { phone } : {}),
        source: 'funnel',
      })
      const buyer = buyerResponse.safeParse(response.body)
      if (![200, 201].includes(response.status) || !buyer.success)
        throw new PurchasePaymentRecoveryError(502)
      stored = await deps.repo.bindAcceptedPurchaseBuyer({
        id: stored.id,
        accountId: buyer.data.userId,
        created: buyer.data.created,
      })
    }
    const buyer = stored.buyer
    if (!buyer) throw new PurchasePaymentRecoveryError(502)
    const grant: GrantMembersInput = {
      userId: buyer.accountId,
      paymentId: notice.paymentId,
      paidAt: notice.paidAt,
      offerRef: snapshot.offerSlug,
      purchaseFulfillment: snapshot.purchaseFulfillment,
      purchaseTermsVersion: snapshot.termsVersion,
      accessPolicy: {
        mode: snapshot.accessMode,
        durationValue: snapshot.accessDurationValue,
        durationUnit: snapshot.accessDurationUnit,
      },
      ...(snapshot.stackOnActiveSameOffer === true ? { stackOnActiveSameOffer: true } : {}),
      ...(notice.subscriptionId && period
        ? {
            subscription: {
              subscriptionId: notice.subscriptionId,
              intervalMonths: snapshot.billingIntervalMonths,
              billingPeriod: period,
            },
          }
        : {}),
    }
    if (notice.subscriptionId || !stored.membersGrantedAt) {
      const result = await deps.gateway.grantMembersAccess(grant)
      if (![200, 201].includes(result.status)) throw new PurchasePaymentRecoveryError(502)
    }
    const lead = await deps.repo.getLead(stored.leadId)
    if (!lead) throw new PurchasePaymentRecoveryError(502)
    const contextLead: Lead = {
      ...lead,
      offerRef: snapshot.offerSlug,
      nome: stored.context.nome ?? null,
      email: stored.context.email ?? null,
      telefone: stored.context.telefone ?? null,
      document: stored.context.document ?? null,
      paymentId: notice.paymentId,
      subscriptionId: notice.subscriptionId,
      subscriptionIntervalMonths: snapshot.billingIntervalMonths,
      paidAt: new Date(notice.paidAt),
      buyerUserId: buyer.accountId,
      buyerIsNew: buyer.created,
      buyerRegisteredAt: buyer.registeredAt,
      membersGrantedAt: stored.membersGrantedAt,
    }
    if (!stored.membersGrantedAt) {
      await deps.afterGrant?.(contextLead)
      await deps.repo.markAcceptedPurchaseGranted({ id: stored.id, accountId: buyer.accountId })
    }
    // Old screen/email consumers may still read the original lead. Never move a paid
    // lead to another purchase or let its edited contact decide this grant's owner.
    if (
      (!lead.paidAt || lead.paymentId === notice.paymentId) &&
      stored.paymentId === notice.paymentId
    ) {
      await deps.repo.updateLead(lead.id, {
        nome: contextLead.nome,
        email: contextLead.email,
        telefone: contextLead.telefone,
        document: contextLead.document,
        offerRef: contextLead.offerRef,
      })
      const newlyPaid = await deps.repo.markPaid(lead.id, new Date(notice.paidAt), notice.paymentId)
      if (newlyPaid) await deps.repo.insertEvent(lead.id, 'pagamento_confirmado', 'webhook')
      await deps.repo.setBuyerRegistration(
        lead.id,
        buyer.accountId,
        buyer.created,
        buyer.registeredAt,
      )
      await deps.repo.recordCommunitySubscription(lead.id, buyer.accountId)
      await deps.repo.setMembersGranted(lead.id, new Date())
      try {
        await deps.sendWelcome?.(contextLead)
      } catch {
        deps.log?.('accepted-purchase.welcome_failed', { contractId: stored.id })
      }
    }
  }
}
