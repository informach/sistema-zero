import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

/** A frase de retomada da conta adulta num curso (redesenho do Família, 12/12/2026). */
export interface AdultCourseNextStep {
  courseId: string
  lessonId: string | null
  text: string
  spoken: boolean
  updatedAt: Date
}

/**
 * Persistência da frase de retomada: só a conta adulta, uma linha por curso. Não confere licença
 * nem visibilidade (a aplicação decide); gravar de novo troca a frase.
 */
export interface AdultCourseNextStepRepository {
  get(context: LearningStorageContext, courseId: string): Promise<AdultCourseNextStep | null>
  put(
    context: LearningStorageContext,
    value: Omit<AdultCourseNextStep, 'updatedAt'>,
  ): Promise<AdultCourseNextStep>
  remove(context: LearningStorageContext, courseId: string): Promise<void>
}
