import { UnauthorizedError } from '@sistemazero/core/http'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import type { LearningExecutionActor } from '../../application/learning/learning-lesson-authorization'
import type { LearnerGateSubject } from '../../application/learning/lesson-section-gate'
import type { ResolveLearnerExecutionService } from '../../application/learning/resolve-learner-execution.service'
import type { ResolveLearningDeliveryActorService } from '../../application/learning/resolve-learning-delivery-actor.service'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { assertInternalCaller, isPrivilegedActor, resolveCourseSession } from './auth'
import { createLearningStorageRequest } from './learning-storage-request'
import { ownPersonaActor } from './own-persona-actor'

/** Frase única da recusa às sessões de suporte nas rotas de aula (decisão da dona, 02/12/2026). */
export const LEARNING_SUPPORT_REFUSAL = 'Esta sessão de suporte não abre aulas da criança.'

export type LearnerSubjectFactory = (
  headers: Record<string, string | undefined>,
) => LearnerGateSubject & { executionActor?: LearningExecutionActor }

/**
 * O sujeito de cada requisição de aula: o contexto atestado pelo Auth, resolvido uma vez por
 * requisição (memoizado no provider, renovado fora das travas) e a prévia da equipe. Suporte
 * recebe 403 com a frase das aulas; sessão de perfil sem estudo Kids não vira aluno.
 */
export function createLearnerSubjectFactory(options: {
  internalToken: string | undefined
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  delivery?: Pick<ResolveLearningDeliveryActorService, 'resolve'>
  clock: () => Date
}): LearnerSubjectFactory {
  return (headers) => {
    if (headers[OWNED_LEARNING_PROFILE_HEADER] !== undefined) {
      if (!options.internalToken?.trim()) throw new UnauthorizedError('Origem interna ausente.')
      assertInternalCaller(headers['x-internal-token'], options.internalToken)
      const actor = ownPersonaActor(headers),
        delivery = options.delivery
      if (actor.kind !== 'owned_learner_profile' || !delivery)
        throw new LearningIdentityUnavailableError()
      // Intent is not authority: the current Auth ownership producer must resolve before storage.
      let pending: ReturnType<ResolveLearningDeliveryActorService['resolve']> | undefined
      const current = () => (pending ??= delivery.resolve(actor))
      return {
        preview: false,
        executionActor: {
          userId: actor.profileId,
          accountId: actor.accountId,
          privileged: false,
          regularSessionId: actor.sessionId,
          sessionExpiresAt: actor.sessionExpiresAt,
          session: resolveCourseSession(headers),
        },
        storage: {
          resolve: async () => (await current()).storage.resolve(),
          capture: async () => {
            const storage = (await current()).storage
            if (!storage.capture) throw new LearningIdentityUnavailableError()
            return storage.capture()
          },
        },
      }
    }
    return {
      storage: createLearningStorageRequest({
        headers,
        internalToken: options.internalToken,
        learner: options.learner,
        clock: options.clock,
        supportRefusal: LEARNING_SUPPORT_REFUSAL,
      }),
      preview: isPrivilegedActor(headers),
    }
  }
}
