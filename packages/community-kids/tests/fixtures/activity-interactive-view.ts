import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
} from '@sistemazero/core/activity-attempts'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import { playerView } from './activity-player-view'

export function interactionPlayerView(
  change: Partial<ActivityPlayerView> = {},
): ActivityPlayerView {
  const publication = interactiveFixture()
  const variant = publication.variants[0]!
  const step = variant.steps[0]!
  const base = playerView()
  return ActivityPlayerViewSchema.parse({
    ...base,
    activityTitle: publication.title,
    attempt: { ...base.attempt, variantId: variant.id },
    content: toLearnerActivityContent(publication, variant.id),
    steps: [{ stepId: step.id, stage: 'explore', latestRevision: 0, done: false }],
    checks: [],
    interactions: [],
    missing: [{ kind: 'interactive_response', stepId: step.id, criterionId: null }],
    ...change,
  })
}
