import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type AdultPublicIdentityView,
  AdultPublicIdentityViewSchema,
  FAMILY_PARTICIPATION_TERMS_VERSION,
  type FamilyAdultInvitationPreview,
  FamilyAdultInvitationPreviewSchema,
  type FamilyMembershipView,
  FamilyMembershipViewSchema,
  familyReplacementAvailableAt,
  maskFamilyInvitationEmail,
  welcomeAudienceForPurposes,
} from '@sistemazero/core/family-membership'
import { and, asc, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import {
  assertAdultNickname,
  decideFamilyAdultAcceptance,
  decideFamilyAdultInvitation,
  decideFamilyExit,
} from '../../../domain/family/family-membership'
import type {
  AdultPublicIdentityUpdate,
  AdultPublicIdentityUpdateResult,
  FamilyAdultInvitationAcceptResult,
  FamilyAdultInvitationIssue,
  FamilyAdultInvitationIssueResult,
  FamilyExitCommand,
  FamilyExitCommandResult,
  FamilyExitReviewResult,
  FamilyMembershipRepository,
} from '../../../domain/ports/family-membership-repository.port'
import { activeAccountPredicate, lockActiveAccounts } from './account-deletion-state'
import type { Database } from './db'
import { withCurrentFamilyStaffCommand } from './family-membership-staff-command'
import { revokeGuardianStudyAccess } from './family-study-revocation'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import {
  adultPublicIdentities,
  auditLogs,
  familyAccounts,
  familyAdultInvitations,
  familyMemberExits,
  familyMembers,
  profileGuardians,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Pick<Database, 'select'>

const lockFamily = (tx: Transaction, familyId: string) =>
  tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`family:${familyId}`}, 0))`)

const vigent = (now: Date) =>
  and(
    lte(familyMembers.startsAt, now),
    or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
  )

/** Adultos com pertença vigente e conta utilizável, do mais antigo para o mais novo. */
async function currentAdults(db: Reader, familyId: string, now: Date) {
  return db
    .select({
      userId: familyMembers.userId,
      email: users.email,
      startsAt: familyMembers.startsAt,
      permissions: familyMembers.permissions,
      nickname: adultPublicIdentities.nickname,
    })
    .from(familyMembers)
    .innerJoin(users, eq(users.id, familyMembers.userId))
    .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, familyMembers.userId))
    .where(and(eq(familyMembers.familyId, familyId), vigent(now), activeAccountPredicate()))
    .orderBy(asc(familyMembers.startsAt), asc(familyMembers.userId))
}

async function lastOrdinaryExitAt(db: Reader, familyId: string): Promise<Date | null> {
  const [row] = await db
    .select({ exitedAt: familyMemberExits.exitedAt })
    .from(familyMemberExits)
    .where(and(eq(familyMemberExits.familyId, familyId), isNull(familyMemberExits.reviewReason)))
    .orderBy(desc(familyMemberExits.exitedAt))
    .limit(1)
  return row?.exitedAt ?? null
}

async function expireStaleInvitations(tx: Transaction, familyId: string, now: Date) {
  await tx
    .update(familyAdultInvitations)
    .set({ state: 'expired', version: sql`${familyAdultInvitations.version} + 1` })
    .where(
      and(
        eq(familyAdultInvitations.familyId, familyId),
        eq(familyAdultInvitations.state, 'pending'),
        lte(familyAdultInvitations.expiresAt, now),
      ),
    )
}

function identityView(
  row: typeof adultPublicIdentities.$inferSelect | undefined,
): AdultPublicIdentityView {
  return AdultPublicIdentityViewSchema.parse({
    nickname: row?.nickname ?? null,
    welcomeAudience: row?.welcomeAudience ?? null,
    // Só com marcações gravadas: o Família de antes confere a resposta estrita (lote 6).
    ...(row?.welcomePurposes?.length ? { welcomePurposes: row.welcomePurposes } : {}),
    nicknameModerated: Boolean(row?.nicknameModeratedAt) && row?.nickname === null,
    version: row?.version ?? 0,
  })
}

/**
 * Pertença ADULTA à família, apelido e saídas. Cada comando relê a sessão própria do adulto
 * (`withCurrentParentCommand`), trava conta → família nessa ordem e nunca cria guarda de criança.
 */
export class DrizzleFamilyMembershipRepository implements FamilyMembershipRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  readPublicIdentity(actor: VerifiedActor): Promise<AdultPublicIdentityView> {
    return readForCurrentParent(this.db, this.clock, actor, this.clock(), async (tx, userId) => {
      const [row] = await tx
        .select()
        .from(adultPublicIdentities)
        .where(eq(adultPublicIdentities.userId, userId))
        .limit(1)
      return { value: identityView(row), validUntil: Infinity }
    })
  }

  savePublicIdentity(
    actor: VerifiedActor,
    command: AdultPublicIdentityUpdate,
  ): Promise<AdultPublicIdentityUpdateResult> {
    return this.db.transaction(async (tx) => {
      if (!(await lockActiveAccounts(tx, [actor.actorId]))) return { outcome: 'not_found' }
      return withCurrentParentCommand<AdultPublicIdentityUpdateResult>(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        false,
        async ({ now }) => {
          const [owner] = await tx
            .select({ email: users.email, firstName: users.firstName, lastName: users.lastName })
            .from(users)
            .where(eq(users.id, actor.actorId))
            .limit(1)
          if (!owner) return { outcome: 'not_found' }
          const [row] = await tx
            .select()
            .from(adultPublicIdentities)
            .where(eq(adultPublicIdentities.userId, actor.actorId))
            .limit(1)
            .for('update')
          if (row && row.lastRequestId === command.requestId)
            return { outcome: 'saved', view: identityView(row) }
          if ((row?.version ?? 0) !== command.expectedVersion) return { outcome: 'conflict' }
          if (command.nickname !== undefined) {
            try {
              assertAdultNickname(command.nickname, owner)
            } catch (error) {
              return { outcome: 'refused', message: (error as Error).message }
            }
          }
          const nicknameChange =
            command.nickname === undefined
              ? {}
              : { nickname: command.nickname, nicknameModeratedAt: null, nicknameModeratedBy: null }
          // Lote 6: com as marcações, grava a lista e deriva a resposta dela; só com a resposta
          // (o Família de antes), a resposta muda e as marcações gravadas ficam como estavam.
          const audienceChange =
            command.welcomePurposes !== undefined
              ? {
                  welcomePurposes: [...command.welcomePurposes],
                  welcomeAudience: welcomeAudienceForPurposes(
                    new Set(command.welcomePurposes),
                    command.welcomeAudience,
                  ),
                }
              : command.welcomeAudience === undefined
                ? {}
                : { welcomeAudience: command.welcomeAudience }
          const [saved] = row
            ? await tx
                .update(adultPublicIdentities)
                .set({
                  ...nicknameChange,
                  ...audienceChange,
                  lastRequestId: command.requestId,
                  version: row.version + 1,
                  updatedAt: now,
                })
                .where(
                  and(
                    eq(adultPublicIdentities.userId, actor.actorId),
                    eq(adultPublicIdentities.version, row.version),
                  ),
                )
                .returning()
            : await tx
                .insert(adultPublicIdentities)
                .values({
                  userId: actor.actorId,
                  nickname: command.nickname ?? null,
                  welcomeAudience: command.welcomeAudience ?? null,
                  welcomePurposes: null,
                  ...audienceChange,
                  lastRequestId: command.requestId,
                  version: 1,
                  createdAt: now,
                  updatedAt: now,
                })
                .returning()
          if (!saved) return { outcome: 'conflict' }
          if (command.nickname !== undefined)
            await tx.insert(auditLogs).values({
              id: this.newId(),
              actorId: actor.actorId,
              action: 'auth.adult_nickname.saved',
              method: 'PUT',
              path: '/auth/me/public-identity',
              targetId: actor.actorId,
              status: 200,
              requestId: command.requestId,
              createdAt: now,
            })
          return { outcome: 'saved', view: identityView(saved) }
        },
      )
    })
  }

  readMembership(actor: VerifiedActor, familyId: string): Promise<FamilyMembershipView | null> {
    const now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const [family] = await tx
        .select()
        .from(familyAccounts)
        .where(
          and(
            eq(familyAccounts.id, familyId),
            inArray(familyAccounts.state, ['active', 'recovery_pending']),
          ),
        )
        .limit(1)
      if (!family) return { value: null, validUntil: Infinity }
      const adults = await currentAdults(tx, familyId, now)
      if (!adults.some((adult) => adult.userId === userId))
        return { value: null, validUntil: Infinity }
      const viewerIsPrincipal = family.principalUserId === userId
      const [pending] = await tx
        .select()
        .from(familyAdultInvitations)
        .where(
          and(
            eq(familyAdultInvitations.familyId, familyId),
            eq(familyAdultInvitations.state, 'pending'),
            gt(familyAdultInvitations.expiresAt, now),
          ),
        )
        .limit(1)
      const nextInvitationFrom = familyReplacementAvailableAt(
        await lastOrdinaryExitAt(tx, familyId),
      )
      const waiting = nextInvitationFrom && nextInvitationFrom > now ? nextInvitationFrom : null
      const view = FamilyMembershipViewSchema.parse({
        familyId,
        viewerRole: viewerIsPrincipal ? 'principal' : 'adult',
        adults: adults.map((adult) => ({
          userId: adult.userId,
          nickname: adult.nickname,
          role: adult.userId === family.principalUserId ? 'principal' : 'adult',
          since: adult.startsAt.toISOString(),
          isViewer: adult.userId === userId,
        })),
        invitation:
          viewerIsPrincipal && pending
            ? {
                id: pending.id,
                recipientEmailHint: maskFamilyInvitationEmail(pending.recipientEmail),
                expiresAt: pending.expiresAt.toISOString(),
                version: pending.version,
              }
            : null,
        capacity: 2,
        nextInvitationFrom: waiting?.toISOString() ?? null,
        canInvite:
          viewerIsPrincipal &&
          family.state === 'active' &&
          adults.length < 2 &&
          !pending &&
          waiting === null,
      })
      return {
        value: view,
        validUntil: Math.min(
          pending?.expiresAt.getTime() ?? Infinity,
          waiting?.getTime() ?? Infinity,
        ),
      }
    })
  }

  issueInvitation(input: FamilyAdultInvitationIssue): Promise<FamilyAdultInvitationIssueResult> {
    return this.db.transaction(async (tx) => {
      if (!(await lockActiveAccounts(tx, [input.actorUserId]))) return { outcome: 'not_found' }
      return withCurrentParentCommand<FamilyAdultInvitationIssueResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const [replay] = await tx
            .select()
            .from(familyAdultInvitations)
            .where(
              and(
                eq(familyAdultInvitations.issuedBy, input.actorUserId),
                eq(familyAdultInvitations.requestId, input.requestId),
              ),
            )
            .limit(1)
          if (replay)
            return replay.requestHash === input.requestHash && replay.familyId === input.familyId
              ? { outcome: 'replayed', invitationId: replay.id, version: replay.version }
              : { outcome: 'conflict' }
          await lockFamily(tx, input.familyId)
          const [family] = await tx
            .select()
            .from(familyAccounts)
            .where(eq(familyAccounts.id, input.familyId))
            .limit(1)
            .for('update')
          if (family?.state !== 'active') return { outcome: 'not_found' }
          const adults = await currentAdults(tx, input.familyId, now)
          const actor = adults.find((adult) => adult.userId === input.actorUserId)
          if (!actor) return { outcome: 'not_found' }
          await expireStaleInvitations(tx, input.familyId, now)
          const [pending] = await tx
            .select({ id: familyAdultInvitations.id })
            .from(familyAdultInvitations)
            .where(
              and(
                eq(familyAdultInvitations.familyId, input.familyId),
                eq(familyAdultInvitations.state, 'pending'),
              ),
            )
            .limit(1)
          const decision = decideFamilyAdultInvitation({
            now,
            actorIsPrincipal:
              family.principalUserId === input.actorUserId &&
              actor.permissions.includes('manage_family'),
            issuerEmail: actor.email,
            recipientEmail: input.recipientEmail,
            activeAdults: adults.length,
            recipientIsMember: adults.some((adult) => adult.email === input.recipientEmail),
            pendingInvitation: Boolean(pending),
            lastOrdinaryExitAt: await lastOrdinaryExitAt(tx, input.familyId),
          })
          if (!decision.ok) return { outcome: 'refused', reason: decision.reason }
          limitUntil(decision.expiresAt)
          await tx.insert(familyAdultInvitations).values({
            id: input.id,
            familyId: input.familyId,
            issuedBy: input.actorUserId,
            recipientEmail: input.recipientEmail,
            tokenHash: input.tokenHash,
            state: 'pending',
            expiresAt: decision.expiresAt,
            requestId: input.requestId,
            requestHash: input.requestHash,
            createdAt: now,
            version: 1,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.family_adult_invitation.issued',
            method: 'POST',
            path: `/auth/families/${input.familyId}/adult-invitations`,
            targetId: input.id,
            status: 201,
            requestId: input.requestId,
            createdAt: now,
          })
          const [issuer] = await tx
            .select({ firstName: users.firstName })
            .from(users)
            .where(eq(users.id, input.actorUserId))
            .limit(1)
          return {
            outcome: 'issued',
            invitationId: input.id,
            version: 1,
            delivery: {
              recipientEmail: input.recipientEmail,
              inviterLabel: actor.nickname ?? issuer?.firstName ?? 'O responsável da família',
              expiresAt: decision.expiresAt,
            },
          }
        },
      )
    })
  }

  withdrawInvitation(
    input: Parameters<FamilyMembershipRepository['withdrawInvitation']>[0],
  ): ReturnType<FamilyMembershipRepository['withdrawInvitation']> {
    return this.db.transaction(async (tx) => {
      if (!(await lockActiveAccounts(tx, [input.actorUserId]))) return { outcome: 'not_found' }
      return withCurrentParentCommand(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now }) => {
          await lockFamily(tx, input.familyId)
          const [family] = await tx
            .select({ principal: familyAccounts.principalUserId })
            .from(familyAccounts)
            .where(eq(familyAccounts.id, input.familyId))
            .limit(1)
            .for('update')
          if (family?.principal !== input.actorUserId) return { outcome: 'not_found' as const }
          const [invitation] = await tx
            .select()
            .from(familyAdultInvitations)
            .where(
              and(
                eq(familyAdultInvitations.id, input.invitationId),
                eq(familyAdultInvitations.familyId, input.familyId),
              ),
            )
            .limit(1)
            .for('update')
          if (!invitation) return { outcome: 'not_found' as const }
          if (invitation.state === 'withdrawn')
            return { outcome: 'withdrawn' as const, version: invitation.version }
          if (invitation.state !== 'pending' || invitation.version !== input.expectedVersion)
            return { outcome: 'conflict' as const }
          const version = invitation.version + 1
          await tx
            .update(familyAdultInvitations)
            .set({ state: 'withdrawn', version })
            .where(eq(familyAdultInvitations.id, invitation.id))
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.family_adult_invitation.withdrawn',
            method: 'POST',
            path: `/auth/families/${input.familyId}/adult-invitations/${invitation.id}/withdraw`,
            targetId: invitation.id,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'withdrawn' as const, version }
        },
      )
    })
  }

  previewInvitation(
    actor: VerifiedActor,
    tokenHash: string,
  ): Promise<FamilyAdultInvitationPreview | null> {
    const now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const [row] = await tx
        .select({ invitation: familyAdultInvitations, familyState: familyAccounts.state })
        .from(familyAdultInvitations)
        .innerJoin(familyAccounts, eq(familyAccounts.id, familyAdultInvitations.familyId))
        .where(eq(familyAdultInvitations.tokenHash, tokenHash))
        .limit(1)
      const [viewer] = await tx
        .select({ email: users.email, nickname: adultPublicIdentities.nickname })
        .from(users)
        .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, users.id))
        .where(eq(users.id, userId))
        .limit(1)
      if (
        !row ||
        !viewer ||
        row.invitation.recipientEmail !== viewer.email ||
        row.invitation.state !== 'pending' ||
        row.invitation.expiresAt <= now ||
        row.familyState !== 'active'
      )
        return { value: null, validUntil: Infinity }
      const [inviter] = await tx
        .select({ nickname: adultPublicIdentities.nickname })
        .from(adultPublicIdentities)
        .where(eq(adultPublicIdentities.userId, row.invitation.issuedBy))
        .limit(1)
      return {
        value: FamilyAdultInvitationPreviewSchema.parse({
          invitationId: row.invitation.id,
          familyId: row.invitation.familyId,
          inviterNickname: inviter?.nickname ?? null,
          expiresAt: row.invitation.expiresAt.toISOString(),
          termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION,
          needsNickname: !viewer.nickname,
        }),
        validUntil: row.invitation.expiresAt.getTime(),
      }
    })
  }

  acceptInvitation(
    input: Parameters<FamilyMembershipRepository['acceptInvitation']>[0],
  ): Promise<FamilyAdultInvitationAcceptResult> {
    return this.db.transaction(async (tx) => {
      if (!(await lockActiveAccounts(tx, [input.actorUserId]))) return { outcome: 'unavailable' }
      return withCurrentParentCommand<FamilyAdultInvitationAcceptResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now }) => {
          const [found] = await tx
            .select({ familyId: familyAdultInvitations.familyId })
            .from(familyAdultInvitations)
            .where(eq(familyAdultInvitations.tokenHash, input.tokenHash))
            .limit(1)
          if (!found) return { outcome: 'unavailable' }
          await lockFamily(tx, found.familyId)
          const [family] = await tx
            .select()
            .from(familyAccounts)
            .where(eq(familyAccounts.id, found.familyId))
            .limit(1)
            .for('update')
          const [invitation] = await tx
            .select()
            .from(familyAdultInvitations)
            .where(eq(familyAdultInvitations.tokenHash, input.tokenHash))
            .limit(1)
            .for('update')
          const [accepter] = await tx
            .select({ email: users.email, nickname: adultPublicIdentities.nickname })
            .from(users)
            .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, users.id))
            .where(eq(users.id, input.actorUserId))
            .limit(1)
          if (!family || !invitation || !accepter) return { outcome: 'unavailable' }
          const adults = await currentAdults(tx, family.id, now)
          const decision = decideFamilyAdultAcceptance({
            now,
            invitation,
            accepterEmail: accepter.email,
            familyActive: family.state === 'active',
            activeAdults: adults.length,
            accepterIsMember: adults.some((adult) => adult.userId === input.actorUserId),
          })
          const needsNickname = !accepter.nickname
          if (decision === 'unavailable') return { outcome: 'unavailable' }
          if (decision === 'already_member')
            return { outcome: 'already_member', familyId: family.id, needsNickname }
          // Conta existente é vinculada (nunca duplicada). Uma pertença antiga encerrada volta
          // como nova: a guarda de cada criança continua por confirmar.
          await tx
            .insert(familyMembers)
            .values({
              familyId: family.id,
              userId: input.actorUserId,
              permissions: ['manage_family'],
              startsAt: now,
            })
            .onConflictDoUpdate({
              target: [familyMembers.familyId, familyMembers.userId],
              set: {
                permissions: ['manage_family'],
                startsAt: now,
                endsAt: null,
                version: sql`${familyMembers.version} + 1`,
              },
            })
          await tx
            .update(familyAdultInvitations)
            .set({
              state: 'accepted',
              acceptedBy: input.actorUserId,
              acceptedAt: now,
              termsVersion: input.termsVersion,
              version: invitation.version + 1,
            })
            .where(eq(familyAdultInvitations.id, invitation.id))
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.family_adult_invitation.accepted',
            method: 'POST',
            path: '/auth/family-adult-invitations/accept',
            targetId: invitation.id,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'accepted', familyId: family.id, needsNickname }
        },
      )
    })
  }

  recordExit(input: FamilyExitCommand): Promise<FamilyExitCommandResult> {
    return this.db.transaction(async (tx) => {
      // Trava as duas contas em ordem (a do ator e a de quem sai) antes da família. Só o ator
      // precisa estar ativo: a conta de quem sai pode já estar fora de uso.
      for (const id of [...new Set([input.actorUserId, input.targetUserId])].sort())
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${id}`}, 0))`)
      if (!(await lockActiveAccounts(tx, [input.actorUserId]))) return { outcome: 'not_found' }
      return withCurrentParentCommand<FamilyExitCommandResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now }) => {
          const [replay] = await tx
            .select()
            .from(familyMemberExits)
            .where(
              and(
                eq(familyMemberExits.recordedBy, input.actorUserId),
                eq(familyMemberExits.requestId, input.requestId),
              ),
            )
            .limit(1)
          if (replay)
            return replay.familyId === input.familyId && replay.userId === input.targetUserId
              ? {
                  outcome: 'exited',
                  result: { exitId: replay.id, endedGuardianships: replay.endedGuardianships },
                }
              : { outcome: 'not_found' }
          await lockFamily(tx, input.familyId)
          const [family] = await tx
            .select()
            .from(familyAccounts)
            .where(eq(familyAccounts.id, input.familyId))
            .limit(1)
            .for('update')
          if (!family) return { outcome: 'not_found' }
          const adults = await currentAdults(tx, input.familyId, now)
          // A conta de quem sai pode já estar fora de uso; o vínculo ainda precisa terminar.
          const [targetMember] = await tx
            .select()
            .from(familyMembers)
            .where(
              and(
                eq(familyMembers.familyId, input.familyId),
                eq(familyMembers.userId, input.targetUserId),
                vigent(now),
              ),
            )
            .limit(1)
            .for('update')
          if (!adults.some((adult) => adult.userId === input.actorUserId))
            return { outcome: 'not_found' }
          const decision = decideFamilyExit({
            actorUserId: input.actorUserId,
            targetUserId: input.targetUserId,
            principalUserId: family.principalUserId,
            targetIsMember: Boolean(targetMember),
          })
          if (!decision.ok) return { outcome: decision.reason }
          await tx
            .update(familyMembers)
            .set({ endsAt: now, version: sql`${familyMembers.version} + 1` })
            .where(
              and(
                eq(familyMembers.familyId, input.familyId),
                eq(familyMembers.userId, input.targetUserId),
              ),
            )
          // As guardas de ACOMPANHANTE nas crianças desta família terminam junto; a guarda
          // principal de uma criança não depende da pertença administrativa e fica.
          const companions = await tx
            .select({
              profileId: profileGuardians.profileId,
              version: profileGuardians.authorizationVersion,
            })
            .from(profileGuardians)
            .where(
              and(
                eq(profileGuardians.userId, input.targetUserId),
                eq(profileGuardians.role, 'companion'),
                inArray(profileGuardians.state, ['pending', 'active']),
                inArray(
                  profileGuardians.profileId,
                  tx
                    .select({ id: profiles.id })
                    .from(profiles)
                    .where(eq(profiles.familyId, input.familyId)),
                ),
              ),
            )
            .orderBy(asc(profileGuardians.profileId))
            .limit(100)
            .for('update')
          for (const companion of companions) {
            await tx
              .update(profileGuardians)
              .set({
                state: 'revoked',
                endsAt: now,
                authorizationVersion: companion.version + 1,
              })
              .where(
                and(
                  eq(profileGuardians.profileId, companion.profileId),
                  eq(profileGuardians.userId, input.targetUserId),
                ),
              )
            await revokeGuardianStudyAccess(tx, input.targetUserId, companion.profileId, now)
          }
          const endedGuardianships = companions.map((row) => row.profileId)
          await tx
            .update(familyAdultInvitations)
            .set({ state: 'withdrawn', version: sql`${familyAdultInvitations.version} + 1` })
            .where(
              and(
                eq(familyAdultInvitations.familyId, input.familyId),
                eq(familyAdultInvitations.state, 'pending'),
                eq(familyAdultInvitations.issuedBy, input.targetUserId),
              ),
            )
          await tx.insert(familyMemberExits).values({
            id: input.id,
            familyId: input.familyId,
            userId: input.targetUserId,
            kind: decision.kind,
            recordedBy: input.actorUserId,
            endedGuardianships,
            exitedAt: now,
            requestId: input.requestId,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: `auth.family_member.${decision.kind}`,
            method: decision.kind === 'left' ? 'POST' : 'DELETE',
            path:
              decision.kind === 'left'
                ? `/auth/families/${input.familyId}/membership/leave`
                : `/auth/families/${input.familyId}/adults/${input.targetUserId}`,
            targetId: `${input.familyId}:${input.targetUserId}`,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'exited', result: { exitId: input.id, endedGuardianships } }
        },
      )
    })
  }

  reviewExit(
    input: Parameters<FamilyMembershipRepository['reviewExit']>[0],
  ): Promise<FamilyExitReviewResult> {
    return withCurrentFamilyStaffCommand<FamilyExitReviewResult>(
      this.db,
      input.staff,
      this.clock,
      async (tx, beforeSql, now) => {
        await beforeSql()
        await lockFamily(tx, input.familyId)
        await beforeSql()
        const [exit] = await tx
          .select()
          .from(familyMemberExits)
          .where(
            and(
              eq(familyMemberExits.id, input.exitId),
              eq(familyMemberExits.familyId, input.familyId),
            ),
          )
          .limit(1)
          .for('update')
        if (!exit) return { outcome: 'not_found' }
        if (exit.reviewReason !== null)
          return exit.reviewReason === input.reason
            ? { outcome: 'reviewed', version: exit.version }
            : { outcome: 'conflict' }
        const version = exit.version + 1
        await beforeSql()
        await tx
          .update(familyMemberExits)
          .set({
            reviewReason: input.reason,
            reviewNote: input.note,
            reviewedBy: input.staff.userId,
            reviewedAt: now,
            version,
          })
          .where(eq(familyMemberExits.id, exit.id))
        await beforeSql()
        await tx.insert(auditLogs).values({
          id: this.newId(),
          actorId: input.staff.userId,
          action: 'auth.family_exit.reviewed',
          method: 'POST',
          path: `/auth/admin/families/${input.familyId}/exits/${exit.id}/review`,
          targetId: exit.id,
          status: 200,
          requestId: input.requestId,
          createdAt: now,
        })
        return { outcome: 'reviewed', version }
      },
    )
  }

  moderateNickname(
    input: Parameters<FamilyMembershipRepository['moderateNickname']>[0],
  ): Promise<Readonly<{ outcome: 'moderated' | 'not_found' }>> {
    return withCurrentFamilyStaffCommand(
      this.db,
      input.staff,
      this.clock,
      async (tx, beforeSql, now) => {
        await beforeSql()
        const [row] = await tx
          .select()
          .from(adultPublicIdentities)
          .where(eq(adultPublicIdentities.userId, input.userId))
          .limit(1)
          .for('update')
        if (!row) return { outcome: 'not_found' as const }
        if (row.nickname === null && row.nicknameModeratedAt)
          return { outcome: 'moderated' as const }
        await beforeSql()
        await tx
          .update(adultPublicIdentities)
          .set({
            nickname: null,
            nicknameModeratedAt: now,
            nicknameModeratedBy: input.staff.userId,
            version: row.version + 1,
            updatedAt: now,
          })
          .where(eq(adultPublicIdentities.userId, input.userId))
        await beforeSql()
        await tx.insert(auditLogs).values({
          id: this.newId(),
          actorId: input.staff.userId,
          action: 'auth.adult_nickname.moderated',
          method: 'POST',
          path: `/auth/admin/adult-public-identities/${input.userId}/nickname-moderation`,
          targetId: input.userId,
          status: 200,
          requestId: input.requestId,
          createdAt: now,
        })
        return { outcome: 'moderated' as const }
      },
    )
  }

  async listPublicIdentities(userIds: readonly string[]) {
    if (userIds.length === 0) return []
    const rows = await this.db
      .select({
        userId: users.id,
        nickname: adultPublicIdentities.nickname,
        moderatedAt: adultPublicIdentities.nicknameModeratedAt,
      })
      .from(users)
      .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, users.id))
      .where(and(inArray(users.id, [...userIds]), activeAccountPredicate()))
      .orderBy(asc(users.id))
    return rows.map((row) => ({
      userId: row.userId,
      nickname: row.nickname,
      moderated: row.nickname === null && row.moderatedAt !== null,
    }))
  }
}
