import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

/** Um curso na "Minha lista" do próprio sujeito de estudo (marcador privado, sem acesso). */
export interface LearningSavedCourse {
  courseId: string
  savedAt: Date
}

/**
 * Persistência por sujeito nativo (`subject_kind`, `subject_id`, criador histórico), como a
 * classificação nativa. Não confere licença: a aplicação decide se o curso é visível ao sujeito e
 * a persistência só reconfere a publicação do curso sob a trava.
 */
export interface LearningSavedCourseRepository {
  /** Mais novos primeiro (`saved_at desc`, `course_id`), no máximo `limit` linhas. */
  list(context: LearningStorageContext, limit: number): Promise<LearningSavedCourse[]>
  /** Idempotente: guardar de novo devolve a linha existente com o primeiro `savedAt`. */
  save(context: LearningStorageContext, courseId: string): Promise<LearningSavedCourse>
  /** Idempotente: tirar o que não estava guardado não falha. */
  remove(context: LearningStorageContext, courseId: string): Promise<void>
}
