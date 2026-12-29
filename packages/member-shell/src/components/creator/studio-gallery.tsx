'use client'

import type { StudioEditorProps } from '@sistemazero/studio'
import { lazy, Suspense } from 'react'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import { EmbeddedAppLoadingBody } from './embedded-app-loading'

export * from '@sistemazero/studio/gallery'

// O próprio editor carrega o modo escolhido. A galeria não precisa baixar
// Blockly e Monaco de uma vez, em especial quando a criança apenas lista jogos.
const Editor = lazy(async () => ({
  default: (await import('@sistemazero/studio/editor')).StudioEditor,
}))

export function StudioEditor(props: StudioEditorProps) {
  return (
    <Suspense
      fallback={
        <EsperaDaFaixa
          ferramenta="estudio"
          projeto={
            props.onExit ? { nome: props.initialProject.name, voltar: props.onExit } : undefined
          }
          padrao={<EmbeddedAppLoadingBody label="Carregando o Estúdio…" ferramenta="estudio" />}
        />
      }
    >
      <Editor {...props} />
    </Suspense>
  )
}
