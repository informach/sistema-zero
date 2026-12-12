import { familyAdultLicenseCoverage } from '../../../domain/access-rights/family-adult-license'
import type { Course } from '../../../domain/course/course'
import { isSchoolCourse } from '../../../domain/course/course-distribution'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { INDEPENDENT_JOURNEY_COURSES } from '../../../domain/entitlement/independent-course-access'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import {
  ownedProfileCourseLicenseCoverage,
  ownedProfileCourseResources,
} from '../../../domain/learning/owned-profile-course-license'
import type { Database } from './db'
import { readFamilyAdultSourceEvidenceOn } from './family-adult-license.reader'
import { readOpenLearningLiveSeatsForReward } from './learning-live-lesson.reader'
import {
  readProfileGrantEvidenceOn,
  readProfileLicenseEvidenceOn,
} from './profile-license-evidence'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Same real sources are revalidated under source/grant locks at the reward effect. */
export async function assertNativeAdultRecordedCourseRewardOn(
  tx: Tx,
  context: LearningCreationContext,
  course: Pick<Course, 'id' | 'status' | 'origin' | 'destination' | 'modality'>,
  budget: () => Promise<void>,
) {
  const membership = context.familyMembership,
    accountId = context.adultSelfAccountId
  if (!accountId || isSchoolCourse(course) || course.modality === 'live')
    throw new AccessDeniedError()
  let profileUnavailable = false
  if (
    context.storage.kind === 'owned_learner_profile' &&
    context.identity.kind === 'learner_profile'
  ) {
    const profileId = context.identity.profileId
    for (const resource of ownedProfileCourseResources(course)) {
      const selection = { profileId, resource, action: 'read' as const },
        read = (lock: boolean) =>
          readProfileGrantEvidenceOn(
            tx,
            selection,
            () => context.assertCurrent(),
            budget,
            lock,
            context.familyDependency,
          ),
        evidence = await read(false),
        prepared = ownedProfileCourseLicenseCoverage(
          profileId,
          course,
          evidence,
          new Date(context.assertCurrent()),
        )
      if (prepared.state === 'unavailable') profileUnavailable = true
      if (prepared.state !== 'covered') continue
      const accepted = ownedProfileCourseLicenseCoverage(
        profileId,
        course,
        await read(true),
        new Date(context.assertCurrent()),
      )
      if (accepted.state !== 'covered') throw new NativeOwnGamificationUnavailableError()
      if (accepted.validUntil !== null)
        context.restrictUntil(new Date(accepted.validUntil).toISOString())
      return
    }
  }
  if (!membership) {
    if (profileUnavailable) throw new NativeOwnGamificationUnavailableError()
    throw new AccessDeniedError()
  }
  const resource = { kind: 'course' as const, courseId: course.id },
    sources = await readFamilyAdultSourceEvidenceOn(
      tx,
      membership,
      resource,
      () => context.assertCurrent(),
      budget,
      true,
    ),
    coverage = familyAdultLicenseCoverage(
      { accountId, resource, action: 'read', catalogPublished: course.status === 'published' },
      membership,
      sources,
      new Date(context.assertCurrent()),
    )
  if (coverage.state === 'unavailable' || (coverage.state !== 'covered' && profileUnavailable))
    throw new NativeOwnGamificationUnavailableError()
  if (coverage.state !== 'covered') throw new AccessDeniedError()
  if (coverage.validUntil !== null)
    context.restrictUntil(new Date(coverage.validUntil).toISOString())
}
/** Recorded school-origin profiles need the actual allocation again at the reward effect. */
export async function assertNativeRecordedCourseRewardOn(
  tx: Tx,
  context: LearningCreationContext,
  course: Pick<Course, 'id' | 'slug' | 'origin'>,
  budget: () => Promise<void>,
) {
  if (context.identity.kind !== 'learner_profile' || !context.requiresProfileAllocation)
    throw new AccessDeniedError()
  const resources = [
    { kind: 'course' as const, courseId: course.id },
    ...(course.origin === 'shared_journey'
      ? [{ kind: 'journey' as const, audience: 'kids' as const }]
      : []),
  ]
  for (const resource of resources) {
    const coverage = await readProfileLicenseEvidenceOn(
      tx,
      {
        profileId: context.identity.profileId,
        resource,
        action: 'read',
      },
      () => context.assertCurrent(),
      budget,
      true,
      context.familyDependency,
    )
    if (coverage.state === 'unavailable') throw new NativeOwnGamificationUnavailableError()
    if (coverage.state !== 'covered') continue
    if (coverage.validUntil !== null)
      context.restrictUntil(new Date(coverage.validUntil).toISOString())
    return {
      independent:
        INDEPENDENT_JOURNEY_COURSES.has(course.slug) &&
        coverage.grants.some((item) => item.grant.resource.kind === 'course'),
    }
  }
  throw new AccessDeniedError()
}
/** Só o ramo ao vivo, que já usa licença positiva + vaga. Recorded continua no guard V1. */
export async function assertNativeLiveCourseRewardOn(
  tx: Tx,
  context: LearningCreationContext,
  courseId: string,
  lessonIds: readonly string[],
  budget: () => Promise<void>,
) {
  if (context.identity.kind !== 'learner_profile') throw new AccessDeniedError()
  const profileId = context.identity.profileId
  const coverage = await readProfileLicenseEvidenceOn(
    tx,
    { profileId, resource: { kind: 'course', courseId }, action: 'read' },
    () => context.assertCurrent(),
    budget,
    true,
    context.familyDependency,
  )
  if (coverage.state === 'unavailable') throw new NativeOwnGamificationUnavailableError()
  if (coverage.state !== 'covered') throw new AccessDeniedError()
  if (coverage.validUntil !== null)
    context.restrictUntil(new Date(coverage.validUntil).toISOString())
  const seats = await readOpenLearningLiveSeatsForReward(
      tx,
      { profileId, courseId, now: new Date(context.assertCurrent()) },
      budget,
    ),
    byLesson = new Map(seats.map((seat) => [seat.lessonId, seat.endsAt]))
  if (!lessonIds.length || lessonIds.some((id) => !byLesson.has(id)))
    throw new AccessDeniedError('As vagas atuais não cobrem esta unidade.')
  for (const id of lessonIds) {
    const end = byLesson.get(id)
    if (!end) throw new AccessDeniedError()
    context.restrictUntil(end.toISOString())
  }
}
