import { DomainError } from '@sistemazero/core/errors'
import type { LearningLessonPublication } from './lesson-publication'

export class LearningIdentityUnavailableError extends DomainError {
  readonly code = 'LEARNING_IDENTITY_UNAVAILABLE'
  constructor(cause?: unknown) {
    super('Não foi possível conferir sua sessão de estudo agora. Tente novamente.')
    if (cause !== undefined) this.cause = cause
  }
}

/** O PostgreSQL confirmou o rascunho, mas a janela fechou antes da resposta.
 * A data só identifica o registro a reler. O erro não carrega respostas nem concede acesso. */
export class LearningProgressConfirmationExpiredError extends LearningIdentityUnavailableError {
  constructor(readonly updatedAt: string) {
    super()
  }
}

/** Só após COMMIT confirmado. A nova leitura tem de encontrar a mesma publicação e posição. */
export class LearningNavigationConfirmationExpiredError extends LearningIdentityUnavailableError {
  constructor(readonly publication: LearningLessonPublication) {
    super()
  }
}
