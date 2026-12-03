export type PendingAdultRemoval = Readonly<{
  operationId: string
  accountId: string
  purposeHash: string
}>
export type ClaimedAdultRemoval = PendingAdultRemoval &
  Readonly<{
    leaseToken: string
    attemptCount: number
  }>

/** Operational metadata only. Confirmation and peer/finalization receipts remain authoritative. */
export interface AdultRemovalSchedule {
  claim(): Promise<ClaimedAdultRemoval | null>
  failed(claim: ClaimedAdultRemoval, code: string): Promise<boolean>
  completed(claim: ClaimedAdultRemoval): Promise<boolean>
}
