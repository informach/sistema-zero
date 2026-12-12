import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  PARENT_LESSON_INVESTIGATIONS_LIMIT,
  ParentLessonInvestigationsSchema,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import {
  PARENT_LESSON_NOTES_LIMIT,
  ParentLessonDrawingsStoredSchema,
  ParentLessonNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { LessonInvestigationRepository } from '../../domain/ports/lesson-learner-investigation-repository.port'
import type {
  LessonLearnerDrawingRepository,
  LessonLearnerNoteRepository,
} from '../../domain/ports/lesson-learner-note-repository.port'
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
      /** Os desenhos da reflexão (Explorador); sem a porta, a leitura dos desenhos dá 503. */
      drawings?: Pick<LessonLearnerDrawingRepository, 'recentForProfile'>
      /** O diário de testes do Inventor; sem a porta, a leitura dos testes dá 503. */
      investigations?: Pick<LessonInvestigationRepository, 'recentForGuardian'>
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

  /**
   * Os desenhos recentes da criança na aula, sob a mesma autorização (`read_progress`). Vão com a
   * chave do arquivo só até o BFF do Família, que a troca por um link curto.
   */
  async drawings(actor: ParentProfileActor, profileId: string) {
    if (!this.deps.drawings) throw new ParentAuthorityUnavailableError()
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const drawings = await this.deps.drawings.recentForProfile(
      current.authorization.profileId,
      PARENT_LESSON_NOTES_LIMIT,
    )
    const result = ParentLessonDrawingsStoredSchema.safeParse({
      profileId: current.authorization.profileId,
      drawings: drawings.map((drawing) => ({
        lessonId: drawing.lessonId,
        lessonTitle: title(drawing.lessonTitle),
        courseTitle: title(drawing.courseTitle),
        kind: drawing.kind,
        key: drawing.objectKey,
        width: drawing.width,
        height: drawing.height,
        updatedAt: drawing.updatedAt.toISOString(),
      })),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }

  /**
   * Os testes recentes do diário do Inventor (o caso, a hipótese com o rótulo e o resultado), sob a
   * mesma autorização (`read_progress`).
   */
  async investigations(actor: ParentProfileActor, profileId: string) {
    if (!this.deps.investigations) throw new ParentAuthorityUnavailableError()
    const authorization = await authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const rows = await this.deps.investigations.recentForGuardian(
      current.authorization.profileId,
      PARENT_LESSON_INVESTIGATIONS_LIMIT,
    )
    const result = ParentLessonInvestigationsSchema.safeParse({
      profileId: current.authorization.profileId,
      investigations: rows.slice(0, PARENT_LESSON_INVESTIGATIONS_LIMIT).map((row) => ({
        lessonId: row.lessonId,
        lessonTitle: title(row.lessonTitle),
        courseTitle: title(row.courseTitle),
        sectionTitle: row.sectionTitle ? title(row.sectionTitle) || null : null,
        caso: row.caso,
        hipotese: row.hipotese,
        rotulo: row.rotulo,
        resultado: row.resultado,
        estado: row.estado,
        updatedAt: row.updatedAt.toISOString(),
      })),
    })
    if (!result.success) throw new ParentAuthorityUnavailableError(result.error)
    current.assertCurrent()
    return result.data
  }
}
