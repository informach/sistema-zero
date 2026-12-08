import { DomainError } from '@sistemazero/core/errors'

/** Sem cause: SQL, parâmetros e documentos privados não atravessam a borda da persistência. */
export class LearningStorageUnavailableError extends DomainError {
  readonly code = 'LEARNING_STORAGE_UNAVAILABLE'
  constructor() {
    super('Não foi possível guardar esta atividade agora. Tente novamente.')
  }
}
