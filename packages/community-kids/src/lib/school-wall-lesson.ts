import { studioProjectUsesUnreleasedExtension } from '@sistemazero/core/studio/unreleased-extensions'
import { parseLessonBlock } from '@sistemazero/member-shell/lib/lesson-block-content'
import type { LessonDetailView } from '@/lib/types'

/**
 * Revisão final da Escola: a aula do tablet tem um jogo que pode ir ao mural da escola? É a régua
 * do botão "Mandar para o mural da escola" do bloco do Estúdio (`studio-block.tsx`): o bloco que o
 * player monta, com a vitrine ligada pelo admin. D2: de blocos, JavaScript, Python ou do Pro (a
 * mesma régua para todos). O bloco com uma extensão ainda em construção (o Multiplayer escondido)
 * não vai. O perfil da família no tablet não manda ao mural. O K3 só diz quem vê pelo mural quando
 * isto é verdade.
 */
export function schoolLessonSendsToWall(
  lesson: Pick<LessonDetailView, 'blocks' | 'tabletLessonDrafts'>,
): boolean {
  if (lesson.tabletLessonDrafts === 'family_profile') return false
  return lesson.blocks.some((block) => {
    const parsed = parseLessonBlock(block)
    if (!parsed) return false
    const content = parsed.content
    return (
      content.kind === 'studio' &&
      content.showcase?.enabled === true &&
      !studioProjectUsesUnreleasedExtension(content.initialProject)
    )
  })
}
