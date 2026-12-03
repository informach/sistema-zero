import type { ResourceRef } from '@sistemazero/core/access-rights'
import { ResourceRefSchema } from '@sistemazero/core/access-rights'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import type {
  ConversationDeliveryLifecycleRecord,
  LearningEventDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { and, eq, isNotNull, or } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import {
  type BroadcastEligibility,
  type BroadcastEligibilityReader,
  BroadcastEligibilityRequestSchema,
} from '../../../domain/conversations/broadcast-eligibility'
import {
  broadcastLegacyProfileRequests,
  captureBroadcastLegacyProfiles,
} from '../../../domain/conversations/broadcast-legacy-profiles'
import { captureConversationDeliveryLifecycle } from '../../../domain/conversations/conversation-delivery-lifecycle'
import { StaffConversationAuthorityUnavailableError } from '../../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../../domain/conversations/staff-recipient-directory'
import { type Course, isCourseAccessible } from '../../../domain/course/course'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../../domain/learning/learning-event-lifecycle'
import type { AccessRightsRepository } from '../../../domain/ports/access-rights-repository.port'
import type { CourseRepository } from '../../../domain/ports/course-repository.port'
import type { KidsJourneyOwner } from '../../../domain/ports/kids-journey-repository.port'
import type { LearningEventDeliveryLifecycleSource } from '../../../domain/ports/learning-event-delivery-lifecycle.port'
import type { LearningLiveLessonReader } from '../../../domain/ports/learning-live-lesson-reader.port'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { accessGrants, profileAllocations } from './schema'

/** Membership/licensing of a staff-selected audience only. Does not grant study or inspect parental controls. */
export class DrizzleBroadcastEligibilityReader implements BroadcastEligibilityReader {
  constructor(
    private readonly deps: {
      db: Database
      rights: Pick<AccessRightsRepository, 'evidence'>
      courses: Pick<CourseRepository, 'findCourseById' | 'findCoursesByIds'>
      journey: {
        courseState(
          owner: KidsJourneyOwner,
          ids: readonly string[],
        ): Promise<{ locks: ReadonlyMap<string, { locked: boolean }> }>
      }
      live: LearningLiveLessonReader
      eventLifecycle?: LearningEventDeliveryLifecycleSource
      clock: () => Date
    },
  ) {}
  async read(
    input: Parameters<BroadcastEligibilityReader['read']>[0],
    authority: Parameters<BroadcastEligibilityReader['read']>[1],
  ) {
    return withPrivateLearningStorage(async () => {
      const request = BroadcastEligibilityRequestSchema.parse(input),
        started = this.deps.clock().getTime()
      const closedFamilies = new Set<string>()
      let records: readonly ConversationDeliveryLifecycleRecord[],
        deadline: number,
        assertSource: () => unknown
      if (authority.kind === 'selection') {
        const current = captureStaffRecipientDirectory(
          authority.directory,
          { actor: authority.actor, query: authority.directory.request.query },
          this.deps.clock,
        )
        if (
          current.directory.records.length !== request.profileIds.length ||
          current.directory.records.some(
            (row, index) => row.profileId !== request.profileIds[index],
          )
        )
          throw new StaffConversationAuthorityUnavailableError()
        for (const record of current.directory.records)
          if (record.profile?.familyState === 'closed') closedFamilies.add(record.profileId)
        records = current.directory.records
        deadline = Date.parse(current.directory.operator.validUntil)
        assertSource = current.assertCurrent
      } else {
        const current = captureConversationDeliveryLifecycle(
          authority.lifecycle,
          {
            purpose: 'conversation_delivery',
            operationId: request.broadcastId,
            profileIds: request.profileIds,
          },
          this.deps.clock,
        )
        records = current.facts.records
        deadline = Date.parse(current.facts.validUntil)
        assertSource = current.assertCurrent
      }
      const legacyProfiles: LearningEventDeliveryLifecycle[] = []
      for (const expected of broadcastLegacyProfileRequests(request.broadcastId, records)) {
        if (!this.deps.eventLifecycle) throw new LearningEventDeliveryLifecycleUnavailableError()
        assertSource()
        legacyProfiles.push(await this.deps.eventLifecycle.read(expected))
      }
      const legacy = captureBroadcastLegacyProfiles(
        legacyProfiles,
        request.broadcastId,
        records,
        this.deps.clock,
      )
      deadline = Math.min(deadline, started + 2000, legacy.deadline)
      const assertCurrent = () => {
        assertSource()
        legacy.assertCurrent()
        const at = this.deps.clock().getTime()
        if (!Number.isFinite(at) || at < started || at >= deadline)
          throw new StaffConversationAuthorityUnavailableError()
        return at
      }
      const coverage = async (profileId: string, resource: ResourceRef) => {
        assertCurrent()
        const evidence = await this.deps.rights.evidence({ profileId, resource, action: 'read' }),
          result = licenseCoverage(
            { profileId, resource, action: 'read' },
            evidence,
            new Date(assertCurrent()),
          )
        if (result.state === 'unavailable') throw new StaffConversationAuthorityUnavailableError()
        if (result.state === 'covered' && result.validUntil !== null)
          deadline = Math.min(deadline, result.validUntil)
        assertCurrent()
        return result.state === 'covered'
      }
      const courseEligible = async (
        profile: NonNullable<ConversationDeliveryLifecycleRecord['profile']>,
        course: Course | null,
      ): Promise<BroadcastEligibility['records'][number]['state']> => {
        if (
          course?.audience !== 'kids' ||
          isParentsCourse(course) ||
          !isCourseAccessible(course.status)
        )
          return 'course_unavailable'
        if (await coverage(profile.profileId, { kind: 'course', courseId: course.id })) {
          if (course.modality === 'live') {
            const seats = await this.deps.live.open({
              profileId: profile.profileId,
              courseId: course.id,
              now: new Date(assertCurrent()),
            })
            assertCurrent()
            if (!seats.length) return 'license_ended'
            deadline = Math.min(deadline, ...seats.map((seat) => seat.endsAt.getTime()))
            return 'eligible'
          }
          return 'eligible'
        }
        if (
          course.modality !== 'recorded' ||
          !(await coverage(profile.profileId, { kind: 'journey', audience: 'kids' }))
        )
          return 'license_ended'
        const state = await this.deps.journey.courseState(
          { userId: profile.profileId, accountId: profile.creatorAccountSnapshotId },
          [course.id],
        )
        assertCurrent()
        return state.locks.get(course.id)?.locked ? 'learning_locked' : 'eligible'
      }
      const selectedCourse =
        request.audience.kind === 'course'
          ? await this.deps.courses.findCourseById(request.audience.courseId)
          : null
      const result: BroadcastEligibility['records'] = []
      for (const record of records) {
        assertCurrent()
        const profile = record.profile
        if (
          profile?.status !== 'active' ||
          profile.admissionState !== 'ready' ||
          (!profile.custody && !legacy.allowed.has(record.profileId)) ||
          closedFamilies.has(record.profileId) ||
          (request.audience.kind === 'student' && request.audience.profileId !== record.profileId)
        ) {
          result.push({ profileId: record.profileId, state: 'not_applicable' })
          continue
        }
        if (request.audience.kind === 'course') {
          result.push({
            profileId: record.profileId,
            state: await courseEligible(profile, selectedCourse),
          })
          continue
        }
        if (await coverage(profile.profileId, { kind: 'journey', audience: 'kids' })) {
          result.push({ profileId: record.profileId, state: 'eligible' })
          continue
        }
        const rows = await this.deps.db
          .select({ resource: accessGrants.resource })
          .from(accessGrants)
          .leftJoin(
            profileAllocations,
            and(
              eq(profileAllocations.sourceKind, accessGrants.sourceKind),
              eq(profileAllocations.sourceId, accessGrants.sourceId),
              eq(profileAllocations.profileId, profile.profileId),
              eq(profileAllocations.state, 'active'),
            ),
          )
          .where(
            or(
              and(
                eq(accessGrants.beneficiaryKind, 'profile'),
                eq(accessGrants.beneficiaryId, profile.profileId),
              ),
              isNotNull(profileAllocations.id),
            ),
          )
          .limit(1001)
        if (rows.length > 1000) throw new StaffConversationAuthorityUnavailableError()
        const ids = new Set<string>()
        for (const row of rows) {
          const resource = ResourceRefSchema.safeParse(row.resource)
          if (!resource.success) throw new StaffConversationAuthorityUnavailableError()
          if (resource.data.kind === 'course') ids.add(resource.data.courseId)
        }
        const courses = await this.deps.courses.findCoursesByIds([...ids])
        let state: BroadcastEligibility['records'][number]['state'] = 'license_ended'
        for (const course of courses) {
          const current = await courseEligible(profile, course)
          if (current === 'eligible') {
            state = current
            break
          }
          if (current === 'course_unavailable' || current === 'learning_locked') state = current
        }
        result.push({ profileId: record.profileId, state })
      }
      assertCurrent()
      return {
        source: 'members-broadcast-license-v1' as const,
        request,
        records: result,
        ...(legacyProfiles.length ? { legacyProfiles } : {}),
        checkedAt: new Date(started).toISOString(),
        validUntil: new Date(deadline).toISOString(),
      }
    })
  }
}
