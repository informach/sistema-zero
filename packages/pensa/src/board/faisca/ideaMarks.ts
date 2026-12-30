import { pensaIdeaName } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { useSyncedCreationMarks } from '@sistemazero/ui/kids/galeria/caixa'
import type { PensaIdeaMarks } from '../../core/types'

/** O que as marcas precisam da galeria: os nomes de agora e o renomear. */
export interface IdeaMarksGallery {
  refresh(): Promise<void>
  ideas(): readonly { id: string; title: string }[]
  /** Grava o nome novo. `false` = não deu. */
  rename(id: string, title: string): Promise<boolean>
}

// O Pensa escreve diretamente no servidor com a revisão do quadro. Também é o
// servidor que apaga as ideias vencidas, por isso não há exclusão local aqui.
export function usePensaIdeaMarks(
  adapter: PensaIdeaMarks | undefined,
  ready: boolean,
  gallery: IdeaMarksGallery,
) {
  return useSyncedCreationMarks(adapter, ready, {
    items: () => gallery.ideas().map((item) => ({ id: item.id, name: item.title })),
    target: (mark) => pensaIdeaName(mark.name),
    rename: gallery.rename,
    refresh: gallery.refresh,
  })
}
