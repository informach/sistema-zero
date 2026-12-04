import { DomainError } from '@sistemazero/core/errors'

/** A família não existe (leitura da equipe). → 404 */
export class FamilyNotFoundError extends DomainError {
  readonly code = 'FAMILY_NOT_FOUND'
  constructor() {
    super('Família não encontrada')
  }
}
