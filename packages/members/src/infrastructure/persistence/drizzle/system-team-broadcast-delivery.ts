import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'
import { ConversationDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  ConversationDeliveryLifecycleUnavailableError,
  captureConversationDeliveryLifecycle,
} from '../../../domain/conversations/conversation-delivery-lifecycle'
import type {
  SystemTeamBroadcastCancellation,
  SystemTeamBroadcastDeliveryResult,
  SystemTeamBroadcastProfile,
} from '../../../domain/conversations/system-team-broadcast'
import { SystemTeamBroadcastConflictError } from '../../../domain/conversations/system-team-broadcast'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { assertConversationHistoryImported } from './conversation-history-import-fence'
import type { Database } from './db'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  learningConversations as conversations,
  learningConversationMessages as messages,
  systemTeamBroadcastRecipients as recipients,
} from './schema'
import {
  broadcastManifest,
  readBroadcast,
  readBroadcastRecipient,
} from './system-team-broadcast-record'
import { transientSqlFailure } from './transient-sql-failure'

function cancellation(
  snapshot: SystemTeamBroadcastProfile,
  actual: SystemTeamBroadcastProfile | null,
  canonical: typeof canonicalLearnerProfiles.$inferSelect | undefined,
): SystemTeamBroadcastCancellation | null {
  if (!canonical || canonical.deletedAt) return 'profile_erased'
  if (!actual) return 'profile_missing'
  if (actual.status === 'archived') return 'profile_archived'
  if (actual.admissionState !== 'ready') return 'admission_pending'
  if (
    actual.creatorAccountSnapshotId !== snapshot.creatorAccountSnapshotId ||
    actual.createdAt !== snapshot.createdAt ||
    canonical.creatorAccountSnapshotId !== snapshot.creatorAccountSnapshotId
  )
    return 'identity_changed'
  if (!actual.custody || canonicalJson(actual.custody) !== canonicalJson(snapshot.custody))
    return 'custody_changed'
  return null
}

/** HTTP facts were captured before SQL. A current source response never substitutes a confirmed ledger purpose. */
export class DrizzleSystemTeamBroadcastDelivery {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async deliver(
    input: ConversationDeliveryLifecycle,
    requestInput: ConversationDeliveryLifecycleRequest,
  ) {
    const request = ConversationDeliveryLifecycleRequestSchema.parse(requestInput),
      current = captureConversationDeliveryLifecycle(input, request, this.clock),
      actual = new Map(current.facts.records.map((row) => [row.profileId, row.profile])),
      ids = request.profileIds
    try {
      return await this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, Date.parse(current.facts.validUntil) - current.assertCurrent())}ms`},true)`,
        )
        const initial = await tx
          .select()
          .from(recipients)
          .where(
            and(
              eq(recipients.broadcastId, request.operationId),
              inArray(recipients.profileId, ids),
            ),
          )
        if (initial.length !== ids.length) throw new SystemTeamBroadcastConflictError()
        const snapshots = new Map(
            initial.map((row) => [row.profileId, readBroadcastRecipient(row)]),
          ),
          broadcast = await readBroadcast(tx, request.operationId, false)
        // No row/ledger lock precedes the shared account/profile order used by erasure.
        for (const id of [
          ...new Set([
            broadcast.actorId,
            ...[...snapshots.values()].map((row) => row.creatorAccountSnapshotId),
          ]),
        ].sort()) {
          current.assertCurrent()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
          )
        }
        const canonical = new Map<string, typeof canonicalLearnerProfiles.$inferSelect>()
        for (const id of [...ids].sort()) {
          current.assertCurrent()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${id}`},0))`,
          )
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${id}`},0))`,
          )
          const [row] = await tx
            .select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, id))
            .for('update')
          if (row) canonical.set(id, row)
        }
        const locked = await readBroadcast(tx, request.operationId),
          manifest = await broadcastManifest(tx, locked)
        if (
          !locked.confirmation ||
          !locked.confirmedAt ||
          locked.state === 'draft' ||
          locked.confirmation.expectedManifestHash !== manifest.hash ||
          locked.confirmation.expectedRecipients !== manifest.count
        )
          throw new SystemTeamBroadcastConflictError()
        const targets = await tx
          .select()
          .from(recipients)
          .where(
            and(
              eq(recipients.broadcastId, request.operationId),
              inArray(recipients.profileId, ids),
            ),
          )
          .orderBy(asc(recipients.profileId))
          .for('update')
        if (targets.length !== ids.length) throw new SystemTeamBroadcastConflictError()
        const [authorRemoved] = await tx
            .select()
            .from(accountDeletionFences)
            .where(eq(accountDeletionFences.accountId, locked.actorId)),
          result: SystemTeamBroadcastDeliveryResult[] = []
        for (const target of targets) {
          current.assertCurrent()
          const key = and(
              eq(recipients.broadcastId, request.operationId),
              eq(recipients.profileId, target.profileId),
            ),
            snapshot = readBroadcastRecipient(target)
          if (target.status !== 'pending') {
            result.push({
              profileId: target.profileId,
              status: target.status,
              reason: target.cancellationReason,
            })
            continue // Receipt is historical. Never check/adopt/recreate a removed destination.
          }
          const reason =
            locked.state === 'cancelled'
              ? 'cancelled_by_author'
              : authorRemoved
                ? 'author_removed'
                : cancellation(
                    snapshot,
                    actual.get(target.profileId) ?? null,
                    canonical.get(target.profileId),
                  )
          if (reason) {
            await tx
              .update(recipients)
              .set({ status: 'cancelled', cancellationReason: reason })
              .where(key)
            result.push({ profileId: target.profileId, status: 'cancelled', reason })
            continue
          }
          await assertConversationHistoryImported(tx)
          const at = new Date(current.assertCurrent())
          // Stable random IDs belong to the accepted target. A collision is an error, never adoption.
          await tx.insert(conversations).values({
            id: target.conversationId,
            subjectKind: 'learner_profile',
            subjectId: target.profileId,
            creatorAccountSnapshotId: snapshot.creatorAccountSnapshotId,
            audience: 'kids',
            scopeKey: 'profile',
            contextType: 'general',
            contextRef: null,
            broadcastId: locked.id,
            workflowStatus: 'waiting_student',
            lastMessageSequence: 1,
            studentReadSequence: 0,
            courseId:
              locked.command.audience.kind === 'course' ? locked.command.audience.courseId : null,
            lessonId: null,
            title: locked.command.title,
            lastMessageAt: at,
            createdAt: at,
          })
          await tx.insert(messages).values({
            id: target.messageId,
            conversationId: target.conversationId,
            sequence: 1,
            authorRole: 'teacher',
            authorId: locked.actorId,
            authorName: locked.command.authorName,
            body: locked.command.body,
            spoken: false,
            helpContext: null,
            request: {
              purpose: 'system_team_broadcast_delivery_v1',
              broadcastId: locked.id,
              profileId: target.profileId,
              messageId: target.messageId,
            },
            createdAt: at,
          })
          await tx.update(recipients).set({ status: 'delivered', deliveredAt: at }).where(key)
          result.push({ profileId: target.profileId, status: 'delivered', reason: null })
        }
        current.assertCurrent()
        return result
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new ConversationDeliveryLifecycleUnavailableError()
      throw cause
    }
  }
}
