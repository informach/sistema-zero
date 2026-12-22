import {
  type SubjectStanding,
  type SubjectStandingRequest,
  SubjectStandingSchema,
} from '@sistemazero/core/multiplayer/subject-standing'
import { and, eq, isNull, notExists } from 'drizzle-orm'
import type { SubjectStandingRepository } from '../../../domain/ports/subject-standing.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { ownedProfilePredicate } from './owned-profile'
import { profiles, sponsoredPlayGuests, userDeletionReceipts, users } from './schema'
import { profileDelegationScope, profileStudyCustodyPredicate } from './study-custody-state'

/**
 * A condição do autor de uma sala multiplayer (5.5), pelos mesmos predicados da sessão própria e do
 * estudo, sem exigir sessão viva: conta ativa e sem exclusão; na criança, também o perfil ativo e
 * pronto, a custódia da família e a guarda vigente da conta sobre o perfil; no convidado gratuito
 * (5.4), o convidado vivo desta conta.
 */
export class DrizzleSubjectStandingRepository implements SubjectStandingRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(request: SubjectStandingRequest): Promise<SubjectStanding> {
    const now = this.clock()
    const active = await this.active(request, now)
    return SubjectStandingSchema.parse({
      request,
      state: active ? 'active' : 'inactive',
      checkedAt: now.toISOString(),
    })
  }

  private async active(request: SubjectStandingRequest, now: Date): Promise<boolean> {
    const [account] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.id, request.accountId),
          activeAccountPredicate(),
          notExists(
            this.db
              .select({ id: userDeletionReceipts.userId })
              .from(userDeletionReceipts)
              .where(eq(userDeletionReceipts.userId, users.id)),
          ),
        ),
      )
      .limit(1)
    if (!account) return false
    // O adulto é a própria conta (a origem da sala guarda os dois iguais).
    if (request.audience === 'adult') return request.profileId === request.accountId
    // 5.4: o convidado gratuito segue vivo (não apagado) e é deste responsável.
    if (request.audience === 'guest') {
      const [guest] = await this.db
        .select({ id: sponsoredPlayGuests.id })
        .from(sponsoredPlayGuests)
        .where(
          and(
            eq(sponsoredPlayGuests.id, request.profileId),
            eq(sponsoredPlayGuests.sponsorUserId, request.accountId),
            isNull(sponsoredPlayGuests.deletedAt),
          ),
        )
        .limit(1)
      return Boolean(guest)
    }
    const [profile] = await this.db
      .select({
        accountUserId: profiles.accountUserId,
        custodyKind: profiles.custodyKind,
        hasGuardianHistory: profileHasGuardianHistory(),
      })
      .from(profiles)
      .where(
        and(
          eq(profiles.id, request.profileId),
          eq(profiles.status, 'active'),
          eq(profiles.admissionState, 'ready'),
          ownedProfilePredicate(),
          profileStudyCustodyPredicate(),
        ),
      )
      .limit(1)
    if (!profile) return false
    return (
      (await profileDelegationScope(
        this.db,
        request.accountId,
        request.profileId,
        profile,
        now,
      )) !== null
    )
  }
}
