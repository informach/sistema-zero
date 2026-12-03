import { DomainError } from '@sistemazero/core/errors'

export class OwnAvatarPhotoConflictError extends DomainError {
  readonly code = 'OWN_AVATAR_PHOTO_CONFLICT'
  constructor() {
    super('Este envio do avatar mudou. Faça uma nova captura.')
  }
}
export class OwnAvatarPhotoUnavailableError extends DomainError {
  readonly code = 'OWN_AVATAR_PHOTO_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a foto do avatar agora. Tente novamente.')
  }
}
