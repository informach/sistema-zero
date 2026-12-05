import type {
  LessonCurriculumRef,
  LessonCurriculumRefView,
} from '@sistemazero/core/learning/curriculum-refs'

/** E6: as referências da BNCC de cada aula (`null` = a aula não existe). */
export interface LessonCurriculumRefsRepository {
  list(lessonId: string): Promise<LessonCurriculumRefView[] | null>
  /** A2: as referências de várias aulas de uma vez (a aula sem referência fica fora do mapa). */
  listMany(lessonIds: readonly string[]): Promise<Map<string, LessonCurriculumRefView[]>>
  replace(
    lessonId: string,
    refs: readonly LessonCurriculumRef[],
    updatedBy: string,
    now: Date,
  ): Promise<LessonCurriculumRefView[] | null>
}
