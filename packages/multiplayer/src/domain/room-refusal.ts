import { MULTIPLAYER_ERRORS, type MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { AdmissionRefusalReason } from '@sistemazero/core/multiplayer/invitation'
import type { RoomRefusalHint } from './ports/room-origin-resolver.port'

/**
 * Recusa tipada de sala. O código é do contrato comum (`MULTIPLAYER_ERRORS`): a tela escolhe a
 * frase da audiência; o serviço nunca devolve exceção, identidade ou motivo privado.
 */
export class RoomRefusal extends Error {
  readonly httpStatus: number
  /** A origem ainda está sendo preparada (o mapa do Mundo 3D): quem pediu repete depois. */
  readonly retryAfterMs?: number
  /** O motivo do Mundo 3D recusado, para a tela escolher a frase. */
  readonly hint?: RoomRefusalHint
  constructor(
    readonly code: MultiplayerErrorCode,
    /** O motivo do pedido de outra família recusado (5.3b), para a tela escolher a frase. */
    readonly reason?: AdmissionRefusalReason,
    extra: { readonly retryAfterMs?: number; readonly hint?: RoomRefusalHint } = {},
  ) {
    super(MULTIPLAYER_ERRORS[code].operator)
    this.name = 'RoomRefusal'
    this.httpStatus = MULTIPLAYER_ERRORS[code].httpStatus
    if (extra.retryAfterMs !== undefined) this.retryAfterMs = extra.retryAfterMs
    if (extra.hint !== undefined) this.hint = extra.hint
  }
}

export type RoomResult<T> = { ok: true; value: T } | { ok: false; refusal: RoomRefusal }
