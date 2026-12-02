/** Operational scheduling only; a claim is never evidence of money or access. */
export interface SubscriptionPeriodQueue {
  claimDue(input: { now: Date; limit: number; idleMs: number }): Promise<string[]>
}
