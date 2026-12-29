import type {
  LessonLearnerDrawingKind,
  LessonLearnerNoteKind,
} from '@sistemazero/core/learning/lesson-learner-notes'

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

/** O desenho da criança como resposta na aula (`lesson_learner_drawings`). */
export interface StoredLessonLearnerDrawing {
  kind: LessonLearnerDrawingKind
  objectKey: string
  width: number
  height: number
  bytes: number
  updatedAt: Date
}

/** O desenho recente com a aula e o curso, para o responsável. */
export interface RecentLessonLearnerDrawing extends StoredLessonLearnerDrawing {
  lessonId: string
  lessonTitle: string
  courseTitle: string
}

export interface LessonLearnerDrawingRepository {
  /** O desenho do perfil na aula e tipo; `null` sem desenho. */
  findForLesson(
    profileId: string,
    lessonId: string,
    kind: LessonLearnerDrawingKind,
  ): Promise<StoredLessonLearnerDrawing | null>
  /**
   * Grava ou troca o desenho do perfil na aula e tipo. `replacedKey`: a chave do arquivo anterior
   * (quando era outro), para o BFF apagar.
   */
  upsert(input: {
    profileId: string
    lessonId: string
    kind: LessonLearnerDrawingKind
    objectKey: string
    width: number
    height: number
    bytes: number
    now: Date
  }): Promise<{ drawing: StoredLessonLearnerDrawing; replacedKey: string | null }>
  /** Os mais recentes do perfil, do mais novo para o mais antigo. */
  recentForProfile(profileId: string, limit: number): Promise<RecentLessonLearnerDrawing[]>
}
