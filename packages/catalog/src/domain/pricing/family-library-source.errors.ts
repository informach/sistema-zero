import { DomainError } from '@sistemazero/core/errors'

export class FamilyLibrarySourceUnavailableError extends DomainError {
  readonly code = 'FAMILY_LIBRARY_SOURCE_UNAVAILABLE'
  constructor() {
    super('Não conseguimos conferir as bibliotecas agora. Tente novamente.')
  }
}
