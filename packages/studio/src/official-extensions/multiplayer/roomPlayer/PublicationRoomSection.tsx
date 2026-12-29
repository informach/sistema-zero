/**
 * MP-45: a sala do jogo publicado no Mural, na página do jogo (`/jogar/<id>/sala`). É a mesma tela
 * da aba "Jogar junto" (prancha "Estúdio: aba Jogar junto" da proposta aprovada em 23/12/2026):
 * abrir a sala, o convite como link, os pedidos, quem está na sala, começar e encerrar. Muda só a
 * frase de abertura (a sala usa a versão que está no Mural). Quem pode abrir é o servidor: o BFF
 * só aceita o autor da publicação e o serviço de salas aplica a regra de hospedagem de agora.
 */

import { type JSX, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import type { OnlineLabState } from '../editorHost/labOnline'
import { IDLE_ONLINE_ROOM, OnlineRoomPanel } from '../editorHost/OnlineRoomPanel'
import { createRoomHost, type RoomProGame, type RoomPythonRuntime } from './roomHost'

export function PublicationRoomSection({
  online,
  publicationId,
  pythonRuntime,
  proGame,
}: {
  online: StudioMultiplayerOnline
  /** O id público da publicação no Mural (o mesmo do `/jogar/<id>`). */
  publicationId: string
  /** A rota do ambiente Python do jogo da sala (`…/salas/:id/ambiente-python`). */
  pythonRuntime?: RoomPythonRuntime
  /** MP-50: a rota do jogo Pro da sala (`…/salas/:id/jogo-pro`). */
  proGame?: RoomProGame
}): JSX.Element {
  const [state, setState] = useState<OnlineLabState>(IDLE_ONLINE_ROOM)
  const screen = useRef<HTMLDivElement | null>(null)
  const runtime = useRef(pythonRuntime)
  runtime.current = pythonRuntime
  const pro = useRef(proGame)
  pro.current = proGame
  const session = useMemo(
    () =>
      createRoomHost({
        online,
        publicationId,
        screen: () => screen.current,
        onChange: setState,
        pythonRuntime: (room, signal) => {
          const request = runtime.current
          if (!request) return Promise.reject(new Error('python-runtime'))
          return request(room, signal)
        },
        proGame: async (room, signal) => {
          const request = pro.current
          if (request) return request(room, signal)
          const { ProMultiplayerRefusal } = await import('../../../modes/pro/multiplayerBuild')
          throw new ProMultiplayerRefusal('pro-host')
        },
      }),
    [online, publicationId],
  )
  // Sair da página encerra a sala de quem abriu (como sair da aba "Jogar junto").
  useEffect(() => () => void session.leave(), [session])
  return (
    <OnlineRoomPanel
      online={online}
      session={session}
      state={state}
      screen={screen}
      supported
      canAct
      variant="child"
      published
    />
  )
}
