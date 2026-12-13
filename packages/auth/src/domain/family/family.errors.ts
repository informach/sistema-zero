import { DomainError } from '@sistemazero/core/errors'

export class FamilyAuthorityUnavailableError extends DomainError {
  readonly code = 'FAMILY_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o acesso à família agora. Tente novamente.')
  }
}

export class FamilyStateConflictError extends DomainError {
  readonly code = 'FAMILY_STATE_CONFLICT'
  constructor() {
    super('A família precisa ser regularizada antes desta alteração.')
  }
}

export class GuardianVersionConflictError extends DomainError {
  readonly code = 'GUARDIAN_VERSION_CONFLICT'
  constructor() {
    super('A autorização foi alterada. Atualize para continuar.')
  }
}

export class GuardianScopeReviewRequiredError extends DomainError {
  readonly code = 'GUARDIAN_SCOPE_REVIEW_REQUIRED'
  constructor() {
    super('Esta ampliação exige nova confirmação do vínculo pelo atendimento protegido.')
  }
}

/** O protocolo de cascata antigo não representa remoção de login de uma família durável. */
export class AccountRemovalRequiredError extends DomainError {
  readonly code = 'ACCOUNT_REMOVAL_REQUIRED'
  constructor() {
    super(
      'Esta conta exige remoção com preservação dos perfis e regularização da responsabilidade familiar.',
    )
  }
}

/** A rota antiga não representa as duas concordâncias exigidas para alterar uma guarda. */
export class GuardianAgreementRequiredError extends DomainError {
  readonly code = 'GUARDIAN_AGREEMENT_REQUIRED'
  constructor() {
    super(
      'Peça a alteração na gestão dos responsáveis. A outra pessoa precisa confirmar na própria conta.',
    )
  }
}
