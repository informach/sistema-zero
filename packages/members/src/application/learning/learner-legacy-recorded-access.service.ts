import type { AccessAction } from '@sistemazero/core/access-rights'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { LearnerLegacyAccessOriginScopeSchema } from '@sistemazero/core/learning-identity/legacy-access-origin'
import { type Course, isCourseAccessible } from '../../domain/course/course'
import { CourseJourneyLockedError } from '../../domain/course/course.errors'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { independentCourseAccessReason } from '../../domain/entitlement/independent-course-access'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'
import type { AccessShadowService } from '../access-rights/access-shadow.service'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'

/** Guarda V1 preservada durante a sombra. Origem comercial factual e sujeito de estudo têm funções distintas. */
export class LearnerLegacyRecordedAccessService {
  constructor(
    private readonly deps: {
      origin: LearnerLegacyAccessOriginAuthority
      entitlements: Pick<
        EntitlementRepository,
        'findActiveForCourse' | 'listActiveByUser' | 'findById'
      >
      courses: Pick<CourseRepository, 'findCourseById'>
      journey: Pick<KidsJourneyQueryService, 'courseState'>
      shadow: Pick<AccessShadowService, 'observeRecordedCourse'>
      clock: () => Date
    },
  ) {}
  async read(input: LearningStorageContext, courseInput: Course, action: AccessAction = 'read') {
    const current = captureLearningStorageWindow(input, this.deps.clock),
      context = current.context,
      course = structuredClone(courseInput)
    if (
      context.kind !== 'learner_profile' ||
      course.audience !== 'kids' ||
      course.modality !== 'recorded' ||
      isParentsCourse(course) ||
      !isCourseAccessible(course.status)
    )
      throw new AccessDeniedError()
    let deadline = current.deadline,
      last = current.started.getTime()
    const assertCurrent = () => {
      const at = current.assertCurrent()
      if (at < last || at >= deadline) throw new LearningIdentityUnavailableError()
      last = at
      return at
    }
    const parsed = LearnerLegacyAccessOriginScopeSchema.safeParse(
      await this.deps.origin.read({
        purpose: 'learner_legacy_access_origin',
        actor: context.scope.actor,
      }),
    )
    assertCurrent()
    if (!parsed.success) throw new LearningIdentityUnavailableError()
    const proof = parsed.data,
      expected = context.scope
    if (
      proof.request.actor.userId !== expected.actor.userId ||
      proof.request.actor.profileId !== expected.actor.profileId ||
      proof.request.actor.sessionId !== expected.actor.sessionId
    )
      throw new LearningIdentityUnavailableError()
    if (proof.state !== 'resolved') throw new AccessDeniedError()
    if (
      proof.identity.profileId !== expected.identity.profileId ||
      proof.identity.creatorAccountSnapshotId !== expected.identity.creatorAccountSnapshotId ||
      proof.authorizationVersion !== expected.authorizationVersion ||
      (proof.family?.familyId ?? null) !== expected.verifiedActor.familyId ||
      Date.parse(proof.checkedAt) > assertCurrent()
    )
      throw new LearningIdentityUnavailableError()
    deadline = Math.min(deadline, Date.parse(proof.validUntil))
    assertCurrent()
    const accountId = proof.family?.legacyAccountId,
      profileId = expected.identity.profileId
    const denied = (): never => {
      this.deps.shadow.observeRecordedCourse(profileId, course.id, false, action)
      throw new AccessDeniedError()
    }
    if (!accountId) return denied()
    const entitlement = await this.deps.entitlements.findActiveForCourse(
      accountId,
      course.slug,
      new Date(assertCurrent()),
      { masterType: 'all_kids_courses' },
    )
    assertCurrent()
    if (!entitlement) return denied()
    const source = entitlement.toSnapshot()
    if (
      source.userId !== accountId ||
      source.status !== 'active' ||
      source.revokedAt ||
      !entitlement.isActiveAt(new Date(assertCurrent()))
    )
      return denied()
    if (source.expiresAt) deadline = Math.min(deadline, source.expiresAt.getTime())
    assertCurrent()
    const active = await this.deps.entitlements.listActiveByUser(
        accountId,
        new Date(assertCurrent()),
      ),
      direct = independentCourseAccessReason(course.slug, active, new Date(assertCurrent())),
      state = await this.deps.journey.courseState(
        { userId: profileId, accountId: expected.identity.creatorAccountSnapshotId },
        [course.id],
      ),
      lock = state.locks.get(course.id)
    assertCurrent()
    const latest = await this.deps.entitlements.findById(source.id),
      catalogue = await this.deps.courses.findCourseById(course.id)
    assertCurrent()
    if (
      !latest ||
      latest.toSnapshot().version !== source.version ||
      !catalogue ||
      catalogue.version !== course.version
    )
      throw new LearningIdentityUnavailableError()
    const fresh = latest.toSnapshot()
    if (
      fresh.userId !== accountId ||
      fresh.status !== 'active' ||
      fresh.revokedAt ||
      !latest.isActiveAt(new Date(assertCurrent()))
    )
      return denied()
    if (!direct && lock?.locked && lock.reason) {
      this.deps.shadow.observeRecordedCourse(profileId, course.id, false, action)
      throw new CourseJourneyLockedError(
        lock.reason,
        lock.requiredLevel,
        state.courseContexts.get(course.id),
      )
    }
    const checkedAt = current.started.toISOString(),
      validUntil = new Date(deadline).toISOString()
    this.deps.shadow.observeRecordedCourse(profileId, course.id, true, action)
    assertCurrent()
    return {
      course,
      entitlement: latest,
      accessReason: direct ?? ('journey' as const),
      curriculum: state.courseContexts.get(course.id),
      checkedAt,
      validUntil,
      assertCurrent,
      context: LearningStorageContextSchema.parse({
        ...context,
        executionWindow: { checkedAt, validUntil },
      }),
    }
  }
}
