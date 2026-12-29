import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import {
  type AdminLearningInspectionFrame,
  captureAdminLearningInspection,
} from '../../../domain/learning/admin-learning-inspection'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import {
  type AdminLearningHistoryFilter,
  AdminLearningHistoryFilterSchema,
  type AdminLearningHistoryReader,
} from '../../../domain/ports/admin-learning-history-reader.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import {
  certificateReadColumns,
  certificateRecord,
  learningCertificateRecord,
} from './certificate-store'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  canonicalLearnerProfiles,
  certificatesIssued,
  courseRatings,
  courses,
  learningCourseRatings,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

function displayFilter(filter: AdminLearningHistoryFilter) {
  return and(
    filter.audience ? eq(courses.audience, filter.audience) : undefined,
    filter.learner ? eq(courses.learner, filter.learner) : undefined,
  )
}

/** Leitura administrativa própria; não materializa, classifica, emite ou premia o alvo. */
export class DrizzleAdminLearningHistoryReader implements AdminLearningHistoryReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private async run<T>(
    frame: AdminLearningInspectionFrame,
    work: (
      tx: Transaction,
      identity: LearningStorageIdentity,
      budget: () => Promise<void>,
    ) => Promise<T>,
  ) {
    const current = captureAdminLearningInspection(frame, this.clock)
    const result = await withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Math.ceil(current.deadline - current.assertCurrent()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true), set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            current.assertCurrent()
          }
          await budget()
          await assertAdultNamespaceOpen(tx, current.frame.request.actor.userId)
          const identity = current.identity
          await budget()
          if (identity.kind === 'adult_account')
            await assertAdultNamespaceOpen(tx, identity.accountId)
          else {
            const [profile] = await tx
              .select()
              .from(canonicalLearnerProfiles)
              .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
            if (!profile) throw new LearningSubjectClassificationRequiredError()
            if (
              profile.deletedAt ||
              profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
            )
              throw new LearnerProfileConflictError()
          }
          current.assertCurrent()
          const result = await work(tx, identity, budget)
          current.assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
    current.assertCurrent()
    return result
  }
  ratings(frame: AdminLearningInspectionFrame, input: AdminLearningHistoryFilter) {
    const filter = AdminLearningHistoryFilterSchema.parse(input)
    return this.run(frame, async (tx, identity, budget) => {
      await budget()
      const owner = learningSubjectCoordinates(identity),
        after = filter.after,
        rows = await tx
          .select({
            id: learningCourseRatings.id,
            userId: learningCourseRatings.subjectId,
            creator: learningCourseRatings.creatorAccountSnapshotId,
            courseId: learningCourseRatings.courseId,
            ratingHalf: learningCourseRatings.ratingHalf,
            comment: learningCourseRatings.comment,
            feedbackAnswers: learningCourseRatings.feedbackAnswers,
            createdAt: learningCourseRatings.createdAt,
            updatedAt: learningCourseRatings.updatedAt,
            courseRef: courses.slug,
            courseTitle: courses.title,
            cursorAt: sql<string>`to_char(${learningCourseRatings.updatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(learningCourseRatings)
          .leftJoin(courses, eq(courses.id, learningCourseRatings.courseId))
          .where(
            and(
              eq(learningCourseRatings.subjectKind, identity.kind),
              eq(learningCourseRatings.subjectId, owner.userId),
              displayFilter(filter),
              after
                ? sql`(${learningCourseRatings.updatedAt},${learningCourseRatings.id}) < (${after.at}::timestamptz,${after.id}::uuid)`
                : undefined,
            ),
          )
          .orderBy(desc(learningCourseRatings.updatedAt), desc(learningCourseRatings.id))
          .limit(101)
      if (rows.some((row) => row.creator !== owner.accountId))
        throw new LearningSubjectClassificationRequiredError()
      await budget()
      const legacy = await tx
          .select({ id: courseRatings.id })
          .from(courseRatings)
          .where(eq(courseRatings.userId, owner.userId))
          .limit(1),
        page = rows.slice(0, 100),
        last = page.at(-1)
      return {
        items: page.map(({ creator: _creator, cursorAt: _cursor, ...row }) => row),
        nextCursor: rows.length > 100 && last ? { at: last.cursorAt, id: last.id } : null,
        legacyState: legacy.length ? ('classification_pending' as const) : ('known' as const),
      }
    })
  }
  certificates(frame: AdminLearningInspectionFrame, input: AdminLearningHistoryFilter) {
    const filter = AdminLearningHistoryFilterSchema.parse(input)
    return this.run(frame, async (tx, identity, budget) => {
      await budget()
      const owner = learningSubjectCoordinates(identity),
        after = filter.after,
        rows = await tx
          .select({
            ...certificateReadColumns,
            cursorAt: sql<string>`to_char(${certificatesIssued.issuedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(certificatesIssued)
          .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
          .where(
            and(
              eq(certificatesIssued.subjectKind, identity.kind),
              eq(certificatesIssued.userId, owner.userId),
              displayFilter(filter),
              after
                ? sql`(${certificatesIssued.issuedAt},${certificatesIssued.id}) < (${after.at}::timestamptz,${after.id}::uuid)`
                : undefined,
            ),
          )
          .orderBy(desc(certificatesIssued.issuedAt), desc(certificatesIssued.id))
          .limit(101)
      for (const row of rows) learningCertificateRecord(row, identity)
      await budget()
      const legacy = await tx
          .select({ id: certificatesIssued.id })
          .from(certificatesIssued)
          .where(
            and(
              eq(certificatesIssued.userId, owner.userId),
              isNull(certificatesIssued.subjectKind),
            ),
          )
          .limit(1),
        page = rows.slice(0, 100),
        last = page.at(-1)
      const items = page.map((row) => {
        learningCertificateRecord(row, identity)
        return certificateRecord(row)
      })
      return {
        items,
        nextCursor: rows.length > 100 && last ? { at: last.cursorAt, id: last.id } : null,
        legacyState: legacy.length ? ('classification_pending' as const) : ('known' as const),
      }
    })
  }
}
