import type { HubActorIdentityContext } from '../identity/hub-actor-identity'

/**
 * MP-48 (28/12/2026): o estado de revisão dos posts de vitrine do Mural pelo `playId` (o
 * `publicationId` das salas do Multiplayer). Só a equipe lê, pela fila das publicações do Admin.
 * Um `playId` pode ter mais de um post (publicado de novo): vêm todos.
 */
export interface ShowcasePlayState {
  playId: string
  threadId: string
  status: 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'
  audience: 'adult' | 'kids'
  createdAt: Date
}

export interface ShowcasePlayStatesReader {
  read(
    playIds: readonly string[],
    context: HubActorIdentityContext,
  ): Promise<readonly ShowcasePlayState[]>
}
