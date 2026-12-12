import { canonicalJson } from '@sistemazero/core/creations'
import { sql } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import type { Course } from '../../../domain/course/course'
import { isSchoolCourse } from '../../../domain/course/course-distribution'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import {
  type LearningCourseLicenseCoverage,
  learningCoursePeriodForCoverage,
} from '../../../domain/learning/learning-course-period'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { CapturedLearningStorage } from '../../../domain/ports/learning-storage-provider.port'
import type { OwnedProfileCourseLicenseReader } from '../../../domain/ports/owned-profile-course-license-reader.port'
import { readProfileGrantEvidenceBatchOn } from './access-rights.repository'
import type { Database } from './db'

/** Current ownership and the actual profile allocation; no adult-family seat or Study actor. */
export class DrizzleOwnedProfileCourseLicenseReader implements OwnedProfileCourseLicenseReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(
    capture: CapturedLearningStorage,
    course: Course,
  ): Promise<LearningCourseLicenseCoverage> {
    capture.assertCurrent()
    const source = capture.currentActor
    if (
      capture.context.kind !== 'owned_learner_profile' ||
      source?.kind !== 'owned_learner_profile' ||
      source.frames.kind !== 'owned_learner_profile' ||
      canonicalJson(source.frames.ownership) !== canonicalJson(capture.context.scope)
    )
      return { state: 'unavailable' }
    if (course.modality !== 'recorded' || isSchoolCourse(course)) return { state: 'not_covered' }
    const context = LearningCreationContext.capture(source, this.clock),
      originalEnd = capture.context.executionWindow?.validUntil
    if (!originalEnd) throw new LearningIdentityUnavailableError()
    context.restrictBy({ validUntil: originalEnd, assertCurrent: capture.assertCurrent })
    const at = () => {
      capture.assertCurrent()
      return context.assertCurrent()
    }
    return this.db.transaction<LearningCourseLicenseCoverage>(
      async (tx) => {
        const budget = async () => {
          const now = at(),
            remaining = Math.floor(
              Math.min(
                capture.remainingMs(),
                source.remainingMs,
                Date.parse(context.validUntil) - now,
              ),
            )
          if (remaining <= 0) throw new LearningIdentityUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          at()
        }
        const profileId = source.identity.profileId,
          resources = [
            { kind: 'course' as const, courseId: course.id },
            ...(course.origin === 'shared_journey'
              ? [{ kind: 'journey' as const, audience: 'kids' as const }]
              : []),
          ]
        let unavailable = false
        for (const resource of resources) {
          const all = await readProfileGrantEvidenceBatchOn(
              tx,
              [profileId],
              budget,
              context.familyDependency,
              resource,
            ),
            evidence = (all.get(profileId) ?? []).filter(
              (item) =>
                item.grant.beneficiary.kind !== 'institution' &&
                item.source.kind !== 'institution_link' &&
                item.source.kind !== 'institution_contract' &&
                (course.status === 'published' || item.grant.resource.kind !== 'digital_catalog'),
            )
          const coverage = licenseCoverage(
            { profileId, resource, action: 'read' },
            evidence,
            new Date(at()),
          )
          if (coverage.state === 'unavailable') unavailable = true
          if (coverage.state !== 'covered') continue
          const period = learningCoursePeriodForCoverage(coverage)
          at()
          return {
            ...coverage,
            period,
            validUntil: Math.min(coverage.validUntil ?? Infinity, Date.parse(context.validUntil)),
          }
        }
        at()
        return { state: unavailable ? 'unavailable' : 'not_covered' }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
