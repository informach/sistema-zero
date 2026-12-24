import { useCaixaDosTirados } from '@sistemazero/ui/creator-gallery-band-caixa'
import { useCallback, useEffect, useRef } from 'react'

/**
 * As marcas dos jogos guardadas pelo host (galeria do Estúdio da Faísca, 18/12/2026). Decisões
 * dela: o "Tirar daqui" ESCONDE o jogo por 30 dias (o responsável pode trazer de volta) e só
 * depois este aparelho apaga de vez; o nome novo que o responsável escolhe vale na próxima vez que
 * a criança abre o Estúdio (o aparelho renomeia como dono). Sem o adaptador, a lista é a de sempre
 * e o "Tirar daqui" apaga depois do Desfazer.
 */
export interface StudioGameMarksAdapter {
  list(): Promise<{
    /** Instante da consulta no servidor. Sem ele só escondemos os jogos. */
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
    renames: readonly { id: string; itemId: string; name: string }[]
  }>
  /** Guarda a marca do jogo tirado. Lança quando não gravou (o jogo volta à galeria). */
  remove(itemId: string, name: string): Promise<void>
  /** Apagou de vez (`deleted`), aplicou o nome novo (`applied`) ou a criança trouxe de volta. */
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

/**
 * Lê as marcas uma vez por lista montada, depois da primeira leitura dos projetos: esconde os
 * tirados, apaga de vez os vencidos que estão neste aparelho e aplica os nomes novos. A gravação
 * da marca (`remove`) esconde o jogo só depois de o servidor confirmar.
 */
export function useStudioGameMarks(
  adapter: StudioGameMarksAdapter | undefined,
  projectIds: readonly string[] | null,
  onChanged: (projectId?: string) => void,
) {
  const { hidden, tirados, ler, guardar, trazer } = useCaixaDosTirados(adapter)
  const changedRef = useRef(onChanged)
  changedRef.current = onChanged
  const ready = adapter !== undefined && projectIds !== null
  const idsRef = useRef(projectIds)
  idsRef.current = projectIds

  useEffect(() => {
    if (!ready || !adapter) return
    let alive = true
    void (async () => {
      let marks: Awaited<ReturnType<StudioGameMarksAdapter['list']>>
      try {
        marks = await adapter.list()
      } catch {
        return
      }
      if (!alive) return
      const here = new Set(idsRef.current ?? [])
      // Nunca usar o relógio do aparelho para decidir uma exclusão definitiva.
      const now = Date.parse(marks.checkedAt ?? '')
      ler(marks.removed)
      const expired = marks.removed.filter(
        (mark) => here.has(mark.itemId) && Date.parse(mark.expiresAt) <= now,
      )
      const renames = marks.renames.filter((mark) => here.has(mark.itemId))
      if (expired.length === 0 && renames.length === 0) return
      const { useProjectStore } = await import('../state/projectStore')
      if (!alive) return
      const store = useProjectStore.getState()
      for (const mark of expired) {
        if (!alive) return
        try {
          await store.deleteProject(mark.itemId)
          await adapter.resolve(mark.id, 'deleted')
          changedRef.current(mark.itemId)
        } catch {
          // Fica para a próxima vez que a criança abrir o Estúdio (o jogo segue escondido).
        }
      }
      for (const mark of renames) {
        if (!alive) return
        try {
          await store.renameProject(mark.itemId, mark.name)
          await adapter.resolve(mark.id, 'applied')
          changedRef.current(mark.itemId)
        } catch {
          // O nome novo continua esperando.
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [ready, adapter, ler])

  const remove = useCallback(
    async (itemId: string, name: string) => {
      if (!adapter) return
      await adapter.remove(itemId, name)
      guardar(itemId)
    },
    [adapter, guardar],
  )

  return { hidden, tirados, remove: adapter ? remove : null, restore: trazer }
}
