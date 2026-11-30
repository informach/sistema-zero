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

export type GuardianRevocationCommand = Readonly<{
  actorUserId: string
  profileId: string
  guardianUserId: string
  expectedVersion: number
  requestId: string
  now: Date
}>

export type VerifiedParentSession = Readonly<{
  actor: VerifiedActor
  authenticatedAt: number
  expiresAt: string
}>

export type GuardianRevocationResult =
  | Readonly<{ outcome: 'revoked'; authorizationVersion: number }>
  | Readonly<{ outcome: 'not_found' | 'version_conflict' | 'principal_requires_transfer' }>

export interface FamilyRepository {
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
  createForPrincipal(userId: string, familyId: string, now: Date): Promise<FamilyAccount | null>
  listForUser(userId: string, now: Date, page: FamilyPageRequest): Promise<FamilyPage>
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
