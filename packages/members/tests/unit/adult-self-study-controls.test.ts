import { expect, test } from 'bun:test'
import { ResolvedLearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

test('o estudo do titular civil usa sua autoridade atual e preserva perfil e origem financeira', () => {
  const clock = () => new Date('2027-04-01T12:00:00.000Z')
  const source = freeToolActorFixture({ clock, adultSelf: true })
  const context = LearningCreationContext.capture(source, clock)
  expect(context.identity.kind).toBe('learner_profile')
  expect(context.presentationAudience).toBe('kids')
  expect(context.adultSelfAccountId).toBe(source.authorizerAccountId)
  expect(context.usesParentalControls).toBe(false)
  expect(context.financialOrigin).toEqual(source.financialOrigin)
})

test('o estudo delegado continua sujeito aos controles e não presume titularidade pela identidade física', () => {
  const clock = () => new Date('2027-04-01T12:00:00.000Z')
  const context = LearningCreationContext.capture(freeToolActorFixture({ clock }), clock)
  expect(context.adultSelfAccountId).toBeNull()
  expect(context.usesParentalControls).toBe(true)
})

test('a prova própria recusa conta, versão, idade ou suporte divergentes', () => {
  const clock = () => new Date('2027-04-01T12:00:00.000Z')
  const source = freeToolActorFixture({
    clock,
    adultSelf: true,
    dependency: {
      profileAgeVersion: 3,
      dependentUntil: '2028-01-01T03:00:00.000Z',
    },
  })
  if (source.frames.kind !== 'learner_profile' || !source.frames.study.adultSelf)
    throw new Error('Prova própria sintética ausente.')
  const study = source.frames.study
  for (const delta of [
    { accountId: '11111111-1111-4111-8111-111111111111' },
    { ownershipVersion: 2 },
    { profileAgeVersion: 4 },
  ])
    expect(
      ResolvedLearnerStorageScopeSchema.safeParse({
        ...study,
        adultSelf: { ...study.adultSelf, ...delta },
      }).success,
    ).toBe(false)
  expect(
    ResolvedLearnerStorageScopeSchema.safeParse({
      ...study,
      verifiedActor: { ...study.verifiedActor, supportCaseId: study.actor.sessionId },
    }).success,
  ).toBe(false)
})
