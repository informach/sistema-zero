import {
  type FinancialSourceObservation,
  FinancialSourceRecoveryRequestSchema,
  type FinancialSourceRecoveryResult,
  type FinancialSourceReference,
  PurchasedAccessPolicySchema,
  purchasedOfferFingerprint,
  readFinancialSourceRecoveryResult,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import {
  FinancialAccountInactiveError,
  FinancialFinancingRequiredError,
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../domain/entitlement/financial-source.errors'
import {
  capturePurchaseContract,
  PurchaseContractInvalidError,
} from '../../domain/entitlement/purchase-contract'
import type { FinancialPurchaseAccountPort } from '../../domain/ports/financial-purchase-account.port'
import type { FinancialSourceRecoveryPort } from '../../domain/ports/financial-source-recovery.port'
import type { FinancialSourceRefreshPort } from '../../domain/ports/financial-source-refresh.port'
import type { FinancialSourceUnitOfWork } from '../../domain/ports/financial-source-transaction.port'
import type { PurchaseContractRepository } from '../../domain/ports/purchase-contract.port'

export type FulfilledFinancialSourceResult =
  | {
      status: 'recovery-required'
      reason: Exclude<FinancialSourceRecoveryResult['status'], 'resolved'>
      reference: FinancialSourceReference
    }
  | {
      status: 'first-delivery-required'
      original: Extract<FinancialSourceRecoveryResult, { status: 'resolved' }>
    }
  | { status: 'applied' | 'refreshed' | 'obsolete' | 'account-deleted'; sourceVersion: number }

/** Reconciles delivered purchases; pending originals and first deliveries must be handled by
 * the complete consumer before it acknowledges an event. No Catalog or grant writer is used. */
export class ReconcileFulfilledFinancialSourceService {
  constructor(
    private readonly deps: {
      recovery: FinancialSourceRecoveryPort
      accounts: FinancialPurchaseAccountPort
      authority: FinancialSourceRefreshPort
      contracts: Pick<PurchaseContractRepository, 'find'>
      financial: FinancialSourceUnitOfWork
      clock: () => Date
    },
  ) {
    this.deps = { ...deps }
  }

  async execute(
    input: unknown,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ): Promise<FulfilledFinancialSourceResult> {
    const expectedConsumerId = context.expectedConsumerId,
      signal = context.signal,
      clock = this.deps.clock,
      parsed = FinancialSourceRecoveryRequestSchema.safeParse(input)
    const ensureActive = () => {
      if (signal?.aborted) throw new FinancialSourceUnavailableError()
    }
    if (!parsed.success) throw new PurchaseContractInvalidError()
    if (!expectedConsumerId || parsed.data.reference.consumerId !== expectedConsumerId)
      throw new FinancialSourceConflictError()
    ensureActive()
    const request = parsed.data
    let original: FinancialSourceRecoveryResult
    try {
      original = readFinancialSourceRecoveryResult(
        await this.deps.recovery.recover(request, { expectedConsumerId, signal }),
        request,
        expectedConsumerId,
      )
      ensureActive()
    } catch {
      throw new FinancialSourceUnavailableError()
    }
    if (original.status !== 'resolved')
      return { status: 'recovery-required', reason: original.status, reference: original.reference }
    const { accountId, receipt } = original,
      source = receipt.reference.source,
      commercial = receipt.commercial
    const stored = await this.deps.contracts.find(accountId, source)
    ensureActive()
    if (!stored) return { status: 'first-delivery-required', original }
    const { contractHash } = capturePurchaseContract({
      accountId,
      source,
      fulfillment: commercial.purchaseFulfillment,
      accessPolicy: PurchasedAccessPolicySchema.parse({
        mode: commercial.accessMode,
        durationValue: commercial.accessDurationValue,
        durationUnit: commercial.accessDurationUnit,
      }),
      termsVersion: commercial.termsVersion,
      billingIntervalMonths: commercial.billingIntervalMonths,
      purchasedAt: stored.purchasedAt,
    })
    if (
      stored.accountId !== accountId ||
      stored.source.kind !== source.kind ||
      stored.source.id !== source.id ||
      stored.contractHash !== contractHash
    )
      throw new FinancialSourceConflictError()
    if (!stored.fulfilledAt) return { status: 'first-delivery-required', original }
    // Original credit financing still needs the dedicated reservation/revision qualification.
    // This private partial path must never acknowledge or grant based on unqualified credit.
    if (commercial.planChangeCreditCents !== undefined) throw new FinancialFinancingRequiredError()
    let active: boolean
    try {
      active = await this.deps.accounts.isActive(accountId, { signal })
      ensureActive()
    } catch {
      throw new FinancialSourceUnavailableError()
    }
    if (!active) throw new FinancialAccountInactiveError()
    let verified: FinancialSourceObservation
    try {
      const observation = await this.deps.authority.refresh(
        { accountId, contractId: receipt.contractId, reference: receipt.reference },
        { expectedConsumerId, signal },
      )
      ensureActive()
      verified = await verifyFinancialSourceObservation(observation, {
        requested: receipt.reference,
        expectedConsumerId,
        clock,
      })
      ensureActive()
    } catch {
      throw new FinancialSourceUnavailableError()
    }
    const facts = verified.snapshot.facts,
      commercialHash = await purchasedOfferFingerprint(commercial)
    ensureActive()
    if (
      facts.purchaseContract?.id !== receipt.contractId ||
      facts.purchaseContract.hash !== commercialHash ||
      facts.billingIntervalMonths !== commercial.billingIntervalMonths ||
      (source.kind === 'subscription' && facts.initialPaymentId !== receipt.initialPaymentId)
    )
      throw new FinancialSourceConflictError()
    const result = await this.deps.financial.run(
      {
        accountId,
        expectedConsumerId,
        requested: receipt.reference,
        observation: verified,
        contractHash,
      },
      async (scope) => {
        ensureActive()
        const current = await scope.contracts.find(accountId, source)
        if (!current?.fulfilledAt || current.contractHash !== contractHash)
          throw new FinancialSourceConflictError()
        await scope.normalizeRights()
        ensureActive()
      },
    )
    return { status: result.outcome, sourceVersion: result.sourceVersion }
  }
}
