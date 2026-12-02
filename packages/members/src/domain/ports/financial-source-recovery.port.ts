import type {
  FinancialSourceRecoveryRequest,
  FinancialSourceRecoveryResult,
} from '@sistemazero/core/commerce'

export interface FinancialSourceRecoveryPort {
  /** Original contract/buyer lookup only. No money, Auth or access permission is implied. */
  recover(
    request: FinancialSourceRecoveryRequest,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ): Promise<FinancialSourceRecoveryResult>
}
