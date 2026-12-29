import { Escolha } from '@sistemazero/ui/band-controls'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { COPY } from '../../../core/copy'

export type VectorPaper = 'transparent' | 'white' | 'dark'
export const vectorPaperClass: Record<VectorPaper, string> = {
  transparent: 'pin-checkerboard',
  white: 'bg-white',
  dark: 'bg-slate-900',
}

const PAPERS = [
  { valor: 'transparent', rotulo: COPY.vector.paperTransparent },
  { valor: 'white', rotulo: COPY.vector.paperWhite },
  { valor: 'dark', rotulo: COPY.vector.paperDark },
] as const

/**
 * Viewing preference only: never inserts a background shape into the asset.
 *
 * Nenhum controle nativo à vista (C4, 12/12/2026): o "Visualizar fundo" é a `Escolha` da faixa
 * (três botões lado a lado, o marcado em relevo), no lugar da lista nativa. O desenho compacto da
 * faixa do palco mora no `pinta.css` (`.pin-fundo`), que vale também fora do kids.
 */
export function VectorPaperPicker({
  value,
  onChange,
}: {
  value: VectorPaper
  onChange(value: VectorPaper): void
}) {
  const band = useCreatorPresentation()?.band
  return (
    <div className="pin-fundo flex shrink-0 justify-end px-3 py-1" title={COPY.vector.paperHint}>
      <Escolha
        className="pin-fundo__escolha"
        rotulo={COPY.vector.paperLabel}
        opcoes={PAPERS}
        valor={value}
        onMudar={onChange}
        faixa={band}
      />
    </div>
  )
}
