import { DomainError } from '@sistemazero/core/errors'

export class LearningIdentityUnavailableError extends DomainError {
  readonly code = 'LEARNING_IDENTITY_UNAVAILABLE'
  constructor(cause?: unknown) {
    super('Não foi possível conferir sua sessão de estudo agora. Tente novamente.')
    if (cause !== undefined) this.cause = cause
  }
}
