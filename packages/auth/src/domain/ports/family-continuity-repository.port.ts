import type {
  AdultLearnerDelegationCommand,
  AdultLearnerOwnership,
  AdultLearnerPreferences,
  AdultLearnerPreferencesQuery,
  AdultLearnerRevokeStudyGrantCommand,
  AdultLearnerStudyGrantsPage,
  AdultLearnerStudyGrantsQuery,
  FamilyContinuityClaimCommand,
  FamilyContinuityDirectoryPage,
  FamilyContinuityDirectoryQuery,
  FamilyContinuityInvitationCommand,
  FamilyContinuityInvitationView,
  FamilyContinuityPreview,
  FamilyContinuityTokenCommand,
  FamilyContinuityWithdrawCommand,
} from '@sistemazero/core/family-continuity'
import type { RegularSessionActor } from './regular-session-step-up-repository.port'
import type { StudyCodeInput } from './study-access-repository.port'

export type ContinuityClaimResult =
  | Readonly<{ kind: 'claimed'; ownership: AdultLearnerOwnership }>
  | Readonly<{ kind: 'invalid_contact_code' }>

export interface FamilyContinuityRepository {
  readOwnStudyGrants(
    actor: RegularSessionActor,
    query: AdultLearnerStudyGrantsQuery,
  ): Promise<AdultLearnerStudyGrantsPage>
  revokeOwnStudyGrant(
    actor: RegularSessionActor,
    command: AdultLearnerRevokeStudyGrantCommand,
  ): Promise<{ profileId: string; grantId: string; revoked: true }>
  readPreferences(
    actor: RegularSessionActor,
    query: AdultLearnerPreferencesQuery,
  ): Promise<AdultLearnerPreferences>
  preview(
    actor: RegularSessionActor,
    command: FamilyContinuityTokenCommand,
  ): Promise<FamilyContinuityPreview>
  readDirectory(
    actor: RegularSessionActor,
    query: FamilyContinuityDirectoryQuery,
  ): Promise<FamilyContinuityDirectoryPage>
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
