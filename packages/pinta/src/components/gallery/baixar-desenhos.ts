import type { AvisoDaGaleria } from '@sistemazero/ui/kids/galeria'
import { useRef } from 'react'
import { isPintaMemoryAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { expandSelection } from '../../core/gallerySelection'
import { triggerDownload } from '../../export/download'
import { zipGallery } from '../../export/zip'
import { usePintaApp } from '../appContext'

/** "Baixar tudo" e o pacote dos escolhidos. */
export function useBaixarDesenhos(avisar: (aviso: AvisoDaGaleria) => void): {
  baixarTudo: () => Promise<void>
  /** O mapa escolhido leva as peças dele, sem as quais o arquivo não voltaria. */
  baixarVarios: (ids: readonly string[]) => Promise<void>
} {
  const { gallery, persistence } = usePintaApp()
  const ocupado = useRef(false)
  const contar = (texto: string, deNovo?: () => void) =>
    avisar({
      texto,
      fala: texto,
      ...(deNovo ? { falha: true, acao: { nome: 'Tentar de novo', aoTocar: deNovo } } : {}),
    })
  /** Um pacote por vez. `montar` devolve o que dizer no fim. */
  const fazer = async (montar: () => Promise<string>, deNovo: () => void) => {
    if (ocupado.current) return
    ocupado.current = true
    try {
      contar(await montar())
    } catch {
      contar(COPY.gallery.zipError, deNovo)
    } finally {
      ocupado.current = false
    }
  }
  const entregar = (bytes: Uint8Array, nome: string) =>
    triggerDownload(
      new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/zip' }),
      nome,
    )

  const baixarTudo = (): Promise<void> =>
    fazer(
      async () => {
        const { assets, regionCards } = gallery.getState()
        // A cópia inteira leva também os mapas que esta versão guarda e não abre.
        const tudo = regionCards.length ? await persistence.listAllAssets() : assets
        entregar(await zipGallery(tudo), 'meus-desenhos-pinta.zip')
        return COPY.toast.downloadReady
      },
      () => void baixarTudo(),
    )
  const baixarVarios = (ids: readonly string[]): Promise<void> =>
    fazer(
      async () => {
        const { assets, regionCards } = gallery.getState()
        const { assets: levados, autoIncludedTilesetIds } = expandSelection(
          regionCards.length
            ? (await persistence.listAllAssets()).filter(isPintaMemoryAsset)
            : assets,
          new Set(ids),
        )
        if (!levados.length) return COPY.gallery.drawingGone
        entregar(await zipGallery(levados, 'pack'), 'pack-pinta.zip')
        const pronto = COPY.gallery.downloadedSelection(levados.length)
        return autoIncludedTilesetIds.length
          ? `${pronto} ${COPY.gallery.selectionTilesetIncluded}`
          : pronto
      },
      () => void baixarVarios(ids),
    )
  return { baixarTudo, baixarVarios }
}
