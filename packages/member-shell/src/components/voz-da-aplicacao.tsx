'use client'

import { CreatorNarrationProvider } from '@sistemazero/ui/creator-presentation-controls'
import type { ReactNode } from 'react'
import { VozDoZappyNaPlataforma } from './voz-zappy-plataforma'
import { ZappyOuvirButton } from './zappy-ouvir-button'

const orientacao = (help: string) => (
  <ZappyOuvirButton
    className="sz-tool-btn-menu"
    compacto
    textos={[help]}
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
