import { randomUUID } from 'node:crypto'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import {
  GuardianGovernanceQuerySchema,
  GuardianGovernanceViewSchema,
  LeaveGuardianshipSchema,
  RequestGuardianPermissionsSchema,
  type RequestGuardianRemoval,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
  WithdrawGuardianRemovalSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import { UpdateGuardianPermissionsSchema } from '@sistemazero/core/family-identity/guardian-management'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, inArray, or, sql } from 'drizzle-orm'
import {
  FamilyStateConflictError,
  GuardianVersionConflictError,
} from '../../../domain/family/family.errors'
import type { GuardianGovernanceRepository } from '../../../domain/ports/guardian-governance-repository.port'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { revokeGuardianStudyAccess } from './family-study-revocation'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
} from './guardian-authority-state'
import {
  assertGovernanceVersion,
  type GovernanceGuardian,
  type GuardianChangeRow,
  type GuardianCommandContext,
  type GuardianTransaction,
  governanceReceipt,
  readGovernanceGuardiansOn,
  requireGovernanceGuardian,
  writeGuardianChange,
} from './guardian-governance-state'
import { readForOwnRegularSession } from './own-regular-read'
import {
  auditLogs,
  guardianAuthorities,
  guardianChanges,
  profileGuardians,
  profiles,
} from './schema'

const REQUEST_TTL_MS = 7 * 86_400_000
const hash = (kind: string, actor: RegularSessionActor, command: unknown) =>
  sha256Hex(JSON.stringify({ kind, userId: actor.userId, command }))
const matches = (guardian: GovernanceGuardian | undefined, version: number, authority: string) =>
  guardian !== undefined &&
  guardian.row.authorizationVersion === version &&
  guardian.row.authorityDecisionRef === authority

/** Concordâncias são registros próprios; nenhuma retirada unilateral é convertida em aceite. */
export class DrizzleGuardianGovernanceRepository implements GuardianGovernanceRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  view(actor: RegularSessionActor, input: Parameters<GuardianGovernanceRepository['view']>[1]) {
    const query = GuardianGovernanceQuerySchema.parse(input)
    return readForOwnRegularSession(this.db, this.clock, actor, async (tx, window) => {
      const guardians = await readGovernanceGuardiansOn(
        tx,
        query.profileId,
        window.now,
        window.budget,
      )
      const context: GuardianCommandContext = {
        profileId: query.profileId,
        guardians,
        budget: window.budget,
        narrow: window.narrow,
        now: () => {
          window.validUntil()
          return window.now
        },
      }
      const own = requireGovernanceGuardian(context, actor.userId)
      const manages = own.row.permissions.includes('manage_consents')
      await context.budget()
      const rows = await tx
        .select()
        .from(guardianChanges)
        .where(
          and(
            eq(guardianChanges.profileId, query.profileId),
            eq(guardianChanges.state, 'pending'),
            gt(guardianChanges.expiresAt, context.now()),
            inArray(guardianChanges.targetUserId, [...guardians.keys()]),
            manages
              ? undefined
              : or(
                  eq(guardianChanges.requestedByUserId, actor.userId),
                  eq(guardianChanges.targetUserId, actor.userId),
                ),
            query.after ? gt(guardianChanges.id, query.after) : undefined,
          ),
        )
        .orderBy(asc(guardianChanges.id))
        .limit(query.limit + 1)
      const remaining = [...guardians.values()].find(
        (guardian) => guardian.row.userId !== actor.userId,
      )
      if (remaining) context.narrow(remaining.until)
      const selected = rows.slice(0, query.limit)
      return GuardianGovernanceViewSchema.parse({
        profileId: query.profileId,
        canLeave: remaining !== undefined,
        changes: selected.map((row) => ({
          receipt: governanceReceipt(row, context.now()),
          actions: this.actions(context, row, actor.userId),
        })),
        page: {
          limit: query.limit,
          nextCursor: rows.length > query.limit ? (selected.at(-1)?.id ?? null) : null,
        },
      })
    })
  }

  request(
    actor: RegularSessionActor,
    input: Parameters<GuardianGovernanceRepository['request']>[1],
  ) {
    const command = RequestGuardianRemovalSchema.parse(input)
    return this.requestChange(actor, command, null)
  }

  requestPermissions(
    actor: RegularSessionActor,
    input: Parameters<GuardianGovernanceRepository['requestPermissions']>[1],
  ) {
    const command = RequestGuardianPermissionsSchema.parse(input)
    return this.requestChange(
      actor,
      {
        profileId: command.profileId,
        targetUserId: command.guardianUserId,
        expectedGuardianVersion: command.expectedVersion,
        requestId: command.requestId,
      },
      command.permissions,
    )
  }

  private requestChange(
    actor: RegularSessionActor,
    command: RequestGuardianRemoval,
    permissions: readonly ProfileGuardianPermission[] | null,
  ) {
    const kind = permissions === null ? 'removal' : 'permissions'
    const requestHash =
      permissions === null
        ? hash('guardian-removal-request-v1', actor, command)
        : hash('guardian-permissions-request-v1', actor, {
            command,
            permissions: [...permissions].sort(),
          })
    if (command.targetUserId === actor.userId) throw new GuardianVersionConflictError()
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      async () => ({ profileId: command.profileId, parties: [command.targetUserId] }),
      async (tx, context) => {
        const requester = requireGovernanceGuardian(context, actor.userId, 'manage_consents')
        const prior = await this.find(tx, command.requestId, context.budget)
        if (prior) {
          if (
            prior.kind !== kind ||
            prior.requestHash !== requestHash ||
            prior.requestedByUserId !== actor.userId
          )
            throw new GuardianVersionConflictError()
          if (prior.state === 'approved') await this.historicalResult(tx, context, prior)
          return governanceReceipt(prior, context.now())
        }
        const target = requireGovernanceGuardian(context, command.targetUserId)
        if (permissions?.some((permission) => !requester.row.permissions.includes(permission)))
          throw new ForbiddenError('Você só pode propor permissões que também possui.')
        assertGovernanceVersion(target, command.expectedGuardianVersion)
        if (target.row.authorizationVersion >= 2147483647) throw new GuardianVersionConflictError()
        await context.budget()
        const [pending] = await tx
          .select({ id: guardianChanges.id })
          .from(guardianChanges)
          .where(
            and(
              eq(guardianChanges.profileId, context.profileId),
              eq(guardianChanges.targetUserId, command.targetUserId),
              eq(guardianChanges.state, 'pending'),
              gt(guardianChanges.expiresAt, context.now()),
            ),
          )
          .limit(1)
        if (pending) throw new GuardianVersionConflictError()
        const now = context.now()
        const expiresAt = new Date(
          Math.min(
            now.getTime() + REQUEST_TTL_MS,
            requester.until?.getTime() ?? Infinity,
            target.until?.getTime() ?? Infinity,
          ),
        )
        await context.budget()
        const [created] = await tx
          .insert(guardianChanges)
          .values({
            id: command.requestId,
            profileId: context.profileId,
            kind,
            proposedPermissions: permissions === null ? null : [...permissions],
            requestedByUserId: actor.userId,
            targetUserId: command.targetUserId,
            requesterAuthorityRef: requester.row.authorityDecisionRef,
            targetAuthorityRef: target.row.authorityDecisionRef,
            requesterGuardianVersion: requester.row.authorizationVersion,
            targetGuardianVersion: target.row.authorizationVersion,
            requestedBySessionId: actor.sessionId,
            requestHash,
            state: 'pending',
            createdAt: now,
            expiresAt,
          })
          .returning()
        if (!created) throw new GuardianVersionConflictError()
        await this.audit(tx, context, actor, created.id, command.requestId, 'requested')
        return governanceReceipt(created, context.now())
      },
    )
  }

  respond(
    actor: RegularSessionActor,
    input: Parameters<GuardianGovernanceRepository['respond']>[1],
  ) {
    const command = RespondGuardianRemovalSchema.parse(input)
    const responseHash = hash('guardian-removal-response-v1', actor, command)
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      (tx, budget) => this.resolve(tx, actor, command.changeId, 'target', budget),
      async (tx, context) => {
        const row = await this.required(tx, command.changeId, context.budget)
        if (row.kind === 'self_leave' || row.targetUserId !== actor.userId)
          throw new ProfileNotFoundError()
        if (this.replays(row, actor, command.requestId, responseHash)) {
          if (row.state === 'approved') await this.historicalResult(tx, context, row)
          else requireGovernanceGuardian(context, actor.userId)
          return governanceReceipt(row, context.now())
        }
        this.pending(row, command.expectedVersion, context)
        const target = requireGovernanceGuardian(context, actor.userId)
        let ended: { version: number; at: Date } | undefined
        if (command.decision === 'approve') {
          const requester = requireGovernanceGuardian(
            context,
            row.requestedByUserId,
            'manage_consents',
          )
          assertGovernanceVersion(
            requester,
            row.requesterGuardianVersion,
            row.requesterAuthorityRef,
          )
          assertGovernanceVersion(target, row.targetGuardianVersion, row.targetAuthorityRef)
          ended =
            row.kind === 'permissions'
              ? await this.changePermissions(tx, context, row, requester, target)
              : await this.endGuardian(tx, context, target)
        }
        const completed = await this.complete(
          tx,
          context,
          row,
          actor,
          command.requestId,
          responseHash,
          command.decision === 'approve' ? 'approved' : 'declined',
          ended?.version ?? null,
          ended?.at,
        )
        return governanceReceipt(completed, context.now())
      },
    )
  }

  withdraw(
    actor: RegularSessionActor,
    input: Parameters<GuardianGovernanceRepository['withdraw']>[1],
  ) {
    const command = WithdrawGuardianRemovalSchema.parse(input)
    const responseHash = hash('guardian-removal-withdrawal-v1', actor, command)
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      (tx, budget) => this.resolve(tx, actor, command.changeId, 'requester', budget),
      async (tx, context) => {
        const row = await this.required(tx, command.changeId, context.budget)
        if (row.kind === 'self_leave' || row.requestedByUserId !== actor.userId)
          throw new ProfileNotFoundError()
        requireGovernanceGuardian(context, actor.userId, 'manage_consents')
        if (this.replays(row, actor, command.requestId, responseHash))
          return governanceReceipt(row, context.now())
        this.pending(row, command.expectedVersion, context)
        return governanceReceipt(
          await this.complete(
            tx,
            context,
            row,
            actor,
            command.requestId,
            responseHash,
            'withdrawn',
            null,
          ),
          context.now(),
        )
      },
    )
  }

  leave(actor: RegularSessionActor, input: Parameters<GuardianGovernanceRepository['leave']>[1]) {
    const command = LeaveGuardianshipSchema.parse(input)
    const requestHash = hash('guardian-self-leave-v1', actor, command)
    return writeGuardianChange(
      this.db,
      this.clock,
      actor,
      async () => ({ profileId: command.profileId, parties: [] }),
      async (tx, context) => {
        const prior = await this.find(tx, command.requestId, context.budget)
        if (prior) {
          if (
            prior.kind !== 'self_leave' ||
            prior.requestHash !== requestHash ||
            prior.targetUserId !== actor.userId
          )
            throw new GuardianVersionConflictError()
          await this.historicalResult(tx, context, prior)
          return governanceReceipt(prior, context.now())
        }
        const own = requireGovernanceGuardian(context, actor.userId)
        assertGovernanceVersion(own, command.expectedGuardianVersion)
        const ended = await this.endGuardian(tx, context, own)
        const now = ended.at
        await context.budget()
        const [completed] = await tx
          .insert(guardianChanges)
          .values({
            id: command.requestId,
            profileId: context.profileId,
            kind: 'self_leave',
            requestedByUserId: actor.userId,
            targetUserId: actor.userId,
            requesterAuthorityRef: own.row.authorityDecisionRef,
            targetAuthorityRef: own.row.authorityDecisionRef,
            requesterGuardianVersion: own.row.authorizationVersion,
            targetGuardianVersion: own.row.authorizationVersion,
            requestedBySessionId: actor.sessionId,
            requestHash,
            state: 'approved',
            createdAt: now,
            completedAt: now,
            respondedByUserId: actor.userId,
            respondedBySessionId: actor.sessionId,
            responseRequestId: command.requestId,
            responseHash: requestHash,
            resultGuardianVersion: ended.version,
            version: 2,
          })
          .returning()
        if (!completed) throw new GuardianVersionConflictError()
        await this.audit(tx, context, actor, completed.id, command.requestId, 'self_left')
        return governanceReceipt(completed, context.now())
      },
    )
  }

  private async find(tx: GuardianTransaction, id: string, budget: () => Promise<void>) {
    await budget()
    const [row] = await tx.select().from(guardianChanges).where(eq(guardianChanges.id, id)).limit(1)
    return row
  }
  private async required(tx: GuardianTransaction, id: string, budget: () => Promise<void>) {
    const row = await this.find(tx, id, budget)
    if (!row) throw new ProfileNotFoundError()
    return row
  }
  private async resolve(
    tx: GuardianTransaction,
    actor: RegularSessionActor,
    id: string,
    party: 'target' | 'requester',
    budget: () => Promise<void>,
  ) {
    const row = await this.required(tx, id, budget)
    if (
      row.kind === 'self_leave' ||
      (party === 'target' ? row.targetUserId : row.requestedByUserId) !== actor.userId
    )
      throw new ProfileNotFoundError()
    return { profileId: row.profileId, parties: [row.requestedByUserId, row.targetUserId] }
  }
  private pending(
    row: GuardianChangeRow,
    expectedVersion: number,
    context: GuardianCommandContext,
  ) {
    if (
      row.state !== 'pending' ||
      row.version !== expectedVersion ||
      row.version >= 2147483647 ||
      row.expiresAt === null ||
      row.expiresAt <= context.now()
    )
      throw new GuardianVersionConflictError()
    context.narrow(row.expiresAt)
    context.now()
  }
  private replays(
    row: GuardianChangeRow,
    actor: RegularSessionActor,
    requestId: string,
    responseHash: string,
  ) {
    return (
      row.state !== 'pending' &&
      row.respondedByUserId === actor.userId &&
      row.responseRequestId === requestId &&
      row.responseHash === responseHash
    )
  }
  private async changePermissions(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    row: GuardianChangeRow,
    requester: GovernanceGuardian,
    target: GovernanceGuardian,
  ) {
    const permissions = UpdateGuardianPermissionsSchema.shape.permissions.parse(
      row.proposedPermissions,
    )
    if (permissions.some((permission) => !requester.row.permissions.includes(permission)))
      throw new ForbiddenError('As permissões propostas não estão mais disponíveis.')
    if (target.row.authorizationVersion >= 2147483647) throw new GuardianVersionConflictError()
    const now = context.now(),
      next = target.row.authorizationVersion + 1
    await context.budget()
    const changed = await tx
      .update(profileGuardians)
      .set({ permissions, authorizationVersion: next })
      .where(
        and(
          eq(profileGuardians.profileId, context.profileId),
          eq(profileGuardians.userId, target.row.userId),
          eq(profileGuardians.state, 'active'),
          eq(profileGuardians.authorizationVersion, target.row.authorizationVersion),
        ),
      )
      .returning({ userId: profileGuardians.userId })
    if (changed.length !== 1) throw new GuardianVersionConflictError()
    // Reuse the complete original proof/lineage predicate against the proposed
    // permissions, inside this transaction. Failure rolls back the tentative write.
    const checked = await readGovernanceGuardiansOn(
      tx,
      context.profileId,
      context.now(),
      context.budget,
    )
    const authorized = checked.get(target.row.userId)
    if (!authorized || authorized.row.authorizationVersion !== next)
      throw new ForbiddenError('A prova de responsabilidade não permite essa mudança.')
    context.narrow(authorized.until)
    if (
      target.row.permissions.includes('organize_activities') &&
      !permissions.includes('organize_activities')
    )
      await revokeGuardianStudyAccess(tx, target.row.userId, context.profileId, now, context.budget)
    return { version: next, at: now }
  }
  private async endGuardian(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    target: GovernanceGuardian,
  ) {
    const remaining = [...context.guardians.values()].find(
      (guardian) => guardian.row.userId !== target.row.userId,
    )
    if (!remaining) throw new FamilyStateConflictError()
    context.narrow(remaining.until)
    if (target.row.authorizationVersion >= 2147483647) throw new GuardianVersionConflictError()
    const now = context.now(),
      next = target.row.authorizationVersion + 1
    await context.budget()
    const rows = await tx
      .update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: next })
      .where(
        and(
          eq(profileGuardians.profileId, context.profileId),
          eq(profileGuardians.userId, target.row.userId),
          eq(profileGuardians.state, 'active'),
          eq(profileGuardians.authorizationVersion, target.row.authorizationVersion),
        ),
      )
      .returning({ userId: profileGuardians.userId })
    if (rows.length !== 1) throw new GuardianVersionConflictError()
    await revokeGuardianStudyAccess(tx, target.row.userId, context.profileId, now, context.budget)
    // A saída não promove a posição histórica nem muda permissões/provas de quem permanece.
    return { version: next, at: now }
  }
  private async complete(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    row: GuardianChangeRow,
    actor: RegularSessionActor,
    requestId: string,
    responseHash: string,
    state: 'approved' | 'declined' | 'withdrawn',
    resultGuardianVersion: number | null,
    effectiveAt?: Date,
  ) {
    await context.budget()
    const [completed] = await tx
      .update(guardianChanges)
      .set({
        state,
        completedAt: effectiveAt ?? context.now(),
        respondedByUserId: actor.userId,
        respondedBySessionId: actor.sessionId,
        responseRequestId: requestId,
        responseHash,
        resultGuardianVersion,
        version: row.version + 1,
      })
      .where(
        and(
          eq(guardianChanges.id, row.id),
          eq(guardianChanges.state, 'pending'),
          eq(guardianChanges.version, row.version),
        ),
      )
      .returning()
    if (!completed) throw new GuardianVersionConflictError()
    await this.audit(tx, context, actor, row.id, requestId, state)
    return completed
  }
  private async historicalResult(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    row: GuardianChangeRow,
  ) {
    if (row.state !== 'approved' || row.resultGuardianVersion === null || row.completedAt === null)
      throw new GuardianVersionConflictError()
    if (row.requestedByUserId !== row.targetUserId) {
      const requester = requireGovernanceGuardian(context, row.requestedByUserId, 'manage_consents')
      assertGovernanceVersion(requester, row.requesterGuardianVersion, row.requesterAuthorityRef)
    }
    if (row.kind === 'permissions') {
      const target = requireGovernanceGuardian(context, row.targetUserId)
      assertGovernanceVersion(target, row.resultGuardianVersion, row.targetAuthorityRef)
      const proposed = UpdateGuardianPermissionsSchema.shape.permissions.parse(
        row.proposedPermissions,
      )
      if ([...target.row.permissions].sort().join(',') !== [...proposed].sort().join(','))
        throw new GuardianVersionConflictError()
      return
    }
    await context.budget()
    // Só confirma o recibo antigo: não concede guarda nem repete a retirada de um vínculo reativado.
    const [target] = await tx
      .select({ until: guardianAuthorityDeadline(), birthDate: profiles.birthDate })
      .from(profileGuardians)
      .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
      .innerJoin(
        guardianAuthorities,
        eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
      )
      .where(
        and(
          eq(profileGuardians.profileId, context.profileId),
          eq(profileGuardians.userId, row.targetUserId),
          eq(profileGuardians.state, 'revoked'),
          eq(profileGuardians.authorizationVersion, row.resultGuardianVersion),
          eq(profileGuardians.authorityDecisionRef, row.targetAuthorityRef),
          eq(profileGuardians.endsAt, row.completedAt),
          guardianMinorAgePredicate(context.now()),
          inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
          eq(guardianAuthorities.state, 'confirmed'),
          guardianAuthorityMatchesActivation(context.now()),
          sql`${guardianAuthorities.assessedAt}<=${context.now().toISOString()}::timestamptz`,
          or(
            sql`${guardianAuthorities.expiresAt} is null`,
            gt(guardianAuthorities.expiresAt, context.now()),
          ),
        ),
      )
      .limit(1)
    if (!target) throw new GuardianVersionConflictError()
    context.narrow(target.until)
    context.narrow(guardianParentalAgeDeadline(target.birthDate, context.now(), null))
    context.now()
  }
  private actions(context: GuardianCommandContext, row: GuardianChangeRow, userId: string) {
    const actions: Array<'approve' | 'decline' | 'withdraw'> = []
    if (
      row.kind === 'self_leave' ||
      row.state !== 'pending' ||
      row.expiresAt === null ||
      row.expiresAt <= context.now()
    )
      return actions
    const requester = context.guardians.get(row.requestedByUserId),
      target = context.guardians.get(row.targetUserId)
    if (userId === row.targetUserId && target) {
      actions.push('decline')
      if (
        requester?.row.permissions.includes('manage_consents') &&
        matches(requester, row.requesterGuardianVersion, row.requesterAuthorityRef) &&
        matches(target, row.targetGuardianVersion, row.targetAuthorityRef) &&
        target.row.authorizationVersion < 2147483647
      ) {
        actions.push('approve')
        context.narrow(requester.until)
      }
    }
    if (userId === row.requestedByUserId && requester?.row.permissions.includes('manage_consents'))
      actions.push('withdraw')
    if (actions.length) context.narrow(row.expiresAt)
    return actions
  }
  private async audit(
    tx: GuardianTransaction,
    context: GuardianCommandContext,
    actor: RegularSessionActor,
    changeId: string,
    requestId: string,
    action: string,
  ) {
    await context.budget()
    await tx.insert(auditLogs).values({
      id: randomUUID(),
      actorId: actor.userId,
      action: `auth.guardian.governance.${action}`,
      method: 'POST',
      path: `/auth/profiles/${context.profileId}/guardian-governance`,
      targetId: changeId,
      requestId,
      status: 200,
      createdAt: context.now(),
    })
  }
}
