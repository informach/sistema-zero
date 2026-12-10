import { DomainError } from '@sistemazero/core/errors'

/** A licença do arquivo da tentativa não existe, foi retirada ou não bate com o pedido (F2). */
export class AttemptObjectConflictError extends DomainError {
  readonly code = 'ACTIVITY_ATTEMPT_OBJECT_CONFLICT'
  constructor() {
    super('A licença do arquivo foi encerrada ou não corresponde a este salvamento.')
  }
}
/** A manutenção da fila passou do orçamento: tenta de novo no próximo ciclo. */
export class AttemptObjectPendingError extends DomainError {
  readonly code = 'ACTIVITY_ATTEMPT_OBJECT_PENDING'
  constructor() {
    super('A limpeza dos arquivos das tentativas ainda está em andamento.')
  }
}
