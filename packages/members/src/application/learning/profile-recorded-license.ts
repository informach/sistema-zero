import type { AccessAction, AccessDecision, ResourceRef } from '@sistemazero/core/access-rights'
import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  familyCourseSupplements,
  type GrantEvidence,
} from '../../domain/access-rights/access-facts'
import { archivedCreatorJourney, type Course } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { learningCoursePeriod } from '../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { AccessDecisionService } from '../access-rights/access-decision.service'
import { profileCourseCoverage } from './profile-course-coverage'

export interface ProfileRecordedLicenseAuthority {
  decisions: Pick<AccessDecisionService, 'decide'>
  rights: Pick<AccessRightsRepository, 'evidence'>
  inventory?: { profileEvidence(profileId: string): Promise<readonly GrantEvidence[]> }
}

/** A matrícula escolar/familiar cobre somente a concessão efetiva, nunca uma matrícula virtual. */
export async function readProfileRecordedLicense(
  authority: ProfileRecordedLicenseAuthority | undefined,
  context: Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>,
  course: Course,
  action: AccessAction,
  assertCurrent: () => number,
  restriction?: 'family_supplement',
) {
  if (!authority) throw new LearningIdentityUnavailableError()
  const resources: ResourceRef[] = [{ kind: 'course', courseId: course.id }]
  if (!archivedCreatorJourney(course) && course.origin === 'shared_journey')
    resources.push({ kind: 'journey', audience: 'kids' })
  for (const resource of resources) {
    const selection = { profileId: context.scope.identity.profileId, resource, action }
    const decision: AccessDecision = await authority.decisions.decide(
      context.scope.verifiedActor,
      selection,
      restriction,
    )
    assertCurrent()
    if (decision.status === 'temporarily_unavailable') throw new LearningIdentityUnavailableError()
    if (decision.status !== 'allowed') {
      if (decision.reason === 'policy_blocked' || decision.reason === 'admission_pending')
        throw new AccessDeniedError()
      continue
    }
    if (decision.authorizationVersion !== context.scope.authorizationVersion)
      throw new LearningIdentityUnavailableError()
    const all = await authority.rights.evidence(selection)
    const evidence =
      restriction === 'family_supplement'
        ? familyCourseSupplements(all, selection.profileId, context.scope.verifiedActor.familyId)
        : all
    const period = learningCoursePeriod(selection, decision, evidence, new Date(assertCurrent()))
    const coverage = profileCourseCoverage(
      selection.profileId,
      course,
      evidence,
      new Date(assertCurrent()),
      action,
    )
    if (!coverage && archivedCreatorJourney(course)) throw new AccessDeniedError()
    if (!coverage) throw new LearningIdentityUnavailableError()
    return {
      resource,
      decision,
      period,
      independent:
        (restriction === 'family_supplement' && coverage.directCourse) || coverage.independent,
    }
  }
  throw new AccessDeniedError()
}
