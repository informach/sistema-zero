import { DomainError } from '@sistemazero/core/errors'

export class FamilyDependencyUnavailableError extends DomainError {
  readonly code = 'FAMILY_DEPENDENCY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o acesso agora. Tente novamente.')
  }
}
