import { expect, test } from 'bun:test'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

test('native financial evidence keeps the actor original elapsed budget even while UTC barely moves', () => {
  const base = Date.parse('2027-04-01T12:00:00.000Z')
  let wall = base,
    elapsed = 0
  const clock = () => new Date(wall)
  const source = freeToolActorFixture({
    clock,
    monotonic: () => elapsed,
    allocationRequired: true,
    dependency: { profileAgeVersion: 7, dependentUntil: '2027-05-01T00:00:00.000Z' },
  })
  if (source.identity.kind !== 'learner_profile') throw new Error('Expected learner fixture')
  const profileId = source.identity.profileId
  const context = LearningCreationContext.capture(source, clock)
  elapsed = 1950
  wall += 10
  const dependency = context.familyDependency
  expect(source.remainingMs).toBe(50)
  expect(dependency?.remainingMs()).toBe(50)
  expect(dependency?.license(profileId)).toMatchObject({
    state: 'known',
    profileAgeVersion: 7,
    dependentUntil: '2027-05-01T00:00:00.000Z',
    window: {
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  })
  elapsed = 2000
  expect(() => dependency?.license(profileId)).toThrow()
  expect(() => context.familyDependency).toThrow()
})

test('a learner frame without financial facts stays unavailable and adult context carries no child fact', () => {
  const clock = () => new Date('2027-04-01T12:00:00.000Z')
  const source = freeToolActorFixture({ clock, allocationRequired: true })
  if (source.identity.kind !== 'learner_profile') throw new Error('Expected learner fixture')
  expect(
    LearningCreationContext.capture(source, clock).familyDependency?.license(
      source.identity.profileId,
    ),
  ).toEqual({ state: 'unavailable' })
  const adult = freeToolActorFixture({ clock, kind: 'adult_account' })
  expect(LearningCreationContext.capture(adult, clock).familyDependency).toBeUndefined()
})
