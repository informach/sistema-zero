import { useSyncedCreationMarks } from '@sistemazero/ui/kids/galeria/caixa'
import type { MoldaModelMarks } from '../components/appContext'
import { normalizeAssetName, uniqueAssetName } from '../core/names'

/**
 * O que a galeria precisa para aplicar as marcas (só leitura do que existe e as duas gravações).
 * Passada pela `GalleryScreen`, sem importar o store aqui.
 */
export interface ModelMarksGallery {
  /** As criações deste aparelho (id e nome). */
  assets(): readonly { id: string; name: string }[]
  /** Apaga de vez. `false` = não deu. */
  remove(id: string): Promise<boolean>
  /** Renomeia como dono. `false` = não deu. */
  rename(id: string, name: string): Promise<boolean>
}

export function useMoldaModelMarks(
  adapter: MoldaModelMarks | undefined,
  ready: boolean,
  gallery: ModelMarksGallery,
) {
  return useSyncedCreationMarks(adapter, ready, {
    items: gallery.assets,
    purge: gallery.remove,
    rename: gallery.rename,
    target(mark) {
      const base = normalizeAssetName(mark.name)
      const taken = new Set(
        gallery
          .assets()
          .filter((a) => a.id !== mark.itemId)
          .map((a) => a.name),
      )
      return base && uniqueAssetName(base, taken)
    },
  })
}
