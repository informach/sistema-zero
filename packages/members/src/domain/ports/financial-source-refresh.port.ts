import type {
  FinancialSourceObservation,
  FinancialSourceRefreshRequest,
} from '@sistemazero/core/commerce'

export interface FinancialSourceRefreshPort {
  /** Network only, before SQL locks. Context comes from verified stored authority, not a body. */
  refresh(
    request: FinancialSourceRefreshRequest,
    context: { expectedConsumerId: string; signal?: AbortSignal },
  ): Promise<FinancialSourceObservation>
}
