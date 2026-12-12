import { randomUUID } from 'node:crypto'
import type { UserRole } from '@sistemazero/core/identity'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Declared protocol frames, accepted by the real Core capturer. This is not a live Auth source. */
export function liveCurrentActorsFixture(
  clock: () => Date,
  roles: Map<string, UserRole>,
): CurrentLearningActorAuthority {
  return {
    async resolve(deliveryActor) {
      if (deliveryActor.kind === 'owned_learner_profile')
        throw new Error('Esta fixture legada não declara titularidade adulta de perfil.')
      if (deliveryActor.kind === 'adult_account')
        return currentLearningActorFixture({
          kind: 'adult_account',
          accountId: deliveryActor.accountId,
          role: roles.get(deliveryActor.accountId) ?? 'customer',
          authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
          clock,
          deliveryActor,
        })
      return currentLearningActorFixture({
        kind: 'learner_profile',
        profileId: deliveryActor.actor.profileId,
        creatorAccountSnapshotId: deliveryActor.actor.userId,
        authorizerAccountId: deliveryActor.actor.userId,
        financialOriginAccountId: deliveryActor.actor.userId,
        familyId: randomUUID(),
        authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
        clock,
        deliveryActor,
      })
    },
  }
}
export function liveReplayActor(
  actor: LiveActor,
  kind: 'adult_account' | 'learner_profile',
): LiveActor {
  return {
    ...actor,
    deliveryActor: LearningDeliveryActorSchema.parse(
      kind === 'adult_account'
        ? {
            kind,
            accountId: actor.id,
            sessionId: actor.sessionId ?? randomUUID(),
            sessionExpiresAt: '2030-01-01T00:00:00.000Z',
          }
        : {
            kind,
            actor: { userId: actor.accountId, profileId: actor.id, sessionId: randomUUID() },
            sessionExpiresAt: '2030-01-01T00:00:00.000Z',
          },
    ),
  }
}
