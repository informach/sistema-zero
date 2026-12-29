import { DomainError } from '@sistemazero/core/errors'

/**
 * Jornada única (J4b): o app Escola só abre sessão para quem tem vínculo de equipe ATIVO com uma
 * escola. → 403 com código próprio, para o BFF orientar a pessoa a pedir o convite (e não dizer
 * que a conta está inativa).
 */
export class SchoolStaffRequiredError extends DomainError {
  readonly code = 'SCHOOL_STAFF_REQUIRED'
  constructor() {
    super(
      'Esta conta não faz parte da equipe de uma escola. Peça o convite para a gestão da sua escola.',
    )
  }
}

/**
 * A sessão do Escola não entra no perfil de uma criança: sair do perfil abriria uma sessão do
 * Família no lugar da do Escola. → 403.
 */
export class SchoolSessionProfileError extends DomainError {
  readonly code = 'SCHOOL_SESSION_PROFILE'
  constructor() {
    super('No app Escola não há troca de perfil. Entre no perfil da criança pelo Família.')
  }
}
