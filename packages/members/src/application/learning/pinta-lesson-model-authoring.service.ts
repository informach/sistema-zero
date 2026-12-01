import { ValidationError } from '@sistemazero/core/errors'
import { applyLessonDraftChange, type LessonDraftCommand } from '@sistemazero/core/learning'
import type { LessonDraftRepository } from '../../domain/ports/lesson-draft-repository.port'
import type { PintaLessonModelSourceService } from './pinta-lesson-model-source.service'

type ModelCommand = LessonDraftCommand & {
  change: Extract<LessonDraftCommand['change'], { type: 'pinta-model' }>
}

/** Called only after the existing staff/active-account boundary has authorized the lesson. */
export class PintaLessonModelAuthoringService {
  constructor(
    private readonly drafts: LessonDraftRepository,
    private readonly source: Pick<PintaLessonModelSourceService, 'load'>,
  ) {}
  async change(
    lessonId: string,
    authorId: string,
    command: ModelCommand,
    sourceURL: string,
    signal: AbortSignal,
  ) {
    signal.throwIfAborted()
    const current = await this.drafts.read(lessonId)
    // Check the current target before any private file read; the transaction rechecks it under CAS.
    try {
      applyLessonDraftChange(current.document, command.change)
    } catch {
      throw new ValidationError(
        'O modelo precisa de um bloco de Pinta da própria aula, sem entrega pela galeria.',
      )
    }
    const verified = await this.source.load(command.change.model, sourceURL, signal)
    signal.throwIfAborted()
    return this.drafts.change(lessonId, authorId, command, { verifiedPintaModels: [verified] })
  }
}
