import type { LessonSection } from '@sistemazero/core/learning'

/** Same requirement for download progress and its aggregate projection. Optional files never
 * become required merely because they belong to a materials block. */
export function isRequiredMaterialItem(
  sections: readonly LessonSection[],
  blockId: string,
  itemId: string,
): boolean {
  return sections.some(
    (section) =>
      section.blockIds.includes(blockId) &&
      section.completion?.blockIds.includes(blockId) &&
      section.completion.materialItems?.some(
        (entry) => entry.blockId === blockId && entry.itemIds.includes(itemId),
      ),
  )
}
