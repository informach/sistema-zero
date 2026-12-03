import { DomainError } from '@sistemazero/core/errors'

export class AdultRemovalFinalizationPendingError extends DomainError {
  readonly code = 'ADULT_REMOVAL_FINALIZATION_PENDING'
  constructor() {
    super('A remoção ainda espera um passo anterior (vínculos no Auth ou recibos dos serviços).')
  }
}

export class AdultRemovalDestinationReviewRequiredError extends DomainError {
  readonly code = 'ADULT_REMOVAL_DESTINATION_REVIEW_REQUIRED'
  constructor() {
    super('A destinação dos dados que permanecem precisa de revisão antes de concluir a remoção.')
  }
}
