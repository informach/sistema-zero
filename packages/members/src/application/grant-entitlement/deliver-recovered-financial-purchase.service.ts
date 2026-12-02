import {
  FinancialPurchaseGrantSchema,
  FinancialSourceRecoveryResultSchema,
  PurchasedFinancialCaptureConflictError,
  verifyFinancialSourceObservation,
  verifyRecoverablePurchasedCapture,
} from '@sistemazero/core/commerce'
import {
  FinancialFinancingRequiredError,
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../domain/entitlement/financial-source.errors'
import { PurchaseContractInvalidError } from '../../domain/entitlement/purchase-contract'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'
import type { ReceiveFinancialPurchaseService } from './receive-financial-purchase.service'

/** Only an already recovered original/buyer, never a notification-chosen account.
 * Qualify money before invoking the existing receiver; it checks Auth and observes
 * money again before the single local grant transaction. */
export class DeliverRecoveredFinancialPurchaseService {
  constructor(
    private readonly deps: {
      authority: FinancialSourceRefreshPort
      receiver: Pick<ReceiveFinancialPurchaseService, 'execute'>
      clock: () => Date
    },
  ) {
    this.deps = { ...deps }
  }

  async execute(input: unknown, context: { expectedConsumerId: string; signal?: AbortSignal }) {
    const expectedConsumerId = context.expectedConsumerId,
      signal = context.signal,
      parsed = FinancialSourceRecoveryResultSchema.safeParse(input)
    if (!parsed.success || parsed.data.status !== 'resolved')
      throw new PurchaseContractInvalidError()
    const original = parsed.data,
      receipt = original.receipt,
      commercial = receipt.commercial
    if (!expectedConsumerId || receipt.reference.consumerId !== expectedConsumerId)
      throw new FinancialSourceConflictError()
    const ensureActive = () => {
      if (signal?.aborted) throw new FinancialSourceUnavailableError()
    }
    ensureActive()
    // No original credit financing is authorized until its reservation/dependencies qualify.
    if (commercial.planChangeCreditCents !== undefined) throw new FinancialFinancingRequiredError()
    let proof: Awaited<ReturnType<typeof verifyRecoverablePurchasedCapture>>
    try {
      const observed = await this.deps.authority.refresh(
        {
          accountId: original.accountId,
          contractId: receipt.contractId,
          reference: receipt.reference,
        },
        { expectedConsumerId, signal },
      )
      ensureActive()
      const observation = await verifyFinancialSourceObservation(observed, {
        requested: receipt.reference,
        expectedConsumerId,
        clock: this.deps.clock,
      })
      proof = await verifyRecoverablePurchasedCapture(observation, {
        source: receipt.reference.source,
        expectedConsumerId,
        purchaseContractId: receipt.contractId,
        initialPaymentId: receipt.initialPaymentId,
        commercial,
        clock: this.deps.clock,
      })
      ensureActive()
    } catch (error) {
      if (error instanceof PurchasedFinancialCaptureConflictError)
        throw new FinancialSourceConflictError()
      throw new FinancialSourceUnavailableError()
    }
    if (proof.assessment.kind !== 'PAID') throw new FinancialSourceUnavailableError()
    const capture = proof.assessment,
      source = proof.observation.reference.source
    const grant = FinancialPurchaseGrantSchema.parse({
      userId: original.accountId,
      offerRef: commercial.offerSlug,
      paymentId: capture.paymentId,
      paidAt: capture.paidAt,
      financialPurchase: { ...receipt, reference: proof.observation.reference },
      purchaseFulfillment: commercial.purchaseFulfillment,
      purchaseTermsVersion: commercial.termsVersion,
      accessPolicy: {
        mode: commercial.accessMode,
        durationValue: commercial.accessDurationValue,
        durationUnit: commercial.accessDurationUnit,
      },
      ...(commercial.stackOnActiveSameOffer === true ? { stackOnActiveSameOffer: true } : {}),
      ...(source.kind === 'subscription' && capture.billingPeriod
        ? {
            subscription: {
              subscriptionId: source.id,
              intervalMonths: commercial.billingIntervalMonths,
              billingPeriod: capture.billingPeriod,
            },
          }
        : {}),
    })
    ensureActive()
    const result = await this.deps.receiver.execute(grant, { expectedConsumerId, signal })
    return { status: result.outcome, sourceVersion: result.sourceVersion }
  }
}
