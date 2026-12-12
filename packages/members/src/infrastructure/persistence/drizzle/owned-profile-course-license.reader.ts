import { canonicalJson } from '@sistemazero/core/creations'
import { sql } from 'drizzle-orm'
import type { Course } from '../../../domain/course/course'
import { isSchoolCourse } from '../../../domain/course/course-distribution'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { LearningCourseLicenseCoverage } from '../../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import {
  OwnedProfileCourseLicenseSnapshot,
  ownedProfileCourseLicenseCoverage,
  ownedProfileCourseResources,
} from '../../../domain/learning/owned-profile-course-license'
import type { CapturedLearningStorage } from '../../../domain/ports/learning-storage-provider.port'
import type { OwnedProfileCourseLicenseReader } from '../../../domain/ports/owned-profile-course-license-reader.port'
import { readProfileGrantEvidenceBatchOn } from './access-rights.repository'
import type { Database } from './db'

interface OwnedProfileLicenseSource {
  context: LearningCreationContext
  profileId: string
  at(): number
  remainingMs(): number
}
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Current ownership and the actual profile allocation; no adult-family seat or Study actor. */
export class DrizzleOwnedProfileCourseLicenseReader implements OwnedProfileCourseLicenseReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private current(capture: CapturedLearningStorage): OwnedProfileLicenseSource | null {
    capture.assertCurrent()
    const source = capture.currentActor
    if (
      capture.context.kind !== 'owned_learner_profile' ||
      source?.kind !== 'owned_learner_profile' ||
      source.frames.kind !== 'owned_learner_profile' ||
      canonicalJson(source.frames.ownership) !== canonicalJson(capture.context.scope)
    )
      return null
    const context = LearningCreationContext.capture(source, this.clock),
      originalEnd = capture.context.executionWindow?.validUntil
    if (!originalEnd) throw new LearningIdentityUnavailableError()
    context.restrictBy({ validUntil: originalEnd, assertCurrent: capture.assertCurrent })
    const at = () => {
      capture.assertCurrent()
      return context.assertCurrent()
    }
    return {
      context,
      profileId: source.identity.profileId,
      at,
      remainingMs: () =>
        Math.min(capture.remainingMs(), source.remainingMs, Date.parse(context.validUntil) - at()),
    }
  }

  private transaction<T>(
    current: OwnedProfileLicenseSource,
    read: (tx: Tx, budget: () => Promise<void>) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(
      async (tx) => {
        const budget = async () => {
          const remaining = Math.floor(current.remainingMs())
          if (remaining <= 0) throw new LearningIdentityUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          current.at()
        }
        const result = await read(tx, budget)
        current.at()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async read(
    capture: CapturedLearningStorage,
    course: Course,
  ): Promise<LearningCourseLicenseCoverage> {
    const current = this.current(capture)
    if (!current) return { state: 'unavailable' }
    if (course.modality !== 'recorded' || isSchoolCourse(course)) return { state: 'not_covered' }
    const { profileId, context, at } = current
    return this.transaction<LearningCourseLicenseCoverage>(current, async (tx, budget) => {
      const resources = ownedProfileCourseResources(course)
      let unavailable = false
      for (const resource of resources) {
        const all = await readProfileGrantEvidenceBatchOn(
            tx,
            [profileId],
            budget,
            context.familyDependency,
            resource,
          ),
          evidence = all.get(profileId)
        if (!evidence) throw new LearningIdentityUnavailableError()
        const coverage = ownedProfileCourseLicenseCoverage(
          profileId,
          course,
          evidence,
          new Date(at()),
        )
        if (coverage.state === 'unavailable') unavailable = true
        if (coverage.state !== 'covered') continue
        at()
        return {
          ...coverage,
          validUntil: Math.min(coverage.validUntil ?? Infinity, Date.parse(context.validUntil)),
        }
      }
      at()
      return { state: unavailable ? 'unavailable' : 'not_covered' }
    })
  }

  async capture(capture: CapturedLearningStorage) {
    const current = this.current(capture)
    if (!current) throw new LearningIdentityUnavailableError()
    const snapshot = await this.transaction(current, async (tx, budget) => {
      const all = await readProfileGrantEvidenceBatchOn(
        tx,
        [current.profileId],
        budget,
        current.context.familyDependency,
      )
      const evidence = all.get(current.profileId)
      if (!evidence) throw new LearningIdentityUnavailableError()
      const snapshot = OwnedProfileCourseLicenseSnapshot.capture(current.profileId, evidence)
      if (!snapshot) throw new LearningIdentityUnavailableError()
      return snapshot
    })
    return {
      snapshot,
      validUntil: Date.parse(current.context.validUntil),
      assertCurrent: current.at,
    }
  }
}
