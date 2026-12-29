import { DomainError } from '@sistemazero/core/errors'

export class NativeOwnGamificationUnavailableError extends DomainError {
  readonly code = 'OWN_GAMIFICATION_UNAVAILABLE'
  constructor(message = 'Não foi possível conferir sua gamificação agora. Tente novamente.') {
    super(message)
  }
}
