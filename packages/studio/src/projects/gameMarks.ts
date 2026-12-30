import type { ReservaDeNome } from '@sistemazero/ui/kids/galeria/caixa'
import { useSyncedCreationMarks } from '@sistemazero/ui/kids/galeria/caixa'
/**
 * As marcas dos jogos guardadas pelo host (galeria do Estúdio da Faísca, 18/12/2026). Decisões
 * dela: o "Tirar daqui" ESCONDE o jogo por 30 dias (o responsável pode trazer de volta) e só
 * depois este aparelho apaga de vez; o nome novo que o responsável escolhe vale na próxima vez que
 * a criança abre o Estúdio (o aparelho renomeia como dono). Sem o adaptador, a lista é a de sempre
 * e o "Tirar daqui" apaga depois do Desfazer.
 */
export interface StudioGameMarksAdapter extends ReservaDeNome {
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

export function useStudioGameMarks(
  adapter: StudioGameMarksAdapter | undefined,
  projects: readonly { id: string; name: string }[] | null,
  onChanged: (projectId?: string) => void,
  syncing = false,
) {
  return useSyncedCreationMarks(adapter, projects !== null && !syncing, {
    items: () => projects ?? [],
    async purge(id) {
      const { useProjectStore } = await import('../state/projectStore')
      await useProjectStore.getState().deleteProject(id)
      onChanged(id)
      return true
    },
    async rename(id, name) {
      const { useProjectStore } = await import('../state/projectStore')
      await useProjectStore.getState().renameProject(id, name)
      onChanged(id)
      return true
    },
  })
}
