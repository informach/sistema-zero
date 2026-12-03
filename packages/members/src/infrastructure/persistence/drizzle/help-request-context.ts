import { sql } from 'drizzle-orm'
import { captureConversationDeliveryLifecycle } from '../../../domain/conversations/conversation-delivery-lifecycle'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import type { HelpRequestAcceptance } from '../../../domain/ports/support-routing.port'
import { stableJson } from '../../../domain/shared/stable-json'
import {
  HelpAcceptedLearningSourceSchema,
  type HelpDelivery,
  helpErrors,
} from '../../../domain/support-routing/support-route'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Original learner and lifecycle windows; no permission is persisted or renewed under locks. */
export function captureHelpAcceptance(
  input: HelpRequestAcceptance | undefined,
  requestId: string,
  profileId: string,
  clock: () => Date,
  delivery?: HelpDelivery,
) {
  if (!input) throw helpErrors.unavailable()
  const learner = captureLearningStorageWindow(input.context, clock)
  if (
    learner.context.kind !== 'learner_profile' ||
    learner.identity.kind !== 'learner_profile' ||
    learner.identity.profileId !== profileId
  )
    throw helpErrors.state()
  const lifecycle = captureConversationDeliveryLifecycle(
      input.lifecycle,
      { purpose: 'conversation_delivery', operationId: requestId, profileIds: [profileId] },
      clock,
    ),
    profile = lifecycle.facts.records[0]?.profile,
    parsed = HelpAcceptedLearningSourceSchema.safeParse({
      version: 'learning_conversation_v1',
      identity: learner.identity,
      profileSnapshot: profile,
    })
  if (
    !parsed.success ||
    (delivery && stableJson(delivery.learningSource) !== stableJson(parsed.data))
  )
    throw helpErrors.state()
  const assertCurrent = () => {
    learner.assertCurrent()
    lifecycle.assertCurrent()
  }
  assertCurrent()
  return {
    context: learner.context,
    source: parsed.data,
    deadline: Math.min(learner.deadline, Date.parse(lifecycle.facts.validUntil)),
    assertCurrent,
  }
}
export function withHelpAcceptance<T>(
  db: Database,
  current: ReturnType<typeof captureHelpAcceptance>,
  clock: () => Date,
  work: (tx: Transaction, identity: typeof current.source.identity) => Promise<T>,
) {
  return withPrivateLearningStorage(() =>
    withLearningStorageWrite(db, current.context, clock, async (tx, identity) => {
      if (
        identity.kind !== 'learner_profile' ||
        stableJson(identity) !== stableJson(current.source.identity)
      )
        throw helpErrors.state()
      current.assertCurrent()
      await tx.execute(
        sql`select set_config('statement_timeout',${`${Math.max(1, current.deadline - clock().getTime())}ms`},true)`,
      )
      await assertCanonicalConversationSource(tx)
      current.assertCurrent()
      const result = await work(tx, identity)
      current.assertCurrent()
      return result
    }),
  )
}
