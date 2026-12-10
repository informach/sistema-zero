import {
  type EditParentProfileDetailsCommand,
  LegacyParentProfileDetailsSchema,
  type ParentProfileDetailsRead,
  type ParentProfileDetailsReceipt,
  ParentProfileDetailsReceiptSchema,
  ParentProfileDetailsSchema,
  type VerifiedActor,
} from '@sistemazero/core/family-identity'
import { and, eq, sql } from 'drizzle-orm'
import { GuardianVersionConflictError } from '../../../domain/family/family.errors'
import type { ProfileAdministrationRepository } from '../../../domain/ports/profile-administration-repository.port'
import {
  ProfileDetailsRequestConflictError,
  ProfileDetailsVersionConflictError,
} from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import { persistProfileDetails } from './profile-details-state'
import { auditLogs, profileDetailsOperations, profileGuardians, profiles, users } from './schema'

/** A prova é lida junto da gravação; nenhuma HTTP é executada sob lock. */
export class DrizzleProfileAdministrationRepository implements ProfileAdministrationRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(actor: VerifiedActor, profileId: string) {
    const now = this.clock()
    return readForCurrentParent<ParentProfileDetailsRead | null>(
      this.db,
      this.clock,
      actor,
      now,
      async (tx) => {
        const [row] = await tx
          .select()
          .from(profiles)
          .where(and(eq(profiles.id, profileId), guardianMinorAgePredicate(now)))
          .limit(1)
        if (row?.status !== 'active') return { value: null, validUntil: Infinity }
        if (row.custodyKind === null && row.accountUserId === actor.actorId) {
          const [guardian] = await tx
            .select({ userId: profileGuardians.userId })
            .from(profileGuardians)
            .where(eq(profileGuardians.profileId, profileId))
            .limit(1)
          if (!guardian)
            return {
              value: LegacyParentProfileDetailsSchema.parse({ kind: 'legacy_profile', profileId }),
              validUntil:
                guardianParentalAgeDeadline(row.birthDate, now, null)?.getTime() ?? Infinity,
            }
        }
        const authority = await readGuardianAuthority(
          tx,
          actor.actorId,
          profileId,
          'organize_activities',
          now,
          false,
        )
        if (authority?.guardian.role !== 'principal') return { value: null, validUntil: Infinity }
        if (!['family_account', 'recovery_pending'].includes(row.custodyKind ?? ''))
          return { value: null, validUntil: Infinity }
        return {
          value: ParentProfileDetailsSchema.parse({
            profileId: row.id,
            detailsVersion: row.detailsVersion,
            guardianAuthorizationVersion: authority.guardian.authorizationVersion,
            fullName: row.name,
            publicNickname: row.publicNickname,
            avatarUrl: row.avatarUrl,
            whatsapp: row.whatsapp,
            birthDate: row.birthDate,
            identityConfirmed: Boolean(row.identityConfirmedAt && row.publicNickname),
          }),
          validUntil: authority.validUntil?.getTime() ?? Infinity,
        }
      },
    )
  }

  async edit(
    actor: VerifiedActor,
    profileId: string,
    command: EditParentProfileDetailsCommand,
    requestHash: string,
  ) {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`}, 0))`,
      )
      await tx.select({ id: users.id }).from(users).where(eq(users.id, actor.actorId)).for('update')
      const ageAt = this.clock()
      const [row] = await tx
        .select()
        .from(profiles)
        .where(and(eq(profiles.id, profileId), guardianMinorAgePredicate(ageAt)))
        .for('update')
      if (
        row?.status !== 'active' ||
        !['family_account', 'recovery_pending'].includes(row.custodyKind ?? '')
      )
        return null
      return withCurrentParentCommand<ParentProfileDetailsReceipt | null>(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          limitUntil(guardianParentalAgeDeadline(row.birthDate, ageAt, null))
          const authority = await readGuardianAuthority(
            tx,
            actor.actorId,
            profileId,
            'organize_activities',
            now,
            false,
          )
          if (authority?.guardian.role !== 'principal') return null
          limitUntil(authority.validUntil)
          if (authority.guardian.authorizationVersion !== command.expectedGuardianVersion)
            throw new GuardianVersionConflictError()
          const [replay] = await tx
            .select()
            .from(profileDetailsOperations)
            .where(
              and(
                eq(profileDetailsOperations.actorUserId, actor.actorId),
                eq(profileDetailsOperations.requestId, command.requestId),
              ),
            )
            .limit(1)
          if (replay) {
            if (replay.profileId !== profileId || replay.requestHash !== requestHash)
              throw new ProfileDetailsRequestConflictError()
            return ParentProfileDetailsReceiptSchema.parse({
              requestId: replay.requestId,
              profileId,
              detailsVersion: replay.detailsVersion,
            })
          }
          if (row.detailsVersion !== command.expectedDetailsVersion)
            throw new ProfileDetailsVersionConflictError()
          const saved = await persistProfileDetails(tx, row, {
            changes: command.changes,
            voiceActor: { kind: 'parent' },
            now,
          })
          if (!saved) throw new Error('O perfil travado não foi atualizado.')
          await tx.insert(profileDetailsOperations).values({
            actorUserId: actor.actorId,
            requestId: command.requestId,
            profileId,
            requestHash,
            detailsVersion: saved.detailsVersion,
            createdAt: now,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: actor.actorId,
            action: 'auth.profile.details_updated',
            method: 'PATCH',
            path: '/auth/parents/profiles/:id/details',
            targetId: profileId,
            status: 200,
            requestId: command.requestId,
            createdAt: now,
          })
          return ParentProfileDetailsReceiptSchema.parse({
            requestId: command.requestId,
            profileId,
            detailsVersion: saved.detailsVersion,
          })
        },
      )
    })
  }
}
