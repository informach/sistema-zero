import type {
  LessonCurriculumRef,
  LessonCurriculumRefView,
} from '@sistemazero/core/learning/curriculum-refs'

/** E6: as referências da BNCC de cada aula (`null` = a aula não existe). */
export interface LessonCurriculumRefsRepository {
  list(lessonId: string): Promise<LessonCurriculumRefView[] | null>
  replace(
    lessonId: string,
    refs: readonly LessonCurriculumRef[],
    updatedBy: string,
    now: Date,
  ): Promise<LessonCurriculumRefView[] | null>
}
