/** O selo do tipo da criação na barra do editor: modelo azul, textura laranja, céu roxo. */
import { clsx } from 'clsx'
import type { JSX } from 'react'
import { COPY } from '../../core/copy'
import type { MoldaAssetKind } from '../../core/model'

const KIND_CHIP_CLASSES: Record<MoldaAssetKind, string> = {
  model: 'bg-mld-kind-model/15 text-mld-kind-model',
  texture: 'bg-mld-kind-texture/15 text-mld-kind-texture',
  sky: 'bg-mld-kind-sky/15 text-mld-kind-sky',
}

export function KindChip({
  kind,
  className,
}: {
  kind: MoldaAssetKind
  className?: string
}): JSX.Element {
  const copy = COPY.kinds[kind]
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold',
        KIND_CHIP_CLASSES[kind],
        className,
      )}
    >
      <span aria-hidden="true">{copy.emoji}</span>
      {copy.title}
    </span>
  )
}
