'use client'

import { createContext, useContext } from 'react'

/**
 * O que o app liga na sala ao vivo da criança, pela faixa dela.
 * - `perguntaParaQuemConduz`: o Inventor (proposta visual de 11/12/2026, prancha P12) pode mandar
 *   a pergunta só para quem conduz; a turma não vê.
 */
export interface LiveRoomOptions {
  perguntaParaQuemConduz: boolean
  /**
   * O Explorador (proposta de 24/12/2026, pranchas OficinaPreparar e OficinaGravacao): a tela
   * "Tudo pronto para entrar?" antes da sala e o cartão do encontro que já aconteceu.
   */
  explorador?: { avatarPhotoUrl: string | null }
}

const LiveRoomOptionsContext = createContext<LiveRoomOptions>({ perguntaParaQuemConduz: false })

export const LiveRoomOptionsProvider = LiveRoomOptionsContext.Provider

export function useLiveRoomOptions(): LiveRoomOptions {
  return useContext(LiveRoomOptionsContext)
}
