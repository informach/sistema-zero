import type { FinancialSourceReference } from '@sistemazero/core/commerce'

export const FINANCIAL_NOTIFICATION_REASONS = [
  'ORIGINAL_REQUIRED',
  'SOURCE_BINDING_REQUIRED',
  'BUYER_REQUIRED',
  'FIRST_DELIVERY_REQUIRED',
  'FINANCING_REQUIRED',
  'PEER_UNAVAILABLE',
  'CONTRACT_CONFLICT',
  'ACCOUNT_INACTIVE',
  'ATTEMPT_LIMIT',
] as const
export type FinancialNotificationReason = (typeof FINANCIAL_NOTIFICATION_REASONS)[number]

/** Scheduling receipt only; the worker must recover and verify the original money/Auth authority. */
export interface FinancialSourceNotificationWork {
  /** Authenticated consumer captured at receipt, read from the immutable source owner. */
  expectedConsumerId: string
  reference: FinancialSourceReference
  token: string
  attempt: number
  leaseUntil: string
}

export type FinancialSourceNotificationFinish =
  | {
      status: 'completed'
      outcome: 'applied' | 'refreshed' | 'obsolete' | 'account-deleted'
      observedSourceVersion: number
    }
  | { status: 'retry' | 'review'; reason: FinancialNotificationReason }

export interface FinancialSourceNotificationQueue {
  record(
    reference: FinancialSourceReference,
    context: { expectedConsumerId: string },
  ): Promise<{ duplicate: boolean }>
  /** Bounded, source-exclusive reservations; the transaction closes before returning any work. */
  claim(limit?: number): Promise<FinancialSourceNotificationWork[]>
  /** Token CAS. False means an expired/replaced worker did not change the queue. */
  finish(
    work: FinancialSourceNotificationWork,
    outcome: FinancialSourceNotificationFinish,
  ): Promise<boolean>
}
