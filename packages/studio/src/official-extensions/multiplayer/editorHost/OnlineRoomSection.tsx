/**
 * A sala online do laboratório (Etapa 6.4), na aba "Quatro jogadores": só aparece quando o host
 * passou o adaptador (`multiplayerOnline`, só a equipe). Abre a sala do projeto salvo na conta,
 * mostra o código para as outras pessoas da equipe e monta a tela do jogo da sala com a execução
 * online, no mesmo documento da prévia que a sala local usa. Os motores Python (o Turtle na MP-22 e o
 * Pygame Zero) rodam na execução Python protegida, com a admissão da partida online.
 */

import {
  createGatewayJoin,
  createHostSession,
  type HostSession,
} from '@sistemazero/multiplayer-client/host'
import { type JSX, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { StudioStoresContext } from '../../../state/storesContext'
import { useStudioConfig } from '../../../studio/config'
import type { StudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { useStudioExecution } from '../../../studio/observation'
import { useStudioProRuntime } from '../../../studio/pro-runtime'
import { useStudioRuntimeEnvironment } from '../../../studio/runtime-environment'
import { labSourceKey } from './labInputs'
import {
  createOnlineLabSession,
  type OnlineLabSession,
  type OnlineLabState,
  OnlineRoomRefusal,
} from './labOnline'
import { IDLE_ONLINE_ROOM, OnlineRoomPanel } from './OnlineRoomPanel'
import { presentOnlineRoomGame } from './onlinePresentation'

export function OnlineRoomSection({
  online,
  supported,
  variant = 'team',
}: {
  online: StudioMultiplayerOnline
  /** O projeto aberto abre a sala (Jogo 2D e os outros motores JavaScript do laboratório). */
  supported: boolean
  /**
   * `child` (MP-45, aba "Jogar junto"): o texto da criança, o convite como link e sem o código da
   * sala da equipe (nem "Entrar na sala" pelo código). `school` (Multiplayer na escola, aba "Jogar
   * com a turma"): como a da criança, sem convite nenhum; a sala aparece para os colegas da turma.
   * `team`: a sala da equipe, como sempre.
   */
  variant?: 'team' | 'child' | 'school'
}): JSX.Element {
  const stores = useContext(StudioStoresContext)
  const { previewSecurity } = useStudioConfig()
  const execution = useStudioExecution()
  const author = execution.editingAccess === 'author'
  const [state, setState] = useState<OnlineLabState>(IDLE_ONLINE_ROOM)
  const screen = useRef<HTMLDivElement | null>(null)
  const security = useRef(previewSecurity)
  security.current = previewSecurity
  const environment = useStudioRuntimeEnvironment()
  // MP-50: o compilador Pro do editor monta o jogo Pro da sala quando o navegador não monta.
  const proRuntime = useStudioProRuntime()
  const runtime = useRef({ environment, execution, proRuntime })
  runtime.current = { environment, execution, proRuntime }

  const session = useMemo<OnlineLabSession | null>(() => {
    if (!stores) return null
    return createOnlineLabSession({
      online,
      openSession: ({ admit, signal }): Promise<HostSession> =>
        createHostSession({ admit, join: createGatewayJoin(), signal }),
      currentProject: () => stores.project.getState().project,
      subscribeProject: (listener) => stores.project.subscribe(listener),
      projectKey: (project) => {
        const open = stores.project.getState().project
        return open && open.id === project.id ? labSourceKey(open) : ''
      },
      async present({ session: host, artifact, signal }) {
        const target = screen.current
        if (!target) throw new OnlineRoomRefusal('screen')
        return presentOnlineRoomGame({
          target,
          session: host,
          artifact,
          signal,
          security: security.current,
          python: {
            environment: () => runtime.current.environment,
            canExecute: () => runtime.current.execution.editingAccess === 'author',
            writerEpoch: () => runtime.current.execution.writerEpoch ?? null,
          },
          proRuntime: runtime.current.proRuntime,
        })
      },
      unmount: () => screen.current?.replaceChildren(),
      onChange: setState,
    })
  }, [stores, online])

  // Sair do painel encerra; perder a autoria (aula ao vivo) também.
  useEffect(() => () => void session?.leave(), [session])
  useEffect(() => {
    if (!author && session && session.state.room) void session.leave()
  }, [author, session])

  return (
    <OnlineRoomPanel
      online={online}
      session={session}
      state={state}
      screen={screen}
      supported={supported}
      canAct={author}
      variant={variant}
    />
  )
}
