import { DomainError } from '@sistemazero/core/errors'

/** O Auth não confirmou (ainda no prazo, cancelada, ou hash diferente): nada é apagado. → 409 */
export class LearnerRemovalNotConfirmedError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_NOT_CONFIRMED'
  constructor() {
    super('A exclusão deste perfil não está confirmada para apagar agora.')
  }
}
/** O pedido não confere com o recibo já gravado ou com este serviço. → 409 */
export class LearnerRemovalPeerConflictError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_PEER_CONFLICT'
  constructor() {
    super('O pedido de exclusão não confere com o que já foi feito.')
  }
}
/** O propósito não pôde ser lido ou a janela acabou: o Auth tenta de novo. → 503 */
export class LearnerRemovalPurposeUnavailableError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_PURPOSE_UNAVAILABLE'
  constructor() {
    super('A exclusão não pôde ser conferida agora.')
  }
}
/**
 * O apagamento das criações deixou parte para depois (fonte das criações pausada ou cópia da
 * galeria sem pasta conhecida): a transação volta inteira, sem recibo, e o Auth tenta de novo. → 503
 */
export class LearnerRemovalCreationsPendingError extends DomainError {
  readonly code = 'LEARNER_REMOVAL_CREATIONS_PENDING'
  constructor() {
    super('As criações deste perfil ainda não podem ser apagadas. Tente novamente.')
  }
}
