import { FinancialSourceRecoveryRequestSchema } from '@sistemazero/core/commerce'
import {
  FinancialAccountInactiveError,
  FinancialSourceConflictError,
} from '../../domain/entitlement/financial-source.errors'
import { PurchaseContractConflictError } from '../../domain/entitlement/purchase-contract'
import type { DeliverRecoveredFinancialPurchaseService } from './deliver-recovered-financial-purchase.service'
import type {
  FulfilledFinancialSourceResult,
  ReconcileFulfilledFinancialSourceService,
} from './reconcile-fulfilled-financial-source.service'

/** Complete the recovered first-delivery path without another grant implementation. */
export class ReconcileFinancialSourceService {
  constructor(
    private readonly deps: {
      fulfilled: Pick<ReconcileFulfilledFinancialSourceService, 'execute'>
      firstDelivery: Pick<DeliverRecoveredFinancialPurchaseService, 'execute'>
    },
  ) {
    this.deps = { ...deps }
  }

  async execute(
    input: unknown,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ): Promise<FulfilledFinancialSourceResult> {
    const request = FinancialSourceRecoveryRequestSchema.parse(input),
      trusted = { ...context }
    const result = await this.deps.fulfilled.execute(request, trusted)
    if (result.status !== 'first-delivery-required') return result
    try {
      return await this.deps.firstDelivery.execute(result.original, trusted)
    } catch (error) {
      if (
        error instanceof FinancialAccountInactiveError ||
        !(
          error instanceof FinancialSourceConflictError ||
          error instanceof PurchaseContractConflictError
        )
      )
        throw error
      // A concurrent paid webhook may have won with a different independently paid
      // cycle. Re-read the winner's actual immutable contract instead of overwriting
      // its purchasedAt. A real commercial/owner conflict fails this same verifier.
      const current = await this.deps.fulfilled.execute(request, trusted)
      if (current.status === 'first-delivery-required') throw error
      return current
    }
  }
}
