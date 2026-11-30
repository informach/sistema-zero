import { DomainError } from '@sistemazero/core/errors'

export class FamilyStateConflictError extends DomainError {
  readonly code = 'FAMILY_STATE_CONFLICT'
  constructor() {
    super('A família precisa ser regularizada antes desta alteração.')
  }
}

export class GuardianVersionConflictError extends DomainError {
  readonly code = 'GUARDIAN_VERSION_CONFLICT'
  constructor() {
    super('A autorização foi alterada. Atualize para continuar.')
  }
}
