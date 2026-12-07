import type { JourneyLevelSlug } from './catalog'
import type { CreatorCoursePlacement } from './creator-curriculum'

export const AI_APPS_MIN_LEVEL: JourneyLevelSlug = 'hacker'
export const FREE_CREATION_MIN_LEVEL: JourneyLevelSlug = 'coder'
export const THREE_D_CREATION_MIN_LEVEL: JourneyLevelSlug = 'explorer'

/** Structural family vocabulary; the Kids policy capabilities decide acquired bands. */
export type MoldaToolBand = 'basic' | 'intermediate' | 'professional'

/** Os limiares antigos dos postos por ferramenta (o vocabulário `CreativeToolId` das telas). */
export const CREATIVE_TOOL_LEVELS = {
  'estudio-completo': FREE_CREATION_MIN_LEVEL,
  pinta: FREE_CREATION_MIN_LEVEL,
  pensa: AI_APPS_MIN_LEVEL,
  molda: THREE_D_CREATION_MIN_LEVEL,
} as const
export type CreativeToolId = keyof typeof CREATIVE_TOOL_LEVELS

export interface JourneyCourseMilestones {
  completed: boolean
  showcased: boolean
}

export interface JourneyCourse {
  curriculum?: CreatorCoursePlacement | null
  careerSlot?: number | null
  careerLock?: { locked: boolean }
  milestones?: JourneyCourseMilestones
  continueLessonId: string | null
  progress: { completedLessons: number; totalLessons: number }
}

export type CourseJourneyState =
  | 'locked'
  | 'content-unavailable'
  | 'publish'
  | 'continue'
  | 'start'
  | 'review'

/** Earned milestones are permanent; adding lessons or bonus courses cannot revoke them. */
export function journeyCourseQualified(course: {
  curriculum?: CreatorCoursePlacement | null
  careerSlot?: number | null
  milestones?: JourneyCourseMilestones
}): boolean {
  return Boolean(
    course.milestones?.completed &&
      (course.curriculum || typeof course.careerSlot !== 'number' || course.milestones.showcased),
  )
}

export function courseJourneyState(course: JourneyCourse): CourseJourneyState {
  if (course.careerLock?.locked) return 'locked'
  if (course.curriculum && course.milestones?.completed) return 'review'
  if (
    typeof course.careerSlot === 'number' &&
    course.milestones?.completed &&
    !course.milestones.showcased
  )
    return 'publish'
  if (course.progress.totalLessons === 0) return 'content-unavailable'
  if (course.progress.completedLessons >= course.progress.totalLessons) return 'review'
  return course.continueLessonId !== null || course.progress.completedLessons > 0
    ? 'continue'
    : 'start'
}

/** Server-ordered courses break ties; foundation publication is the first prerequisite. */
export function nextJourneyCourse<T extends JourneyCourse>(courses: readonly T[]): T | null {
  const creatorCourses = courses.filter(
    (course) => course.curriculum && ['continue', 'start'].includes(courseJourneyState(course)),
  )
  if (creatorCourses.length) {
    const priority: Record<CreatorCoursePlacement['role'], number> = {
      base2d: 0,
      base3d: 1,
      mission: 2,
      power: 3,
      'mastery-nucleus': 4,
      'mastery-workshop': 5,
      'mastery-project': 6,
      extra: 7,
    }
    return (
      creatorCourses.find((course) => courseJourneyState(course) === 'continue') ??
      [...creatorCourses].sort(
        (a, b) => priority[a.curriculum!.role] - priority[b.curriculum!.role],
      )[0] ??
      null
    )
  }
  const pending = courses.filter((course) => courseJourneyState(course) === 'publish')
  return (
    pending.find((course) => course.careerSlot === 1) ??
    pending[0] ??
    courses.find((course) => courseJourneyState(course) === 'continue') ??
    courses.find((course) => courseJourneyState(course) === 'start') ??
    null
  )
}
