import { DomainError } from '@sistemazero/core/errors'

/** Perfil inexistente ou de outra conta (mensagem única — não vaza a existência). → 404 */
export class ProfileNotFoundError extends DomainError {
  readonly code = 'PROFILE_NOT_FOUND'
  constructor() {
    super('Perfil não encontrado')
  }
}

/** A conta atingiu o teto de perfis do plano comprado (ou não comprou). → 409 */
export class ProfileLimitReachedError extends DomainError {
  readonly code = 'PROFILE_LIMIT_REACHED'
  constructor() {
    super('Limite de perfis do plano atingido')
  }
}

/** A creation request ID cannot be reused for another child/body. */
export class ProfileCreationConflictError extends DomainError {
  readonly code = 'PROFILE_CREATION_CONFLICT'
  constructor() {
    super('Esta tentativa de criação já foi usada com outros dados. Reabra o formulário.')
  }
}

export class ProfileDetailsVersionConflictError extends DomainError {
  readonly code = 'PROFILE_DETAILS_VERSION_CONFLICT'
  constructor() {
    super('O cadastro foi alterado. Atualize a página antes de salvar novamente.')
  }
}

export class ProfileDetailsRequestConflictError extends DomainError {
  readonly code = 'PROFILE_DETAILS_REQUEST_CONFLICT'
  constructor() {
    super('Esta tentativa de edição já foi usada com outros dados.')
  }
}

/**
 * A equipe de suporte tentou LIGAR a fala da criança: só os responsáveis consentem. → 403.
 * Guarda do agregado (defesa em profundidade): a régua da aplicação já recusa antes, com
 * `FORBIDDEN` e a mesma mensagem.
 */
export class VoiceInputSupportCannotEnableError extends DomainError {
  readonly code = 'VOICE_INPUT_SUPPORT_CANNOT_ENABLE'
  constructor() {
    super(
      'Só os responsáveis podem ligar a fala da criança. A equipe de suporte pode apenas desligar.',
    )
  }
}

/** Novo perfil com 25 anos completos ou mais não pertence à plataforma Kids. → 400 */
export class ProfileAgeRestrictedError extends DomainError {
  readonly code = 'PROFILE_AGE_RESTRICTED'
  constructor() {
    super('Novos alunos podem entrar no Kids até os 24 anos completos')
  }
}
