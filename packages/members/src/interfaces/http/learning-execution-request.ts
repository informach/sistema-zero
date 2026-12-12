import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import type { LearningExecutionRequest } from '../../application/learning/learning-execution.service'
import type {
  NativeLearningExecutionRequest,
  SchoolLearningExecutionRequest,
} from '../../application/learning/learning-execution-request'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { isPrivilegedActor, resolveAccountId, resolveCourseSession, resolveUserId } from './auth'
import type { LearnerSubjectFactory } from './learner-subject'

/** Só os headers autenticados da borda; a prova de sessão/proveniência continua com os produtores Auth. */
export function learningExecutionRequest(
  headers: Record<string, string | undefined>,
  subject: LearnerSubjectFactory,
): LearningExecutionRequest {
  const userId = resolveUserId(headers),
    learner = subject(headers)
  return {
    actor: learner.executionActor ?? {
      userId,
      accountId: resolveAccountId(headers),
      privileged:
        isPrivilegedActor(headers) &&
        headers['x-consumer-id'] === 'admin-bff' &&
        !headers['x-auth-kids-context'],
      contentPreview:
        headers['x-consumer-id'] === 'admin-bff' && !headers['x-auth-kids-context']
          ? true
          : undefined,
      regularSessionId: headers['x-auth-regular-session-id'],
      sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
      // Jornada única (J4c): o app e o vínculo de equipe decidem onde o curso vale.
      session: resolveCourseSession(headers),
    },
    storage: learner.storage,
  }
}

/** School dispatch happens before any account resolver; only explicitly native lesson consumers use it. */
export type SchoolLearningRequestFactory = (
  headers: Record<string, string | undefined>,
) => SchoolLearningExecutionRequest
export function nativeLearningExecutionRequest(
  headers: Record<string, string | undefined>,
  subject: LearnerSubjectFactory,
  school?: SchoolLearningRequestFactory,
): NativeLearningExecutionRequest {
  if (headers['x-auth-kids-context'] === 'school') {
    if (!school) throw new LearningIdentityUnavailableError()
    return school(headers)
  }
  return learningExecutionRequest(headers, subject)
}
