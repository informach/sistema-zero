/**
 * A sala de quem ENTRA (MP-45 e MP-46, `@sistemazero/studio/multiplayer-room`): a página da sala do
 * app Kids (`/sala/[id]`) e a do convidado usam a mesma sessão da sala online do editor, sem o
 * editor. O jogo vem da SALA (o projeto que o servidor conferiu, por `GET …/jogo`), nunca do projeto
 * de quem entra. O jogo Python (Turtle e Pygame Zero) roda com o ambiente `multiplayer-room` que o
 * host pede pela rota dele (`pythonRuntime`); sem ela, a recusa `python-runtime`.
 *
 * Nada daqui importa o índice `@sistemazero/core/multiplayer`: a página carrega só o que a sala usa.
 */
import { createGatewayJoin, createHostSession } from '@sistemazero/multiplayer-client/host'
import { isPythonProject } from '../../../core/editableProject'
import { createMultiplayerRoomPythonRuntimeEnvironment } from '../../../runtime/multiplayerRoomEnvironment'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { resolvePreviewSecurity } from '../../../studio/config'
import { OnlineRoomRefusal, type StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import {
  createOnlineLabSession,
  type OnlineLabSession,
  type OnlineLabState,
  roomCode,
} from '../editorHost/labOnline'
import { presentOnlineRoomGame } from '../editorHost/onlinePresentation'

export type {
  OnlineAdmissionRequest,
  OnlineInvitation,
  StudioMultiplayerOnline,
} from '../../../studio/multiplayer-online'
export { PlayerSeal, playerSealColor } from '../editorHost/PlayerSeal'
export { OnlineRoomRefusal }

export type RoomPlayerState = OnlineLabState
export type RoomPlayer = Pick<
  OnlineLabSession,
  'state' | 'ready' | 'start' | 'end' | 'leave' | 'react' | 'subscribeReactions'
> & {
  /** Entra na sala do pedido aprovado (o id e a geração que o pedido devolveu). */
  enter(room: { readonly roomId: string; readonly generation: number }): Promise<void>
}

/**
 * A sessão da sala de quem entra. `screen()` é onde o jogo aparece quando a partida começa (a sala
 * de espera não tem jogo); `onChange` recebe cada mudança (fase, sala, quem está pronto, queda).
 */
export function createRoomPlayer(input: {
  readonly online: StudioMultiplayerOnline
  readonly screen: () => HTMLElement | null
  readonly onChange: (state: RoomPlayerState) => void
  /**
   * MP-45: o ambiente Python do jogo da sala (o contexto `multiplayer-room` do Core). O host manda
   * só a sala e a geração à rota dele (`…/salas/:id/ambiente-python`), que lê o jogo da sala com o
   * lugar de quem pede e devolve a decisão do Members. Sem ele, o jogo Python recusa com
   * `python-runtime`.
   */
  readonly pythonRuntime?: (
    room: { readonly roomId: string; readonly generation: number },
    signal: AbortSignal,
  ) => Promise<unknown>
}): RoomPlayer {
  /** A sala em que a pessoa entrou (a geração vai junto no pedido do ambiente Python). */
  let entered: { roomId: string; generation: number } | null = null
  // A página da sala não tem o editor: a prévia usa a política padrão (a mais estreita).
  const security = resolvePreviewSecurity()
  const session = createOnlineLabSession({
    online: input.online,
    openSession: ({ admit, signal }) =>
      createHostSession({ admit, join: createGatewayJoin(), signal }),
    // Quem entra não tem projeto aberto: nada troca a tela por mudança de projeto.
    currentProject: () => null,
    subscribeProject: () => () => {},
    projectKey: () => '',
    async present({ session: host, artifact, signal }) {
      const target = input.screen()
      if (!target) throw new OnlineRoomRefusal('screen')
      const python = await roomPython(artifact.project, signal)
      return presentOnlineRoomGame({
        target,
        session: host,
        artifact,
        signal,
        security,
        ...(python ? { python } : {}),
      })
    },
    unmount: () => input.screen()?.replaceChildren(),
    onChange: input.onChange,
  })
  /** O ambiente Python do jogo da sala, só quando o jogo é Python e o host deu a rota. */
  async function roomPython(project: unknown, signal: AbortSignal) {
    const room = entered
    const request = input.pythonRuntime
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
      // Quem entra só joga: o jogo da sala roda e pausa, sem edição nem vez de escrita.
      canExecute: () => true,
      writerEpoch: () => null,
    }
  }
  return {
    get state() {
      return session.state
    },
    enter: (room) => {
      entered = { roomId: room.roomId, generation: room.generation }
      return session.join(roomCode.format(room))
    },
    ready: () => session.ready(),
    start: () => session.start(),
    end: () => session.end(),
    leave: () => session.leave(),
    react: (reaction) => session.react(reaction),
    subscribeReactions: (listener) => session.subscribeReactions(listener),
  }
}
