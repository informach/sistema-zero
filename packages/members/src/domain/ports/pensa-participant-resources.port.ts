import type { LearningEventDeliveryLifecycleRecord } from '@sistemazero/core/learning-identity'
import type { PensaParticipantCapabilities } from '@sistemazero/core/pensa'
import type { PensaSubjectSnapshot } from '@sistemazero/core/pensa-execution'
import type { PensaExecutionContext } from '../pensa/pensa-execution-context'

/** Confirmed participation must be loaded by Members; a browser selection is not its proof. */
export interface PensaParticipantResourcesRequest {
  readonly purpose: 'pensa_participant_resources_v1'
  readonly operationId: string
  readonly projectId: string
  readonly participation: Readonly<{ id: string; sha256: string }>
  readonly target: PensaSubjectSnapshot
}
export type PensaParticipantResourcesFacts =
  | Readonly<{
      state: 'denied'
      request: PensaParticipantResourcesRequest
      checkedAt: string
      validUntil: string
    }>
  | Readonly<{
      state: 'resolved'
      request: PensaParticipantResourcesRequest
      financialOrigin: Readonly<{
        state: 'known'
        accountId: string | null
        familyId: string | null
      }>
      lifecycle: LearningEventDeliveryLifecycleRecord
      capabilities: Readonly<PensaParticipantCapabilities>
      lifecycleSha256: string
      resourceObservationSha256: string
      checkedAt: string
      validUntil: string
    }>
/** Prepared boundary, no implementation/DI. Failure is unavailable, never a fabricated Study. */
export interface PensaParticipantResourcesAuthority {
  read(
    context: PensaExecutionContext,
    request: PensaParticipantResourcesRequest,
  ): Promise<PensaParticipantResourcesFacts>
}
