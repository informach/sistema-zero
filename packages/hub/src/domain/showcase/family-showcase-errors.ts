import { DomainError } from '../shared/errors'

export class FamilyShowcaseChangedError extends DomainError {
  readonly code = 'FAMILY_SHOWCASE_CHANGED'
  constructor() {
    super('A família mudou. Abra a primeira página do Mural novamente.')
  }
}
