import type { HubAccessCheckRequest, HubAccessFacts } from '@sistemazero/core/hub-access'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { isCourseAccessible } from '../../domain/course/course'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { profileCourseCoverage } from '../learning/profile-course-coverage'
import type { HubAccessReadSession } from './hub-access-read.port'
import { projectHubCommunities } from './hub-community-projection'

/** Exact profile allocations; a community grant is projected only onto its own persisted space. */
export async function readProfileHubAccess(
  profileId: string,
  request: HubAccessCheckRequest,
  session: HubAccessReadSession,
  current: () => number,
): Promise<{ access: HubAccessFacts; validUntil: number }> {
  const positive = session.positive
  if (!positive) throw new LearningIdentityUnavailableError()
  const evidence = await positive.profileEvidence(profileId)
  current()
  const courses = request.courseRefs.length ? await positive.coursesBySlugs(request.courseRefs) : []
  current()
  const controls = await session.controls.forChild(profileId)
  current()
  let validUntil = Infinity
  const granted: string[] = []
  for (const course of courses) {
    if (!request.courseRefs.includes(course.slug)) throw new LearningIdentityUnavailableError()
    if (!isCourseAccessible(course.status)) continue
    const covered = profileCourseCoverage(profileId, course, evidence, new Date(current()), 'read')
    if (!covered) continue
    granted.push(course.slug)
    if (covered.coverage.validUntil !== null)
      validUntil = Math.min(validUntil, covered.coverage.validUntil)
  }
  const communities = projectHubCommunities(request, current, (resource, action) =>
    licenseCoverage({ profileId, resource, action }, evidence, new Date(current())),
  )
  validUntil = Math.min(validUntil, communities.validUntil)
  if (current() >= validUntil) throw new LearningIdentityUnavailableError()
  return {
    access: {
      granted: [...new Set(granted)].sort(),
      communities: [],
      profileSpaces: communities.profileSpaces,
      hasMaster: false,
      hasMasterKids: false,
      fullPlan: false,
      familyTier: null,
      clube: controls.clube,
      liveMural: 'unavailable',
    },
    validUntil,
  }
}
