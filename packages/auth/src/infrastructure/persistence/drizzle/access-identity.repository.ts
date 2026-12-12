import {
  type AccessIdentityRequest,
  AccessIdentityRequestSchema,
  AccessIdentityScopeSchema,
} from '@sistemazero/core/access-rights'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import { ProfileCommercialOriginSchema } from '@sistemazero/core/profile-admission'
import { type KidsSessionClaim, parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNotNull, isNull, sql } from 'drizzle-orm'
import type { AccessIdentityRepository } from '../../../domain/ports/access-identity-repository.port'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readGuardian } from './family.repository'
import { guardianAuthorityDeadline, profileHasGuardianHistory } from './guardian-authority-state'
import { nativeFamilyProfilePredicate } from './native-family-profile'
import { guardianSessionState, verifyGuardianSessionRow } from './parent-session-state'
import {
  familyAccounts,
  guardianAuthorities,
  institutionLearnerProfiles,
  profiles,
  refreshTokenFamilies,
  users,
} from './schema'
import { familyStudyStatePredicate } from './study-custody-state'

/** A conta emissora da sessão é actorId; o perfil efetivo é sempre separado. */
export class DrizzleAccessIdentityRepository implements AccessIdentityRepository {
  constructor(
    private readonly db: Database,
    private readonly learners: LearnerStorageRepository,
    /** Suporte na área da criança: a régua da sessão `kids.support` (operador, guarda, autorização). */
    private readonly support?: {
      validateSession(
        claim: KidsSessionClaim,
        accountUserId: string,
        profileId: string,
        actorUserId: string | undefined,
        now: Date,
      ): Promise<boolean>
    },
  ) {}
  async commercialProfile(profileId: string, now: Date) {
    const start = now.getTime()
    if (!Number.isFinite(start)) throw new Error('Relógio de identidade inválido.')
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`select set_config('statement_timeout','2000ms',true)`)
        const [row] = await tx
          .select({
            status: profiles.status,
            allocated: sql<boolean>`exists(select 1 from ${institutionLearnerProfiles} s
          where s.provisional_profile_id=${profiles.id}) or ${nativeFamilyProfilePredicate(profiles.id)}`,
          })
          .from(profiles)
          .where(eq(profiles.id, profileId))
          .limit(1)
        return ProfileCommercialOriginSchema.parse({
          profileId,
          model:
            row?.status !== 'active'
              ? 'unavailable_profile'
              : row.allocated
                ? 'profile_allocation'
                : 'legacy_account',
          checkedAt: now.toISOString(),
          validUntil: new Date(start + 2000).toISOString(),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async scope(input: AccessIdentityRequest, now: Date) {
    const request = AccessIdentityRequestSchema.parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de identidade inválido.')
    const actor = request.actor
    let allowed = false,
      admission: 'pending' | 'ready' = 'pending',
      version = 1
    let until = now.getTime() + 2_000
    const result = () =>
      AccessIdentityScopeSchema.parse({
        profileId: request.profileId,
        admission,
        actorAllowed: allowed,
        authorizationVersion: version,
        validUntil: new Date(until).toISOString(),
      })
    // Suporte na área da criança (08/12/2026): a política de suporte é só esta. O caso é a própria
    // sessão `kids.support` (o papel ou um caso declarado não bastam), só a criança da sessão e só
    // LER; a sessão, a guarda `read_progress` e a autorização `support_access` são conferidas aqui.
    if (actor.supportCaseId !== null) {
      if (
        !this.support ||
        actor.kind !== 'learner' ||
        actor.supportCaseId !== actor.sessionId ||
        actor.effectiveProfileId !== request.profileId ||
        request.action !== 'read'
      )
        return result()
      const [family] = await this.db
        .select({
          kidsContext: refreshTokenFamilies.kidsContext,
          supportActorId: refreshTokenFamilies.impersonatorUserId,
          expiresAt: refreshTokenFamilies.expiresAt,
        })
        .from(refreshTokenFamilies)
        .where(
          and(
            eq(refreshTokenFamilies.id, actor.sessionId),
            eq(refreshTokenFamilies.userId, actor.actorId),
            isNull(refreshTokenFamilies.revokedAt),
            isNotNull(refreshTokenFamilies.impersonatorUserId),
            eq(refreshTokenFamilies.impersonationWritable, false),
            gt(refreshTokenFamilies.expiresAt, now),
          ),
        )
        .limit(1)
      const claim = parseKidsSessionClaim(family?.kidsContext)
      if (!family || claim?.kind !== 'support' || claim.sessionId !== actor.sessionId)
        return result()
      if (
        !(await this.support.validateSession(
          claim,
          actor.actorId,
          request.profileId,
          family.supportActorId ?? undefined,
          now,
        ))
      )
        return result()
      const [supported] = await this.db
        .select({ admission: profiles.admissionState, familyId: profiles.familyId })
        .from(profiles)
        .where(and(eq(profiles.id, request.profileId), eq(profiles.status, 'active')))
        .limit(1)
      if (!supported || (actor.familyId !== null && actor.familyId !== supported.familyId))
        return result()
      const guardian = await readGuardian(
        this.db,
        actor.actorId,
        request.profileId,
        'read_progress',
        now,
        false,
      )
      if (!guardian) return result()
      admission = supported.admission
      version = guardian.authorizationVersion
      until = Math.min(until, family.expiresAt.getTime())
      if (guardian.endsAt !== null) until = Math.min(until, Date.parse(guardian.endsAt))
      allowed = true
      return result()
    }
    if (actor.kind === 'service') return result()
    if (actor.kind === 'learner') {
      if (
        actor.effectiveProfileId !== request.profileId ||
        ['manage', 'mediate'].includes(request.action)
      )
        return result()
      // Esta finalidade legada aceita somente estudo por aparelho. A sessão regular do titular
      // usa a fonte owned_learning_profile; não pode ser reapresentada como autorização Kids.
      const scope = await this.learners.read({
        userId: actor.actorId,
        profileId: request.profileId,
        sessionId: actor.sessionId,
      })
      if (
        scope.state !== 'resolved' ||
        scope.verifiedActor.kind !== 'learner' ||
        scope.verifiedActor.supportCaseId !== null ||
        scope.verifiedActor.actorId !== actor.actorId ||
        scope.verifiedActor.sessionId !== actor.sessionId ||
        scope.verifiedActor.effectiveProfileId !== request.profileId ||
        (actor.familyId !== null && actor.familyId !== scope.verifiedActor.familyId)
      )
        return result()
      admission = 'ready'
      version = scope.verifiedActor.authorizationVersion
      until = Math.min(until, Date.parse(scope.validUntil))
      allowed = true
      return result()
    }
    // O responsável usa somente o portador regular próprio, avaliado na mesma família de sessão.
    const carrier = guardianSessionState(this.db, now)
    const [session] = await this.db
      .select({
        session: refreshTokenFamilies,
        userVersion: users.version,
        guardian: carrier.columns,
        isGuardianCarrier: sql<boolean>`${carrier.predicate}`,
      })
      .from(refreshTokenFamilies)
      .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
      .where(
        and(
          eq(refreshTokenFamilies.id, actor.sessionId),
          eq(refreshTokenFamilies.userId, actor.actorId),
          activeAccountPredicate(),
          isNull(refreshTokenFamilies.revokedAt),
          isNull(refreshTokenFamilies.impersonatorUserId),
          isNull(refreshTokenFamilies.desktopContext),
          gt(refreshTokenFamilies.expiresAt, now),
        ),
      )
      .limit(1)
    if (!session) return result()
    const guardianSession =
      session.isGuardianCarrier === true ? verifyGuardianSessionRow(session.guardian) : null
    if (!guardianSession || guardianSession.sessionId !== actor.sessionId) return result()
    const [profileRow] = await this.db
      .select({ profile: profiles, hasGuardianHistory: profileHasGuardianHistory() })
      .from(profiles)
      .where(and(eq(profiles.id, request.profileId), eq(profiles.status, 'active')))
      .limit(1)
    const profile = profileRow?.profile
    if (
      !profile ||
      profile.custodyKind === 'recovery_pending' ||
      profile.custodyKind === 'institutional_provisional'
    )
      return result()
    if (actor.familyId !== null && actor.familyId !== profile.familyId) return result()
    if (profile.custodyKind === 'family_account') {
      if (!profile.familyId) return result()
      const [family] = await this.db
        .select({ id: familyAccounts.id })
        .from(familyAccounts)
        .where(and(eq(familyAccounts.id, profile.familyId), familyStudyStatePredicate()))
        .limit(1)
      if (!family) return result()
    }
    admission = profile.admissionState
    version = session.userVersion + 1
    until = Math.min(until, guardianSession.expiresAt.getTime())
    if (
      actor.effectiveProfileId !== null ||
      guardianSession.authenticatedAt > Math.floor(now.getTime() / 1_000) ||
      request.action === 'mediate'
    )
      return result()
    const permission: ProfileGuardianPermission =
      request.action === 'read' || request.action === 'export'
        ? 'read_progress'
        : request.action === 'assist'
          ? 'communicate'
          : 'organize_activities'
    const guardian = await readGuardian(this.db, actor.actorId, profile.id, permission, now, false)
    if (guardian) {
      const [authority] = await this.db
        .select({ expiresAt: guardianAuthorityDeadline() })
        .from(guardianAuthorities)
        .where(
          and(
            eq(guardianAuthorities.id, guardian.authorityDecisionRef),
            eq(guardianAuthorities.state, 'confirmed'),
          ),
        )
        .limit(1)
      if (!authority) {
        allowed = false
        return result()
      }
      version = guardian.authorizationVersion
      if (guardian.endsAt !== null) until = Math.min(until, Date.parse(guardian.endsAt))
      if (authority.expiresAt !== null) until = Math.min(until, authority.expiresAt.getTime())
      allowed = true
    } else {
      // Ponte estrita: depois de custódia explícita, não ressuscitar pelo antigo account_user_id.
      allowed =
        !profileRow?.hasGuardianHistory &&
        profile.custodyKind === null &&
        profile.accountUserId === actor.actorId
    }
    return result()
  }
}
