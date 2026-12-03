import type { AccessAction } from '@sistemazero/core/access-rights'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { type Course, isCourseAccessible } from '../../domain/course/course'
import { CourseJourneyLockedError } from '../../domain/course/course.errors'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { EntitlementAccessUnavailableError } from '../../domain/entitlement/entitlement-access-definition'
import type { EntitlementReadModel } from '../../domain/entitlement/entitlement-read-model'
import { independentCourseAccessReason } from '../../domain/entitlement/independent-course-access'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'
import type { AccessShadowService } from '../access-rights/access-shadow.service'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import { resolveRecordedLearningOrigin } from './recorded-learning-origin'

/** Guarda V1 preservada durante a sombra. Origem comercial factual e sujeito de estudo têm funções distintas. */
export class LearnerLegacyRecordedAccessService {
  constructor(
    private readonly deps: {
      origin: LearnerLegacyAccessOriginAuthority
      entitlements: Pick<EntitlementRepository, 'resolveCourseAccess' | 'listActiveByUser'>
      courses: Pick<CourseRepository, 'findCourseById'>
      journey: Pick<KidsJourneyQueryService, 'courseState'>
      shadow: Pick<AccessShadowService, 'observeRecordedCourse'>
      clock: () => Date
    },
  ) {}
  /** Uma prova Auth para toda a coleção; matrícula e dados do aprendiz mantêm origens distintas. */
  async collection(input: LearningStorageContext) {
    const captured = captureLearningStorageWindow(input, this.deps.clock),
      origin = await resolveRecordedLearningOrigin(captured, this.deps.origin),
      accountId = origin.accountId,
      active = accountId
        ? await this.deps.entitlements.listActiveByUser(accountId, new Date(origin.assertCurrent()))
        : []
    origin.assertCurrent()
    const expected = new Map(active.map((item) => [item.id, item]))
    for (const item of active) {
      const state = item.toSnapshot()
      if (state.userId !== accountId || !item.isActiveAt(new Date(origin.assertCurrent())))
        throw new LearningIdentityUnavailableError()
    }
    return {
      active,
      accountId,
      context: origin.context,
      assertCurrent: origin.assertCurrent,
      observe: (courseId: string, allowed: boolean) =>
        this.deps.shadow.observeRecordedCourse(
          origin.context.scope.identity.profileId,
          courseId,
          allowed,
          'read',
        ),
      verify: async (selected: readonly EntitlementReadModel[]) => {
        origin.assertCurrent()
        if (!accountId) {
          if (selected.length) throw new LearningIdentityUnavailableError()
          return
        }
        const fresh = await this.deps.entitlements.listActiveByUser(
            accountId,
            new Date(origin.assertCurrent()),
          ),
          byId = new Map(fresh.map((item) => [item.id, item]))
        origin.assertCurrent()
        for (const selectedItem of selected) {
          const old = expected.get(selectedItem.id),
            next = byId.get(selectedItem.id),
            state = next?.toSnapshot()
          if (
            !old ||
            !next ||
            !state ||
            state.userId !== accountId ||
            state.version !== old.version ||
            !next.isActiveAt(new Date(origin.assertCurrent())) ||
            old.resolution.status !== 'active' ||
            next.resolution.status !== 'active' ||
            next.resolution.authority !== old.resolution.authority ||
            next.resolution.window.startsAt !== old.resolution.window.startsAt ||
            next.resolution.window.endsAt !== old.resolution.window.endsAt
          )
            throw new LearningIdentityUnavailableError()
        }
      },
    }
  }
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
    const origin = await resolveRecordedLearningOrigin(current, this.deps.origin),
      expected = origin.context.scope,
      accountId = origin.accountId,
      profileId = expected.identity.profileId
    let deadline = origin.deadline
    const assertCurrent = () => {
      const at = origin.assertCurrent()
      if (at >= deadline) throw new LearningIdentityUnavailableError()
      return at
    }
    const denied = (): never => {
      this.deps.shadow.observeRecordedCourse(profileId, course.id, false, action)
      throw new AccessDeniedError()
    }
    if (!accountId) return denied()
    const decision = await this.deps.entitlements.resolveCourseAccess(
      accountId,
      course.slug,
      new Date(assertCurrent()),
      { masterType: 'all_kids_courses' },
    )
    assertCurrent()
    if (decision.status === 'review') throw new EntitlementAccessUnavailableError()
    if (decision.status !== 'active') return denied()
    const { entitlement, window: accessWindow } = decision,
      source = entitlement.toSnapshot()
    if (source.userId !== accountId || !entitlement.isActiveAt(new Date(assertCurrent())))
      return denied()
    if (accessWindow.endsAt !== null) deadline = Math.min(deadline, Date.parse(accessWindow.endsAt))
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
    const refreshed = await this.deps.entitlements.resolveCourseAccess(
        accountId,
        course.slug,
        new Date(assertCurrent()),
        { masterType: 'all_kids_courses' },
      ),
      catalogue = await this.deps.courses.findCourseById(course.id)
    assertCurrent()
    if (refreshed.status === 'review') throw new EntitlementAccessUnavailableError()
    if (refreshed.status !== 'active') return denied()
    const latest = refreshed.entitlement,
      fresh = latest.toSnapshot()
    if (
      !catalogue ||
      catalogue.version !== course.version ||
      fresh.id !== source.id ||
      fresh.version !== source.version
    )
      throw new LearningIdentityUnavailableError()
    if (fresh.userId !== accountId || !latest.isActiveAt(new Date(assertCurrent()))) return denied()
    if (refreshed.window.endsAt !== null)
      deadline = Math.min(deadline, Date.parse(refreshed.window.endsAt))
    assertCurrent()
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
      accessWindow: refreshed.window,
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
