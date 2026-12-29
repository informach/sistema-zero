'use client'

import { type ComponentProps, lazy, type ReactNode, Suspense } from 'react'

// Aulas com vídeo, leitura e jogos não precisam baixar o compilador do Estúdio
// nem os editores de desenho e modelagem. O limite fica dentro de cada bloco
// para que a espera de uma ferramenta não esconda a aula nem pause o vídeo.
const Studio = lazy(() =>
  import('./studio/studio-block').then((m) => ({ default: m.StudioBlockView })),
)
const Pinta = lazy(() => import('./pinta/pinta-block').then((m) => ({ default: m.PintaBlockView })))
const Molda = lazy(() => import('./molda/molda-block').then((m) => ({ default: m.MoldaBlockView })))

function Editor({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-4">
          Abrindo a ferramenta…
        </p>
      }
    >
      {children}
    </Suspense>
  )
}

export function StudioBlockView(props: ComponentProps<typeof Studio>) {
  return (
    <Editor>
      <Studio {...props} />
    </Editor>
  )
}

export function PintaBlockView(props: ComponentProps<typeof Pinta>) {
  return (
    <Editor>
      <Pinta {...props} />
    </Editor>
  )
}

export function MoldaBlockView(props: ComponentProps<typeof Molda>) {
  return (
    <Editor>
      <Molda {...props} />
    </Editor>
  )
}
