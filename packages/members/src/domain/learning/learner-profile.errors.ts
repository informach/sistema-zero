import { DomainError } from '@sistemazero/core/errors'

/** Identity lifecycle shared by learning, native resources and removal. */

export class LearnerProfileConflictError extends DomainError {
  readonly code = 'LEARNER_PROFILE_CONFLICT'
  constructor() {
    super('A identidade do aprendiz foi alterada ou encerrada. Confira a admissão.')
  }
}
export class CanonicalAccountRemovalRequiredError extends DomainError {
  readonly code = 'ACCOUNT_REMOVAL_REQUIRED'
  constructor() {
    super('Esta conta exige remoção com preservação dos perfis infantis.')
  }
}
