import { and, asc, eq, ilike, inArray, isNull, ne, or, type SQL, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type {
  CreateProfileOutcome,
  ProfileCreationRequest,
  ProfileOwner,
  ProfileRepository,
  ProfileWithAccountRow,
  SearchProfilesFilter,
} from '../../../domain/ports/profile-repository.port'
import type { ProfileAggregate } from '../../../domain/profile/profile.aggregate'
import {
  type ProfileDetailsDecision,
  type ProfileDetailsState,
  profileDetailsState,
} from '../../../domain/profile/profile-details'
import { activeAccountPredicate } from './account-deletion-state'
import {
  type AdultConsentFacts,
  consentSelectionKey,
  readAdultConsentFacts,
} from './adult-consent-state'
import type { Database } from './db'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { legacyProfileReadPredicate } from './legacy-profile-read'
import { ownedProfilePredicate, requireProfileOwner } from './owned-profile'
import { persistProfileDetails, profileFromRow, voiceInputEventRow } from './profile-details-state'
import {
  familyAccounts,
  institutionLinks,
  profileAdmissions,
  profileGuardians,
  profiles,
  profileVoiceInputEvents,
  users,
} from './schema'

const OwnerSchema = z.strictObject({ profileId: z.uuid(), accountUserId: z.uuid() })
const CreationRequestSchema = z.strictObject({
  requestId: z.uuid(),
  requestHash: z.string().regex(/^[0-9a-f]{64}$/),
})

/** Repositório de perfis (Drizzle/Postgres). */
export class DrizzleProfileRepository implements ProfileRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async canUseLegacySession(input: ProfileOwner): Promise<boolean> {
    const owner = OwnerSchema.parse(input)
    const [row] = await this.db
      .select({ id: profiles.id })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.accountUserId))
      .where(
        and(
          eq(profiles.id, owner.profileId),
          eq(profiles.accountUserId, owner.accountUserId),
          eq(profiles.status, 'active'),
          eq(profiles.admissionState, 'ready'),
          isNull(profiles.custodyKind),
          sql`not (${profileHasGuardianHistory()})`,
          activeAccountPredicate(),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  async listFamilySiblings(profileId: string): Promise<{ id: string; name: string }[]> {
    const own = alias(profiles, 'own_profile')
    const rows = await this.db
      .select({ id: profiles.id, nickname: profiles.publicNickname })
      .from(own)
      .innerJoin(
        familyAccounts,
        and(eq(familyAccounts.id, own.familyId), eq(familyAccounts.state, 'active')),
      )
      .innerJoin(profiles, and(eq(profiles.familyId, own.familyId), ne(profiles.id, own.id)))
      .where(
        and(
          eq(own.id, profileId),
          eq(own.custodyKind, 'family_account'),
          eq(own.status, 'active'),
          eq(own.admissionState, 'ready'),
          eq(profiles.custodyKind, 'family_account'),
          eq(profiles.status, 'active'),
          eq(profiles.admissionState, 'ready'),
        ),
      )
      .orderBy(asc(profiles.sortOrder), asc(profiles.id))
    // O mesmo nome da sessão de perfil antiga (`displayName`): o apelido público, nunca o nome.
    return rows.map((row) => ({ id: row.id, name: row.nickname ?? 'Criador(a)' }))
  }

  /** Leitura de privacidade no mesmo snapshot, sem converter indicadores parentais em escolhas adultas. */
  private readProfiles(where: (now: Date) => SQL | undefined, ordered = false) {
    return this.db.transaction(
      async (tx) => {
        const now = this.clock()
        if (!Number.isFinite(now.getTime())) throw new Error('Relógio de perfil inválido.')
        const rows = await tx
          .select({ profile: profiles, parentalContext: guardianMinorAgePredicate(now) })
          .from(profiles)
          .leftJoin(users, eq(users.id, profiles.accountUserId))
          .where(where(now))
          .orderBy(...(ordered ? [asc(profiles.sortOrder), asc(profiles.id)] : []))
        const selections = rows
          .filter((row) => !row.parentalContext && row.profile.status === 'active')
          .flatMap(({ profile }) =>
            (['social_publication', 'voice_messages'] as const).map((purpose) => ({
              profileId: profile.id,
              purpose,
              context: { kind: 'platform' as const },
            })),
          )
        const facts = new Map<string, AdultConsentFacts>()
        for (let start = 0; start < selections.length; start += 1_000)
          for (const [key, value] of await readAdultConsentFacts(
            tx,
            selections.slice(start, start + 1_000),
            now,
          ))
            facts.set(key, value)
        let until = now.getTime() + 2_000
        const result = rows.map(({ profile, parentalContext }) => {
          if (parentalContext) {
            until = Math.min(
              until,
              guardianParentalAgeDeadline(profile.birthDate, now, null)?.getTime() ?? Infinity,
            )
            return profileFromRow(profile)
          }
          const privacy = (purpose: 'social_publication' | 'voice_messages') => {
            const fact = facts.get(
              consentSelectionKey({
                profileId: profile.id,
                purpose,
                context: { kind: 'platform' },
              }),
            )
            const state = fact?.state
            if (state) until = Math.min(until, Date.parse(state.validUntil))
            const enabled = state?.state === 'allowed'
            const receipt = fact?.decisions.find((decision) =>
              state?.decisionRefs.includes(decision.id),
            )
            return { enabled, at: enabled && receipt ? new Date(receipt.createdAt) : null }
          }
          const voice = privacy('voice_messages')
          return profileFromRow({
            ...profile,
            publicProfileEnabled: privacy('social_publication').enabled,
            voiceInputEnabled: voice.enabled,
            voiceInputEnabledAt: voice.at,
          })
        })
        const completed = this.clock().getTime()
        if (!Number.isFinite(completed) || completed < now.getTime() || completed >= until)
          throw new FamilyAuthorityUnavailableError()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  listForParent(accountUserId: string): Promise<ProfileAggregate[]> {
    return this.readProfiles(
      () => and(eq(profiles.accountUserId, accountUserId), eq(profiles.status, 'active')),
      true,
    )
  }

  listLegacyForSession(accountUserId: string, includePending: boolean) {
    return this.readProfiles(
      (now) => legacyProfileReadPredicate(accountUserId, includePending, now),
      true,
    )
  }

  listActiveByAccount(accountUserId: string): Promise<ProfileAggregate[]> {
    return this.readProfiles(
      () =>
        and(
          eq(profiles.accountUserId, accountUserId),
          eq(profiles.status, 'active'),
          eq(profiles.admissionState, 'ready'),
        ),
      true,
    )
  }

  async findById(id: string): Promise<ProfileAggregate | null> {
    const rows = await this.readProfiles(() => and(eq(profiles.id, id), ownedProfilePredicate()))
    return rows[0] ?? null
  }

  async findByCreationRequest(accountUserId: string, requestId: string) {
    const [row] = await this.db
      .select({ profile: profiles, requestHash: profileAdmissions.requestHash })
      .from(profileAdmissions)
      .innerJoin(profiles, eq(profiles.id, profileAdmissions.profileId))
      .innerJoin(users, eq(users.id, profiles.accountUserId))
      .where(
        and(
          eq(profileAdmissions.accountUserId, accountUserId),
          eq(profiles.accountUserId, accountUserId),
          eq(profileAdmissions.requestId, requestId),
          activeAccountPredicate(),
        ),
      )
      .limit(1)
    return row ? { profile: profileFromRow(row.profile), requestHash: row.requestHash } : null
  }

  async listByIds(ids: string[]): Promise<ProfileAggregate[]> {
    if (ids.length === 0) return []
    return this.readProfiles(() =>
      and(inArray(profiles.id, ids), eq(profiles.admissionState, 'ready'), ownedProfilePredicate()),
    )
  }

  async listActiveByIds(ids: string[]): Promise<ProfileAggregate[]> {
    if (ids.length === 0) return []
    return this.readProfiles(() =>
      and(
        inArray(profiles.id, ids),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        ownedProfilePredicate(),
      ),
    )
  }

  async searchWithAccount(
    filter: SearchProfilesFilter,
  ): Promise<{ items: ProfileWithAccountRow[]; total: number }> {
    const where = buildSearchWhere(filter.q)
    // Página + total com o MESMO where (molde do list do user.repository).
    const [rows, [counted]] = await Promise.all([
      this.db
        .select({
          id: profiles.id,
          name: profiles.name,
          publicNickname: profiles.publicNickname,
          avatarUrl: profiles.avatarUrl,
          birthDate: profiles.birthDate,
          accountUserId: profiles.accountUserId,
          accountId: users.id,
          accountEmail: users.email,
          accountFirstName: users.firstName,
          accountLastName: users.lastName,
        })
        .from(profiles)
        .leftJoin(users, eq(users.id, profiles.accountUserId))
        .where(where)
        .orderBy(asc(profiles.name), asc(profiles.id))
        .limit(filter.limit)
        .offset(filter.offset),
      this.db
        .select({ count: sql<number>`cast(count(${profiles.id}) as integer)` })
        .from(profiles)
        .leftJoin(users, eq(users.id, profiles.accountUserId))
        .where(where),
    ])
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        publicNickname: row.publicNickname,
        avatarUrl: row.avatarUrl,
        birthDate: row.birthDate,
        accountUserId: requireProfileOwner(row.accountUserId),
        // LEFT JOIN sem linha → todas as colunas da conta vêm null (conta apagada).
        account:
          row.accountId !== null &&
          row.accountEmail !== null &&
          row.accountFirstName !== null &&
          row.accountLastName !== null
            ? {
                id: row.accountId,
                email: row.accountEmail,
                firstName: row.accountFirstName,
                lastName: row.accountLastName,
              }
            : null,
      })),
      total: counted?.count ?? 0,
    }
  }

  async createWithinLimit(
    profile: ProfileAggregate,
    maxProfiles: number,
    requestInput: ProfileCreationRequest,
  ): Promise<CreateProfileOutcome> {
    const s = structuredClone(profile.toSnapshot())
    const request = CreationRequestSchema.parse(requestInput)
    const change = structuredClone(profile.voiceInputChange)
    if (s.admissionState !== 'pending') throw new Error('New profiles must require admission')
    const outcome = await this.db.transaction(async (tx): Promise<CreateProfileOutcome> => {
      // Serializa os creates DESTA conta (o xact-lock solta no commit/rollback) →
      // contagem + insert viram atômicos: dois creates simultâneos não furam o teto.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${s.accountUserId}`}, 0))`,
      )
      const [account] = await tx
        .select({ status: users.status })
        .from(users)
        .where(and(eq(users.id, s.accountUserId), activeAccountPredicate()))
        .limit(1)
        .for('update')
      if (account?.status !== 'active') return { outcome: 'account_inactive' as const }
      const [existing] = await tx
        .select({ profile: profiles, requestHash: profileAdmissions.requestHash })
        .from(profileAdmissions)
        .innerJoin(profiles, eq(profiles.id, profileAdmissions.profileId))
        .where(
          and(
            eq(profileAdmissions.accountUserId, s.accountUserId),
            eq(profiles.accountUserId, s.accountUserId),
            eq(profileAdmissions.requestId, request.requestId),
          ),
        )
        .limit(1)
      if (existing)
        return existing.requestHash === request.requestHash
          ? { outcome: 'reused', profile: profileFromRow(existing.profile) }
          : { outcome: 'request_conflict' }
      const [agg] = await tx
        .select({
          count: sql<number>`count(*)::int`,
          maxOrder: sql<number>`coalesce(max(${profiles.sortOrder}), -1)::int`,
        })
        .from(profiles)
        .where(and(eq(profiles.accountUserId, s.accountUserId), eq(profiles.status, 'active')))
      if ((agg?.count ?? 0) >= maxProfiles) return { outcome: 'limit_reached' as const }
      const [row] = await tx
        .insert(profiles)
        .values({
          id: s.id,
          accountUserId: s.accountUserId,
          name: s.name,
          publicNickname: s.publicNickname ?? null,
          identityConfirmedAt: s.identityConfirmedAt ?? null,
          avatarUrl: s.avatarUrl,
          whatsapp: s.whatsapp,
          birthDate: s.birthDate,
          publicProfileEnabled: s.publicProfileEnabled,
          voiceInputEnabled: s.voiceInputEnabled,
          voiceInputEnabledAt: s.voiceInputEnabledAt,
          status: s.status,
          admissionState: 'pending',
          sortOrder: (agg?.maxOrder ?? -1) + 1,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        })
        .returning()
      if (!row) throw new Error('A criação do perfil não retornou a identidade persistida.')
      // Criado já com a fala ligada: a 1ª linha da trilha entra na MESMA transação.
      if (change) await tx.insert(profileVoiceInputEvents).values(voiceInputEventRow(s, change))
      await tx.insert(profileAdmissions).values({
        profileId: s.id,
        accountUserId: s.accountUserId,
        requestId: request.requestId,
        requestHash: request.requestHash,
        nextAttemptAt: s.createdAt,
        createdAt: s.createdAt,
        updatedAt: s.createdAt,
      })
      // `row` sempre existe após um insert bem-sucedido (não-condicional).
      return { outcome: 'created' as const, profile: profileFromRow(row) }
    })
    if (outcome.outcome === 'created') profile.markVoiceInputChangeSaved()
    return outcome
  }

  async editDetails(
    ownerInput: ProfileOwner,
    decide: (current: ProfileDetailsState) => ProfileDetailsDecision,
  ): Promise<ProfileAggregate | null> {
    const owner = OwnerSchema.parse(ownerInput)
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${owner.accountUserId}`}, 0))`,
      )
      const [account] = await tx
        .select({ status: users.status })
        .from(users)
        .where(and(eq(users.id, owner.accountUserId), activeAccountPredicate()))
        .for('update')
      if (account?.status !== 'active') return null
      const checkedAt = this.clock()
      const [row] = await tx
        .select()
        .from(profiles)
        .where(
          and(
            eq(profiles.id, owner.profileId),
            eq(profiles.accountUserId, owner.accountUserId),
            guardianMinorAgePredicate(checkedAt),
          ),
        )
        .for('update')
      if (row?.status !== 'active') return null
      // Sob o lock do perfil: histórico explícito nunca volta à autoridade do comprador.
      const [guardian] = await tx
        .select({ id: profileGuardians.userId })
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, row.id))
        .limit(1)
      if (row.custodyKind !== null || guardian) return null
      const until =
        guardianParentalAgeDeadline(row.birthDate, checkedAt, null)?.getTime() ?? Infinity
      const profile = profileFromRow(row)
      const decision = structuredClone(decide(profileDetailsState(profile)))
      const saved = await persistProfileDetails(tx, row, decision)
      const completed = this.clock().getTime()
      if (!Number.isFinite(completed) || completed < checkedAt.getTime() || completed >= until)
        throw new FamilyAuthorityUnavailableError()
      return saved ? profileFromRow(saved) : null
    })
  }

  async archiveOwned(ownerInput: ProfileOwner, nowInput: Date): Promise<boolean> {
    const owner = OwnerSchema.parse(ownerInput)
    const now = new Date(z.date().parse(nowInput).getTime())
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${owner.accountUserId}`}, 0))`,
      )
      const [account] = await tx
        .select({ status: users.status })
        .from(users)
        .where(and(eq(users.id, owner.accountUserId), activeAccountPredicate()))
        .for('update')
      if (account?.status !== 'active') return false
      const checkedAt = this.clock()
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(
          and(
            eq(profiles.id, owner.profileId),
            eq(profiles.accountUserId, owner.accountUserId),
            guardianMinorAgePredicate(checkedAt),
          ),
        )
        .for('update')
      if (!profile) return false
      const [guardian] = await tx
        .select({ id: profileGuardians.userId })
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, profile.id))
        .limit(1)
      if (profile.custodyKind !== null || guardian) return false
      const until =
        guardianParentalAgeDeadline(profile.birthDate, checkedAt, null)?.getTime() ?? Infinity
      if (profile.status === 'archived') return true
      await tx
        .update(profiles)
        .set({ status: 'archived', updatedAt: now })
        .where(eq(profiles.id, owner.profileId))
      await tx
        .update(profileAdmissions)
        .set({
          status: 'cancelled',
          completedAt: now,
          leaseId: null,
          leaseUntil: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(profileAdmissions.profileId, owner.profileId),
            eq(profileAdmissions.status, 'pending'),
          ),
        )
      // Os vínculos do perfil com instituições acabam junto (Famílias e Escolas, lote 10).
      await tx
        .update(institutionLinks)
        .set({ status: 'ended', endsAt: now, updatedAt: now })
        .where(
          and(
            eq(institutionLinks.subjectId, owner.profileId),
            eq(institutionLinks.subjectKind, 'profile'),
            ne(institutionLinks.status, 'ended'),
          ),
        )
      const completed = this.clock().getTime()
      if (!Number.isFinite(completed) || completed < checkedAt.getTime() || completed >= until)
        throw new FamilyAuthorityUnavailableError()
      return true
    })
  }
}

/**
 * WHERE da busca unificada: SÓ perfis ativos; com `q`, OR sobre nome do perfil
 * e e-mail/nome/sobrenome da conta. `q` é busca LITERAL: escapa os curingas do
 * LIKE (\, %, _) — espelha o `buildListWhere` do user.repository (achado B5).
 */
function buildSearchWhere(qRaw: string | undefined): SQL | undefined {
  // E5: a busca da equipe lista os perfis das famílias; o provisório da escola fica de fora.
  const clauses: SQL[] = [
    eq(profiles.status, 'active'),
    eq(profiles.admissionState, 'ready'),
    ownedProfilePredicate(),
  ]
  const q = qRaw?.trim()
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
    const accountSearch = sql<string>`${users.firstName} || ' ' || ${users.lastName} || ' ' || ${users.email}`
    const match = or(
      ilike(profiles.name, like),
      ilike(profiles.publicNickname, like),
      // Um único documento pesquisável cobre e-mail, partes isoladas E o nome
      // completo atravessando first_name e last_name. A expressão é idêntica à
      // do índice trigram declarado no schema.
      ilike(accountSearch, like),
    )
    if (match) clauses.push(match)
  }
  return and(...clauses)
}
