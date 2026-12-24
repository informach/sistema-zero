import { MULTIPLAYER_ERRORS, type MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { CapacityRefusalCause } from '@sistemazero/core/multiplayer/admin-rooms'
import type { AdmissionRefusalReason } from '@sistemazero/core/multiplayer/invitation'
import type { RoomRefusalHint } from './ports/room-origin-resolver.port'

/**
 * Recusa tipada de sala. O código é do contrato comum (`MULTIPLAYER_ERRORS`): a tela escolhe a
 * frase da audiência; o serviço nunca devolve exceção, identidade ou motivo privado.
 */
export class RoomRefusal extends Error {
  readonly httpStatus: number
  /** O motivo do Mundo 3D recusado, para a tela escolher a frase. */
  readonly hint?: RoomRefusalHint
  /**
   * MP-54: por que a capacidade recusou a sala nova. Fica no serviço (métrica, registro e painel);
   * a resposta leva só o código, o marcador da recusa de propósito e o `retry-after`.
   */
  readonly capacityCause?: CapacityRefusalCause
  constructor(
    readonly code: MultiplayerErrorCode,
    /** O motivo do pedido de outra família recusado (5.3b), para a tela escolher a frase. */
    readonly reason?: AdmissionRefusalReason,
    extra: { readonly hint?: RoomRefusalHint; readonly capacityCause?: CapacityRefusalCause } = {},
  ) {
    super(MULTIPLAYER_ERRORS[code].operator)
    this.name = 'RoomRefusal'
    this.httpStatus = MULTIPLAYER_ERRORS[code].httpStatus
    if (extra.hint !== undefined) this.hint = extra.hint
    if (extra.capacityCause !== undefined) this.capacityCause = extra.capacityCause
  }
}

export type RoomResult<T> = { ok: true; value: T } | { ok: false; refusal: RoomRefusal }

/**
 * A origem ainda está sendo preparada (o mapa do Mundo 3D no studio-runtime): não é recusa nem
 * falha do serviço. A criação responde 202 com o prazo, e quem pediu repete a MESMA criação. Um 503
 * aqui contaria como falha do serviço no disjuntor e na saúde da borda, a cada repetição.
 */
export class RoomOriginPreparing extends Error {
  constructor(readonly retryAfterMs: number) {
    super('A origem da sala ainda está sendo preparada.')
    this.name = 'RoomOriginPreparing'
  }
}
