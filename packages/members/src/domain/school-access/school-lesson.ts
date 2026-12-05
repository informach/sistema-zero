import { schoolTabletCompletion as coreSchoolTabletCompletion } from '@sistemazero/core/institutions'
import type { LessonWithContent } from '../course/course'

type TabletSection = Parameters<typeof coreSchoolTabletCompletion>[1][number]

/**
 * C2 (Sistema Zero Escola): se a aula conclui no tablet da escola. A régua mora no core
 * (`schoolTabletCompletion`), a mesma do aviso da atividade no tablet (K3); aqui ela recebe a aula
 * do catálogo. A trava genérica do E6 saiu: a regra real da aula decide no gravador nativo.
 */
export function schoolTabletCompletion(
  lesson: Pick<LessonWithContent, 'blocks'>,
  sections: readonly TabletSection[],
): boolean {
  return coreSchoolTabletCompletion(lesson.blocks, sections)
}
