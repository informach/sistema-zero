import type { MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SchoolRoomScope } from '@sistemazero/core/multiplayer/school-rooms'
import type { MultiplayerActor, SeatSession } from '../actor'
import type { SchoolStandingProof } from './school-play.port'

export type HostingDecision =
  | {
      readonly allowed: true
      readonly policyVersion: number
      readonly rightsEpoch: number
      /** Fim efetivo do direito de execução; `null` quando a política não tem prazo. */
      readonly accessEnd: Date | null
      /** Próxima reconferência (revogação, reembolso); `null` = não reconfere. */
      readonly recheckAt: Date | null
      /**
       * Multiplayer na escola: a turma de agora do aluno da sessão do crachá e o apelido do crachá.
       * Na abertura, a sala nasce com esta turma (só entra quem é dela).
       */
      readonly school?: SchoolRoomScope & { readonly label: string }
    }
  | { readonly allowed: false; readonly reason: MultiplayerErrorCode }

/**
 * MP-45 (28/12/2026): quem abriu a sala do jogo de OUTRO autor, a partir da publicação visível no
 * Mural. O autor continua com o crédito (o vínculo da origem, as três salas dele); quem abriu
 * responde pelo próprio direito de hospedar, reconferido no lugar dele.
 */
export interface RoomOpener {
  readonly accountId: string
  readonly profileId: string
  readonly audience: 'kids' | 'adult'
}

export interface SeatPolicyRoom {
  readonly roomId: string
  readonly origin: RoomOrigin
  readonly hostProfileId: string
  /** MP-45: quem abriu a sala do jogo de outro autor (`null`/ausente: o próprio autor abriu). */
  readonly opener?: RoomOpener | null
  /** Multiplayer na escola: a turma da sala (`null` ou ausente na sala da família). */
  readonly school?: SchoolRoomScope | null
}

/** Quem ocupa um lugar, como o pedido aprovado gravou (5.3c; `school`: o aluno do crachá). */
export interface SeatParticipant {
  readonly accountId: string
  readonly profileId: string
  /** 5.4: `guest` = o convidado gratuito (a conta é a do responsável que o criou). */
  readonly audience: 'kids' | 'adult' | 'guest' | 'school'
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
    /**
     * As extensões instaladas no projeto, da cópia que o servidor compilou (nunca do pedido). A
     * regra do editor decide se o autor já as ganhou. Ausente: a fonte não tem projeto.
     */
    readonly extensions?: readonly string[]
    readonly now: Date
    /**
     * Multiplayer na escola: a resposta do serviço das escolas que a fonte da cópia já obteve no
     * servidor, nesta mesma abertura (a regra não pergunta de novo se for da mesma sessão).
     */
    readonly schoolStanding?: SchoolStandingProof
  }): Promise<HostingDecision>
  /**
   * A sala já aberta pergunta de novo, pelo AUTOR e sem sessão viva, quando o prazo guardado se
   * aproxima. Permitido devolve o prazo novo; negado ou indisponível no prazo fecha a sala.
   */
  authorizeContinuation(input: {
    readonly teamPreview?: true
    readonly origin: RoomOrigin
    readonly language: 'javascript' | 'python'
    readonly now: Date
    /**
     * Multiplayer na escola: a sala da turma pergunta pelo autor COM a sessão do crachá que ele
     * guardou no lugar (o tempo do tablet do autor fecha a sala, como o tempo do dia na família).
     */
    readonly school?: {
      readonly scope: SchoolRoomScope
      readonly authorSession: SeatSession | null
    }
    /**
     * MP-45: o lugar de quem abriu a sala do jogo de outro autor pergunta pelo direito de hospedar
     * DESSA pessoa (sem sessão viva), não pelo do autor.
     */
    readonly opener?: RoomOpener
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
    readonly participant: SeatParticipant
    /** A sessão com que a pessoa reservou o lugar (5.5). */
    readonly session: SeatSession | null
    readonly now: Date
    /** Multiplayer na escola: a turma da sala (`null` ou ausente na sala da família). */
    readonly school?: SchoolRoomScope | null
  }): Promise<HostingDecision>
}
