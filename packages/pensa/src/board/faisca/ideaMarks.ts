import { pensaIdeaName } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PensaIdeaMarks } from '../../core/types'

/** O que as marcas precisam da galeria: os nomes de agora e o renomear. */
export interface IdeaMarksGallery {
  ideas(): readonly { id: string; title: string }[]
  /** Grava o nome novo. `false` = não deu. */
  rename(id: string, title: string): Promise<boolean>
}

const VAZIO: ReadonlySet<string> = new Set()

/**
 * As marcas das ideias (galeria "Minhas ideias" da Faísca, 19/12/2026), o molde do
 * `usePintaDrawingMarks` do Pinta. As ideias moram no servidor: quem apaga de vez as vencidas é ele
 * (ao listar as marcas); aqui só se esconde o que foi tirado (em toda faixa) e se aplica o nome novo
 * do responsável, uma vez por montagem, depois da primeira leitura da lista. O `remove` grava a
 * marca e só então esconde.
 */
export function usePensaIdeaMarks(
  adapter: PensaIdeaMarks | undefined,
  loaded: boolean,
  gallery: IdeaMarksGallery,
) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(VAZIO)
  const galleryRef = useRef(gallery)
  galleryRef.current = gallery
  const lido = useRef(false)
  const ready = adapter !== undefined && loaded

  useEffect(() => {
    if (!ready || !adapter || lido.current) return
    lido.current = true
    let alive = true
    void (async () => {
      let marks: Awaited<ReturnType<PensaIdeaMarks['list']>>
      try {
        marks = await adapter.list()
      } catch {
        return
      }
      if (!alive) return
      setHidden(new Set(marks.removed.map((mark) => mark.itemId)))
      const here = new Map(galleryRef.current.ideas().map((idea) => [idea.id, idea.title]))
      for (const mark of marks.renames) {
        if (!alive) return
        const current = here.get(mark.itemId)
        const target = pensaIdeaName(mark.name)
        if (current === undefined || !target) continue
        try {
          if (current !== target && !(await galleryRef.current.rename(mark.itemId, target)))
            continue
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
