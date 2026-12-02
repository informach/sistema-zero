import {
  FinancialPurchaseGrantSchema,
  PurchasedAccessPolicySchema,
  PurchasedFinancialCaptureConflictError,
  verifyFinancialSourceObservation,
  verifyPurchasedFinancialCapture,
} from '@sistemazero/core/commerce'
import {
  FinancialAccountInactiveError,
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../domain/entitlement/financial-source.errors'
import {
  capturePurchaseContract,
  PurchaseContractInvalidError,
} from '../../domain/entitlement/purchase-contract'
import type { FinancialPurchaseAccountPort } from '../../domain/ports/financial-purchase-account.port'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'

/** Auth and source ownership are resolved outside SQL; this service cannot grant or mark a delivery. */
export class PrepareFinancialPurchaseService {
  constructor(
    private readonly deps: {
      accounts: FinancialPurchaseAccountPort
      authority: FinancialSourceRefreshPort
      clock: () => Date
    },
  ) {}

  async execute(input: unknown, context: { expectedConsumerId: string; signal?: AbortSignal }) {
    const parsed = FinancialPurchaseGrantSchema.safeParse(input),
      expectedConsumerId = context.expectedConsumerId,
      signal = context.signal,
      clock = this.deps.clock
    if (!parsed.success) throw new PurchaseContractInvalidError()
    const grant = parsed.data,
      receipt = grant.financialPurchase
    if (
      !expectedConsumerId ||
      expectedConsumerId.length > 1024 ||
      receipt.reference.consumerId !== expectedConsumerId
    )
      throw new FinancialSourceConflictError()
    if (signal?.aborted) throw new FinancialSourceUnavailableError()
    let active: boolean
    try {
      active = await this.deps.accounts.isActive(grant.userId, { signal })
      signal?.throwIfAborted()
    } catch {
      throw new FinancialSourceUnavailableError()
    }
    // Account deletion/inactivity cannot be bypassed by a formerly valid paid notification.
    if (!active) throw new FinancialAccountInactiveError()
    let proof: Awaited<ReturnType<typeof verifyPurchasedFinancialCapture>>
    try {
      const response = await this.deps.authority.refresh(
        { accountId: grant.userId, contractId: receipt.contractId, reference: receipt.reference },
        { expectedConsumerId, signal },
      )
      signal?.throwIfAborted()
      const observation = await verifyFinancialSourceObservation(response, {
        requested: receipt.reference,
        expectedConsumerId,
        clock,
      })
      proof = await verifyPurchasedFinancialCapture(observation, {
        source: receipt.reference.source,
        expectedConsumerId,
        purchaseContractId: receipt.contractId,
        initialPaymentId: receipt.initialPaymentId,
        paymentId: grant.paymentId,
        commercial: receipt.commercial,
        clock,
      })
      signal?.throwIfAborted()
    } catch (error) {
      if (error instanceof PurchasedFinancialCaptureConflictError)
        throw new FinancialSourceConflictError()
      throw new FinancialSourceUnavailableError()
    }
    if (proof.assessment.kind !== 'PAID') throw new FinancialSourceUnavailableError()
    // Authority comes from the newly observed cash and period, never the duplicated notice fields.
    const { proposal, contractHash } = capturePurchaseContract({
      accountId: grant.userId,
      source: receipt.reference.source,
      fulfillment: receipt.commercial.purchaseFulfillment,
      accessPolicy: PurchasedAccessPolicySchema.parse({
        mode: receipt.commercial.accessMode,
        durationValue: receipt.commercial.accessDurationValue,
        durationUnit: receipt.commercial.accessDurationUnit,
      }),
      termsVersion: receipt.commercial.termsVersion,
      billingIntervalMonths: receipt.commercial.billingIntervalMonths,
      purchasedAt: new Date(proof.assessment.paidAt),
    })
    return {
      grant: FinancialPurchaseGrantSchema.parse({
        ...grant,
        paidAt: proof.assessment.paidAt,
        ...(grant.subscription && proof.assessment.billingPeriod
          ? {
              subscription: {
                ...grant.subscription,
                billingPeriod: proof.assessment.billingPeriod,
              },
            }
          : {}),
      }),
      proposal,
      assessment: proof.assessment,
      application: {
        accountId: grant.userId,
        expectedConsumerId,
        requested: receipt.reference,
        observation: proof.observation,
        contractHash,
      },
    }
  }
}
