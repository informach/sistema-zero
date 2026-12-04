import type { CourseHealthView } from '@sistemazero/core/course-health'
import type { LessonFactKind } from '../learning/legacy-lesson-fact-kind'

/** A Saúde do curso (melhoria do admin, Lote 11), já com o piso de privacidade aplicado. */
export interface CourseHealthReader {
  /** `null` quando o curso não existe. */
  read(courseId: string, now: Date): Promise<CourseHealthView | null>
}

/** Quem baixou cada material de uma aula; o registro nunca bloqueia o download. */
export interface MaterialDownloadLog {
  record(input: {
    lessonId: string
    courseId: string
    attachmentId: string
    userId: string
    /** Dono qualificado (Jornada única). */
    subjectKind: LessonFactKind
    at: Date
  }): Promise<void>
}
