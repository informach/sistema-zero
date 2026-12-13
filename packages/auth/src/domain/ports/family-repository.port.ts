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

export type VerifiedParentSession = Readonly<{
  actor: VerifiedActor
  /** Segundos; `0` na sessão regular sem hora conhecida (nunca conta como login recente). */
  authenticatedAt: number
  expiresAt: string
}>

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
}
