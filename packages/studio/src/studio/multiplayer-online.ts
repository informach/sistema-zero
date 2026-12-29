import type { HostAdmission } from '@sistemazero/multiplayer-client/host'
import { createContext, useContext } from 'react'

/** A admissão do host com a geração da sala que ela valeu (ausente: a mesma que foi pedida). */
export type StudioHostAdmission = HostAdmission & { readonly generation?: number }

/**
 * SALA ONLINE DO LABORATÓRIO (Etapa 6.4) — só a equipe, junto do laboratório local. O HOST passa
 * este adaptador (as rotas do BFF dele) quando libera `multiplayerLab`; sem ele, a aba "Quatro
 * jogadores" continua só com a sala local. O Estúdio só orquestra: rede, sessão e bilhete ficam no
 * host e no `multiplayer-client`, e nada disso vai para o documento do projeto.
 */
export interface StudioMultiplayerOnline {
  /**
   * Cria a sala do projeto salvo (a cópia guardada na conta de quem pede). A recusa pode trazer
   * `retryAfterMs` (o servidor ainda prepara o mapa do Mundo 3D: repita a MESMA criação depois) e
   * `hint` (`world-pending`, `world`, `page`, `world-budget` ou `pro-host`: por que o mundo foi
   * recusado).
   */
  createRoom(input: {
    readonly projectId: string
    /**
     * A mesma a cada repetição do MESMO pedido (a resposta que se perdeu num 504, por exemplo):
     * o servidor devolve a sala já criada em vez de prender outra vaga.
     */
    readonly idempotencyKey: string
    readonly signal: AbortSignal
  }): Promise<{ roomId: string; generation: number }>
  /**
   * Uma admissão nova (lugar, bilhete e o endereço público do socket). Depois de uma retomada
   * (MP-23/MP-24), quem já tem lugar entra na geração nova da sala, e a resposta a traz em
   * `generation`: dali em diante (encerrar, o código da sala, a volta seguinte) vale a nova.
   */
  admit(input: {
    readonly roomId: string
    readonly generation: number
    readonly signal: AbortSignal
  }): Promise<StudioHostAdmission>
  /**
   * O jogo da sala: o projeto conferido e as regras do servidor, e os dados do motor fora das
   * regras (no Mundo 3D, o mapa publicado que a tela confere contra o próprio mundo).
   */
  artifact(input: { readonly roomId: string; readonly signal: AbortSignal }): Promise<{
    project: unknown
    rules: unknown
    declarationRules: unknown
    engineData?: unknown
  }>
  /** Quem hospeda encerra a sala. */
  close(input: {
    readonly roomId: string
    readonly generation: number
    readonly signal: AbortSignal
  }): Promise<void>
  /** Quem hospeda gera o convite da sala (gerar outro cancela o anterior). */
  issueInvitation(input: {
    readonly roomId: string
    readonly signal: AbortSignal
  }): Promise<OnlineInvitation>
  /** Os pedidos para entrar que esperam quem hospeda (só o apelido ou o nome de quem pediu). */
  pendingRequests(input: {
    readonly roomId: string
    readonly signal: AbortSignal
  }): Promise<readonly OnlineAdmissionRequest[]>
  /** Quem está na sala agora (só quem hospeda vê), com o perfil para tirar da sala. */
  participants(input: {
    readonly roomId: string
    readonly signal: AbortSignal
  }): Promise<readonly OnlineParticipant[]>
  /** Quem hospeda tira uma pessoa da sala (ela não volta por este convite). */
  removeParticipant(input: {
    readonly roomId: string
    readonly profileId: string
    readonly signal: AbortSignal
  }): Promise<void>
  /** Quem hospeda aprova ou recusa um pedido. */
  decideRequest(input: {
    readonly roomId: string
    readonly requestId: string
    readonly approve: boolean
    readonly signal: AbortSignal
  }): Promise<void>
  /**
   * MP-45: o link do convite que a criança manda (`…/sala#<código>`). O código vai depois do `#`,
   * que não chega ao servidor nem aos registros. Sem ele, a tela mostra o código (sala da equipe).
   */
  invitationLink?(code: string): string
  /**
   * Multiplayer na escola: a turma de quem abre a sala no tablet ("para os colegas do 5º A"). Só
   * texto da tela; quem é da turma decide o servidor.
   */
  readonly classroom?: { readonly className: string }
}

/** O convite da sala: o código (só quem hospeda vê) e até quando vale. */
export interface OnlineInvitation {
  readonly code: string
  readonly expiresAt: string
}

/** Uma pessoa na sala, vista por quem hospeda (o rótulo é o do pedido aprovado, ou nenhum). */
export interface OnlineParticipant {
  readonly slot: number
  readonly profileId: string
  readonly label: string | null
  readonly host: boolean
  readonly you: boolean
}

/** Um pedido para entrar, visto por quem hospeda. */
export interface OnlineAdmissionRequest {
  readonly id: string
  readonly label: string
  readonly createdAt: string
  /** O pedido é de outra família (o rótulo é o apelido público). Ausente: não se sabe. */
  readonly otherFamily?: boolean
}

/** Recusa do host ou do servidor, no código que veio (a tela escolhe a frase). */
export class OnlineRoomRefusal extends Error {
  constructor(
    readonly code: string,
    detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code)
    this.name = 'OnlineRoomRefusal'
  }
}

const StudioMultiplayerOnlineContext = createContext<StudioMultiplayerOnline | null>(null)

export const StudioMultiplayerOnlineProvider = StudioMultiplayerOnlineContext.Provider

/** O adaptador da sala online, só quando o host liberou o laboratório e o passou. */
export function useStudioMultiplayerOnline(): StudioMultiplayerOnline | null {
  return useContext(StudioMultiplayerOnlineContext)
}
