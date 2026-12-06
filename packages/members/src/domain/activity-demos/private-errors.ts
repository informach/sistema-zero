import { DomainError } from '@sistemazero/core/errors'

export class DemoPrivateConflictError extends DomainError {
  readonly code = 'ACTIVITY_DEMO_PRIVATE_CONFLICT'
  constructor() {
    super('A permissão do projeto foi encerrada ou não corresponde a esta operação.')
  }
}
export class DemoPrivatePendingError extends DomainError {
  readonly code = 'ACTIVITY_DEMO_PRIVATE_PENDING'
  constructor() {
    super('A remoção privada dos arquivos ainda não foi confirmada.')
  }
}
