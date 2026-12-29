import { DomainError } from '@sistemazero/core/errors'

/**
 * A confirmação de identidade (`POST /auth/session/step-up`) só existe na sessão regular da
 * PRÓPRIA conta: perfil, suporte ("entrar como"), Kids e desktop são recusados. → 403
 */
export class StepUpSessionRequiredError extends DomainError {
  readonly code = 'STEP_UP_SESSION_REQUIRED'
  constructor() {
    super('Confirme a sua identidade na sessão da sua própria conta')
  }
}
