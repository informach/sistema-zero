/**
 * MP-45: a sessão de quem ABRE a sala do jogo publicado no Mural e o ambiente Python do jogo da sala,
 * comuns à sala de quem entra (`createRoomPlayer`) e à de quem abre (`createRoomHost`).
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
} from '../editorHost/labOnline'
import { presentOnlineRoomGame } from '../editorHost/onlinePresentation'

/** O ambiente Python do jogo da sala (o contexto `multiplayer-room` do Core), pela rota do app. */
export type RoomPythonRuntime = (
  room: { readonly roomId: string; readonly generation: number },
  signal: AbortSignal,
) => Promise<unknown>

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
      })
    },
    unmount: () => input.screen()?.replaceChildren(),
    onChange: input.onChange,
  })
  return session
}
