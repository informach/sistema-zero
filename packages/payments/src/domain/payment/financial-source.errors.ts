import { DomainError } from '../shared/errors'

export class FinancialSourceNotFoundError extends DomainError {
  readonly code = 'FINANCIAL_SOURCE_NOT_FOUND'
  constructor() {
    super('Fonte financeira não encontrada.')
  }
}
