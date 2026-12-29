import { DomainError } from '@sistemazero/core/errors'

export class CreationObjectNotPromotableError extends DomainError {
  readonly code = 'CREATION_OBJECT_NOT_PROMOTABLE'
  constructor() {
    super('Este envio foi encerrado. Faça uma nova reserva antes de guardar.')
  }
}
