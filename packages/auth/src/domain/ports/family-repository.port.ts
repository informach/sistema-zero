import type {
  FamilyAccount,
  FamilyMemberPermission,
  FamilyPage,
  FamilyPageRequest,
  GuardedProfilePage,
  ProfileGuardian,
  ProfileGuardianPermission,
  VerifiedActor,
} from '@sistemazero/core/family-identity'
import type {
  GuardianManagementRequest,
  GuardianManagementView,
} from '@sistemazero/core/family-identity/guardian-management'

export type GuardianRevocationCommand = Readonly<{
  actorUserId: string
  actorSessionId: string
  profileId: string
  guardianUserId: string
  expectedVersion: number
  requestId: string
}>

export type VerifiedParentSession = Readonly<{
  actor: VerifiedActor
  /** Segundos; `0` na sessão regular sem hora conhecida (nunca conta como login recente). */
  authenticatedAt: number
  expiresAt: string
}>

export type GuardianRevocationResult =
  | Readonly<{ outcome: 'revoked'; authorizationVersion: number }>
  | Readonly<{ outcome: 'not_found' | 'version_conflict' | 'principal_requires_transfer' }>

export interface FamilyRepository {
  readManagement(
    actor: VerifiedActor,
    request: GuardianManagementRequest,
    now: Date,
  ): Promise<GuardianManagementView>
  resolveParentSessionActor(
    userId: string,
    sessionId: string,
    now: Date,
  ): Promise<VerifiedParentSession | null>
  listGuardedProfiles(
    actor: VerifiedActor,
    now: Date,
    page: FamilyPageRequest,
  ): Promise<GuardedProfilePage>
  createForPrincipal(actor: VerifiedActor, familyId: string): Promise<FamilyAccount | null>
  listForUser(actor: VerifiedActor, now: Date, page: FamilyPageRequest): Promise<FamilyPage>
  authorizeMember(
    familyId: string,
    userId: string,
    permission: FamilyMemberPermission,
    now: Date,
  ): Promise<FamilyAccount | null>
  authorizeGuardian(
    userId: string,
    profileId: string,
    permission: ProfileGuardianPermission,
    now: Date,
    requireReady: boolean,
  ): Promise<ProfileGuardian | null>
  preserveLegacyOwner(userId: string, profileId: string, now: Date): Promise<FamilyAccount | null>
  revokeCompanion(command: GuardianRevocationCommand): Promise<GuardianRevocationResult>
}
