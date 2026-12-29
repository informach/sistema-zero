import { Maximize2 } from 'lucide-react'
import { COPY } from '../../core/copy'

/** "⤢ 16 × 16": quanto mede o quadro, no alto do trabalho. */
export function MedidaDoQuadro({ width, height }: { width: number; height: number }) {
  return (
    <span className="pin-medida" title={COPY.inventor.tamanhoDoQuadro}>
      <Maximize2 aria-hidden />
      <span className="sr-only">{COPY.inventor.tamanhoDoQuadro}: </span>
      {COPY.inventor.dimensao(width, height)}
    </span>
  )
}
