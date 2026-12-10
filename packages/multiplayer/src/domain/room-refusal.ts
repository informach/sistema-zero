import { MULTIPLAYER_ERRORS, type MultiplayerErrorCode } from '@sistemazero/core/multiplayer'

/**
 * Recusa tipada de sala. O código é do contrato comum (`MULTIPLAYER_ERRORS`): a tela escolhe a
 * frase da audiência; o serviço nunca devolve exceção, identidade ou motivo privado.
 */
export class RoomRefusal extends Error {
  readonly httpStatus: number
  constructor(readonly code: MultiplayerErrorCode) {
    super(MULTIPLAYER_ERRORS[code].operator)
    this.name = 'RoomRefusal'
    this.httpStatus = MULTIPLAYER_ERRORS[code].httpStatus
  }
}

export type RoomResult<T> = { ok: true; value: T } | { ok: false; refusal: RoomRefusal }
