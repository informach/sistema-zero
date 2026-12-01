import { DomainError } from '@sistemazero/core/errors'

export class AdultAuthDetachmentUnavailableError extends DomainError {
  readonly code = 'ADULT_AUTH_DETACHMENT_UNAVAILABLE'
  constructor() {
    super('Não foi possível encerrar os vínculos desta conta agora. Tente novamente.')
  }
}
export class AdultAuthDetachmentReviewRequiredError extends DomainError {
  readonly code = 'ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED'
  constructor() {
    super('Os vínculos desta conta precisam de revisão antes de continuar a remoção.')
  }
}
