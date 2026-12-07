import { expect, test } from 'bun:test'
import {
  initialKidsJourneyPolicy,
  JOURNEY_COURSE_TIERS,
  journeySlotsForTier,
  type KidsJourneyCourseFact,
  type KidsJourneyPolicy,
  type KidsJourneyView,
  projectKidsJourney,
} from '@sistemazero/core/journey'
import { canonicalJourneyProgress } from '../src/lib/journey-presentation'

const facts: KidsJourneyCourseFact[] = JOURNEY_COURSE_TIERS.flatMap((tier, tierIndex) =>
  Array.from({ length: journeySlotsForTier(tier) }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(tierIndex * 10 + index + 1).padStart(12, '0')}`,
    tier,
    slot: index + 1,
    audience: 'kids',
    modality: 'recorded',
    status: 'published',
    graduationOnly: false,
    journeyRole: 'positioned',
    hasShowcaseBlock: true,
  })),
)

function journey(policy = initialKidsJourneyPolicy()): KidsJourneyView {
  return projectKidsJourney({
    policy,
    policyVersion: 2,
    catalog: facts,
    milestones: [],
    earned: {
      level: 'coder',
      capabilities: [],
      courseAccess: { entry: [], expanded: [], reward: [] },
    },
  })
}
test('canonical hint: mixed course milestones name completion and publication separately', () => {
  const bonus: KidsJourneyCourseFact = {
    id: 'ffffffff-ffff-4fff-8fff-fffffffffff0',
    audience: 'kids',
    modality: 'recorded',
    status: 'published',
    graduationOnly: false,
    tier: null,
    slot: null,
    journeyRole: 'extra',
    hasShowcaseBlock: false,
  }
  const seed = initialKidsJourneyPolicy()
  const policy: KidsJourneyPolicy = {
    ...seed,
    steps: seed.steps.map((step, index) =>
      index === 1
        ? {
            ...step,
            requirements: [
              step.requirements[0]!,
              { kind: 'course', courseId: bonus.id, milestone: 'complete' },
            ],
          }
        : step,
    ),
  }
  const view = projectKidsJourney({
    policy,
    policyVersion: 3,
    catalog: [...facts, bonus],
    milestones: [],
    earned: {
      level: 'coder',
      capabilities: [],
      courseAccess: { entry: [], expanded: [], reward: [] },
    },
  })
  expect(canonicalJourneyProgress(view)).toMatchObject({
    kind: 'pending',
    remaining: 2,
    hint: 'Faltam 2 cursos para você virar Inventor(a). Termine 1 curso e publique 1 jogo no Mural.',
  })
})

test('canonical hint: pause retains the learner but makes no promotion promise', () => {
  const seed = initialKidsJourneyPolicy()
  const view = journey({ ...seed, mode: 'paused' })
  const progress = canonicalJourneyProgress(view)
  expect(progress.kind).toBe('paused')
  expect(progress.hint).toContain('conquistas estão guardadas')
  expect(progress.hint?.includes('Mural')).toBe(false)
})
