import { isTeamRole } from '@sistemazero/core/identity'
import {
  type LearningCourseDeliveryActor,
  LearningCourseDeliveryActorSchema,
  type LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import type { CourseSession } from '../../domain/course/course-distribution'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearningCourseRequest } from './learning-course-authorization'
import type { LearningOwnIdentityService } from './learning-own-identity.service'
import type { ResolveLearnerExecutionService } from './resolve-learner-execution.service'

/**
 * Sessão autenticada do BFF é revalidada no Auth antes da confirmação de material; nenhum UUID
 * substitui o SID. Revisão da A4: a sessão do curso (o app e o vínculo de equipe que o BFF
 * verificou) segue no ator, para a autorização do curso decidir onde ele vale.
 */
export class ResolveLearningCourseDeliveryActorService {
  constructor(
    private readonly deps: {
      own: Pick<LearningOwnIdentityService, 'resolve'>
      learner: Pick<ResolveLearnerExecutionService, 'resolve'>
      clock: () => Date
    },
  ) {}
  async resolve(
    input: LearningCourseDeliveryActor,
    session?: CourseSession,
  ): Promise<LearningCourseRequest> {
    const actor = LearningCourseDeliveryActorSchema.parse(input),
      started = this.deps.clock().getTime(),
      expiry = Date.parse(actor.sessionExpiresAt),
      until = Math.min(expiry, started + 2000)
    if (!Number.isFinite(started) || started >= until) throw new LearningIdentityUnavailableError()
    let context: LearningStorageContext
    const identity =
      actor.kind === 'learner_profile'
        ? { userId: actor.actor.profileId, accountId: actor.actor.userId, privileged: false }
        : {
            userId: actor.accountId,
            accountId: actor.accountId,
            privileged: false,
            ...(actor.kind === 'parent_account'
              ? { parentSessionId: actor.parentSessionId }
              : { regularSessionId: actor.sessionId }),
          }
    if (actor.kind === 'learner_profile') {
      const scope = await this.deps.learner.resolve(actor.actor)
      if (
        scope.actor.userId !== actor.actor.userId ||
        scope.actor.profileId !== actor.actor.profileId ||
        scope.actor.sessionId !== actor.actor.sessionId
      )
        throw new LearningIdentityUnavailableError()
      context = {
        kind: 'learner_profile',
        scope,
        executionWindow: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(Math.min(until, Date.parse(scope.validUntil))).toISOString(),
        },
      }
    } else
      context = {
        kind: 'adult_account',
        accountId: actor.accountId,
        executionWindow: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(until).toISOString(),
        },
      }
    const own = await this.deps.own.resolve({
      actor: identity,
      storage: { resolve: async () => context },
    })
    own.assertCurrent()
    return {
      actor: {
        ...identity,
        sessionExpiresAt: actor.sessionExpiresAt,
        privileged: own.role !== null && isTeamRole(own.role),
        ...(session ? { session } : {}),
      },
      storage: {
        resolve: async () => {
          own.assertCurrent()
          return own.context
        },
      },
    }
  }
}
