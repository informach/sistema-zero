import { and, asc, between, eq, isNotNull, isNull, notExists, sql } from 'drizzle-orm'
import type {
  AdultNoticeCandidate,
  ProfileAdultNoticeRepository,
} from '../../../domain/ports/profile-adult-notice-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { currentContinuityGuardianPredicate } from './profile-continuity-confirmer'
import {
  guardianAuthorities,
  profileAdultNotices,
  profileAdultOwners,
  profileGuardians,
  profiles,
  users,
} from './schema'

/**
 * Candidatos e dedupe do aviso de continuidade. Destinatário é o responsável principal nominal
 * confirmado. O snapshot do criador só serve à ponte legada sem qualquer histórico de guarda.
 */
export class DrizzleProfileAdultNoticeRepository implements ProfileAdultNoticeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async listCandidates(input: {
    birthDateFrom: string
    birthDateTo: string
    limit: number
  }): Promise<AdultNoticeCandidate[]> {
    const now = this.clock()
    if (!Number.isFinite(now.getTime()))
      throw new Error('Relógio inválido para aviso de continuidade.')
    const recipient = sql<string>`case
      when ${profiles.custodyKind}='family_account' and ${guardianAuthorities.id} is not null
        then ${profileGuardians.userId}
      when ${profiles.custodyKind} is null and not ${profileHasGuardianHistory()}
        then ${profiles.accountUserId}
      else null end`
    const rows = await this.db
      .select({
        profileId: profiles.id,
        profileName: sql<string>`coalesce(nullif(btrim(${profiles.publicNickname}),''),'Seu familiar')`,
        birthDate: profiles.birthDate,
        accountUserId: users.id,
        guardianEmail: users.email,
        guardianFirstName: users.firstName,
      })
      .from(profiles)
      .leftJoin(
        profileGuardians,
        and(eq(profileGuardians.profileId, profiles.id), eq(profileGuardians.role, 'principal')),
      )
      .leftJoin(guardianAuthorities, currentContinuityGuardianPredicate(now))
      .innerJoin(users, eq(users.id, recipient))
      .leftJoin(profileAdultNotices, eq(profileAdultNotices.profileId, profiles.id))
      .where(
        and(
          eq(profiles.status, 'active'),
          eq(profiles.admissionState, 'ready'),
          isNotNull(profiles.birthDate),
          between(profiles.birthDate, input.birthDateFrom, input.birthDateTo),
          activeAccountPredicate(),
          isNull(profileAdultNotices.profileId),
          notExists(
            this.db
              .select({ id: profileAdultOwners.profileId })
              .from(profileAdultOwners)
              .where(eq(profileAdultOwners.profileId, profiles.id)),
          ),
        ),
      )
      .orderBy(asc(profiles.birthDate), asc(profiles.id))
      .limit(input.limit)
    // A junção com a conta já tira o perfil provisório da escola (sem conta); o filtro só estreita.
    return rows.flatMap((row) =>
      row.birthDate && row.accountUserId
        ? [{ ...row, birthDate: row.birthDate, accountUserId: row.accountUserId }]
        : [],
    )
  }

  async markNotified(input: {
    profileId: string
    accountUserId: string
    turnedAdultOn: string
    notifiedAt: Date
  }): Promise<void> {
    await this.db
      .insert(profileAdultNotices)
      .values({
        profileId: input.profileId,
        accountUserId: input.accountUserId,
        turnedAdultOn: input.turnedAdultOn,
        notifiedAt: input.notifiedAt,
      })
      .onConflictDoNothing({ target: profileAdultNotices.profileId })
  }
}
