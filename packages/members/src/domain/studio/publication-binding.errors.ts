import { DomainError } from '@sistemazero/core/errors'

export type OwnershipFailure =
  | 'source-unavailable'
  | 'source-unresolved'
  | 'account-identity'
  | 'profile-unverified'
  | 'subject-unverified'
  | 'revision-unverified'
  | 'binding-conflict'
export class PublicationOwnershipUnresolvedError extends DomainError {
  readonly code = 'OWNERSHIP_UNRESOLVED'
  constructor(readonly reason: OwnershipFailure) {
    super('Não foi possível confirmar a autoria desta publicação.')
  }
}
