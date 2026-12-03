import type { LearningExecutionRequest } from '../../application/learning/learning-execution.service'
import { isPrivilegedActor, resolveAccountId, resolveUserId } from './auth'
import type { LearnerSubjectFactory } from './learner-subject'

/** Só os headers autenticados da borda; a prova de sessão/proveniência continua com os produtores Auth. */
export function learningExecutionRequest(headers: Record<string, string | undefined>, subject: LearnerSubjectFactory): LearningExecutionRequest {
  return { actor: { userId: resolveUserId(headers), accountId: resolveAccountId(headers), privileged: isPrivilegedActor(headers), regularSessionId: headers['x-auth-regular-session-id'] }, storage: subject(headers).storage }
}
