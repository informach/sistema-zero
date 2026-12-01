export const NOTIFICATION_REASONS = [
  'SOURCE_MISSING',
  'CREATION_NOT_STARTED',
  'SOURCE_CHANGED',
  'PROVIDER_MISMATCH',
  'SOURCE_READ_EXPIRED',
  'PROVIDER_EVIDENCE_INVALID',
  'REFERENCE_CONFLICT',
  'SOURCE_NOT_READY',
  'EVENT_BUSY',
  'LOCAL_FAILURE',
  'PROVIDER_UNAVAILABLE',
  'SUBSCRIPTION_HANDLER_UNAVAILABLE',
  'AMOUNT_MISMATCH',
  'REFUND_REQUIRES_REVIEW',
  'TOO_MANY_ENTRIES',
] as const
export type NotificationReason = (typeof NOTIFICATION_REASONS)[number]
export type NotificationResult =
  | { kind: 'COMPLETE' }
  | { kind: 'RETRY' | 'REVIEW'; reason: NotificationReason }

export interface NotificationLease {
  id: string
  token: string
  /** The claimed generation, persisted as leased_version; a later receipt cannot change it. */
  requestedVersion: bigint
  leaseId: string
  leaseUntil: Date
}

/** Durable receipts precede provider GETs. A renewable read lease never permits a financial creation. */
export interface ProviderNotificationQueue {
  enqueue(token: string): Promise<void>
  claim(limit: number, leaseMs: number): Promise<NotificationLease[]>
  renew(lease: NotificationLease, leaseMs: number): Promise<boolean>
  finish(lease: NotificationLease, result: NotificationResult): Promise<boolean>
}
