import { DomainError } from '@sistemazero/core/errors'

export class ProfileCapacityUnavailableError extends DomainError {
  readonly code = 'PROFILE_CAPACITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível confirmar a reserva agora. Tente novamente.')
  }
}
