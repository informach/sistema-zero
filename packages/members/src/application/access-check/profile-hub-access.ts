import type { HubAccessCheckRequest, HubAccessFacts } from '@sistemazero/core/hub-access'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { profileCourseCoverage } from '../learning/profile-course-coverage'
import type { HubAccessReadSession } from './hub-access-read.port'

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
    const covered = profileCourseCoverage(profileId, course, evidence, new Date(current()), 'read')
    if (!covered) continue
    granted.push(course.slug)
    if (covered.coverage.validUntil !== null)
      validUntil = Math.min(validUntil, covered.coverage.validUntil)
  }
  const profileSpaces = (request.communityTargets ?? []).map((target) => {
    const resource = { kind: 'community' as const, spaceId: target.spaceId, institutionId: null }
    const read = licenseCoverage(
      { profileId, resource, action: 'read' },
      evidence,
      new Date(current()),
    )
    const publish = licenseCoverage(
      { profileId, resource, action: 'publish' },
      evidence,
      new Date(current()),
    )
    if (read.state === 'unavailable' || publish.state === 'unavailable')
      throw new LearningIdentityUnavailableError()
    for (const covered of [read, publish])
      if (covered.state === 'covered' && covered.validUntil !== null)
        validUntil = Math.min(validUntil, covered.validUntil)
    return {
      spaceId: target.spaceId,
      readRefs: read.state === 'covered' ? target.readRefs : [],
      publishRefs:
        read.state === 'covered' && publish.state === 'covered' ? target.publishRefs : [],
    }
  })
  if (current() >= validUntil) throw new LearningIdentityUnavailableError()
  return {
    access: {
      granted: [...new Set(granted)].sort(),
      communities: [],
      profileSpaces,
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
