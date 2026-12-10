import { randomBytes, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type AdultLearnerDelegationCommand,
  AdultLearnerDelegationCommandSchema,
  AdultLearnerOwnershipSchema,
  type AdultLearnerPreferencesQuery,
  type AdultLearnerRevokeStudyGrantCommand,
  AdultLearnerRevokeStudyGrantCommandSchema,
  AdultLearnerRevokeStudyGrantReceiptSchema,
  AdultLearnerStudyGrantsPageSchema,
  type AdultLearnerStudyGrantsQuery,
  AdultLearnerStudyGrantsQuerySchema,
  FAMILY_CONTINUITY_ACKNOWLEDGEMENT,
  FAMILY_CONTINUITY_POLICY_VERSION,
  type FamilyContinuityClaimCommand,
  FamilyContinuityClaimCommandSchema,
  type FamilyContinuityDirectoryQuery,
  type FamilyContinuityInvitationCommand,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityInvitationViewSchema,
  type FamilyContinuityTokenCommand,
  type FamilyContinuityWithdrawCommand,
  FamilyContinuityWithdrawCommandSchema,
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, asc, desc, eq, gt, isNull, lte, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type {
  ContinuityClaimResult,
  FamilyContinuityRepository,
} from '../../../domain/ports/family-continuity-repository.port'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { StudyCodeInput } from '../../../domain/ports/study-access-repository.port'
import { STUDY_CODE_TTL_MS } from '../../../domain/study-access/policy'
import { lockActiveAccounts } from './account-deletion-state'
import { readAdultLearnerStudyScope } from './adult-learner-study-state'
import type { Database } from './db'
import { attachLegacyProfileGuardian, ensureLegacyOwnerFamily } from './family-bootstrap'
import {
  readContinuityClaimEligibility,
  continuityUnavailable as unavailable,
} from './family-continuity-claim-state'
import { readFamilyContinuityDirectory } from './family-continuity-directory'
import { readAdultLearnerPreferences } from './family-continuity-preferences'
import { readFamilyContinuityPreview } from './family-continuity-preview'
import { readForOwnRegularSession } from './own-regular-read'
import { withCurrentParentCommand } from './parent-session-state'
import { readContinuityConfirmer } from './profile-continuity-confirmer'
import { readCurrentRegularSession } from './regular-session-state'
import {
  auditLogs,
  otpCodes,
  profileAdultDelegations,
  profileAdultOwners,
  profileContinuityInvitations,
  profiles,
  refreshTokenFamilies,
  studyGrants,
  users,
} from './schema'
import { updateProfileStudyGrant } from './study-access.repository'
import { persistStudyCode } from './study-code-write'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Profile = typeof profiles.$inferSelect
const INVITATION_TTL_MS = 7 * 86_400_000
const ownershipView = (
  row: Pick<
    typeof profileAdultOwners.$inferSelect,
    'profileId' | 'userId' | 'confirmedAt' | 'version'
  >,
) =>
  AdultLearnerOwnershipSchema.parse({
    profileId: row.profileId,
    userId: row.userId,
    confirmedAt: row.confirmedAt.toISOString(),
    version: row.version,
  })
const invitationView = (
  row: typeof profileContinuityInvitations.$inferSelect,
  token: string | null = null,
) =>
  FamilyContinuityInvitationViewSchema.parse({
    requestId: row.id,
    profileId: row.profileId,
    state: row.state,
    expiresAt: row.expiresAt.toISOString(),
    token,
  })

/** Vínculo, consumo do contato e auditoria são atômicos. Não muda autor, família ou licença. */
export class DrizzleFamilyContinuityRepository implements FamilyContinuityRepository {
  readOwnStudyGrants(actor: RegularSessionActor, raw: AdultLearnerStudyGrantsQuery) {
    const query = AdultLearnerStudyGrantsQuerySchema.parse(raw)
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, window) => {
      await window.budget()
      if (!(await readAdultLearnerStudyScope(tx, actor.userId, query.profileId, window.now)))
        throw unavailable()
      await window.budget()
      const rows = await tx
        .select({
          id: studyGrants.id,
          label: studyGrants.label,
          createdAt: studyGrants.createdAt,
          expiresAt: studyGrants.expiresAt,
          lastUsedAt: studyGrants.lastUsedAt,
        })
        .from(studyGrants)
        .where(
          and(
            eq(studyGrants.accountUserId, actor.userId),
            eq(studyGrants.profileId, query.profileId),
            isNull(studyGrants.revokedAt),
            gt(studyGrants.expiresAt, window.now),
            query.cursor ? gt(studyGrants.id, query.cursor) : undefined,
          ),
        )
        .orderBy(asc(studyGrants.id))
        .limit(query.limit + 1)
      for (const row of rows) window.narrow(row.expiresAt)
      const visible = rows.slice(0, query.limit)
      return AdultLearnerStudyGrantsPageSchema.parse({
        profileId: query.profileId,
        grants: visible.map((row) => ({
          ...row,
          createdAt: row.createdAt.toISOString(),
          expiresAt: row.expiresAt.toISOString(),
          lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
        })),
        nextCursor: rows.length > query.limit ? visible.at(-1)?.id : null,
        checkedAt: window.now.toISOString(),
        validUntil: window.validUntil(),
      })
    })
  }
  revokeOwnStudyGrant(actor: RegularSessionActor, raw: AdultLearnerRevokeStudyGrantCommand) {
    const command = AdultLearnerRevokeStudyGrantCommandSchema.parse(raw)
    return this.command(
      actor,
      command.profileId,
      [actor.userId],
      true,
      async (tx, profile, now) => {
        if (!(await readAdultLearnerStudyScope(tx, actor.userId, profile.id, now)))
          throw unavailable()
        if (
          !(await updateProfileStudyGrant(
            tx,
            profile.id,
            command.grantId,
            { action: 'revoke' },
            now,
            actor.userId,
          ))
        )
          throw unavailable()
        await this.audit(
          tx,
          actor,
          profile.id,
          'profile.continuity.study_grant_revoked',
          command.grantId,
          now,
        )
        return AdultLearnerRevokeStudyGrantReceiptSchema.parse({ ...command, revoked: true })
      },
    )
  }
  readPreferences(actor: RegularSessionActor, query: AdultLearnerPreferencesQuery) {
    return readAdultLearnerPreferences(this.db, this.clock, actor, query)
  }
  preview(actor: RegularSessionActor, command: FamilyContinuityTokenCommand) {
    return readFamilyContinuityPreview(this.db, this.clock, actor, command)
  }
  readDirectory(actor: RegularSessionActor, query: FamilyContinuityDirectoryQuery) {
    return readFamilyContinuityDirectory(this.db, this.clock, actor, query)
  }
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly contactProof: {
      maxAttempts: number
      matches(code: string, hash: string): boolean
    },
  ) {
    if (!Number.isSafeInteger(contactProof.maxAttempts) || contactProof.maxAttempts < 1)
      throw new Error('Teto OTP inválido.')
  }

  /** Descoberta do próprio vínculo. Não expõe titulares a quem só foi responsável. */
  readOwn(actor: RegularSessionActor) {
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, { now, budget }) => {
      await budget()
      const [owner] = await tx
        .select()
        .from(profileAdultOwners)
        .where(
          and(
            eq(profileAdultOwners.userId, actor.userId),
            lte(profileAdultOwners.confirmedAt, now),
          ),
        )
        .limit(1)
      return owner ? ownershipView(owner) : null
    })
  }

  withdraw(actor: RegularSessionActor, raw: FamilyContinuityWithdrawCommand) {
    const command = FamilyContinuityWithdrawCommandSchema.parse(raw)
    return this.command(
      actor,
      command.profileId,
      [actor.userId],
      true,
      async (tx, profile, now, narrow) => {
        const relationship = await readContinuityConfirmer(tx, actor.userId, profile.id, now)
        if (!relationship) throw unavailable()
        narrow(relationship.validUntil)
        const [invitation] = await tx
          .select()
          .from(profileContinuityInvitations)
          .where(
            and(
              eq(profileContinuityInvitations.id, command.invitationId),
              eq(profileContinuityInvitations.profileId, profile.id),
              eq(profileContinuityInvitations.confirmerUserId, actor.userId),
            ),
          )
          .limit(1)
          .for('update')
        if (!invitation) throw unavailable()
        if (invitation.state !== 'pending') return invitationView(invitation)
        const [closed] = await tx
          .update(profileContinuityInvitations)
          .set({
            state: invitation.expiresAt <= now ? 'expired' : 'withdrawn',
            recipientEmail: null,
          })
          .where(
            and(
              eq(profileContinuityInvitations.id, invitation.id),
              eq(profileContinuityInvitations.state, 'pending'),
            ),
          )
          .returning()
        if (!closed) throw unavailable()
        await this.audit(
          tx,
          actor,
          profile.id,
          'profile.continuity.invitation_closed',
          invitation.id,
          now,
        )
        return invitationView(closed)
      },
    )
  }

  invite(actor: RegularSessionActor, raw: FamilyContinuityInvitationCommand) {
    const command = FamilyContinuityInvitationCommandSchema.parse(raw)
    return this.command(
      actor,
      command.profileId,
      [actor.userId],
      true,
      async (tx, profile, now, narrow) => {
        let relationship = await readContinuityConfirmer(tx, actor.userId, profile.id, now)
        if (!relationship) throw unavailable()
        narrow(relationship.validUntil)
        const stage = familyDependentStage(profile.birthDate, saoPauloDayKey(now))
        if (stage === 'minor' || stage === 'unknown') throw unavailable()
        if (profile.custodyKind === null) {
          // Preserva o vínculo legado real antes da continuidade. A autoridade sobre o adulto
          // ainda dependerá da escolha dele; não cria aceite, licença ou novo autor.
          const familyId = await ensureLegacyOwnerFamily(tx, actor.userId, now, randomUUID)
          await attachLegacyProfileGuardian(tx, profile.id, actor.userId, familyId, now, randomUUID)
          relationship = await readContinuityConfirmer(tx, actor.userId, profile.id, now)
          if (!relationship) throw unavailable()
          narrow(relationship.validUntil)
        }
        const hash = sha256Hex(canonicalJson({ actor: actor.userId, ...command }))
        const [existing] = await tx
          .select()
          .from(profileContinuityInvitations)
          .where(eq(profileContinuityInvitations.id, command.requestId))
          .limit(1)
          .for('update')
        if (existing) {
          if (
            existing.profileId !== profile.id ||
            existing.confirmerUserId !== actor.userId ||
            existing.requestHash !== hash
          )
            throw unavailable()
          return invitationView(existing)
        }
        const [owner] = await tx
          .select({ profileId: profileAdultOwners.profileId })
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, profile.id))
          .limit(1)
        if (owner) throw new ValidationError('O titular já confirmou este perfil.')
        const [confirmer] = await tx
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, actor.userId))
          .limit(1)
        if (!confirmer || confirmer.email.toLowerCase() === command.recipientEmail)
          throw unavailable()
        await tx
          .update(profileContinuityInvitations)
          .set({ state: 'expired', recipientEmail: null })
          .where(
            and(
              eq(profileContinuityInvitations.profileId, profile.id),
              eq(profileContinuityInvitations.state, 'pending'),
              lte(profileContinuityInvitations.expiresAt, now),
            ),
          )
        const [pending] = await tx
          .select({ id: profileContinuityInvitations.id })
          .from(profileContinuityInvitations)
          .where(
            and(
              eq(profileContinuityInvitations.profileId, profile.id),
              eq(profileContinuityInvitations.state, 'pending'),
            ),
          )
          .limit(1)
        if (pending)
          throw new ValidationError('Já existe um convite de continuidade para este perfil.')
        const token = randomBytes(32).toString('hex')
        const [created] = await tx
          .insert(profileContinuityInvitations)
          .values({
            id: command.requestId,
            profileId: profile.id,
            confirmerUserId: actor.userId,
            confirmerGuardianVersion: relationship.guardianVersion,
            profileAgeVersion: profile.ageVersion,
            recipientEmail: command.recipientEmail,
            requestHash: hash,
            tokenHash: sha256Hex(token),
            state: 'pending',
            createdAt: now,
            expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
          })
          .returning()
        if (!created) throw new Error('Convite não persistido.')
        await this.audit(
          tx,
          actor,
          profile.id,
          'profile.continuity.invited',
          command.requestId,
          now,
        )
        return invitationView(created, token)
      },
    )
  }

  createOwnStudyCode(actor: RegularSessionActor, input: StudyCodeInput): Promise<Date> {
    return this.command(
      actor,
      input.profileId,
      [actor.userId],
      true,
      async (tx, profile, now, narrow) => {
        if (
          input.accountUserId !== actor.userId ||
          input.durationDays !== 30 ||
          familyDependentStage(profile.birthDate, saoPauloDayKey(now)) !== 'adult_dependent' ||
          input.expiresAt <= now ||
          input.expiresAt.getTime() > now.getTime() + STUDY_CODE_TTL_MS ||
          !(await readAdultLearnerStudyScope(tx, actor.userId, profile.id, now))
        )
          throw unavailable()
        const milestones = familyContinuityMilestones(profile.birthDate)
        if (!milestones) throw unavailable()
        const birthday = new Date(milestones.dependentUntil)
        narrow(birthday)
        const expiresAt = new Date(Math.min(input.expiresAt.getTime(), birthday.getTime()))
        await persistStudyCode(tx, { ...input, expiresAt })
        await this.audit(
          tx,
          actor,
          profile.id,
          'profile.continuity.study_code_created',
          input.id,
          now,
        )
        return expiresAt
      },
    )
  }

  async claim(
    actor: RegularSessionActor,
    raw: FamilyContinuityClaimCommand,
  ): Promise<ContinuityClaimResult> {
    const command = FamilyContinuityClaimCommandSchema.parse(raw)
    const tokenHash = sha256Hex(command.token)
    const [hint] = await this.db
      .select({
        profileId: profileContinuityInvitations.profileId,
        confirmer: profileContinuityInvitations.confirmerUserId,
      })
      .from(profileContinuityInvitations)
      .where(eq(profileContinuityInvitations.tokenHash, tokenHash))
      .limit(1)
    if (!hint) throw unavailable()
    return this.command<ContinuityClaimResult>(
      actor,
      hint.profileId,
      [actor.userId, ...(hint.confirmer ? [hint.confirmer] : [])],
      false,
      async (tx, profile, now, narrow) => {
        const [invitation] = await tx
          .select()
          .from(profileContinuityInvitations)
          .where(eq(profileContinuityInvitations.tokenHash, tokenHash))
          .limit(1)
          .for('update')
        if (
          !invitation ||
          invitation.profileId !== profile.id ||
          invitation.confirmerUserId !== hint.confirmer
        )
          throw unavailable()
        const eligibility = await readContinuityClaimEligibility(
          tx,
          actor,
          profile,
          invitation,
          now,
          narrow,
        )
        if (eligibility.kind === 'claimed')
          return { kind: 'claimed', ownership: ownershipView(eligibility.owner) }
        // Mesma ordem da emissão de OTP; o consumo concorrente de step-up disputa a própria linha.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`otp:${actor.userId}:step_up`},0))`,
        )
        const [otp] = await tx
          .select()
          .from(otpCodes)
          .where(
            and(
              eq(otpCodes.userId, actor.userId),
              eq(otpCodes.purpose, 'step_up'),
              isNull(otpCodes.consumedAt),
              gt(otpCodes.expiresAt, now),
            ),
          )
          .orderBy(desc(otpCodes.createdAt), desc(otpCodes.id))
          .limit(1)
          .for('update')
        if (!otp) return { kind: 'invalid_contact_code' }
        if (
          otp.attempts >= this.contactProof.maxAttempts ||
          !this.contactProof.matches(command.code, otp.codeHash)
        ) {
          const attempts = otp.attempts + 1
          await tx
            .update(otpCodes)
            .set({
              attempts,
              ...(attempts >= this.contactProof.maxAttempts ? { consumedAt: now } : {}),
            })
            .where(eq(otpCodes.id, otp.id))
          return { kind: 'invalid_contact_code' }
        }
        narrow(otp.expiresAt)
        await tx
          .update(otpCodes)
          .set({ consumedAt: now })
          .where(and(eq(otpCodes.id, otp.id), isNull(otpCodes.consumedAt)))
        await tx
          .update(refreshTokenFamilies)
          .set({ authenticatedAt: now })
          .where(
            and(
              eq(refreshTokenFamilies.id, actor.sessionId),
              eq(refreshTokenFamilies.userId, actor.userId),
            ),
          )
        await tx
          .update(profileContinuityInvitations)
          .set({ state: 'completed', completedAt: now, recipientEmail: null })
          .where(eq(profileContinuityInvitations.id, invitation.id))
        const [created] = await tx
          .insert(profileAdultOwners)
          .values({
            profileId: profile.id,
            userId: actor.userId,
            invitationId: invitation.id,
            contactProofId: otp.id,
            policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
            acknowledgementSha256: sha256Hex(FAMILY_CONTINUITY_ACKNOWLEDGEMENT),
            confirmedAt: now,
            version: 1,
          })
          .returning()
        if (!created) throw new Error('Titularidade não persistida.')
        // Nenhuma delegação é criada: a escolha posterior do titular tem operação e versão próprias.
        await this.audit(tx, actor, profile.id, 'profile.continuity.claimed', invitation.id, now)
        return { kind: 'claimed', ownership: ownershipView(created) }
      },
    )
  }

  delegate(actor: RegularSessionActor, raw: AdultLearnerDelegationCommand) {
    const command = AdultLearnerDelegationCommandSchema.parse(raw)
    return this.command(
      actor,
      command.profileId,
      command.permissions.length ? [actor.userId, command.guardianUserId] : [actor.userId],
      true,
      async (tx, profile, now, narrow) => {
        const [owner] = await tx
          .select({ userId: profileAdultOwners.userId })
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, profile.id))
          .limit(1)
          .for('update')
        if (!owner || owner.userId !== actor.userId || command.guardianUserId === actor.userId)
          throw unavailable()
        const [previous] = await tx
          .select()
          .from(profileAdultDelegations)
          .where(
            and(
              eq(profileAdultDelegations.profileId, profile.id),
              eq(profileAdultDelegations.guardianUserId, command.guardianUserId),
            ),
          )
          .limit(1)
          .for('update')
        if ((previous?.version ?? 0) !== command.expectedVersion)
          throw new ValidationError(
            'As permissões mudaram. Confira a versão atual antes de continuar.',
          )
        if (!previous && command.permissions.length === 0) return { version: 0 }
        let expiresAt = previous?.expiresAt ?? now
        // Retirar continua possível depois do fim do benefício ou da guarda do destinatário.
        if (command.permissions.length) {
          const milestones = familyContinuityMilestones(profile.birthDate)
          if (!milestones) throw unavailable()
          if (familyDependentStage(profile.birthDate, saoPauloDayKey(now)) !== 'adult_dependent')
            throw unavailable()
          expiresAt = new Date(milestones.dependentUntil)
          narrow(expiresAt)
          const relationship = await readContinuityConfirmer(
            tx,
            command.guardianUserId,
            profile.id,
            now,
          )
          if (!relationship) throw unavailable()
          narrow(relationship.validUntil)
        }
        const values = {
          permissions: command.permissions,
          version: (previous?.version ?? 0) + 1,
          grantedAt: command.permissions.length ? now : (previous?.grantedAt ?? null),
          revokedAt: command.permissions.length ? null : now,
          expiresAt,
          updatedAt: now,
        }
        await tx
          .insert(profileAdultDelegations)
          .values({ profileId: profile.id, guardianUserId: command.guardianUserId, ...values })
          .onConflictDoUpdate({
            target: [profileAdultDelegations.profileId, profileAdultDelegations.guardianUserId],
            set: values,
          })
        await this.audit(tx, actor, profile.id, 'profile.continuity.delegation_changed', null, now)
        return { version: values.version }
      },
    )
  }

  private command<T>(
    actor: RegularSessionActor,
    profileId: string,
    accounts: readonly string[],
    recent: boolean,
    execute: (
      tx: Transaction,
      profile: Profile,
      now: Date,
      narrow: (until: Date | null) => void,
    ) => Promise<T>,
  ): Promise<T> {
    const started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new FamilyAuthorityUnavailableError()
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('statement_timeout','2000ms',true),set_config('lock_timeout','2000ms',true)`,
      )
      if (!(await lockActiveAccounts(tx, accounts)))
        throw new UnauthorizedError('Entre novamente na sua conta.')
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(
          and(
            eq(profiles.id, profileId),
            eq(profiles.status, 'active'),
            eq(profiles.admissionState, 'ready'),
          ),
        )
        .limit(1)
        .for('update')
      if (!profile) throw unavailable()
      const result = await withCurrentParentCommand(
        tx,
        actor.userId,
        actor.sessionId,
        this.clock,
        recent,
        async ({ now, limitUntil }) => {
          const session = await readCurrentRegularSession(tx, { actor }, now)
          if (!session || session.app === 'escola')
            throw new UnauthorizedError('Entre novamente na sua conta.')
          limitUntil(session.expiresAt)
          return execute(tx, profile, now, limitUntil)
        },
      )
      const completed = this.clock().getTime()
      if (!Number.isFinite(completed) || completed < started || completed >= started + 2000)
        throw new FamilyAuthorityUnavailableError()
      return result
    })
  }

  private async audit(
    tx: Transaction,
    actor: RegularSessionActor,
    profileId: string,
    action: string,
    requestId: string | null,
    now: Date,
  ) {
    await tx.insert(auditLogs).values({
      id: randomUUID(),
      actorId: actor.userId,
      action,
      method: 'POST',
      path: '/auth/family-continuity',
      targetId: profileId,
      requestId,
      status: 200,
      createdAt: now,
    })
  }
}
