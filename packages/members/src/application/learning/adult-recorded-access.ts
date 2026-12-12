import type { CommerceAccessSource } from '@sistemazero/core/commerce'
import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import type { Course } from '../../domain/course/course'
import { isSchoolCourse } from '../../domain/course/course-distribution'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { LearningCoursePeriod } from '../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CapturedLearningStorage } from '../../domain/ports/learning-storage-provider.port'
import type { CheckAccessService } from '../access/check-access.service'
import type { AccessView, CourseAccessReason } from '../mappers/views'
import type { LearningAdultFamilyAccessService } from './learning-adult-family-access.service'
import type { LearningExecutionActor } from './learning-lesson-authorization'

type Result = {
  access: AccessView
  period: LearningCoursePeriod | null
  commerceAccessSource: CommerceAccessSource | null
  accessReason?: CourseAccessReason
  validUntil: number | null
}

/** Shared license union for course and lesson delivery; never fabricates an enrollment. */
export async function readAdultRecordedAccess(
  deps: {
    legacy: Pick<CheckAccessService, 'requireById'>
    family?: Pick<LearningAdultFamilyAccessService, 'readCourse'>
  },
  actor: LearningExecutionActor,
  course: Course,
  context: Exclude<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>,
  scope: Parameters<CheckAccessService['requireById']>[4],
  original: { assertCurrent(): number },
  captured: CapturedLearningStorage,
): Promise<Result> {
  const accountId =
    context.kind === 'adult_account' ? context.accountId : context.scope.session.accountId
  original.assertCurrent()
  let legacy: Awaited<ReturnType<CheckAccessService['requireById']>>
  try {
    legacy = await deps.legacy.requireById(
      accountId,
      course.id,
      false,
      accountId,
      scope,
      actor.session,
    )
  } catch (error) {
    if (!(error instanceof AccessDeniedError) || !deps.family || isSchoolCourse(course)) throw error
    if (course.modality === 'live') throw error
    const family = await deps.family.readCourse(actor, context, course, {
      ...captured,
      assertCurrent: () => {
        original.assertCurrent()
        return captured.assertCurrent()
      },
      remainingMs: () => {
        original.assertCurrent()
        return captured.remainingMs()
      },
    })
    original.assertCurrent()
    if (!family) throw error
    return {
      access: { accessType: 'course', expiresAt: family.period.endsAt },
      period: family.period,
      commerceAccessSource: null,
      accessReason: 'family-license',
      validUntil: family.validUntil,
    }
  }
  const now = original.assertCurrent(),
    state = legacy.entitlement.toSnapshot()
  if (legacy.course.id !== course.id || legacy.course.version !== course.version)
    throw new LearningIdentityUnavailableError()
  if (
    state.userId !== accountId ||
    state.status !== 'active' ||
    state.revokedAt ||
    !legacy.entitlement.isActiveAt(new Date(now))
  )
    throw new AccessDeniedError()
  return {
    access: { accessType: state.accessType, expiresAt: state.expiresAt?.toISOString() ?? null },
    period:
      state.expiresAt || state.snapshot.accessPolicy?.mode === 'lifetime'
        ? {
            startsAt: state.snapshot.accessStartsAt ?? state.grantedAt.toISOString(),
            endsAt: state.expiresAt?.toISOString() ?? null,
          }
        : null,
    commerceAccessSource: {
      entitlementId: state.id,
      sourceKind: state.sourceKind,
      sourceId: state.sourceId,
      subscriptionId: state.subscriptionId,
    },
    accessReason: legacy.accessReason,
    validUntil: state.expiresAt?.getTime() ?? null,
  }
}
