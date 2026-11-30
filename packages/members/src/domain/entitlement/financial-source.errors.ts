import { DomainError } from '../shared/errors'

export class FinancialSourceConflictError extends DomainError {
  readonly code = 'FINANCIAL_SOURCE_CONFLICT'
  constructor() {
    super('A origem financeira não corresponde ao contrato registrado.')
  }
}
export class FinancialSourceUnavailableError extends DomainError {
  readonly code = 'FINANCIAL_SOURCE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o estado atual desta compra.')
  }
}
