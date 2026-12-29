import type { ActivityInteractionEvaluation } from '@sistemazero/core/activity-interactions'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'

export type ActivityTryView = Readonly<{
  draftId: string
  version: number
  title: string
  libraryId: string
  variants: readonly LearnerActivityContent[]
}>
export type ActivityTryEvaluation = ActivityInteractionEvaluation
