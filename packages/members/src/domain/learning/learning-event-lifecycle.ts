import { DomainError } from '@sistemazero/core/errors'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'

export class LearningEventDeliveryLifecycleUnavailableError extends DomainError {
  readonly code = 'LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o estado atual do sujeito de aprendizagem.')
  }
}

export function captureLearningEventLifecycle(
  input: LearningEventDeliveryLifecycle,
  expectedInput: LearningEventDeliveryLifecycleRequest,
  clock: () => Date,
) {
  try {
    const expected = LearningEventDeliveryLifecycleRequestSchema.parse(expectedInput),
      facts = LearningEventDeliveryLifecycleSchema.parse(input),
      observed = clock().getTime(),
      checkedAt = Date.parse(facts.checkedAt),
      deadline = Date.parse(facts.validUntil)
    if (
      JSON.stringify(facts.request) !== JSON.stringify(expected) ||
      facts.snapshotHash !== sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)) ||
      !Number.isFinite(observed) ||
      checkedAt > observed ||
      deadline <= observed
    )
      throw new LearningEventDeliveryLifecycleUnavailableError()
    for (const record of facts.records) {
      if (record.kind === 'learner_profile' && record.profile) {
        if (record.profile.custody) Object.freeze(record.profile.custody)
        Object.freeze(record.profile)
      } else if (record.kind === 'adult_account' && record.account) Object.freeze(record.account)
      Object.freeze(record)
    }
    Object.freeze(facts.records)
    for (const subject of facts.request.subjects) Object.freeze(subject)
    Object.freeze(facts.request.subjects)
    let last = observed,
      closed = false
    const assertCurrent = () => {
      const at = clock().getTime()
      if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new LearningEventDeliveryLifecycleUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    return { facts, assertCurrent }
  } catch {
    throw new LearningEventDeliveryLifecycleUnavailableError()
  }
}
