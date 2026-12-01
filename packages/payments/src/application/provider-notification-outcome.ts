import { TooManyRequestsError } from '@sistemazero/core/http'
import {
  ProviderCreationEvidenceError,
  ProviderFinancialReviewRequiredError,
  ProviderObservationExpiredError,
  ProviderSettlementAmountMismatchError,
} from '../domain/ports/provider-creation-observation'
import type { NotificationResult } from '../domain/ports/provider-notification-queue.port'
import { InvalidStateTransitionError, ValidationError } from '../domain/shared/errors'
import { ConcurrencyConflictError } from '../infrastructure/persistence/drizzle/concurrency.error'
import type { CreationRecoveryResult } from './recover-provider-creation/recover-provider-creation.service'

export function creationNotificationOutcome(result: CreationRecoveryResult): NotificationResult {
  if (result.kind !== 'REVIEW') return { kind: 'COMPLETE' }
  return {
    kind:
      result.reason === 'SOURCE_READ_EXPIRED' || result.reason === 'SOURCE_CHANGED'
        ? 'RETRY'
        : 'REVIEW',
    reason: result.reason,
  }
}

export function notificationFailure(error: unknown): NotificationResult {
  if (error instanceof ProviderSettlementAmountMismatchError)
    return { kind: 'REVIEW', reason: 'AMOUNT_MISMATCH' }
  if (error instanceof TooManyRequestsError) return { kind: 'REVIEW', reason: 'TOO_MANY_ENTRIES' }
  if (error instanceof ProviderObservationExpiredError)
    return { kind: 'RETRY', reason: 'SOURCE_READ_EXPIRED' }
  if (error instanceof ProviderFinancialReviewRequiredError)
    return {
      kind: 'REVIEW',
      reason:
        error.reason === 'MANUAL_SETTLEMENT'
          ? 'PROVIDER_EVIDENCE_INVALID'
          : 'REFUND_REQUIRES_REVIEW',
    }
  if (error instanceof ProviderCreationEvidenceError)
    return { kind: 'REVIEW', reason: 'PROVIDER_EVIDENCE_INVALID' }
  if (error instanceof ValidationError || error instanceof InvalidStateTransitionError)
    return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
  if (error instanceof ConcurrencyConflictError) return { kind: 'RETRY', reason: 'SOURCE_CHANGED' }
  return { kind: 'RETRY', reason: 'LOCAL_FAILURE' }
}

/** A transient failure must finish retrying before the whole receipt can settle into review. */
export function combineNotificationOutcomes(
  results: readonly NotificationResult[],
): NotificationResult {
  return (
    results.find((result) => result.kind === 'RETRY') ??
    results.find((result) => result.kind === 'REVIEW') ?? { kind: 'COMPLETE' }
  )
}
