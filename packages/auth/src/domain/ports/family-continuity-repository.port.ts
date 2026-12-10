import type {
  AdultLearnerDelegationCommand,
  AdultLearnerOwnership,
  FamilyContinuityClaimCommand,
  FamilyContinuityInvitationCommand,
  FamilyContinuityInvitationView,
  FamilyContinuityWithdrawCommand,
} from '@sistemazero/core/family-continuity'
import type { RegularSessionActor } from './regular-session-step-up-repository.port'
import type { StudyCodeInput } from './study-access-repository.port'

export type ContinuityClaimResult =
  | Readonly<{ kind: 'claimed'; ownership: AdultLearnerOwnership }>
  | Readonly<{ kind: 'invalid_contact_code' }>

export interface FamilyContinuityRepository {
  readOwn(actor: RegularSessionActor): Promise<AdultLearnerOwnership | null>
  withdraw(
    actor: RegularSessionActor,
    command: FamilyContinuityWithdrawCommand,
  ): Promise<FamilyContinuityInvitationView>
  createOwnStudyCode(actor: RegularSessionActor, code: StudyCodeInput): Promise<Date>
  invite(
    actor: RegularSessionActor,
    command: FamilyContinuityInvitationCommand,
  ): Promise<FamilyContinuityInvitationView>
  claim(
    actor: RegularSessionActor,
    command: FamilyContinuityClaimCommand,
  ): Promise<ContinuityClaimResult>
  delegate(
    actor: RegularSessionActor,
    command: AdultLearnerDelegationCommand,
  ): Promise<{ version: number }>
}
