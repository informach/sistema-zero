import type { HubAccessCheckRequest, HubAccessFacts } from '@sistemazero/core/hub-access'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { FamilyAdultLicenseSnapshot } from '../../domain/access-rights/family-adult-license'
import { isCourseAccessible } from '../../domain/course/course'
import { isSchoolCourse } from '../../domain/course/course-distribution'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { profileCourseCoverage } from '../learning/profile-course-coverage'
import type { HubAccessReadSession } from './hub-access-read.port'
import { projectHubCommunities } from './hub-community-projection'

export const EMPTY_ACCOUNT_HUB_ACCESS: HubAccessFacts = Object.freeze({
  granted: Object.freeze([]),
  communities: Object.freeze([]),
  profileSpaces: Object.freeze([]),
  hasMaster: false,
  hasMasterKids: false,
  fullPlan: false,
  familyTier: null,
  clube: null,
  liveMural: 'unavailable',
})

/** Financial membership grants no ownership. The caller first resolves P/A/D in Auth. */
export async function readAccountHubAccess(
  context: Exclude<CurrentLearningActorContext, { kind: 'learner_profile' }>,
  request: HubAccessCheckRequest,
  session: HubAccessReadSession,
  window: { validUntil: string; assertCurrent(): number },
): Promise<{ access: HubAccessFacts; validUntil: number }> {
  const current = () => {
    context.assertCurrent()
    return window.assertCurrent()
  }
  current()
  const positive = session.positive,
    facts = context.familyMembership
  if (!positive || !facts) throw new LearningIdentityUnavailableError()
  const membership = {
    facts,
    window: { checkedAt: context.checkedAt, validUntil: window.validUntil },
  }
  const family = facts.memberships.length
    ? await positive.family?.(membership)
    : FamilyAdultLicenseSnapshot.capture(membership, [])
  current()
  if (!family) throw new LearningIdentityUnavailableError()
  const profileId =
      context.kind === 'owned_learner_profile' ? context.identity.profileId : undefined,
    evidence = profileId ? await positive.profileEvidence(profileId) : []
  current()
  const courses = request.courseRefs.length ? await positive.coursesBySlugs(request.courseRefs) : []
  current()
  if (courses.some((course) => !request.courseRefs.includes(course.slug)))
    throw new LearningIdentityUnavailableError()
  const eligible = courses.filter(
    (course) =>
      isCourseAccessible(course.status) &&
      course.modality === 'recorded' &&
      !isSchoolCourse(course),
  )
  const familyCourses = family.projectCourses(
    context.authorizerAccountId,
    eligible,
    new Date(current()),
  )
  if (familyCourses.state === 'unavailable') throw new LearningIdentityUnavailableError()
  const granted = new Set<string>()
  let validUntil = Infinity
  for (const course of eligible) {
    const own = profileId
        ? profileCourseCoverage(profileId, course, evidence, new Date(current()))?.coverage
        : null,
      shared = own ?? familyCourses.courses.get(course.id)
    if (!shared) continue
    granted.add(course.slug)
    if (shared.validUntil !== null) validUntil = Math.min(validUntil, shared.validUntil)
  }
  const communities = projectHubCommunities(request, current, (resource, action) => {
    const own = profileId
      ? licenseCoverage({ profileId, resource, action }, evidence, new Date(current()))
      : null
    if (own?.state === 'covered') return own
    const shared = family.coverage(
      { accountId: context.authorizerAccountId, resource, action },
      new Date(current()),
    )
    if (shared.state === 'covered') return shared
    if (own?.state === 'unavailable') throw new LearningIdentityUnavailableError()
    return shared
  })
  validUntil = Math.min(validUntil, communities.validUntil)
  if (current() >= validUntil) throw new LearningIdentityUnavailableError()
  return {
    access: {
      ...EMPTY_ACCOUNT_HUB_ACCESS,
      granted: [...granted].sort(),
      profileSpaces: communities.profileSpaces,
    },
    validUntil,
  }
}
