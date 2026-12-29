import { DomainError } from '@sistemazero/core/errors'
import type { ProfileCapacityConflictCode } from '@sistemazero/core/profile-admission'

export type { ProfileCapacityConflictCode } from '@sistemazero/core/profile-admission'

export class ProfileCapacityConflictError extends DomainError {
  constructor(
    readonly code: ProfileCapacityConflictCode,
    message: string,
  ) {
    super(message)
  }
}

export class ProfileCapacityUnavailableError extends DomainError {
  readonly code = 'PROFILE_CAPACITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível confirmar a reserva agora. Tente novamente.')
  }
}
