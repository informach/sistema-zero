/**
 * MP-45: a sessão de quem ABRE a sala do jogo publicado no Mural e o ambiente Python do jogo da sala,
 * comuns à sala de quem entra (`createRoomPlayer`) e à de quem abre (`createRoomHost`).
 */

import { isStudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import { createGatewayJoin, createHostSession } from '@sistemazero/multiplayer-client/host'
import { isPythonProject } from '../../../core/editableProject'
import { createMultiplayerRoomPythonRuntimeEnvironment } from '../../../runtime/multiplayerRoomEnvironment'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { resolvePreviewSecurity } from '../../../studio/config'
import { OnlineRoomRefusal, type StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import type { StudioProRuntimeAdapter } from '../../../studio/pro-runtime'
import {
  createOnlineLabSession,
  type OnlineLabSession,
  type OnlineLabState,
} from '../editorHost/labOnline'
import { presentOnlineRoomGame } from '../editorHost/onlinePresentation'

/** O ambiente Python do jogo da sala (o contexto `multiplayer-room` do Core), pela rota do app. */
export type RoomPythonRuntime = (
  room: { readonly roomId: string; readonly generation: number },
  signal: AbortSignal,
) => Promise<unknown>

/**
 * MP-50: o jogo Pro da sala pela rota do app (`…/salas/:id/jogo-pro`). O BFF lê o jogo DA SALA
 * com o lugar de quem pede, monta a mesma projeção (as cópias trocadas) e a compila no
 * studio-runtime; devolve o artefato e a impressão da revisão projetada.
 */
export type RoomProGame = (
  room: { readonly roomId: string; readonly generation: number },
  signal: AbortSignal,
) => Promise<unknown>

/**
 * O compilador do jogo Pro da sala: ignora a árvore que o navegador projetou e pede o build da
 * revisão da sala ao app, conferindo que o BFF montou a MESMA revisão projetada. É o único caminho
 * do jogo Pro na página da sala (`hostedOnly`): a execução leve monta módulos em `blob:`, que a
 * CSP estrita dessas páginas recusa (aceite de 31/12/2026, o Mundo 3D do Pro).
 */
export function roomProRuntime(
  room: () => { readonly roomId: string; readonly generation: number } | null,
  request: RoomProGame | undefined,
): StudioProRuntimeAdapter | null {
  if (!request) return null
  return {
    hostedOnly: true,
    async build({ project, signal }) {
      const target = room()
      if (!target) throw new OnlineRoomRefusal('screen')
      const { proMultiplayerRevision } = await import('../../../modes/pro/multiplayerBuild')
      const expected = await proMultiplayerRevision(project)
      const body = await request(target, signal ?? new AbortController().signal)
      const reply = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
      if (
        !isStudioProArtifact(reply.artifact) ||
        reply.artifact.expiresAt <= Date.now() ||
        reply.revision !== expected
      )
        throw new Error('O jogo da sala não é a revisão que a sala conferiu.')
      return { artifact: reply.artifact }
    },
  }
}

/** O ambiente Python do jogo da sala, só quando o jogo é Python e o host deu a rota. */
export async function roomPythonFor(
  project: unknown,
  room: { readonly roomId: string; readonly generation: number } | null,
  request: RoomPythonRuntime | undefined,
  signal: AbortSignal,
) {
  if (!room || !request) return null
  const prepared = await prepareEditableStudioProject(project).catch(() => null)
  if (!prepared || !isPythonProject(prepared)) return null
  const environment = await createMultiplayerRoomPythonRuntimeEnvironment({
    project: prepared,
    roomId: room.roomId,
    generation: room.generation,
    signal,
    request: (target, requestSignal) => request(target, requestSignal),
  })
  return {
    environment: () => environment,
    // A sala só joga: o jogo da sala roda e pausa, sem edição nem vez de escrita.
    canExecute: () => true,
    writerEpoch: () => null,
  }
}

/**
 * MP-45: a sessão de quem ABRE a sala do jogo publicado no Mural (o autor, pela página do jogo).
 * É a sessão da aba "Jogar junto" (abrir, convidar, aprovar, tirar, começar, encerrar), com o
 * "projeto" fixo na publicação: a criação vai pela origem `publication` do adaptador
 * (`createRoom` recebe o id da publicação como `projectId`). O jogo vem da SALA, como para quem
 * entra; a tela usa a política padrão da prévia (a página não tem o editor).
 */
export function createRoomHost(input: {
  readonly online: StudioMultiplayerOnline
  /** O id público da publicação no Mural (o mesmo do `/jogar/<id>`). */
  readonly publicationId: string
  readonly screen: () => HTMLElement | null
  readonly onChange: (state: OnlineLabState) => void
  readonly pythonRuntime?: RoomPythonRuntime
  /** MP-50: o jogo Pro da sala pela rota do app; sem ele, o Pro que não monta aqui recusa. */
  readonly proGame?: RoomProGame
}): OnlineLabSession {
  const security = resolvePreviewSecurity()
  const publication = { id: input.publicationId }
  const session: OnlineLabSession = createOnlineLabSession({
    online: input.online,
    openSession: ({ admit, signal }) =>
      createHostSession({ admit, join: createGatewayJoin(), signal }),
    // A publicação não muda enquanto a sala está aberta (a revisão fica presa no studio-runtime).
    currentProject: () => publication,
    subscribeProject: () => () => {},
    projectKey: () => input.publicationId,
    async present({ session: host, artifact, signal }) {
      const target = input.screen()
      if (!target) throw new OnlineRoomRefusal('screen')
      const python = await roomPythonFor(
        artifact.project,
        session.state.room,
        input.pythonRuntime,
        signal,
      )
      return presentOnlineRoomGame({
        target,
        session: host,
        artifact,
        signal,
        security,
        ...(python ? { python } : {}),
        proRuntime: roomProRuntime(() => session.state.room, input.proGame),
      })
    },
    unmount: () => input.screen()?.replaceChildren(),
    onChange: input.onChange,
  })
  return session
}
