import { schoolTabletCompletion as coreSchoolTabletCompletion } from '@sistemazero/core/institutions'
import { playbackLessonStructure } from '@sistemazero/core/learning'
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

/**
 * Revisão do C2: a mesma conta a partir da estrutura GUARDADA da aula (como o catálogo a publica),
 * para o cartão da professora (A3) e para a leitura da aula do crachá. Nunca a partir da vista do
 * aluno, que tira a intenção das partes, o critério das partes trancadas e os blocos fora do
 * alcance.
 */
export function schoolLessonTabletCompletion(
  lesson: Pick<LessonWithContent, 'id' | 'title' | 'blocks'>,
  stored: Parameters<typeof playbackLessonStructure>[1],
): boolean {
  return schoolTabletCompletion(lesson, playbackLessonStructure(lesson, stored).sections)
}
