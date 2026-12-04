import { DomainError } from '@sistemazero/core/errors'
export class GuardianSubjectContextUnavailableError extends DomainError {
  readonly code = 'GUARDIAN_SUBJECT_CONTEXT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a guarda e a geração atuais do perfil.')
  }
}
