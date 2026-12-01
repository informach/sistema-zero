import { randomBytes } from 'node:crypto'
import type { BillingPeriod } from '@sistemazero/core/billing'
import {
  FinancialPurchaseDeliverySchema,
  PurchasedFinancialCaptureConflictError,
  verifyPurchasedFinancialCapture,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { FunnelRepo, Lead } from '../db/repo'
import type { GatewayClient, GrantMembersInput } from '../lib/gateway-client'
import type { StoredAcceptedPurchase } from './accepted-purchase'
import { AcceptedPurchaseConflictError } from './accepted-purchase'
import { normalizePhone, splitName } from './fulfillment'
import { PurchasePaymentRecoveryError } from './purchase-payment-recovery'

export interface AcceptedPaymentNotice {
  contractId: string
  paymentId: string
  subscriptionId: string | null
  paidAt: string
  billingPeriod?: BillingPeriod
}
/** Owning financial principal attested by the authenticated Gateway, never a notice/body field. */
export interface AcceptedPurchaseDeliveryAuthority {
  expectedConsumerId?: string
  /** Internal synchronous/polling composition; requires authenticated peer context on both RPCs. */
  mode?: 'authenticated-response'
}
const buyerResponse = z.object({ userId: IdentityUuidSchema, created: z.boolean() })

/** This path has per-contract ownership and receipts; mutable lead pointers are only a UI mirror. */
export function makeAcceptedPurchaseDelivery(deps: {
  repo: FunnelRepo
  gateway: Pick<GatewayClient, 'ensureBuyer' | 'grantMembersAccess' | 'readCurrentFinancialSource'>
  clock?: () => Date
  afterGrant?: (lead: Lead) => Promise<void>
  sendWelcome?: (lead: Lead) => Promise<void>
  log?: (message: string, meta?: Record<string, unknown>) => void
}) {
  const clock = deps.clock ?? (() => new Date())
  async function qualify(
    stored: StoredAcceptedPurchase,
    notice: AcceptedPaymentNotice,
    expectedConsumerId: string | undefined,
    requireResponsePeer: boolean,
  ) {
    const source =
      stored.kind === 'subscription'
        ? { kind: 'subscription' as const, id: stored.subscriptionId }
        : { kind: 'payment' as const, id: stored.paymentId }
    if (!source.id || !stored.paymentId) throw new PurchasePaymentRecoveryError(409)
    try {
      const response = await deps.gateway.readCurrentFinancialSource({
        source: { kind: source.kind, id: source.id },
      })
      if (response.status !== 200) throw new PurchasePaymentRecoveryError(503)
      if (requireResponsePeer && !response.financialConsumerId)
        throw new PurchasePaymentRecoveryError(503)
      const consumerId = expectedConsumerId ?? response.financialConsumerId
      if (!consumerId) throw new PurchasePaymentRecoveryError(503)
      if (response.financialConsumerId && response.financialConsumerId !== consumerId)
        throw new PurchasePaymentRecoveryError(403)
      const proof = await verifyPurchasedFinancialCapture(response.body, {
        source: { kind: source.kind, id: source.id },
        expectedConsumerId: consumerId,
        purchaseContractId: stored.id,
        initialPaymentId: stored.paymentId,
        paymentId: notice.paymentId,
        commercial: stored.context.offerSnapshot,
        clock,
      })
      if (proof.assessment.kind !== 'PAID') throw new PurchasePaymentRecoveryError(503)
      return {
        consumerId,
        reference: proof.observation.reference,
        paidAt: proof.assessment.paidAt,
        period: proof.assessment.billingPeriod,
      }
    } catch (error) {
      if (error instanceof PurchasePaymentRecoveryError) throw error
      throw new PurchasePaymentRecoveryError(
        error instanceof PurchasedFinancialCaptureConflictError ? 409 : 502,
      )
    }
  }
  return async (notice: AcceptedPaymentNotice, authority: AcceptedPurchaseDeliveryAuthority) => {
    notice = {
      ...notice,
      billingPeriod: notice.billingPeriod ? { ...notice.billingPeriod } : undefined,
    }
    const requireResponsePeer = authority?.mode === 'authenticated-response',
      expectedConsumerId = authority?.expectedConsumerId
    if (!requireResponsePeer && !expectedConsumerId) throw new PurchasePaymentRecoveryError(503)
    let stored = await deps.repo.acceptedPurchase(notice.contractId)
    if (
      !stored?.paymentId ||
      (stored.kind === 'subscription'
        ? stored.subscriptionId !== notice.subscriptionId
        : notice.subscriptionId !== null || stored.paymentId !== notice.paymentId)
    )
      throw new PurchasePaymentRecoveryError(409)
    const snapshot = stored.context.offerSnapshot,
      originalContextHash = stored.contextHash
    if (
      stored.context.buyerAccountId &&
      stored.buyer &&
      stored.context.buyerAccountId !== stored.buyer.accountId
    )
      throw new PurchasePaymentRecoveryError(409)
    const firstProof = await qualify(stored, notice, expectedConsumerId, requireResponsePeer)
    if (!stored.buyer && stored.context.buyerAccountId) {
      try {
        stored = await deps.repo.bindAcceptedPurchaseBuyer({
          id: stored.id,
          accountId: stored.context.buyerAccountId,
          created: false,
        })
      } catch (error) {
        if (error instanceof AcceptedPurchaseConflictError)
          throw new PurchasePaymentRecoveryError(409)
        throw error
      }
    } else if (!stored.buyer) {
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
      try {
        stored = await deps.repo.bindAcceptedPurchaseBuyer({
          id: stored.id,
          accountId: buyer.data.userId,
          created: buyer.data.created,
        })
      } catch (error) {
        if (error instanceof AcceptedPurchaseConflictError)
          throw new PurchasePaymentRecoveryError(409)
        throw error
      }
    }
    const buyer = stored.buyer
    if (!buyer) throw new PurchasePaymentRecoveryError(502)
    // Auth and buyer binding have finished, outside SQL. Do not re-use the pre-Auth observation.
    const current = await deps.repo.acceptedPurchase(stored.id)
    if (
      !current ||
      current.contextHash !== originalContextHash ||
      current.paymentId !== stored.paymentId ||
      current.subscriptionId !== stored.subscriptionId ||
      current.buyer?.accountId !== buyer.accountId
    )
      throw new PurchasePaymentRecoveryError(409)
    stored = current
    const proof = await qualify(stored, notice, firstProof.consumerId, requireResponsePeer),
      period = proof.period
    const grant: GrantMembersInput = {
      userId: buyer.accountId,
      paymentId: notice.paymentId,
      paidAt: proof.paidAt,
      financialPurchase: FinancialPurchaseDeliverySchema.parse({
        version: 1,
        contractId: stored.id,
        initialPaymentId: stored.paymentId,
        reference: proof.reference,
        commercial: snapshot,
      }),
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
      paidAt: new Date(proof.paidAt),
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
      const newlyPaid = await deps.repo.markPaid(lead.id, new Date(proof.paidAt), notice.paymentId)
      if (newlyPaid) await deps.repo.insertEvent(lead.id, 'pagamento_confirmado', 'webhook')
      await deps.repo.setBuyerRegistration(
        lead.id,
        buyer.accountId,
        buyer.created,
        buyer.registeredAt,
      )
      await deps.repo.recordCommunitySubscription(lead.id, buyer.accountId)
      await deps.repo.setMembersGranted(lead.id, new Date())
    }
    // A qualified later cycle can deliver the first access too. Notification uses the frozen
    // buyer/contact and its existing one-shot receipt, independently of the mutable lead mirror.
    try {
      await deps.sendWelcome?.(contextLead)
    } catch {
      deps.log?.('accepted-purchase.welcome_failed', { contractId: stored.id })
    }
  }
}
