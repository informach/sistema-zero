import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { archivedCreatorJourney, type Course, isCourseAccessible } from '../course/course'
import { courseInLearningSpace } from './learning-space'

/** Quantas linhas a leitura da "Minha lista" varre antes de omitir as invisíveis e cortar. */
export const SAVED_COURSES_SCAN_LIMIT = 1000

export interface SavedCourseViewer {
  kind: LearningStorageIdentity['kind']
}

/** A edição anterior só aparece na compra. Salvar um curso nunca concede acesso. */
export function isSavedCourseVisible(
  course: Pick<Course, 'status' | 'audience' | 'learner' | 'modality' | 'origin'> &
    Partial<Pick<Course, 'metadata'>>,
  viewer: SavedCourseViewer,
): boolean {
  if (
    archivedCreatorJourney(course) ||
    !isCourseAccessible(course.status) ||
    course.modality !== 'recorded'
  )
    return false
  const childCourse = course.audience === 'kids' && course.learner === 'child'
  if (viewer.kind === 'learner_profile') return childCourse
  // O adulto guarda os dele e os da Jornada compartilhada (J7).
  return courseInLearningSpace(course, 'adult_account')
}
