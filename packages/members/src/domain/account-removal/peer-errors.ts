import { DomainError } from '@sistemazero/core/errors'

export class AdultRemovalPeerConflictError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PEER_CONFLICT'
  constructor() {
    super('Esta operação de remoção já foi aplicada com outro propósito.')
  }
}
export class AdultRemovalPeerNotConfirmedError extends DomainError {
  readonly code = 'ADULT_REMOVAL_PEER_NOT_CONFIRMED'
  constructor() {
    super('A remoção não está confirmada no Auth com este propósito.')
  }
}
