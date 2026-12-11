import type { LessonLearnerNoteKind } from '@sistemazero/core/learning/lesson-learner-notes'

/** Um registro do que a criança escreveu ou falou na aula (`lesson_learner_notes`). */
export interface StoredLessonLearnerNote {
  kind: LessonLearnerNoteKind
  sectionId: string | null
  text: string
  spoken: boolean
  updatedAt: Date
}

/** O registro recente com o que o responsável precisa ler: a aula, o curso e a parte. */
export interface RecentLessonLearnerNote extends StoredLessonLearnerNote {
  lessonId: string
  lessonTitle: string
  courseTitle: string
  /** O título da parte na estrutura publicada; `null` quando a parte saiu da aula. */
  sectionTitle: string | null
}

export interface LessonLearnerNoteRepository {
  /** Os registros do perfil numa aula. */
  listForLesson(profileId: string, lessonId: string): Promise<StoredLessonLearnerNote[]>
  /** Grava ou troca o registro do perfil na aula, parte e tipo. */
  upsert(input: {
    profileId: string
    lessonId: string
    sectionId: string | null
    kind: LessonLearnerNoteKind
    text: string
    spoken: boolean
    now: Date
  }): Promise<StoredLessonLearnerNote>
  /** Os mais recentes do perfil, do mais novo para o mais antigo. */
  recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerNote[]>
}
