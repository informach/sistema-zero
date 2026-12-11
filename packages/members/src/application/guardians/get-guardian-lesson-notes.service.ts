import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  PARENT_LESSON_NOTES_LIMIT,
  ParentLessonNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { LessonLearnerNoteRepository } from '../../domain/ports/lesson-learner-note-repository.port'
import { authorizeGuardianAction } from './authorize-guardian-action'

const title = (value: string) => value.trim().slice(0, 300)

/**
 * "O que contou nas aulas" no acompanhamento do Família (11/12/2026): os registros recentes do que
 * a criança escreveu ou falou na aula, sob a mesma autorização atual dos outros dados do
 * acompanhamento (`read_progress`, conferido no Auth a cada leitura). Pagador, papel da equipe ou
 * sessão da criança não substituem a guarda.
 */
export class GetGuardianLessonNotesService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      notes: Pick<LessonLearnerNoteRepository, 'recentForProfile'>
      clock: () => Date
    },
  ) {}

  async execute(actor: ParentProfileActor, profileId: string) {
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const notes = await this.deps.notes.recentForProfile(
      current.authorization.profileId,
      PARENT_LESSON_NOTES_LIMIT,
    )
    const result = ParentLessonNotesSchema.safeParse({
      profileId: current.authorization.profileId,
      notes: notes.map((note) => ({
        lessonId: note.lessonId,
        lessonTitle: title(note.lessonTitle),
        courseTitle: title(note.courseTitle),
        sectionTitle: note.sectionTitle ? title(note.sectionTitle) || null : null,
        kind: note.kind,
        text: note.text,
        spoken: note.spoken,
        updatedAt: note.updatedAt.toISOString(),
      })),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }
}
