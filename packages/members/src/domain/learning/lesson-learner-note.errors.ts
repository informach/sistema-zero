import { DomainError } from '@sistemazero/core/errors'

/** O serviço dos registros da aula não foi montado (composição sem a porta). */
export class LessonLearnerNotesUnavailableError extends DomainError {
  readonly code = 'LESSON_LEARNER_NOTES_UNAVAILABLE'
  constructor() {
    super('Não foi possível guardar o que você contou agora. Tente de novo.')
  }
}

/**
 * O id do teste do diário do Inventor já é de outro perfil ou de outra aula: a gravação não troca
 * a linha de outro dono (o id vem da tela).
 */
export class LessonInvestigationTakenError extends DomainError {
  readonly code = 'LESSON_INVESTIGATION_TAKEN'
  constructor() {
    super('Este teste não é desta aula. Comece um teste novo.')
  }
}
