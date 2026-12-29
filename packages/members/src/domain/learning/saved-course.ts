import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { type Course, isCourseAccessible } from '../course/course'
import { courseInLearningSpace } from './learning-space'

/** Quantas linhas a leitura da "Minha lista" varre antes de omitir as invisíveis e cortar. */
export const SAVED_COURSES_SCAN_LIMIT = 1000

export interface SavedCourseViewer {
  kind: LearningStorageIdentity['kind']
}

/**
 * Régua ÚNICA de "este sujeito enxerga o curso na Minha lista" (guardar, tirar e ler). Mesmo
 * espaço da classificação nativa: o perfil de estudo só os cursos Kids para crianças, o adulto
 * nunca esses; status `published`/`archived` (o do curso acessível) e só gravados (as oficinas ao
 * vivo não entram em listagem do aluno). Não diz nada sobre licença: guardar não concede acesso.
 */
export function isSavedCourseVisible(
  course: Pick<Course, 'status' | 'audience' | 'learner' | 'modality' | 'origin'>,
  viewer: SavedCourseViewer,
): boolean {
  if (!isCourseAccessible(course.status) || course.modality !== 'recorded') return false
  const childCourse = course.audience === 'kids' && course.learner === 'child'
  if (viewer.kind === 'learner_profile') return childCourse
  // O adulto guarda os dele e os da Jornada compartilhada (J7).
  return courseInLearningSpace(course, 'adult_account')
}
