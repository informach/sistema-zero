import type { JSX } from 'react'
import { COPY } from '../../../core/copy'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { useEditor } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { IconeVisto } from './icones'

export const FORMAS = [
  { id: 'retangulo', tool: 'rect', d: 'M3 6h18v12H3z' },
  { id: 'circulo', tool: 'ellipse', d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z' },
  { id: 'triangulo', tool: 'polygon', d: 'M12 3 21 20H3z' },
  {
    id: 'estrela',
    tool: 'star',
    d: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  },
] as const
export type Forma = (typeof FORMAS)[number]['id']
export type Preenchimento = 'cheia' | 'contorno' | 'osDois'

export function Miniatura(): JSX.Element {
  const { doc } = useVectorEditor()
  const face = useEditor((s) => (s.asset.kind === 'vector-sprite' ? s.asset.carinha : undefined))
  return (
    <span className="pin-faisca-miniatura" aria-hidden="true">
      <span style={{ width: '100%', height: '100%' }}>
        <VectorFrameSvg
          face={face}
          width={doc.width}
          height={doc.height}
          shapes={doc.shapes}
          className="block size-full"
        />
      </span>
    </span>
  )
}

export function SeloGuardado(): JSX.Element {
  const saveState = useEditor((state) => state.saveState)
  const saveError = useEditor((state) => state.saveError)
  const tone = saveState === 'saved' ? 'ok' : saveState === 'error' ? 'erro' : 'calmo'
  const label =
    saveState === 'saved'
      ? COPY.faisca.saved
      : saveState === 'error'
        ? (saveError ?? COPY.editor.saveError)
        : COPY.editor.saving
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`pin-faisca-selo pin-faisca-selo--${tone}`}
    >
      {tone === 'ok' ? <IconeVisto /> : null}
      {label}
    </span>
  )
}
