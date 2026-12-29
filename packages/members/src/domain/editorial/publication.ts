import {
  type EditorialItemView,
  type EditorialTargetKind,
  FINAL_REVIEW_CHECK,
  qualificationState,
} from '@sistemazero/core/editorial'
import { EditorialError, finalReviewNeedsAuthor, finalReviewSamePerson } from './editorial.errors'

export type EditorialPublicationItem = Pick<
  EditorialItemView,
  'id' | 'title' | 'kind' | 'stage' | 'author' | 'checks'
>
const OWN_KIND: Record<EditorialTargetKind, EditorialItemView['kind']> = {
  course: 'curso',
  lesson: 'aula',
  library: 'biblioteca',
  activity: 'atividade',
}
export function publicationItems<T extends EditorialPublicationItem>(
  items: readonly T[],
  kind: EditorialTargetKind,
  goingLive: boolean,
): T[] {
  return items.filter(
    (item) => item.stage === 'qualificacao' || (goingLive && item.kind === OWN_KIND[kind]),
  )
}
export function assertPublicationItems(items: readonly EditorialPublicationItem[]): void {
  for (const item of items) {
    const missing = qualificationState(item.kind, item.checks).missing.map((check) => check.label)
    if (missing.length)
      throw new EditorialError(
        'EDITORIAL_NOT_QUALIFIED',
        `A Publicação ainda não qualificou "${item.title}". Falta: ${missing.join('; ')}.`,
      )
    const review = item.checks.find((check) => check.key === FINAL_REVIEW_CHECK)
    if (review) {
      if (!item.author) throw finalReviewNeedsAuthor()
      if (item.author.userId === review.doneBy.userId) throw finalReviewSamePerson()
    }
  }
}
