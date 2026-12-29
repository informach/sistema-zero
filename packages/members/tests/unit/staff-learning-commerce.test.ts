import { expect, test } from 'bun:test'
import { beginCurrentLearningActor } from '@sistemazero/core/learning-identity/current-actor'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

const clock = () => new Date('2027-04-01T12:00:00Z')
test('dispensa comercial atestada não troca a identidade nem o papel pedagógico da criança', () => {
  for (const teamRole of ['admin', 'superadmin', 'staff'] as const) {
    const source = freeToolActorFixture({ clock, teamRole, allocationRequired: true })
    expect(source.currentRole).toBe('aluno')
    const context = LearningCreationContext.capture(source, clock)
    expect(context.identity.kind).toBe('learner_profile')
    expect(context.commercialExempt).toBe(true)
    expect(context.currentRole).toBe('aluno')
    expect(context.requiresProfileAllocation).toBe(true)
  }
  const normal = LearningCreationContext.capture(freeToolActorFixture({ clock }), clock)
  expect(normal.commercialExempt).toBe(false)
})
test('prova da equipe precisa ter sido pedida e pertencer ao autorizador atual', () => {
  const source = freeToolActorFixture({ clock, teamRole: 'admin' })
  const frames = source.frames
  if (frames.kind !== 'learner_profile') throw Error('Perfil esperado')
  const origin = frames.origin
  const unrequested = beginCurrentLearningActor(source.actor, clock, crypto.randomUUID())
  expect(() => unrequested.observe('origin', origin)).toThrow()
  const requested = beginCurrentLearningActor(
    source.actor,
    clock,
    crypto.randomUUID(),
    undefined,
    undefined,
    { includeTeamAccess: true },
  )
  expect(() =>
    requested.observe('origin', {
      ...origin,
      teamAccess: { accountId: crypto.randomUUID(), role: 'admin', userVersion: 1 },
    }),
  ).toThrow()
})
