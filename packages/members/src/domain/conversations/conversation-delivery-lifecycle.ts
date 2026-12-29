import { DomainError } from '@sistemazero/core/errors'
import {
  type ConversationDeliveryLifecycle,
  type ConversationDeliveryLifecycleRequest,
  ConversationDeliveryLifecycleRequestSchema,
  ConversationDeliveryLifecycleSchema,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'

export class ConversationDeliveryLifecycleUnavailableError extends DomainError {
  readonly code = 'CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o estado atual dos destinatários. Tente novamente.')
  }
}
export function captureConversationDeliveryLifecycle(
  input: ConversationDeliveryLifecycle,
  expectedInput: ConversationDeliveryLifecycleRequest,
  clock: () => Date,
) {
  try {
    const expected = ConversationDeliveryLifecycleRequestSchema.parse(expectedInput),
      facts = ConversationDeliveryLifecycleSchema.parse(input),
      started = clock().getTime(),
      checkedAt = Date.parse(facts.checkedAt),
      deadline = Date.parse(facts.validUntil)
    if (
      JSON.stringify(facts.request) !== JSON.stringify(expected) ||
      facts.snapshotHash !== sha256Hex(canonicalConversationDeliveryLifecycle(facts)) ||
      !Number.isFinite(started) ||
      checkedAt > started ||
      deadline <= started
    )
      throw new ConversationDeliveryLifecycleUnavailableError()
    for (const record of facts.records) {
      if (record.profile) {
        if (record.profile.custody) Object.freeze(record.profile.custody)
        Object.freeze(record.profile)
      }
      Object.freeze(record)
    }
    Object.freeze(facts.records)
    Object.freeze(facts.request.profileIds)
    const assertCurrent = () => {
      const at = clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new ConversationDeliveryLifecycleUnavailableError()
      return at
    }
    assertCurrent()
    return { facts, assertCurrent }
  } catch {
    throw new ConversationDeliveryLifecycleUnavailableError()
  }
}
