import { DomainError } from '@sistemazero/core/errors'

export class FamilyCommerceAuthorityUnavailableError extends DomainError {
  readonly code = 'FAMILY_COMMERCE_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('A autoridade comercial familiar não pôde ser conferida agora.')
  }
}
