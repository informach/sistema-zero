import { DomainError } from '@sistemazero/core/errors'

export class ProfileAffiliationsUnavailableError extends DomainError {
  readonly code = 'PROFILE_HELP_AFFILIATIONS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os vínculos atuais do perfil.')
  }
}
