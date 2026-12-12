import { DomainError } from '@sistemazero/core/errors'

export class AccessEvidenceUnavailableError extends DomainError {
  readonly code = 'ACCESS_EVIDENCE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os direitos de acesso agora. Tente novamente.')
  }
}
