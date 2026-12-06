import { parseLessonBlock } from '@sistemazero/member-shell/lib/lesson-block-content'
import type { LessonDetailView } from '@/lib/types'

/**
 * Revisão final da Escola: a aula do tablet tem um jogo que pode ir ao mural da escola? É a régua
 * do botão "Mandar para o mural da escola" do bloco do Estúdio (`studio-block.tsx`): o bloco que o
 * player monta, com a vitrine ligada pelo admin, de blocos ou JavaScript (o Clássico; Python e Pro
 * não vão ao mural). O perfil da família no tablet não manda ao mural. O K3 só diz quem vê pelo
 * mural quando isto é verdade.
 */
export function schoolLessonSendsToWall(
  lesson: Pick<LessonDetailView, 'blocks' | 'tabletLessonDrafts'>,
): boolean {
  if (lesson.tabletLessonDrafts === 'family_profile') return false
  return lesson.blocks.some((block) => {
    const parsed = parseLessonBlock(block)
    if (!parsed) return false
    const content = parsed.content
    if (content.kind !== 'studio' || !content.showcase?.enabled) return false
    const project = content.initialProject
    // A mesma conferência do bloco (`unsupported` do `SchoolWallSend`).
    return !(
      project.kind === 'pro' ||
      ('programmingLanguage' in project && project.programmingLanguage === 'python')
    )
  })
}
