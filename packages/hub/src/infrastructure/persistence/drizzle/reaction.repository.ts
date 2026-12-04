import { randomUUID } from 'node:crypto'
import { and, count, eq, inArray, isNull, sql } from 'drizzle-orm'
import { ThreadNotFoundError } from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  assertHubSubjectUser,
  HubSubjectClassificationRequiredError,
} from '../../../domain/identity/hub-general-context'
import type {
  ReactionRepository,
  ReactionSummaryItem,
  ReactionTarget,
} from '../../../domain/ports/reaction-repository.port'
import type { ContentMutationScope } from '../../../domain/ports/thread-repository.port'
import { assertCommunityAgreementOn } from './community-agreements.repository'
import { lockContentTarget } from './content-lock'
import type { Database } from './db'
import { assertGeneralTargetVisible } from './general-content-visibility'
import { assertGeneralParticipation } from './general-participation'
import { withGeneralHubOperation } from './general-subject-context'
import { reactions } from './schema'

export class DrizzleReactionRepository implements ReactionRepository {
  constructor(private readonly db: Database) {}

  async add(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    now: Date,
    scope?: ContentMutationScope,
    context?: HubActorIdentityContext,
  ): Promise<void> {
    const current = assertHubSubjectUser(context, userId).context
    await withGeneralHubOperation(this.db, current, userId, async (work) => {
      const { tx, subject, budget } = work
      if (!scope) throw new ThreadNotFoundError()
      // O escopo foi resolvido e travado; a participação usa o canal real do alvo.
      const thread = await lockContentTarget(tx, target, targetId, scope)
      if (!thread) throw new ThreadNotFoundError()
      await assertGeneralTargetVisible(work, current, thread, target, targetId)
      await assertGeneralParticipation(work, current, thread.channelId, 'react')
      await assertCommunityAgreementOn(work, current, thread.channelId)
      await budget()
      await tx
        .insert(reactions)
        .values({
          id: randomUUID(),
          targetType: target,
          targetId,
          userId,
          emoji,
          createdAt: now,
          subjectKind: subject.subjectKind,
          creatorAccountSnapshotId: subject.creatorAccountSnapshotId,
          subjectCreatedAt: subject.subjectCreatedAt,
        })
        .onConflictDoNothing()
      const [stored] = await tx
        .select()
        .from(reactions)
        .where(
          and(
            eq(reactions.targetType, target),
            eq(reactions.targetId, targetId),
            eq(reactions.userId, userId),
            eq(reactions.subjectKind, subject.subjectKind),
            eq(reactions.emoji, emoji),
          ),
        )
      if (
        !stored ||
        stored.creatorAccountSnapshotId !== subject.creatorAccountSnapshotId ||
        stored.subjectCreatedAt !== subject.subjectCreatedAt
      )
        throw new HubSubjectClassificationRequiredError()
    })
  }

  async remove(
    target: ReactionTarget,
    targetId: string,
    userId: string,
    emoji: string,
    scope?: ContentMutationScope,
    context?: HubActorIdentityContext,
  ): Promise<boolean> {
    const current = assertHubSubjectUser(context, userId).context
    return withGeneralHubOperation(this.db, current, userId, async (work) => {
      const { tx, subject, budget } = work
      const thread = scope ? await lockContentTarget(tx, target, targetId, scope) : null
      if (!thread) throw new ThreadNotFoundError()
      await assertGeneralTargetVisible(work, current, thread, target, targetId)
      await budget()
      const rows = await tx
        .delete(reactions)
        .where(
          and(
            eq(reactions.targetType, target),
            eq(reactions.targetId, targetId),
            eq(reactions.userId, userId),
            eq(reactions.subjectKind, subject.subjectKind),
            eq(reactions.creatorAccountSnapshotId, subject.creatorAccountSnapshotId),
            subject.subjectCreatedAt === null
              ? isNull(reactions.subjectCreatedAt)
              : eq(reactions.subjectCreatedAt, subject.subjectCreatedAt),
            eq(reactions.emoji, emoji),
          ),
        )
        .returning({ id: reactions.id })
      return rows.length > 0
    })
  }

  async summarize(
    target: ReactionTarget,
    targetIds: string[],
    userId: string,
    context?: HubActorIdentityContext,
  ): Promise<Map<string, ReactionSummaryItem[]>> {
    if (context)
      return withGeneralHubOperation(this.db, context, userId, async (scope) => {
        await scope.budget()
        return this.readSummary(scope.tx, target, targetIds, userId, scope.subject)
      })
    return this.readSummary(this.db, target, targetIds, userId, null)
  }
  private async readSummary(
    store: Pick<Database, 'select'>,
    target: ReactionTarget,
    targetIds: string[],
    userId: string,
    owner: import('../../../domain/identity/hub-general-context').HubSubjectSnapshot | null,
  ): Promise<Map<string, ReactionSummaryItem[]>> {
    const result = new Map<string, ReactionSummaryItem[]>()
    if (targetIds.length === 0) return result
    const rows = await store
      .select({
        targetId: reactions.targetId,
        emoji: reactions.emoji,
        count: count(),
        reactedByMe: owner
          ? sql<boolean>`bool_or(${reactions.userId}=${userId} and ${reactions.subjectKind}=${owner.subjectKind} and ${reactions.creatorAccountSnapshotId}=${owner.creatorAccountSnapshotId} and ${reactions.subjectCreatedAt} is not distinct from ${owner.subjectCreatedAt})`
          : sql<boolean>`false`,
      })
      .from(reactions)
      .where(and(eq(reactions.targetType, target), inArray(reactions.targetId, targetIds)))
      .groupBy(reactions.targetId, reactions.emoji)
      .orderBy(reactions.targetId)
    for (const r of rows) {
      const list = result.get(r.targetId) ?? []
      list.push({ emoji: r.emoji, count: Number(r.count), reactedByMe: Boolean(r.reactedByMe) })
      result.set(r.targetId, list)
    }
    return result
  }
}
