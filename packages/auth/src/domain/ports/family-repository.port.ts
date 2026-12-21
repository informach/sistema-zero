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

export type GuardianPermissionsUpdateCommand = Readonly<{
  actorUserId: string
  actorSessionId: string
  profileId: string
  guardianUserId: string
  permissions: readonly ProfileGuardianPermission[]
  expectedVersion: number
  requestId: string
}>

export type GuardianPermissionsUpdateResult =
  | Readonly<{ outcome: 'updated'; authorizationVersion: number }>
  | Readonly<{
      outcome: 'not_found' | 'version_conflict' | 'principal_requires_transfer' | 'not_held'
    }>

export type GuardianRevocationResult =
  | Readonly<{ outcome: 'revoked'; authorizationVersion: number }>
  | Readonly<{ outcome: 'not_found' | 'version_conflict' | 'principal_requires_transfer' }>

export type InitialFamilyPreparation =
  | Readonly<{ outcome: 'created' | 'existing'; family: FamilyAccount }>
  | Readonly<{ outcome: 'conflict' }>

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
  /** Setup explícito inicial; ausência e criação são qualificadas sob a MESMA trava da conta. */
  prepareInitialForPrincipal(
    actor: VerifiedActor,
    requestId: string,
    sessionExpiresAt: string,
  ): Promise<InitialFamilyPreparation>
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
  /** F11 (Realizador, 12/12/2026): o principal muda o que quem acompanha pode fazer. */
  updateCompanionPermissions(
    command: GuardianPermissionsUpdateCommand,
  ): Promise<GuardianPermissionsUpdateResult>
}
