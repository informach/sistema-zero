import {assertGeneralParticipation} from './general-participation'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import { randomUUID } from 'node:crypto'
import { and, count, eq, inArray, isNull, sql } from 'drizzle-orm'
import { ThreadNotFoundError } from '../../../domain/hub-errors'
import type {
  ReactionRepository,
  ReactionSummaryItem,
  ReactionTarget,
} from '../../../domain/ports/reaction-repository.port'
import type { ContentMutationScope } from '../../../domain/ports/thread-repository.port'
import { lockContentTarget } from './content-lock'
import type { Database } from './db'
import { reactions } from './schema'
import { withGeneralHubOperation } from './general-subject-context'
import { assertHubSubjectUser, HubSubjectClassificationRequiredError } from '../../../domain/identity/hub-general-context'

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
    const current=assertHubSubjectUser(context,userId).context
    await withGeneralHubOperation(this.db,current,userId,async work => {
      const {tx,subject,budget}=work
      if(!scope)throw new ThreadNotFoundError()
      // O escopo foi resolvido e travado; a participação usa o canal real do alvo.
      const thread=await lockContentTarget(tx,target,targetId,scope)
      if(!thread)throw new ThreadNotFoundError()
      await assertGeneralParticipation(work,current,thread.channelId,'react')
      await budget()
      await tx.insert(reactions).values({id:randomUUID(),targetType:target,targetId,userId,emoji,createdAt:now,
        subjectKind:subject.subjectKind,creatorAccountSnapshotId:subject.creatorAccountSnapshotId,subjectCreatedAt:subject.subjectCreatedAt}).onConflictDoNothing()
      const [stored] = await tx.select().from(reactions).where(and(eq(reactions.targetType,target),eq(reactions.targetId,targetId),eq(reactions.userId,userId),eq(reactions.subjectKind,subject.subjectKind),eq(reactions.emoji,emoji)))
      if(!stored || stored.creatorAccountSnapshotId!==subject.creatorAccountSnapshotId || stored.subjectCreatedAt!==subject.subjectCreatedAt) throw new HubSubjectClassificationRequiredError()
    })
  }

  async remove(target:ReactionTarget,targetId:string,userId:string,emoji:string,scope?:ContentMutationScope,context?:HubActorIdentityContext):Promise<boolean> {
    return withGeneralHubOperation(this.db,context,userId,async ({tx,subject,budget})=>{
      if(!scope || !(await lockContentTarget(tx,target,targetId,scope))) throw new ThreadNotFoundError()
      await budget()
      const rows=await tx.delete(reactions).where(and(eq(reactions.targetType,target),eq(reactions.targetId,targetId),eq(reactions.userId,userId),eq(reactions.subjectKind,subject.subjectKind),eq(reactions.creatorAccountSnapshotId,subject.creatorAccountSnapshotId),subject.subjectCreatedAt===null?isNull(reactions.subjectCreatedAt):eq(reactions.subjectCreatedAt,subject.subjectCreatedAt),eq(reactions.emoji,emoji))).returning({id:reactions.id})
      return rows.length>0
    })
  }

  async summarize(
    target: ReactionTarget,
    targetIds: string[],
    userId: string,
    context?: HubActorIdentityContext,
  ): Promise<Map<string, ReactionSummaryItem[]>> {
    const owner = context ? assertHubSubjectUser(context,userId).subject : null
    const result = new Map<string, ReactionSummaryItem[]>()
    if (targetIds.length === 0) return result
    const rows = await this.db
      .select({
        targetId: reactions.targetId,
        emoji: reactions.emoji,
        count: count(),
        reactedByMe: owner ? sql<boolean>`bool_or(${reactions.userId}=${userId} and ${reactions.subjectKind}=${owner.subjectKind} and ${reactions.creatorAccountSnapshotId}=${owner.creatorAccountSnapshotId} and ${reactions.subjectCreatedAt} is not distinct from ${owner.subjectCreatedAt})` : sql<boolean>`false`,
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
    context?.assertCurrent()
    return result
  }
}
