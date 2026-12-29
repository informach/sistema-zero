import { DomainError } from '@sistemazero/core/errors'

export class LearningSubjectClassificationRequiredError extends DomainError {
  readonly code = 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED'
  constructor(
    readonly reason: 'unclassified_subject' | 'reward_namespace_conflict' = 'unclassified_subject',
  ) {
    super('Não foi possível confirmar seu progresso. Solicite ajuda para regularizar o acesso.')
  }
}
