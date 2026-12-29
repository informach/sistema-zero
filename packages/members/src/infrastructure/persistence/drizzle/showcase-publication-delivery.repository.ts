import { eq, sql } from 'drizzle-orm'
import type { ShowcasePublicationRepository } from '../../../application/learning/apply-showcase-publication.service'
import {
  AcceptedShowcasePublicationScope,
  ShowcasePublicationDeliveryConflictError,
} from '../../../domain/learning/showcase-publication-delivery'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
import { awardLearningEvents } from './learning-award'
import { showcasePublicationReceipts } from './showcase-publication-delivery.schema'

export class DrizzleShowcasePublicationRepository implements ShowcasePublicationRepository {
  constructor(private readonly db: Database) {}
  async apply(scope: AcceptedShowcasePublicationScope) {
    if (!(scope instanceof AcceptedShowcasePublicationScope))
      throw new ShowcasePublicationDeliveryConflictError()
    scope.assertCurrent()
    return this.db.transaction(async (tx) => {
      const fact = scope.fact,
        identity = scope.identity
      const budget = async () => {
        const remaining = Math.max(1, Math.ceil(scope.deadline - scope.assertCurrent()))
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        scope.assertCurrent()
      }
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`showcase-publication:${fact.threadId}`},0))`,
      )
      await budget()
      const [previous] = await tx
        .select()
        .from(showcasePublicationReceipts)
        .where(eq(showcasePublicationReceipts.threadId, fact.threadId))
      if (previous) {
        if (previous.factHash !== fact.factHash)
          throw new ShowcasePublicationDeliveryConflictError()
        scope.assertCurrent()
        return { state: previous.state }
      }
      await lockCanonicalSubject(tx, identity, budget)
      const at = new Date(scope.assertCurrent())
      if (!scope.ended) {
        if (identity.kind === 'learner_profile') {
          const birth = fact.subject.subjectCreatedAt
          if (birth === null) throw new ShowcasePublicationDeliveryConflictError()
          const admitted = await lockExistingCanonicalLearnerProfile(
            tx,
            identity.creatorAccountSnapshotId === null
              ? { ...identity, authCreatedAtUTC6: birth }
              : identity,
            {},
            budget,
          )
          if (!admitted) throw new ShowcasePublicationDeliveryConflictError()
        }
        await awardLearningEvents(
          tx,
          identity,
          [{ sourceType: 'course_showcased', sourceId: fact.courseId, amount: 0 }],
          at,
          budget,
        )
      }
      const state: 'applied' | 'ignored_subject_ended' = scope.ended
        ? 'ignored_subject_ended'
        : 'applied'
      await budget()
      await tx.insert(showcasePublicationReceipts).values({
        threadId: fact.threadId,
        factHash: fact.factHash,
        subjectKind: identity.kind,
        subjectId: fact.subject.subjectId,
        creatorAccountSnapshotId: fact.subject.creatorAccountSnapshotId,
        ...(await institutionalSubjectOriginOn(tx, identity)),
        subjectCreatedAt: fact.subject.subjectCreatedAt,
        courseId: fact.courseId,
        state,
        completedAt: at,
      })
      scope.assertCurrent()
      return { state }
    })
  }
}
