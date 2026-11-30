import type {
  FinancialSourceObservation,
  FinancialSourceReference,
} from '@sistemazero/core/commerce'

export interface FinancialSourceReader {
  /** Current complete facts, scoped by the authenticated money owner, without a fabricated notice. */
  observe(
    source: FinancialSourceReference['source'],
    consumerId: string,
  ): Promise<Omit<FinancialSourceObservation, 'version'>>
  /** Validate the historical notification, then freshly observe its latest full source. */
  resolveCurrent(
    reference: FinancialSourceReference,
    consumerId: string,
  ): Promise<FinancialSourceObservation>
}
