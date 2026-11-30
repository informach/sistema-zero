import { FinancialSourceUnavailableError } from '../../../domain/entitlement/financial-source.errors'

/** Only a missing verified writer is retryable here. Do not hide other database defects. */
export function rethrowFinancialWriterError(error: unknown): never {
  let current: unknown = error
  for (let depth = 0; depth < 4; depth++) {
    if (!(current instanceof Error)) break
    if (
      'code' in current &&
      current.code === '23514' &&
      'constraint_name' in current &&
      current.constraint_name === 'financial_writer_required'
    )
      throw new FinancialSourceUnavailableError()
    current = current.cause
  }
  throw error
}
