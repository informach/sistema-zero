import type {
  FinancialSourceObservation,
  FinancialSourceReference,
} from '@sistemazero/core/commerce'

export interface FinancialSourceReader {
  /** Validate the historical notification, then freshly observe its latest full source. */
  resolveCurrent(
    reference: FinancialSourceReference,
    consumerId: string,
  ): Promise<FinancialSourceObservation>
}
