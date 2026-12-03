import { DomainError } from '@sistemazero/core/errors'

export class GuardianshipPolicyConflictError extends DomainError {
  readonly code = 'GUARDIANSHIP_POLICY_CONFLICT'
  constructor() {
    super('A política de responsabilidade ou o pedido mudou. Consulte e revise novamente.')
  }
}
export class GuardianshipPolicyIntegrityError extends DomainError {
  readonly code = 'GUARDIANSHIP_POLICY_INTEGRITY_ERROR'
  constructor() {
    super('Não foi possível conferir a política de responsabilidade.')
  }
}
export class GuardianshipPolicyNotFoundError extends DomainError {
  readonly code = 'GUARDIANSHIP_POLICY_NOT_FOUND'
  constructor() {
    super('Esta versão da política de responsabilidade não foi encontrada.')
  }
}
export class GuardianshipPolicyReviewRequiredError extends DomainError {
  readonly code = 'GUARDIANSHIP_POLICY_REVIEW_REQUIRED'
  constructor() {
    super('Leia e revise a versão completa antes de publicar.')
  }
}
