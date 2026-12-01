import type { NotificationReason } from '@sistemazero/core/billing'

export { NOTIFICATION_REASONS, type NotificationReason } from '@sistemazero/core/billing'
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
