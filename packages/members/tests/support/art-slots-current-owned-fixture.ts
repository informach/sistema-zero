/** Browser rehearsal composition only. Real façade/access/curriculum controllers, synthetic
 * current Auth frames and shared in-memory storage. Does not qualify Auth/PG/R2 or a provider. */

import { CURRENT_OWNED_LESSON_BASE_PATH } from '@sistemazero/core/creations/current-owned-lesson'
import { CurrentLearningActorDeniedError } from '@sistemazero/core/learning-identity/current-actor'
import { Elysia } from 'elysia'
import { CurrentOwnedLessonService } from '../../src/application/creations/current-owned-lesson.service'
import { LessonCreationAccessService } from '../../src/application/creations/lesson-creation-access.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { currentOwnedLessonRoutes } from '../../src/interfaces/http/routes/current-owned-lesson.routes'
import { InMemoryCreationsRepository } from '../fakes/creations-in-memory'
import { silentLogger } from '../fakes/in-memory'
import { buildApp as buildMembersApp } from '../helpers'
import { currentLearningActorFixture } from './learning-creation-context-fixture'

export { grantLifetime, seedSampleCourse } from '../helpers'
export interface ArtSlotsCurrentOwnedIdentity {
  accountId: string
  sessionId: string
  sessionExpiresAt: string
}

export function buildApp(
  options: NonNullable<Parameters<typeof buildMembersApp>[0]> & {
    currentOwnedLessonFixture: ArtSlotsCurrentOwnedIdentity
  },
) {
  const { currentOwnedLessonFixture: identity, ...memberOptions } = options,
    env = buildMembersApp({ ...memberOptions, now: memberOptions.now ?? new Date() }),
    clock = () => env.clockRef.now
  let revoked = false
  const actors: CurrentLearningActorAuthority = {
      async resolve(actor) {
        if (
          revoked ||
          actor.kind !== 'adult_account' ||
          actor.accountId !== identity.accountId ||
          actor.sessionId !== identity.sessionId ||
          actor.sessionExpiresAt !== identity.sessionExpiresAt
        )
          throw new CurrentLearningActorDeniedError()
        return currentLearningActorFixture({
          kind: 'adult_account',
          accountId: identity.accountId,
          role: 'customer',
          authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
          clock,
          deliveryActor: actor,
        })
      },
    },
    access = new LessonCreationAccessService({
      actors,
      clock,
      courses: env.courses,
      lessons: env.learningExecution,
      sections: env.learnerSections,
      parent: {
        read: async () => {
          throw new LearningIdentityUnavailableError()
        },
      },
      lifecycle: {
        read: async () => {
          throw new LearningIdentityUnavailableError()
        },
      },
    }),
    store = new InMemoryCreationsRepository('adult', env.creations.rows),
    service = new CurrentOwnedLessonService({ actors, access, clock, store: () => store }),
    controller = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(currentOwnedLessonRoutes({ internalToken: memberOptions.internalToken, service })),
    app = {
      handle(request: Request) {
        // Each RPC observes real fixture time. This does not renew an operation in flight.
        env.clockRef.now = new Date()
        return new URL(request.url).pathname.startsWith(`${CURRENT_OWNED_LESSON_BASE_PATH}/`)
          ? controller.handle(request)
          : env.app.handle(request)
      },
    }
  return {
    ...env,
    app,
    currentOwnedFixture: {
      identity: Object.freeze({ ...identity }),
      revoke: () => {
        revoked = true
      },
    },
  }
}
