import { DomainError } from '@sistemazero/core/errors'

/** O serviço dos registros da aula não foi montado (composição sem a porta). */
export class LessonLearnerNotesUnavailableError extends DomainError {
  readonly code = 'LESSON_LEARNER_NOTES_UNAVAILABLE'
  constructor() {
    super('Não foi possível guardar o que você contou agora. Tente de novo.')
  }
}
