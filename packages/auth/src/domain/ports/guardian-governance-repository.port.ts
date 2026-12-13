import type {
  GuardianGovernanceQuery,
  GuardianGovernanceReceipt,
  GuardianGovernanceView,
  LeaveGuardianship,
  RequestGuardianPermissions,
  RequestGuardianRemoval,
  RespondGuardianRemoval,
  WithdrawGuardianRemoval,
} from '@sistemazero/core/family-identity/guardian-governance'
import type { RegularSessionActor } from './regular-session-step-up-repository.port'

/** A implementação reconfere sessão, provas nominais, versões e último responsável na escrita. */
export interface GuardianGovernanceRepository {
  requestPermissions(
    actor: RegularSessionActor,
    command: RequestGuardianPermissions,
  ): Promise<GuardianGovernanceReceipt>
  view(actor: RegularSessionActor, query: GuardianGovernanceQuery): Promise<GuardianGovernanceView>
  request(
    actor: RegularSessionActor,
    command: RequestGuardianRemoval,
  ): Promise<GuardianGovernanceReceipt>
  respond(
    actor: RegularSessionActor,
    command: RespondGuardianRemoval,
  ): Promise<GuardianGovernanceReceipt>
  withdraw(
    actor: RegularSessionActor,
    command: WithdrawGuardianRemoval,
  ): Promise<GuardianGovernanceReceipt>
  leave(actor: RegularSessionActor, command: LeaveGuardianship): Promise<GuardianGovernanceReceipt>
}
