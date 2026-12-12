import type { LearningDeliveryActor, LearningSubject } from '@sistemazero/core/learning-identity'
import type {
  ProtectedHubReportCommand,
  ProtectedHubStoredEvidence,
  ProtectedHubTargetRequest,
  ProtectedHubTargetSource,
} from '@sistemazero/helpdesk-contracts/protected-reports'
import type { Ticket } from '../ticket/ticket'
import type { TicketMessage } from '../ticket/ticket-message'

export type ProtectedRequester =
  | Readonly<{ kind: 'adult_account'; id: string; email: string; name: string | null }>
  | Readonly<{ kind: 'learner_profile'; id: string }>

export type ProtectedHubCaller = Readonly<{
  requester: ProtectedRequester
  actor: LearningDeliveryActor
  institutionClaims: string
}>
export type ProtectedHubWindow = Readonly<{
  source: ProtectedHubTargetSource
  assertCurrent(): number
  validUntil: number
}>
export interface ProtectedHubTargetSourcePort {
  read(input: ProtectedHubTargetRequest): Promise<ProtectedHubWindow>
}
export interface ProtectedHubReportRepository {
  replay(
    requester: ProtectedRequester,
    command: ProtectedHubReportCommand,
    hash: string,
    reporter: LearningSubject,
  ): Promise<boolean>
  create(input: {
    requester: ProtectedRequester
    reporter: LearningSubject
    command: ProtectedHubReportCommand
    commandHash: string
    ticket: Ticket
    message: TicketMessage
    evidence: ProtectedHubStoredEvidence
    window: ProtectedHubWindow
  }): Promise<void>
}
