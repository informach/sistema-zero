import type {
  CourseNextStepKind,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'

/**
 * Uma anotação da conta adulta num curso (redesenho do Família, 12/12/2026). Mesa da família,
 * lote 4 (16/12/2026): `onde_parei` (a frase de retomada de sempre, `adult_course_next_steps`) ou
 * `ideia` (a ideia para casa, `adult_course_home_ideas`, com `doneAt`). Uma de cada por curso.
 */
export interface AdultCourseNextStep {
  kind: CourseNextStepKind
  courseId: string
  lessonId: string | null
  text: string
  spoken: boolean
  updatedAt: Date
  /** Só a ideia é marcada como feita; o `onde_parei` é sempre `null`. */
  doneAt: Date | null
}

export interface AdultCourseNextStepWrite {
  /** Sem tipo é o `onde_parei` (as rotas de antes). */
  kind?: CourseNextStepKind
  courseId: string
  lessonId: string | null
  text: string
  spoken: boolean
}

/**
 * Persistência das anotações: só a conta adulta, uma linha por curso e tipo. Não confere licença
 * nem visibilidade (a aplicação decide); gravar de novo troca a frase (a ideia volta a por fazer).
 */
export interface AdultCourseNextStepRepository {
  get(
    context: LearningStorageContext,
    courseId: string,
    kind?: CourseNextStepKind,
  ): Promise<AdultCourseNextStep | null>
  put(
    context: LearningStorageContext,
    value: AdultCourseNextStepWrite,
  ): Promise<AdultCourseNextStep>
  remove(
    context: LearningStorageContext,
    courseId: string,
    kind?: CourseNextStepKind,
  ): Promise<void>
  /** As anotações da conta em todos os cursos: até `limit` de cada tipo, as mais recentes antes. */
  list(context: LearningStorageContext, limit: number): Promise<AdultCourseNextStep[]>
  /** Marca (ou desmarca) a ideia do curso como feita; `null` quando não há ideia. */
  setIdeaDone(
    context: LearningStorageContext,
    courseId: string,
    done: boolean,
  ): Promise<AdultCourseNextStep | null>
}
