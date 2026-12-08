import type { MultiplayerErrorCode, MultiplayerManifest } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { RoomOriginRequest } from '@sistemazero/multiplayer-client/room-protocol'
import type { MultiplayerActor } from '../actor'

export interface ResolvedRoomOrigin {
  /** A origem comprovada pela fonte confiável: a revisão é a que a fonte leu, nunca a do cliente. */
  readonly origin: RoomOrigin
  /** O recibo de autoria da publicação; o projeto salvo prova pela cópia (`sourceHash`). */
  readonly ownershipReceiptHash: string | null
  readonly manifest: MultiplayerManifest
}

export type RoomOriginResolution =
  | { readonly ok: true; readonly room: ResolvedRoomOrigin }
  | { readonly ok: false; readonly reason: MultiplayerErrorCode }

/**
 * Fonte confiável da origem do jogo de uma sala. O pedido diz só QUAL origem (o tipo e o id, e no
 * projeto salvo a cópia que o BFF assinou); autoria, revisão, regras e kernel vêm daqui.
 */
export interface RoomOriginResolver {
  resolve(input: {
    readonly actor: MultiplayerActor
    readonly origin: RoomOriginRequest
    readonly now: Date
  }): Promise<RoomOriginResolution>
}
