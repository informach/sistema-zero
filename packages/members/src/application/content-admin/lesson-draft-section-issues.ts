import type { LessonDraftDocument } from '@sistemazero/core/learning'
import { studioSectionCompletionIssues } from '@sistemazero/studio/server-project-checks'
import type { LessonBlockContent } from '../../domain/course/lesson-block'
import { studioCheckpointIssues } from '../../domain/studio/lesson-project-assets'

/** O vídeo planejado já ocupa um lugar na parte, mesmo sem mídia pronta.
 * Só a conferência da estrutura vê esse lugar. A publicação continua exigindo
 * o bloco válido e a confirmação do processamento de cada vídeo. */
export function lessonDraftSectionIssues(
  document: LessonDraftDocument,
  valid: { id: string; content: LessonBlockContent }[],
) {
  const pending = new Set(document.plannedVideos.map((video) => video.blockId))
  for (const block of valid) pending.delete(block.id)
  const placeholders = document.blocks
    .filter((block) => pending.has(block.id) && block.content.kind === 'video')
    .map(({ id }) => ({ id, content: { kind: 'video' } }))
  return [
    ...studioCheckpointIssues(document.sections, valid),
    ...studioSectionCompletionIssues(document.sections, [...valid, ...placeholders]),
  ]
}
