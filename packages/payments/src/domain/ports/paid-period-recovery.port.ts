export interface PaidPeriodRecoveryJob {
  paymentId: string
  subscriptionId: string | null
  providerPaymentId: string | null
  consumerId: string
  provider: string
  attempts: number
}
/** Operational recovery only. It never creates a payment or infers a covered period. */
export interface PaidPeriodRecoveryQueue {
  claimDue(input: { limit: number; retryAfterMs: number }): Promise<PaidPeriodRecoveryJob[]>
  completeResolved(paymentId: string): Promise<boolean>
}
