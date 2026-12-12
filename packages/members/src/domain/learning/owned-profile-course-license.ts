import type { ResourceRef } from '@sistemazero/core/access-rights'
import { licenseCoverage } from '../access-rights/access-decision'
import type { GrantEvidence } from '../access-rights/access-facts'
import type { Course } from '../course/course'
import { isSchoolCourse } from '../course/course-distribution'
import {
  type LearningCourseLicenseCoverage,
  learningCoursePeriodForCoverage,
} from './learning-course-period'

export type OwnedProfileCourse = Pick<
  Course,
  'id' | 'status' | 'origin' | 'destination' | 'modality'
>

export function ownedProfileCourseResources(course: OwnedProfileCourse): readonly ResourceRef[] {
  if (course.modality !== 'recorded' || isSchoolCourse(course)) return []
  return [
    { kind: 'course', courseId: course.id },
    ...(course.origin === 'shared_journey'
      ? [{ kind: 'journey' as const, audience: 'kids' as const }]
      : []),
  ]
}

/** Ownership grants no institutional delegation. A catalog grant needs current publication. */
export function ownedProfileCourseLicenseCoverage(
  profileId: string,
  course: OwnedProfileCourse,
  evidence: readonly GrantEvidence[],
  at: Date,
): LearningCourseLicenseCoverage {
  const eligible = evidence.filter(
    (item) =>
      item.grant.beneficiary.kind !== 'institution' &&
      item.grant.source.kind !== 'institution_link' &&
      item.grant.source.kind !== 'institution_contract' &&
      (course.status === 'published' || item.grant.resource.kind !== 'digital_catalog'),
  )
  let unavailable = false
  for (const resource of ownedProfileCourseResources(course)) {
    const coverage = licenseCoverage({ profileId, resource, action: 'read' }, eligible, at)
    if (coverage.state === 'unavailable') unavailable = true
    if (coverage.state === 'covered')
      return { ...coverage, period: learningCoursePeriodForCoverage(coverage) }
  }
  return { state: unavailable ? 'unavailable' : 'not_covered' }
}
