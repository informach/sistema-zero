import type { LearnerGateSubject } from '../../application/learning/lesson-section-gate'
import type { ResolveLearnerExecutionService } from '../../application/learning/resolve-learner-execution.service'
import { isPrivilegedActor } from './auth'
import { createLearningStorageRequest } from './learning-storage-request'

/** Frase única da recusa às sessões de suporte nas rotas de aula (decisão da dona, 02/12/2026). */
export const LEARNING_SUPPORT_REFUSAL = 'Esta sessão de suporte não abre aulas da criança.'

export type LearnerSubjectFactory = (
  headers: Record<string, string | undefined>,
) => LearnerGateSubject

/**
 * O sujeito de cada requisição de aula: o contexto atestado pelo Auth, resolvido uma vez por
 * requisição (memoizado no provider, renovado fora das travas) e a prévia da equipe. Suporte
 * recebe 403 com a frase das aulas; sessão de perfil sem estudo Kids não vira aluno.
 */
export function createLearnerSubjectFactory(options: {
  internalToken: string | undefined
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock: () => Date
}): LearnerSubjectFactory {
  return (headers) => ({
    storage: createLearningStorageRequest({
      headers,
      internalToken: options.internalToken,
      learner: options.learner,
      clock: options.clock,
      supportRefusal: LEARNING_SUPPORT_REFUSAL,
    }),
    preview: isPrivilegedActor(headers),
  })
}
