import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { and, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  GUARDIAN_AUTHORIZATION_BATCH_MAX,
  type GuardianAuthorizationRepository,
} from '../../../domain/ports/guardian-authorization-repository.port'
import type { Database } from './db'
import { guardianParentalAgeDeadline, guardianParentalAgePredicate } from './guardian-age-state'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
  profileHasGuardianHistory,
} from './guardian-authority-state'
import { guardianSessionState, verifyGuardianSessionRow } from './parent-session-state'
import {
  guardianAuthorities,
  profileAdultDelegations,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from './schema'

/** Uma única leitura SQL: sessão atual, perfil, guarda e prova no mesmo snapshot. Sem cache. */
export class DrizzleGuardianAuthorizationRepository implements GuardianAuthorizationRepository {
  constructor(private readonly db: Pick<Database, 'select'>) {}
  async authorize(input: GuardianAuthorizationRequest, now: Date) {
    const [decision] = await this.authorizeBatch([input], now)
    if (!decision) throw new Error('Autorização solicitada ausente.')
    return decision
  }
  async authorizeBatch(input: readonly GuardianAuthorizationRequest[], now: Date) {
    const requests = z
      .array(GuardianAuthorizationRequestSchema)
      .max(GUARDIAN_AUTHORIZATION_BATCH_MAX)
      .parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de autorização inválido.')
    const request = requests[0]
    if (!request) return []
    if (
      requests.some(
        (entry) =>
          entry.actor.userId !== request.actor.userId ||
          entry.actor.sessionId !== request.actor.sessionId ||
          entry.permission !== request.permission,
      )
    )
      throw new Error('O lote exige o mesmo ator, sessão e permissão.')
    // Portador único da sessão do responsável (Kids adulto ou regular própria), no MESMO SQL.
    const carrier = guardianSessionState(this.db, now)
    const rows = await this.db
      .select({
        profileId: profiles.id,
        session: carrier.columns,
        userVersion: users.version,
        hasGuardianHistory: profileHasGuardianHistory(),
        profile: {
          custodyKind: profiles.custodyKind,
          accountUserId: profiles.accountUserId,
          birthDate: profiles.birthDate,
        },
        delegation: {
          version: profileAdultDelegations.version,
          expiresAt: profileAdultDelegations.expiresAt,
        },
        guardian: {
          authorizationVersion: profileGuardians.authorizationVersion,
          endsAt: profileGuardians.endsAt,
        },
        authority: { id: guardianAuthorities.id, expiresAt: guardianAuthorityDeadline() },
      })
      .from(refreshTokenFamilies)
      .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
      .innerJoin(
        profiles,
        and(
          inArray(
            profiles.id,
            requests.map((entry) => entry.profileId),
          ),
          eq(profiles.status, 'active'),
        ),
      )
      .leftJoin(
        profileAdultDelegations,
        and(
          eq(profileAdultDelegations.profileId, profiles.id),
          eq(profileAdultDelegations.guardianUserId, request.actor.userId),
        ),
      )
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
          guardianAuthorityMatchesActivation(now),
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
          guardianParentalAgePredicate(request.actor.userId, now, {
            permission: request.permission,
          }),
        ),
      )
      .limit(requests.length)
    const indexed = new Map(rows.map((row) => [row.profileId, row]))
    if (indexed.size !== rows.length) throw new Error('Autorização de perfil ambígua.')
    return requests.map((request) => {
      const row = indexed.get(request.profileId)
      let until = now.getTime() + 2_000
      let version: number | null = null
      if (row) {
        const session = verifyGuardianSessionRow(row.session)
        if (
          session &&
          session.sessionId === request.actor.sessionId &&
          session.authenticatedAt <= Math.floor(now.getTime() / 1_000)
        ) {
          until = Math.min(until, session.expiresAt.getTime())
          const ageUntil = guardianParentalAgeDeadline(
            row.profile.birthDate,
            now,
            row.delegation?.expiresAt ?? null,
          )
          if (ageUntil) until = Math.min(until, ageUntil.getTime())
          if (
            ['family_account', 'recovery_pending'].includes(row.profile.custodyKind ?? '') &&
            row.guardian &&
            row.authority
          ) {
            version = row.guardian.authorizationVersion + (row.delegation?.version ?? 0)
            if (row.guardian.endsAt) until = Math.min(until, row.guardian.endsAt.getTime())
            if (row.authority.expiresAt) until = Math.min(until, row.authority.expiresAt.getTime())
          } else if (
            !row.hasGuardianHistory &&
            row.profile.custodyKind === null &&
            row.profile.accountUserId === request.actor.userId
          ) {
            // Ponte somente para perfis ainda não migrados. Custódia explícita nunca volta ao antigo dono.
            version = row.userVersion + 1 + (row.delegation?.version ?? 0)
          }
        }
      }
      return GuardianAuthorizationDecisionSchema.parse({
        ...request,
        allowed: version !== null,
        authorizationVersion: version,
        validUntil: new Date(until).toISOString(),
      })
    })
  }
}
