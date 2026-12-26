'use client'

import {
  CreatorNarrationProvider,
  type NarracaoDoHost,
} from '@sistemazero/ui/creator-presentation-controls'
import type { ReactNode } from 'react'
import { VozDoZappyNaPlataforma } from './voz-zappy-plataforma'
import { ZappyOuvirButton } from './zappy-ouvir-button'

const orientacao: NarracaoDoHost = (help, cheio = false) => (
  <ZappyOuvirButton
    className="sz-tool-btn-menu"
    compacto={!cheio}
    textos={typeof help === 'string' ? [help] : help}
    rotulo="Ouvir orientação"
  />
)

export function VozDaAplicacao({
  ativa,
  children,
  fallbackNavegador = false,
}: {
  ativa: boolean
  children: ReactNode
  fallbackNavegador?: boolean
}) {
  return (
    <VozDoZappyNaPlataforma ativa={ativa} fallbackNavegador={fallbackNavegador}>
      <CreatorNarrationProvider value={orientacao}>{children}</CreatorNarrationProvider>
    </VozDoZappyNaPlataforma>
  )
}
