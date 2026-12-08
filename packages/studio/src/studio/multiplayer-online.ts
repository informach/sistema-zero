import type { HostAdmission } from '@sistemazero/multiplayer-client/host'
import { createContext, useContext } from 'react'

/**
 * SALA ONLINE DO LABORATÓRIO (Etapa 6.4) — só a equipe, junto do laboratório local. O HOST passa
 * este adaptador (as rotas do BFF dele) quando libera `multiplayerLab`; sem ele, a aba "Quatro
 * jogadores" continua só com a sala local. O Estúdio só orquestra: rede, sessão e bilhete ficam no
 * host e no `multiplayer-client`, e nada disso vai para o documento do projeto.
 */
export interface StudioMultiplayerOnline {
  /** Cria a sala do projeto salvo (a cópia guardada na conta de quem pede). */
  createRoom(input: {
    readonly projectId: string
    /**
     * A mesma a cada repetição do MESMO pedido (a resposta que se perdeu num 504, por exemplo):
     * o servidor devolve a sala já criada em vez de prender outra vaga.
     */
    readonly idempotencyKey: string
    readonly signal: AbortSignal
  }): Promise<{ roomId: string; generation: number }>
  /** Uma admissão nova (lugar, bilhete e o endereço público do socket). */
  admit(input: {
    readonly roomId: string
    readonly generation: number
    readonly signal: AbortSignal
  }): Promise<HostAdmission>
  /** O jogo da sala: o projeto conferido e as regras do servidor. */
  artifact(input: {
    readonly roomId: string
    readonly signal: AbortSignal
  }): Promise<{ project: unknown; rules: unknown; declarationRules: unknown }>
  /** Quem hospeda encerra a sala. */
  close(input: {
    readonly roomId: string
    readonly generation: number
    readonly signal: AbortSignal
  }): Promise<void>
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
