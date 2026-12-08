import {
  PROFILE_MERGE_ERROR_CODES,
  type ProfileMergePurposeRequest,
} from '@sistemazero/core/profile-merge'
import type { GatewayResult } from './invitation'

/**
 * Lote M: o propósito da junção, relido no Auth pela borda (HMAC do `institutions`) antes de prever,
 * aplicar ou desfazer (`POST /auth/internal/profile-merge-purpose`). 200 `ProfileMergePurpose`.
 */
export interface ProfileMergePurposeGateway {
  profileMergePurpose(input: ProfileMergePurposeRequest): Promise<GatewayResult>
}

/**
 * Lote M do Sistema Zero Escola: as recusas do par do serviço das escolas na junção do perfil da
 * escola no da família. O código e o status vêm do próprio erro (o Auth traduz para o motivo).
 */
export class ProfileMergeError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ProfileMergeError'
  }
}

export const profileMergeChanged = () =>
  new ProfileMergeError(PROFILE_MERGE_ERROR_CODES.changed, 409, 'Algo mudou desde a prévia.')
/** Itens para escolher demais (o Auth fecha a prévia com `too_many_items`), nunca um corte calado. */
export const profileMergeTooManyItems = () =>
  new ProfileMergeError(
    PROFILE_MERGE_ERROR_CODES.tooManyItems,
    409,
    'Há itens demais para escolher.',
  )
export const profileMergePurposeMismatch = () =>
  new ProfileMergeError(
    PROFILE_MERGE_ERROR_CODES.purposeMismatch,
    409,
    'A junção não autoriza este pedido.',
  )
export const profileMergePurposeUnavailable = () =>
  new ProfileMergeError(
    'PROFILE_MERGE_PURPOSE_UNAVAILABLE',
    503,
    'A junção não pôde ser conferida agora.',
  )
