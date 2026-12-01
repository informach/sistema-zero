import type { LessonDraftDocument } from './authoring'
import { type PintaLessonModel, PintaLessonModelSchema } from './pinta-lesson-model'

export interface PintaLessonModelChange {
  type: 'pinta-model'
  blockId: string
  model: PintaLessonModel
}

/** Rebase only the confirmed model onto the current block; never resend controls captured before upload. */
export function applyPintaLessonModelChange<T extends { kind: string }>(
  document: LessonDraftDocument<T>,
  change: PintaLessonModelChange,
): LessonDraftDocument<T> {
  const model = PintaLessonModelSchema.parse(change.model)
  const target = document.blocks.find((block) => block.id === change.blockId)
  if (
    !target ||
    target.content.kind !== 'pinta' ||
    ('gallery' in target.content && target.content.gallery)
  )
    throw Error('O modelo precisa de um bloco de Pinta da própria aula, sem entrega pela galeria.')
  return {
    ...document,
    blocks: document.blocks.map((block) =>
      block === target ? { ...block, content: { ...block.content, initialAsset: model } } : block,
    ),
  }
}
