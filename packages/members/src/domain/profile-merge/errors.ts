import { DomainError } from '@sistemazero/core/errors'
import { PROFILE_MERGE_ERROR_CODES } from '@sistemazero/core/profile-merge'

// Lote M do Sistema Zero Escola: as recusas do motor da junção no Members. O Auth traduz cada código
// para o motivo da junção (`PROFILE_MERGE_REASONS`); nenhuma frase vai para a tela da criança.

/**
 * A junção precisa da fonte das criações em `canonical`. Em `legacy` ou `frozen`, o perfil da
 * família ainda lê as criações no armazenamento antigo: a cópia de S para F não apareceria. → 409
 */
export class ProfileMergeCreationSourceRequiredError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.creationSourceRequired
  constructor(readonly mode: string) {
    super('Juntar os perfis ainda não está disponível: as criações ainda não mudaram de lugar.')
  }
}

/** F sem a âncora das criações ou sem a linha canônica com a conta criadora. → 409 */
export class ProfileMergeTargetNotReadyError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.targetNotReady
  constructor() {
    super('O perfil da família ainda não está pronto para receber o que vem da escola.')
  }
}

/** O armazenamento das criações não está configurado neste serviço. → 503 */
export class ProfileMergeStorageUnavailableError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.storageUnavailable
  constructor() {
    super('Não foi possível copiar as criações agora.')
  }
}

/** As criações de S não cabem na cota de F. → 409 */
export class ProfileMergeQuotaExceededError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.quotaExceeded
  constructor() {
    super('As criações do perfil da escola não cabem no espaço do perfil da família.')
  }
}

/** Itens para escolher demais. → 409 */
export class ProfileMergeTooManyItemsError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.tooManyItems
  constructor() {
    super('Há itens demais para escolher numa tela só.')
  }
}

/** O inventário mudou desde a prévia (recalculado sob as travas). → 409 */
export class ProfileMergeChangedError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.changed
  constructor() {
    super('Algo mudou desde a prévia.')
  }
}

/** O propósito relido no Auth não autoriza este pedido. → 409 */
export class ProfileMergePurposeMismatchError extends DomainError {
  readonly code = PROFILE_MERGE_ERROR_CODES.purposeMismatch
  constructor() {
    super('A junção não autoriza este pedido.')
  }
}

/** O propósito não pôde ser lido no Auth: o Auth tenta de novo. → 503 */
export class ProfileMergePurposeUnavailableError extends DomainError {
  readonly code = 'PROFILE_MERGE_PURPOSE_UNAVAILABLE'
  constructor() {
    super('A junção não pôde ser conferida agora.')
  }
}

/**
 * A prévia passou do tempo dela no Members (o Auth espera a prévia dos pares por 20 s): a junção
 * fica indisponível agora, sem nada gravado. → 503
 */
export class ProfileMergePreviewTimeoutError extends DomainError {
  readonly code = 'PROFILE_MERGE_PREVIEW_TIMEOUT'
  constructor() {
    super('A prévia da junção demorou demais.')
  }
}
