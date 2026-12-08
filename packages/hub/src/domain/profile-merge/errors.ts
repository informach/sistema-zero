import { DomainError } from '@sistemazero/core/errors'
import { PROFILE_MERGE_ERROR_CODES } from '@sistemazero/core/profile-merge'

// Lote M do Sistema Zero Escola: as recusas do par Hub da junção do perfil da escola no da família.

/** O inventário mudou desde a prévia. → 409 */
export class ProfileMergeChangedError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.changed
  constructor() {
    super('Algo mudou desde a prévia.')
  }
}

/** Itens para escolher demais para uma tela só (o Auth fecha a prévia com `too_many_items`). → 409 */
export class ProfileMergeTooManyItemsError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.tooManyItems
  constructor() {
    super('Há itens demais para escolher.')
  }
}

/** O propósito relido no Auth não autoriza este pedido. → 409 */
export class ProfileMergePurposeMismatchError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.purposeMismatch
  constructor() {
    super('A junção não autoriza este pedido.')
  }
}

/** O propósito não pôde ser lido no Auth. → 503 */
export class ProfileMergePurposeUnavailableError extends DomainError {
  readonly code = 'PROFILE_MERGE_PURPOSE_UNAVAILABLE'
  constructor() {
    super('A junção não pôde ser conferida agora.')
  }
}
