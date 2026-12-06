import type {
  AccountSessionLearningStorageContext,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { isSchoolLearningStorageContext } from './school-learning-storage-context'

/**
 * Revisão do C3b (Sistema Zero Escola): o contexto de armazenamento da sessão do próprio perfil em
 * casa (a sessão de estudo da conta, sem o pedido do crachá) de um perfil de origem institucional,
 * o que a família assumiu da escola. Diz QUEM entrega: a sessão do perfil em casa. Junto com a
 * origem, porque para esse perfil o único gravador é o canônico (o V1 recusa a origem
 * institucional, e o histórico V1 impede a admissão). O crachá tem o predicado próprio
 * (`isSchoolLearningStorageContext`), e o perfil criado pela família segue no V1.
 */
export function isSchoolOriginLearningStorageContext(
  context: LearningStorageContext,
): context is Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }> {
  return (
    context.kind === 'learner_profile' &&
    !isSchoolLearningStorageContext(context) &&
    context.scope.identity.creatorAccountSnapshotId === null
  )
}
