import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import type { GuardianAuthorizationRepository } from '../../../domain/ports/guardian-authorization-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import {
  guardianAuthorities,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from './schema'

/** Uma única leitura SQL: sessão atual, perfil, guarda e prova no mesmo snapshot. Sem cache. */
export class DrizzleGuardianAuthorizationRepository implements GuardianAuthorizationRepository {
  constructor(private readonly db: Database) {}
  async authorize(input: GuardianAuthorizationRequest, now: Date) {
    const request = GuardianAuthorizationRequestSchema.parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de autorização inválido.')
    let until = now.getTime() + 2_000
    let version: number | null = null
    const [row] = await this.db
      .select({
        session: refreshTokenFamilies,
        userVersion: users.version,
        hasGuardianHistory: profileHasGuardianHistory(),
        profile: { custodyKind: profiles.custodyKind, accountUserId: profiles.accountUserId },
        guardian: {
          authorizationVersion: profileGuardians.authorizationVersion,
          endsAt: profileGuardians.endsAt,
        },
        authority: { id: guardianAuthorities.id, expiresAt: guardianAuthorities.expiresAt },
      })
      .from(refreshTokenFamilies)
      .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
      .innerJoin(profiles, and(eq(profiles.id, request.profileId), eq(profiles.status, 'active')))
      .leftJoin(
        profileGuardians,
        and(
          eq(profileGuardians.profileId, profiles.id),
          eq(profileGuardians.userId, users.id),
          eq(profileGuardians.state, 'active'),
          lte(profileGuardians.startsAt, now),
          or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
          sql`${request.permission} = any(${profileGuardians.permissions})`,
        ),
      )
      .leftJoin(
        guardianAuthorities,
        and(
          eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
          eq(guardianAuthorities.profileId, profiles.id),
          eq(guardianAuthorities.userId, users.id),
          or(
            and(
              eq(profileGuardians.activationBasis, 'preserved_legacy_owner'),
              eq(profileGuardians.role, 'principal'),
              eq(guardianAuthorities.method, 'legacy_owner_record'),
              eq(guardianAuthorities.purpose, 'preserve_existing_profile_administration'),
            ),
            and(
              eq(profileGuardians.activationBasis, 'accepted_invitation'),
              eq(guardianAuthorities.method, 'invitation_chain'),
              eq(guardianAuthorities.purpose, 'profile_guardianship'),
            ),
            and(
              eq(profileGuardians.activationBasis, 'verified_transfer'),
              eq(guardianAuthorities.method, 'manual_review'),
              eq(guardianAuthorities.purpose, 'profile_guardianship'),
            ),
          ),
          eq(guardianAuthorities.state, 'confirmed'),
          lte(guardianAuthorities.assessedAt, now),
          or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
        ),
      )
      .where(
        and(
          eq(refreshTokenFamilies.id, request.actor.sessionId),
          eq(refreshTokenFamilies.userId, request.actor.userId),
          activeAccountPredicate(),
          isNull(refreshTokenFamilies.revokedAt),
          isNull(refreshTokenFamilies.impersonatorUserId),
          isNull(refreshTokenFamilies.desktopContext),
          gt(refreshTokenFamilies.expiresAt, now),
        ),
      )
      .limit(1)
    if (row) {
      const claim = parseKidsSessionClaim(row.session.kidsContext)
      if (
        claim?.kind === 'parent' &&
        claim.sessionId === request.actor.sessionId &&
        claim.authenticatedAt <= Math.floor(now.getTime() / 1_000)
      ) {
        until = Math.min(until, row.session.expiresAt.getTime())
        if (
          ['family_account', 'recovery_pending'].includes(row.profile.custodyKind ?? '') &&
          row.guardian &&
          row.authority
        ) {
          version = row.guardian.authorizationVersion
          if (row.guardian.endsAt) until = Math.min(until, row.guardian.endsAt.getTime())
          if (row.authority.expiresAt) until = Math.min(until, row.authority.expiresAt.getTime())
        } else if (
          !row.hasGuardianHistory &&
          row.profile.custodyKind === null &&
          row.profile.accountUserId === request.actor.userId
        ) {
          // Ponte somente para perfis ainda não migrados. Custódia explícita nunca volta ao antigo dono.
          version = row.userVersion + 1
        }
      }
    }
    return GuardianAuthorizationDecisionSchema.parse({
      ...request,
      allowed: version !== null,
      authorizationVersion: version,
      validUntil: new Date(until).toISOString(),
    })
  }
}
