import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import { archivedCreatorJourney, type Course } from '../../domain/course/course'
import { INDEPENDENT_JOURNEY_COURSES } from '../../domain/entitlement/independent-course-access'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'

export function profileCourseCoverage(
  profileId: string,
  course: Course,
  evidence: readonly GrantEvidence[],
  at: Date,
  action: AccessAction = 'read',
) {
  const resources: ResourceRef[] = [{ kind: 'course', courseId: course.id }]
  if (!archivedCreatorJourney(course) && course.origin === 'shared_journey')
    resources.push({ kind: 'journey', audience: 'kids' })
  for (const resource of resources) {
    const coverage = licenseCoverage({ profileId, resource, action }, evidence, at)
    if (coverage.state === 'unavailable') throw new LearningIdentityUnavailableError()
    if (coverage.state === 'covered') {
      // A consulta por curso também encontra o catálogo. Só a licença do curso é individual.
      const directCourse = coverage.grants.some((item) => item.grant.resource.kind === 'course')
      if (archivedCreatorJourney(course) && !directCourse) return null
      return {
        resource,
        coverage,
        directCourse,
        independent: INDEPENDENT_JOURNEY_COURSES.has(course.slug) && directCourse,
      }
    }
  }
  return null
}
