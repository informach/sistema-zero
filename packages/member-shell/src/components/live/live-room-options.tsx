'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { type ComponentType, createContext, type ReactNode, useContext } from 'react'
import type { TelasDaSala } from './telas-da-sala'

/** O alto da página do app: Voltar, título, Ouvir e Apoios. */
export type AltoDaSala = ComponentType<{
  titulo: string
  frase?: ReactNode
  /** O que o Ouvir lê: só frase da plataforma. */
  fala: readonly string[]
}>

/** O rosto de quem conduz a turma. */
export type RostoDeQuemConduz = ComponentType<{ nome: string | null; grande?: boolean }>

/** O que o app liga na sala ao vivo de quem participa. */
export interface LiveRoomOptions {
  /** O Inventor pode mandar a pergunta só para quem conduz; a turma não vê. */
  perguntaParaQuemConduz: boolean
  /** O desenho da sala. O Kids passa `TELAS_DO_KIDS`; sem ele, a comunidade adulta. */
  telas?: TelasDaSala
  /** O que as telas do Kids pedem ao app. */
  kids?: {
    faixa: AgeBand
    /** O personagem que a turma vê com a câmera desligada. */
    avatarPhotoUrl: string | null
    Alto: AltoDaSala
    Rosto: RostoDeQuemConduz
  }
}

const LiveRoomOptionsContext = createContext<LiveRoomOptions>({ perguntaParaQuemConduz: false })

export const LiveRoomOptionsProvider = LiveRoomOptionsContext.Provider

export function useLiveRoomOptions(): LiveRoomOptions {
  return useContext(LiveRoomOptionsContext)
}

/** Dentro das telas do Kids, que só existem com o app ligado. */
export function useSalaDoKids() {
  const { kids } = useContext(LiveRoomOptionsContext)
  if (!kids) throw new Error('As telas do Kids da sala pedem o LiveRoomOptionsProvider com `kids`.')
  return kids
}
