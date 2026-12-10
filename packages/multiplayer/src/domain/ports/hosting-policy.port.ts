import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { MultiplayerActor } from '../actor'

export type HostingDecision =
  | {
      readonly allowed: true
      readonly policyVersion: number
      readonly rightsEpoch: number
      /** Fim efetivo do direito de execução; `null` quando a política não tem prazo. */
      readonly accessEnd: Date | null
    }
  | { readonly allowed: false; readonly reason: MultiplayerErrorCode }

export interface SeatPolicyRoom {
  readonly roomId: string
  readonly origin: RoomOrigin
  readonly hostProfileId: string
}

/**
 * Ponto ÚNICO da regra de quem pode abrir uma sala e entrar nela. Os serviços de sala não decidem
 * direito nenhum: perguntam aqui. Durante a construção a implementação é só a equipe na staging;
 * os direitos da Família, da Escola e dos convidados entram por esta mesma porta, sem mexer no
 * resto do serviço.
 */
export interface HostingPolicy {
  authorizeRoom(input: {
    readonly actor: MultiplayerActor
    readonly origin: RoomOrigin
    readonly now: Date
  }): Promise<HostingDecision>
  authorizeSeat(input: {
    readonly actor: MultiplayerActor
    readonly room: SeatPolicyRoom
    readonly now: Date
  }): Promise<HostingDecision>
}
