/**
 * Um card da galeria: o nome e o selo do tipo em cima, a miniatura (o botão grande que abre a
 * criação) e as três ações embaixo. Memoizado: a galeria não tem teto de criações, e cada card
 * só re-renderiza quando o SEU asset muda.
 *
 * ⭐ 11/09/2026: o cartão das telas-modelo, o MESMO da galeria "Meus Jogos" do Estúdio e do
 * Pinta (`.sz-tool-card`: branco, cantos de 20px, sem borda aparente e sem o pulo do hover),
 * com o nome no Baloo extra-negrito e a miniatura na caixa cinza-clara (`.sz-tool-cover`). A
 * borda na cor do TIPO saiu: o tipo fica no selo ao lado do nome (e no nome acessível).
 *
 * ⭐ 11/12/2026, a tela inicial por faixa (`layout`): na Faísca (`block`) a criação vira um bloco
 * grande com o nome embaixo e as três ações num "⋯" de 56px; no Construtor (`row`) uma linha da
 * tabela de projetos, com quando mudou e as três ações à vista. Sem faixa, no Explorador e do
 * Inventor em diante, o cartão de sempre (`card`). As ações e os nomes acessíveis são os mesmos.
 */
import { creatorGalleryWhen } from '@sistemazero/ui/creator-gallery-band'
import type { JSX } from 'react'
import { memo } from 'react'
import type { MoldaAssetSummary } from '../../core/assetSummary'
import { COPY } from '../../core/copy'
import type { GalleryPreviews } from '../../state/galleryPreviews'
import { Copy, Pencil, Trash2 } from '../ui/icons'
import { KindChip } from './kinds'
import { ProgressiveThumb } from './ProgressiveThumb'

export interface AssetCardProps {
  asset: MoldaAssetSummary
  previews: GalleryPreviews
  onOpen: (id: string) => void
  onRename: (asset: MoldaAssetSummary) => void
  onDuplicate: (asset: MoldaAssetSummary) => void
  onRemove: (asset: MoldaAssetSummary) => void
  /** A apresentação da faixa (ver o cabeçalho do arquivo): cartão, bloco grande ou linha. */
  layout?: 'card' | 'block' | 'row'
}

export const AssetCard = memo(function AssetCard({
  asset,
  previews,
  onOpen,
  onRename,
  onDuplicate,
  onRemove,
  layout = 'card',
}: AssetCardProps): JSX.Element {
  const kindTitle = COPY.kinds[asset.kind].title
  const openLabel = COPY.a11y.assetCard(asset.name, kindTitle)
  // As três ações num padrão só (C3, 12/12/2026): o ícone com o nome embaixo (`sz-tool-act`, o
  // secundário da faixa). Na linha da tabela e do Visionário em diante fica só o ícone; o nome
  // segue no nome acessível.
  const actionButtons = (
    <>
      <button
        type="button"
        aria-label={`${COPY.gallery.rename} ${asset.name}`}
        title={COPY.gallery.rename}
        onClick={() => onRename(asset)}
        className="sz-tool-act hover:bg-mld-border/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
      >
        <Pencil aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.rename}
        </span>
      </button>
      <button
        type="button"
        aria-label={`${COPY.gallery.duplicate} ${asset.name}`}
        title={COPY.gallery.duplicate}
        onClick={() => onDuplicate(asset)}
        className="sz-tool-act hover:bg-mld-border/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
      >
        <Copy aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.duplicate}
        </span>
      </button>
      <button
        type="button"
        aria-label={`${COPY.gallery.remove} ${asset.name}`}
        title={COPY.gallery.remove}
        onClick={() => onRemove(asset)}
        className="sz-tool-act sz-tool-act--perigo hover:bg-mld-border/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
      >
        <Trash2 aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.remove}
        </span>
      </button>
    </>
  )

  if (layout === 'block') {
    // Faísca: o bloco grande (miniatura e nome num botão só) e as três ações à vista embaixo.
    return (
      <li className="sz-tool-block">
        <button
          type="button"
          onClick={() => onOpen(asset.id)}
          aria-label={openLabel}
          className="sz-tool-block__open focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
        >
          <span className="sz-tool-cover aspect-[4/3] w-full">
            <ProgressiveThumb summary={asset} previews={previews} />
          </span>
          <span className="sz-tool-block__name" title={asset.name}>
            {asset.name}
          </span>
        </button>
        {/* As três ações à vista, como no cartão de sempre: um menu "⋮"/"⋯" no cartão foi
            rejeitado pela dona (ver o topo do arquivo). */}
        <div className="sz-tool-block__actions flex flex-wrap justify-center gap-2">
          {actionButtons}
        </div>
      </li>
    )
  }

  if (layout === 'row') {
    // Construtor: uma linha da tabela de projetos.
    const when = creatorGalleryWhen(asset.updatedAt)
    return (
      <li className="sz-tool-row">
        <button
          type="button"
          onClick={() => onOpen(asset.id)}
          aria-label={openLabel}
          className="sz-tool-row__thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
        >
          <ProgressiveThumb summary={asset} previews={previews} />
        </button>
        <div className="sz-tool-row__main">
          <span className="sz-tool-row__name" title={asset.name}>
            {asset.name}
          </span>
          <span className="sz-tool-row__detail">{kindTitle}</span>
        </div>
        <span className="sz-tool-row__when">{when ? `Mudou ${when}` : ''}</span>
        <div className="sz-tool-row__actions">{actionButtons}</div>
      </li>
    )
  }

  return (
    <li className="sz-tool-card gap-2.5 p-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="sz-tool-card-title min-w-0 flex-1 truncate" title={asset.name}>
          {asset.name}
        </span>
        <KindChip kind={asset.kind} className="shrink-0" />
      </div>
      <button
        type="button"
        onClick={() => onOpen(asset.id)}
        aria-label={COPY.a11y.assetCard(asset.name, kindTitle)}
        className="sz-tool-cover aspect-[4/3] w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent"
      >
        <ProgressiveThumb summary={asset} previews={previews} />
      </button>
      <div className="flex items-center justify-between gap-1">{actionButtons}</div>
    </li>
  )
})
