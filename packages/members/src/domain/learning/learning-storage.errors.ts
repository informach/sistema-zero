import { DomainError } from '@sistemazero/core/errors'

/**
 * A falha inesperada da persistência vira esta, com a mensagem e o código de sempre. A original fica
 * só em `cause`, dentro do processo, para o diagnóstico (o Bun mostra a cadeia na falha de um
 * teste): a resposta HTTP leva só o código e a mensagem (`envelope`) e o tratador não registra o
 * erro de domínio, então SQL, parâmetros e documentos privados não atravessam a borda.
 */
export class LearningStorageUnavailableError extends DomainError {
  readonly code = 'LEARNING_STORAGE_UNAVAILABLE'
  constructor(cause?: unknown) {
    super('Não foi possível guardar esta atividade agora. Tente novamente.')
    if (cause !== undefined) this.cause = cause
  }
}
