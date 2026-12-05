import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_MEASUREMENT_ITEMS_MAX,
  ACTIVITY_MEASUREMENT_SECONDS_MAX,
  ActivityMeasurementsCommandSchema,
} from '../src/activity-attempts'

const stepId = randomUUID()
const ok = (items: unknown[]) => ActivityMeasurementsCommandSchema.safeParse({ items }).success

test('a medição aceita rodadas e fatias de tempo, poucas e limitadas', () => {
  expect(
    ok([
      { kind: 'round', afterCompletion: false, stepId, correct: true, firstTry: true },
      { kind: 'round', afterCompletion: false, stepId, correct: false, firstTry: false },
      { kind: 'time', afterCompletion: false, stepId, seconds: 42 },
    ]),
  ).toBe(true)
  expect(ok([])).toBe(false)
  expect(ok([{ kind: 'time', stepId, seconds: 3 }])).toBe(false)
  expect(ok([{ kind: 'time', stepId, seconds: 3, afterCompletion: 'false' }])).toBe(false)
  expect(
    ok([{ kind: 'round', afterCompletion: false, stepId, correct: false, firstTry: true }]),
  ).toBe(false)
  expect(ok([{ kind: 'time', afterCompletion: false, stepId, seconds: 0 }])).toBe(false)
  expect(
    ok([
      {
        kind: 'time',
        afterCompletion: false,
        stepId,
        seconds: ACTIVITY_MEASUREMENT_SECONDS_MAX + 1,
      },
    ]),
  ).toBe(false)
  expect(ok([{ kind: 'time', afterCompletion: false, stepId, seconds: 1.5 }])).toBe(false)
  // O corpo nunca leva o perfil nem uma nota.
  expect(
    ok([{ kind: 'time', afterCompletion: false, stepId, seconds: 3, profileId: randomUUID() }]),
  ).toBe(false)
  expect(
    ok(
      Array.from({ length: ACTIVITY_MEASUREMENT_ITEMS_MAX + 1 }, () => ({
        kind: 'time',
        afterCompletion: false,
        stepId,
        seconds: 1,
      })),
    ),
  ).toBe(false)
})
