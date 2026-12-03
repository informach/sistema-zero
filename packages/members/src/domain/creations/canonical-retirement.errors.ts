import { DomainError } from '@sistemazero/core/errors'
export class CanonicalRetirementConflictError extends DomainError {
  readonly code = 'CANONICAL_RETIREMENT_CONFLICT'
  constructor() {
    super('A intenção de limpeza ou sua tentativa não corresponde à fila.')
  }
}
export class CanonicalRetirementUnavailableError extends DomainError {
  readonly code = 'CANONICAL_RETIREMENT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a limpeza dos objetos agora.')
  }
}
