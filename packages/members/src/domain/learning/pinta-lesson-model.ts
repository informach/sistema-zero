import { canonicalJson } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import { isGalleryDeliveryConfig, type LessonDraftDocument } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  PintaLessonModelSchema,
} from '@sistemazero/core/learning/pinta-lesson-model'

const marker = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && 'kind' in value && value.kind === 'pinta-lesson-model'
const same = (left: unknown, right: unknown) =>
  marker(left) && marker(right) && canonicalJson(left) === canonicalJson(right)

/** Under the draft transaction: a wire reference is never evidence that its private bytes were checked. */
export function assertPintaModelReferences(
  before: LessonDraftDocument,
  after: LessonDraftDocument,
  verified: readonly PintaLessonModel[] = [],
) {
  const proofs = verified.flatMap((value) => {
    const parsed = PintaLessonModelSchema.safeParse(value)
    return parsed.success ? [parsed.data] : []
  })
  for (const block of after.blocks) {
    if (block.content.kind !== 'pinta') continue
    const old = before.blocks.find(
      (previous) => previous.id === block.id && previous.content.kind === 'pinta',
    )?.content.initialAsset
    const incoming = block.content.initialAsset
    if (same(old, incoming)) continue
    if (marker(old)) {
      const parsedOld = PintaLessonModelSchema.safeParse(old)
      if (
        !parsedOld.success ||
        (!marker(incoming) && !isGalleryDeliveryConfig(block.content.gallery, 'pinta'))
      )
        throw new ValidationError(
          'Atualize o editor antes de trocar este modelo completo. O desenho anterior foi mantido.',
        )
    }
    if (!marker(incoming)) {
      if (
        !marker(old) &&
        !isGalleryDeliveryConfig(block.content.gallery, 'pinta') &&
        canonicalJson(old ?? null) !== canonicalJson(incoming ?? null)
      )
        throw new ValidationError(
          'Atualize o editor para guardar o desenho completo. O rascunho anterior foi mantido.',
        )
      continue
    }
    const parsed = PintaLessonModelSchema.safeParse(incoming)
    if (!parsed.success || !proofs.some((proof) => same(proof, parsed.data)))
      throw new ValidationError(
        'Confirme o arquivo completo do modelo antes de vinculá-lo à aula. O rascunho foi mantido.',
      )
  }
}
