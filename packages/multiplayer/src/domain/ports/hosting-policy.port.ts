import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { HostingSession } from '@sistemazero/core/multiplayer/hosting-decision'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { MultiplayerActor } from '../actor'

export type HostingDecision =
  | {
      readonly allowed: true
      readonly policyVersion: number
      readonly rightsEpoch: number
      /** Fim efetivo do direito de execução; `null` quando a política não tem prazo. */
      readonly accessEnd: Date | null
      /** Próxima reconferência (revogação, reembolso); `null` = não reconfere. */
      readonly recheckAt: Date | null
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
    /** A linguagem do jogo, do manifesto que o servidor compilou (nunca do pedido). */
    readonly language: 'javascript' | 'python'
    readonly now: Date
  }): Promise<HostingDecision>
  /**
   * A sala já aberta pergunta de novo, pelo AUTOR e sem sessão viva, quando o prazo guardado se
   * aproxima. Permitido devolve o prazo novo; negado ou indisponível no prazo fecha a sala.
   */
  authorizeContinuation(input: {
    readonly origin: RoomOrigin
    readonly language: 'javascript' | 'python'
    /** A sessão do autor guardada pela sala (5.5); a regra a prova e nega se não valer. */
    readonly session: HostingSession | null
    readonly now: Date
  }): Promise<HostingDecision>
  authorizeSeat(input: {
    readonly actor: MultiplayerActor
    readonly room: SeatPolicyRoom
    /** Há pedido de entrada aprovado por quem hospeda para esta pessoa nesta sala (5.3). */
    readonly admitted: boolean
    readonly now: Date
  }): Promise<HostingDecision>
  /**
   * Participar da sala de outra pessoa (5.3): identidade e, na criança, a chave "participar" e o
   * limite do dia. Não pede licença (participar não é comprar) e não substitui o convite.
   */
  authorizeParticipation(input: {
    readonly actor: MultiplayerActor
    readonly now: Date
  }): Promise<HostingDecision>
  /**
   * A sala aberta pergunta de novo pela pessoa que entrou por pedido aprovado (5.3c), sem a sessão
   * viva: a conta e o público vêm do pedido. Negado tira só essa pessoa.
   */
  authorizeParticipationContinuation(input: {
    readonly participant: {
      readonly accountId: string
      readonly profileId: string
      readonly audience: 'kids' | 'adult'
    }
    /** A sessão com que a pessoa reservou o lugar (5.5). */
    readonly session: HostingSession | null
    readonly now: Date
  }): Promise<HostingDecision>
}
