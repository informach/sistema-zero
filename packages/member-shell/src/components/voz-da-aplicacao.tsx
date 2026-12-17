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

export function VozDaAplicacao({ ativa, children }: { ativa: boolean; children: ReactNode }) {
  return (
    <VozDoZappyNaPlataforma ativa={ativa}>
      <CreatorNarrationProvider value={orientacao}>{children}</CreatorNarrationProvider>
    </VozDoZappyNaPlataforma>
  )
}
