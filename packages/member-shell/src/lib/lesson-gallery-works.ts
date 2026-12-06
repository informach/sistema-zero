import { schoolLessonGalleryWorks } from '@sistemazero/core/institutions'

/** Um trabalho desta aula que a galeria da escola oferece: o bloco do editor e o nome na tela. */
export interface LessonGalleryWork {
  blockId: string
  label: string
}

/**
 * D3 (Sistema Zero Escola): os trabalhos DESTA aula que a galeria oferece no tablet e em casa do
 * perfil que veio da escola, pela mesma régua do Members (`schoolLessonGalleryWorks`, core): os
 * editores da aula da ferramenta da galeria. O nome é o da parte onde o editor mora (com o número
 * quando a parte tem mais de um); sem parte, "Desenho 1" ou "Projeto 1".
 */
export function lessonGalleryWorks(
  lesson: {
    blocks: readonly { id: string; kind: string; content: unknown }[]
    sections?: readonly {
      title: string
      blockIds: readonly string[]
      workspaceBlockId?: string | null
    }[]
  },
  tool: 'studio' | 'pinta',
): LessonGalleryWork[] {
  const works = schoolLessonGalleryWorks(lesson.blocks, tool)
  const titleOf = (blockId: string) =>
    lesson.sections
      ?.find(
        (section) => section.blockIds.includes(blockId) || section.workspaceBlockId === blockId,
      )
      ?.title.trim() || null
  const fallback = tool === 'pinta' ? 'Desenho' : 'Projeto'
  const titles = works.map((work) => titleOf(work.id))
  return works.map((work, index) => {
    const title = titles[index]
    if (!title) return { blockId: work.id, label: `${fallback} ${index + 1}` }
    const same = titles.filter((other) => other === title).length
    const order = titles.slice(0, index + 1).filter((other) => other === title).length
    return { blockId: work.id, label: same > 1 ? `${title} (${order})` : title }
  })
}
