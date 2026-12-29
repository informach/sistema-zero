import { DomainError } from '@sistemazero/core/errors'
import { PROFILE_MERGE_ERROR_CODES, type ProfileMergeReason } from '@sistemazero/core/profile-merge'

// Lote M do Sistema Zero Escola: os erros da junção do perfil da escola no da família. As frases
// vão para a tela do Família; nunca dizem de quem é o perfil que não pôde entrar.

/** O par não pode ser juntado (perfis, guarda, nascimento, vínculo). */
export class ProfileMergeNotAllowedError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.notAllowed
  constructor(
    message = 'Não foi possível juntar estes perfis. Confira se são da mesma criança e se você organiza as atividades dos dois.',
  ) {
    super(message)
  }
}

/** As datas de nascimento dos dois perfis não batem. */
export class ProfileMergeBirthDateMismatchError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.notAllowed
  constructor() {
    super(
      'As datas de nascimento dos dois perfis são diferentes. Corrija a data no perfil da família antes de juntar.',
    )
  }
}

/** Já existe uma junção em andamento para um dos perfis. */
export class ProfileMergeConflictError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.conflict
  constructor() {
    super('Já existe uma junção em andamento para um destes perfis.')
  }
}

/** A junção não existe para quem pede (404, sem dizer se existe para outra pessoa). */
export class ProfileMergeNotFoundError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.notFound
  constructor() {
    super('Não encontramos esta junção.')
  }
}

/** O consentimento não confere com a prévia guardada, ou ela venceu. */
export class ProfileMergeConsentMismatchError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.consentMismatch
  constructor(message = 'A prévia mudou ou venceu. Veja de novo antes de confirmar.') {
    super(message)
  }
}

/** Um par recusou de vez (o inventário mudou, o propósito não confere): a junção volta. */
export class ProfileMergePeerRefusedError extends Error {
  constructor(readonly reason: ProfileMergeReason) {
    super(`profile merge peer refused: ${reason}`)
    this.name = 'ProfileMergePeerRefusedError'
  }
}

/** Um par não deu a prévia: a junção fica indisponível com o motivo. */
export class ProfileMergePeerUnavailableError extends Error {
  constructor(readonly reason: ProfileMergeReason) {
    super(`profile merge peer unavailable: ${reason}`)
    this.name = 'ProfileMergePeerUnavailableError'
  }
}

/** Rede, 5xx ou corpo estranho num passo: o trabalhador tenta de novo. */
export class ProfileMergePeerPendingError extends Error {
  constructor() {
    super('profile merge peer pending')
    this.name = 'ProfileMergePeerPendingError'
  }
}
