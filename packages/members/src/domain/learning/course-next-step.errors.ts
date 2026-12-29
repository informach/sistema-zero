import { DomainError } from '../shared/errors'

/** "Marcar como feita" num curso sem ideia para casa guardada (Mesa da família, lote 4). → 404. */
export class CourseIdeaNotFoundError extends DomainError {
  readonly code = 'COURSE_IDEA_NOT_FOUND'
  constructor(message = 'Não há ideia para casa guardada neste curso.') {
    super(message)
  }
}
