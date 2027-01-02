import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import type { GuardianAuthorizationRepository } from '../../../domain/ports/guardian-authorization-repository.port'
import type { Database } from './db'
import {
  guardianAuthorityMatchesActivation,
  profileHasGuardianHistory,
} from './guardian-authority-state'
import { guardianSessionState, verifyGuardianSessionRow } from './parent-session-state'
import {
  familyAccounts,
  guardianAuthorities,
  institutionLearnerProfiles,
  profileCreationIntents,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from './schema'

/** Uma única leitura SQL: sessão atual, perfil, guarda e prova no mesmo snapshot. Sem cache. */
export class DrizzleGuardianAuthorizationRepository implements GuardianAuthorizationRepository {
  constructor(private readonly db: Pick<Database, 'select'>) {}
  async authorize(input: GuardianAuthorizationRequest, now: Date) {
    const request = GuardianAuthorizationRequestSchema.parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de autorização inválido.')
    let until = now.getTime() + 2_000
    let version: number | null = null
    // Portador único da sessão do responsável (Kids adulto ou regular própria), no MESMO SQL.
    const carrier = guardianSessionState(this.db, now)
    const [row] = await this.db
      .select({
        session: carrier.columns,
        userVersion: users.version,
        // Mesmo titular da família que o Kids lê. A origem institucional exige alocação própria.
        activityOwner:
          request.activityFamily && request.permission === 'read_progress'
            ? sql<string | null>`(select f.legacy_owner_user_id from ${familyAccounts} f
             where f.id=${profiles.familyId} and f.state in ('active','recovery_pending')
             and ${profiles.accountUserId} is not null
             and not exists(select 1 from ${institutionLearnerProfiles} i where i.provisional_profile_id=${profiles.id})
             and not exists(select 1 from ${profileCreationIntents} c where c.profile_id=${profiles.id} and c.user_id is distinct from ${profiles.accountUserId}))`
            : sql<null>`null`,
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
          guardianAuthorityMatchesActivation(),
          eq(guardianAuthorities.state, 'confirmed'),
          lte(guardianAuthorities.assessedAt, now),
          or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
        ),
      )
      .where(
        and(
          eq(refreshTokenFamilies.id, request.actor.sessionId),
          eq(refreshTokenFamilies.userId, request.actor.userId),
          carrier.predicate,
        ),
      )
      .limit(1)
    if (row) {
      const session = verifyGuardianSessionRow(row.session)
      if (
        session &&
        session.sessionId === request.actor.sessionId &&
        session.authenticatedAt <= Math.floor(now.getTime() / 1_000)
      ) {
        until = Math.min(until, session.expiresAt.getTime())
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
      actor: request.actor,
      profileId: request.profileId,
      permission: request.permission,
      ...(version !== null && row?.activityOwner
        ? { activityFamilyAccountId: row.activityOwner }
        : {}),
      allowed: version !== null,
      authorizationVersion: version,
      validUntil: new Date(until).toISOString(),
    })
  }
}
