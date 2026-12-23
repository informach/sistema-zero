/**
 * A sala de quem ENTRA (MP-45 e MP-46, `@sistemazero/studio/multiplayer-room`): a página da sala do
 * app Kids (`/sala/[id]`) e a do convidado usam a mesma sessão da sala online do editor, sem o
 * editor. O jogo vem da SALA (o projeto que o servidor conferiu, por `GET …/jogo`), nunca do projeto
 * de quem entra. O Python só abre onde o host passou o ambiente do editor; aqui, a recusa
 * `python-runtime` diz que este jogo ainda não abre nesta página.
 *
 * Nada daqui importa o índice `@sistemazero/core/multiplayer`: a página carrega só o que a sala usa.
 */
import { createGatewayJoin, createHostSession } from '@sistemazero/multiplayer-client/host'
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
}): RoomPlayer {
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
      return presentOnlineRoomGame({ target, session: host, artifact, signal, security })
    },
    unmount: () => input.screen()?.replaceChildren(),
    onChange: input.onChange,
  })
  return {
    get state() {
      return session.state
    },
    enter: (room) => session.join(roomCode.format(room)),
    ready: () => session.ready(),
    start: () => session.start(),
    end: () => session.end(),
    leave: () => session.leave(),
    react: (reaction) => session.react(reaction),
    subscribeReactions: (listener) => session.subscribeReactions(listener),
  }
}
