import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { unlistedReadIssues } from '../../core/assetSummary'
import { createGalleryPreviews } from '../../state/galleryPreviews'
import { useMoldaModelMarks } from '../../state/modelMarks'
import { useGallery, useMoldaApp } from '../appContext'
import { GaleriaDeModelos } from './galeria-de-modelos'

/**
 * Lê a galeria do Molda e aplica as marcas do host (as criações tiradas somem por 30 dias, os nomes
 * novos entram). O desenho e o que cada toque faz moram em `galeria-de-modelos.tsx`, com a galeria
 * comum das quatro ferramentas. Sem faixa (a Família, a Escola), vale a do Realizador.
 */
export function GalleryScreen({ onOpen }: { onOpen: (id: string) => void }): JSX.Element {
  const { adapter, gallery, persistence } = useMoldaApp()
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const todas = useGallery((state) => state.assets)
  const loaded = useGallery((state) => state.loaded)
  const syncing = useGallery((state) => state.syncing)
  const falhou = useGallery((state) => state.error !== null)
  const marcas = useMoldaModelMarks(adapter.modelMarks, loaded && !syncing && !falhou, {
    assets: () => gallery.getState().assets,
    remove: async (id) => (await gallery.getState().remove(id)).ok,
    rename: async (id, name) => (await gallery.getState().rename(id, name)) === 'ok',
  })
  const { hidden } = marcas
  const assets = useMemo(
    () => (hidden.size ? todas.filter((asset) => !hidden.has(asset.id)) : todas),
    [todas, hidden],
  )
  const [previews] = useState(() => createGalleryPreviews(persistence))
  useEffect(() => () => previews.clear(), [previews])

  return (
    <div data-mld-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
      <GaleriaDeModelos
        faixa={faixa}
        assets={assets}
        todas={todas}
        previews={previews}
        // Só a primeira leitura da conta pode confirmar que ainda não há criações.
        pronta={loaded && !falhou && (!syncing || assets.length > 0)}
        falhou={falhou}
        buscando={syncing}
        marcas={marcas}
        naoAbriram={unlistedReadIssues(persistence.getReadIssues?.() ?? [], todas)}
        apoios={<CreatorPresentationControls so="apoios" />}
        onOpen={onOpen}
      />
    </div>
  )
}
