import { useCallback, useEffect, useRef, useState } from 'react'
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

const VAZIO: ReadonlySet<string> = new Set()

/**
 * As marcas dos modelos (galeria "Meus modelos" da Faísca, 19/12/2026), cópia por valor do
 * `usePintaDrawingMarks` do Pinta: lê UMA vez por galeria montada, depois da primeira leitura;
 * esconde os tirados (em toda faixa), apaga de vez os vencidos que estão neste aparelho pelo relógio
 * do SERVIDOR e aplica os nomes novos (com o número, se o nome já é de outra criação). O `remove`
 * grava a marca e só então esconde.
 */
export function useMoldaModelMarks(
  adapter: MoldaModelMarks | undefined,
  loaded: boolean,
  gallery: ModelMarksGallery,
) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(VAZIO)
  const galleryRef = useRef(gallery)
  galleryRef.current = gallery
  const ready = adapter !== undefined && loaded

  useEffect(() => {
    if (!ready || !adapter) return
    let alive = true
    void (async () => {
      let marks: Awaited<ReturnType<MoldaModelMarks['list']>>
      try {
        marks = await adapter.list()
      } catch {
        return
      }
      if (!alive) return
      setHidden(new Set(marks.removed.map((mark) => mark.itemId)))
      const here = new Map(galleryRef.current.assets().map((a) => [a.id, a.name]))
      // Nunca o relógio do aparelho para uma exclusão definitiva (sem `checkedAt`, só esconde).
      const now = Date.parse(marks.checkedAt ?? '')
      const expired = marks.removed.filter(
        (mark) => here.has(mark.itemId) && Date.parse(mark.expiresAt) <= now,
      )
      for (const mark of expired) {
        if (!alive) return
        try {
          if (!(await galleryRef.current.remove(mark.itemId))) continue
          await adapter.resolve(mark.id, 'deleted')
        } catch {
          // Fica para a próxima vez (o modelo segue escondido).
        }
      }
      for (const mark of marks.renames) {
        if (!alive) return
        const current = here.get(mark.itemId)
        const target = normalizeAssetName(mark.name)
        if (current === undefined || !target) continue
        try {
          if (current !== target) {
            const taken = new Set(
              galleryRef.current
                .assets()
                .filter((a) => a.id !== mark.itemId)
                .map((a) => a.name),
            )
            const name = uniqueAssetName(target, taken)
            if (!name || !(await galleryRef.current.rename(mark.itemId, name))) continue
          }
          await adapter.resolve(mark.id, 'applied')
        } catch {
          // O nome novo continua esperando.
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [ready, adapter])

  const remove = useCallback(
    async (itemId: string, name: string) => {
      if (!adapter) return
      await adapter.remove(itemId, name)
      setHidden((current) => new Set(current).add(itemId))
    },
    [adapter],
  )

  return { hidden, remove: adapter ? remove : null }
}
