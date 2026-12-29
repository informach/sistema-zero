import { DomainError } from '@sistemazero/core/errors'

export class CreationSubjectGenerationConflictError extends DomainError {
  readonly code = 'CREATION_SUBJECT_GENERATION_CONFLICT'
  constructor() {
    super('A origem desta biblioteca precisa ser conferida antes de continuar.')
  }
}
