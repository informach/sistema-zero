import { eq, sql } from 'drizzle-orm'
import { captureConversationDeliveryLifecycle } from '../../domain/conversations/conversation-delivery-lifecycle'
import type { ConversationDeliveryLifecycleSource } from '../../domain/ports/conversation-delivery-lifecycle.port'
import type { HelpConversationWriter } from '../../domain/ports/support-routing.port'
import { stableJson } from '../../domain/shared/stable-json'
import {
  HelpAcceptedLearningSourceSchema,
  helpErrors,
  isDeliverableRoute,
} from '../../domain/support-routing/support-route'
import { lockExistingCanonicalLearnerProfile } from '../persistence/drizzle/canonical-learner-profile'
import { assertCanonicalConversationSource } from '../persistence/drizzle/conversation-source-control'
import type { Database } from '../persistence/drizzle/db'
import { postLearningConversationInTransaction } from '../persistence/drizzle/learning-conversation.repository'
import { withPrivateLearningStorage } from '../persistence/drizzle/private-learning-storage'
import { helpRequests } from '../persistence/drizzle/schema'
import {
  completeHelpRequestDeliveryInTransaction,
  toHelpRequestRecord,
} from '../persistence/drizzle/support-routing.repository'

/** The accepted ledger authorizes this one delivery; current facts never recapture its identity. */
export function createHelpConversationWriter(deps: {
  db: Database
  lifecycle: ConversationDeliveryLifecycleSource
  clock: () => Date
}): HelpConversationWriter {
  return {
    deliver(requestId) {
      return withPrivateLearningStorage(async () => {
        const [candidate] = await deps.db
          .select()
          .from(helpRequests)
          .where(eq(helpRequests.id, requestId))
        if (!candidate) throw helpErrors.notFound()
        if (candidate.state === 'delivered') return toHelpRequestRecord(candidate)
        if (candidate.state !== 'delivering') throw helpErrors.state()
        const accepted = HelpAcceptedLearningSourceSchema.safeParse(
          candidate.delivery.learningSource,
        )
        if (!accepted.success || accepted.data.identity.profileId !== candidate.profileId)
          throw helpErrors.unavailable()
        const identity = accepted.data.identity,
          request = {
            purpose: 'conversation_delivery' as const,
            operationId: requestId,
            profileIds: [candidate.profileId],
          },
          current = captureConversationDeliveryLifecycle(
            await deps.lifecycle.read(request),
            request,
            deps.clock,
          ),
          profile = current.facts.records[0]?.profile,
          original = accepted.data.profileSnapshot
        if (
          !profile ||
          profile.profileId !== original.profileId ||
          profile.creatorAccountSnapshotId !== original.creatorAccountSnapshotId ||
          profile.createdAt !== original.createdAt ||
          profile.provenance?.institutionId !== original.provenance?.institutionId ||
          profile.provenance?.registrationId !== original.provenance?.registrationId ||
          profile.status !== 'active' ||
          profile.admissionState !== 'ready' ||
          stableJson(profile.custody) !== stableJson(original.custody)
        )
          throw helpErrors.unavailable()
        return deps.db.transaction(async (tx) => {
          const remaining = Math.max(
            1,
            Date.parse(current.facts.validUntil) - current.assertCurrent(),
          )
          await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
          await lockExistingCanonicalLearnerProfile(
            tx,
            identity.creatorAccountSnapshotId === null
              ? { ...identity, authCreatedAtUTC6: original.createdAt }
              : identity,
          )
          await assertCanonicalConversationSource(tx)
          current.assertCurrent()
          const [locked] = await tx
            .select()
            .from(helpRequests)
            .where(eq(helpRequests.id, requestId))
            .for('update')
          if (!locked) throw helpErrors.notFound()
          if (locked.state === 'delivered') return toHelpRequestRecord(locked)
          if (
            locked.state !== 'delivering' ||
            locked.profileId !== candidate.profileId ||
            stableJson(locked.delivery) !== stableJson(candidate.delivery) ||
            locked.requestHash !== candidate.requestHash ||
            locked.messageId !== candidate.messageId ||
            locked.body === null
          )
            throw helpErrors.state()
          const record = toHelpRequestRecord(locked),
            delivery = record.delivery
          // A escola só recebe a oficina mediada por ela (F2 da P1-14): a mesma régua da decisão.
          if (
            delivery.audience !== 'kids' ||
            !record.route ||
            !isDeliverableRoute(record.route.decision) ||
            (record.route.decision.owner.kind === 'institution' &&
              delivery.contextType !== 'workshop_occurrence')
          )
            throw helpErrors.state()
          const receipt = await postLearningConversationInTransaction(
            tx,
            identity,
            { audience: 'kids', scopeKey: 'profile' },
            {
              id: record.messageId,
              target: {
                kind: 'context',
                contextType: delivery.contextType,
                contextRef: delivery.contextRef,
              },
              body: locked.body,
              spoken: record.spoken,
              authorName: null,
              helpContext: delivery.helpContext,
            },
            { courseId: delivery.courseId, lessonId: delivery.lessonId, title: delivery.title },
            deps.clock(),
          )
          const result = await completeHelpRequestDeliveryInTransaction(
            tx,
            locked,
            receipt.conversationId,
            deps.clock(),
          )
          current.assertCurrent()
          return result
        })
      })
    },
  }
}
