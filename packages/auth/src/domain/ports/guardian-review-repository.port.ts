import type {
  AcceptGuardianReview,
  DecideGuardianReview,
  GuardianReviewInspection,
  GuardianReviewPage,
  GuardianReviewPageQuery,
  GuardianReviewReceipt,
  OpenGuardianDispute,
  OpenGuardianRecovery,
  OwnGuardianReviewQuery,
  OwnGuardianReviewView,
  PrepareGuardianReview,
} from '@sistemazero/core/family-identity/guardian-review'
import type { RegularSessionActor } from './regular-session-step-up-repository.port'

/** Cada operação reconfere a sessão própria; a equipe é aferida no banco, nunca no corpo. */
export interface GuardianReviewRepository {
  dispute(actor: RegularSessionActor, command: OpenGuardianDispute): Promise<GuardianReviewReceipt>
  recover(actor: RegularSessionActor, command: OpenGuardianRecovery): Promise<GuardianReviewReceipt>
  prepare(
    actor: RegularSessionActor,
    command: PrepareGuardianReview,
  ): Promise<GuardianReviewReceipt>
  own(actor: RegularSessionActor, caseId: string): Promise<OwnGuardianReviewView>
  ownPage(actor: RegularSessionActor, query: OwnGuardianReviewQuery): Promise<GuardianReviewPage>
  queue(actor: RegularSessionActor, query: GuardianReviewPageQuery): Promise<GuardianReviewPage>
  inspect(actor: RegularSessionActor, caseId: string): Promise<GuardianReviewInspection>
  decide(actor: RegularSessionActor, command: DecideGuardianReview): Promise<GuardianReviewReceipt>
  accept(actor: RegularSessionActor, command: AcceptGuardianReview): Promise<GuardianReviewReceipt>
}
