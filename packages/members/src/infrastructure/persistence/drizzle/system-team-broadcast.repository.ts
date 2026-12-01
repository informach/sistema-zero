import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../../domain/conversations/staff-recipient-directory'
import {
  type AppendSystemTeamBroadcastRecipients,
  AppendSystemTeamBroadcastRecipientsSchema,
  type ConfirmSystemTeamBroadcast,
  ConfirmSystemTeamBroadcastSchema,
  type PrepareSystemTeamBroadcast,
  PrepareSystemTeamBroadcastSchema,
  SystemTeamBroadcastConflictError,
} from '../../../domain/conversations/system-team-broadcast'
import type { SystemTeamBroadcastRepository } from '../../../domain/ports/system-team-broadcast-repository.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import type { Database } from './db'
import {
  accountDeletionFences,
  systemTeamBroadcasts as broadcasts,
  learningConversationMessages,
  learningConversations,
  systemTeamBroadcastRecipients as recipients,
} from './schema'
import { DrizzleSystemTeamBroadcastDelivery } from './system-team-broadcast-delivery'
import {
  type BroadcastTransaction,
  broadcastManifest,
  broadcastRequestHash,
  readBroadcast,
} from './system-team-broadcast-record'
import { transientSqlFailure } from './transient-sql-failure'

/** Durable storage for a separately authorized audience. No route, license or attendance inference. */
export class DrizzleSystemTeamBroadcastRepository implements SystemTeamBroadcastRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private async staffTransaction<T>(
    proof: ResolvedStaffConversationAuthorization,
    action: 'read' | 'manage',
    work: (
      tx: BroadcastTransaction,
      actorId: string,
      now: Date,
      assertCurrent: () => number,
    ) => Promise<T>,
    write = true,
  ) {
    const current = captureStaffConversationWindow(proof, action, this.clock),
      actorId = current.authorization.request.actor.userId
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, current.deadline - current.assertCurrent())}ms`},true)`,
          )
          if (write)
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${actorId}`},0))`,
            )
          const [fence] = await tx
            .select()
            .from(accountDeletionFences)
            .where(eq(accountDeletionFences.accountId, actorId))
          if (fence) throw new ForbiddenError('Esta conta foi excluída.')
          const result = await work(
            tx,
            actorId,
            new Date(current.assertCurrent()),
            current.assertCurrent,
          )
          current.assertCurrent()
          return result
        },
        write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
      throw cause
    }
  }

  async prepare(
    proof: ResolvedStaffConversationAuthorization,
    commandInput: PrepareSystemTeamBroadcast,
  ) {
    const command = PrepareSystemTeamBroadcastSchema.parse(commandInput),
      captured = captureStaffConversationWindow(proof, 'manage', this.clock).authorization
    return this.staffTransaction(captured, 'manage', async (tx, actorId, now) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`system-team-broadcast:${command.id}`},0))`,
      )
      const hash = broadcastRequestHash(actorId, command),
        [previous] = await tx.select().from(broadcasts).where(eq(broadcasts.id, command.id))
      if (previous) {
        const row = await readBroadcast(tx, command.id)
        if (row.actorId !== actorId || row.requestHash !== hash)
          throw new SystemTeamBroadcastConflictError()
        return
      }
      await tx.insert(broadcasts).values({
        id: command.id,
        purpose: 'system_team_broadcast_v1',
        actorId,
        command,
        requestHash: hash,
        state: 'draft',
        preparedAuthority: captured,
        createdAt: now,
      })
    })
  }

  async append(input: StaffRecipientDirectory, commandInput: AppendSystemTeamBroadcastRecipients) {
    const command = AppendSystemTeamBroadcastRecipientsSchema.parse(commandInput),
      expected = {
        actor: input.request.actor,
        query: { kind: 'select' as const, profileIds: command.profileIds },
      },
      current = captureStaffRecipientDirectory(input, expected, this.clock),
      staffId = current.directory.operator.request.actor.userId
    try {
      return await this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, Date.parse(current.directory.operator.validUntil) - current.assertCurrent())}ms`},true)`,
        )
        // Discover old targets without locks; then lock all accounts before profiles/ledger.
        const previous = await tx
            .select()
            .from(recipients)
            .where(
              and(
                eq(recipients.broadcastId, command.broadcastId),
                inArray(recipients.profileId, command.profileIds),
              ),
            ),
          old = new Set(previous.map((row) => row.profileId)),
          added = current.directory.records.filter((row) => !old.has(row.profileId))
        for (const id of [
          ...new Set([
            staffId,
            ...added.flatMap((row) => (row.profile ? [row.profile.creatorAccountSnapshotId] : [])),
          ]),
        ].sort()) {
          current.assertCurrent()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
          )
        }
        const [fence] = await tx
          .select()
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, staffId))
        if (fence) throw new ForbiddenError('Esta conta foi excluída.')
        for (const row of [...added].sort((a, b) => a.profileId.localeCompare(b.profileId))) {
          const profile = row.profile
          if (
            profile?.status !== 'active' ||
            profile.admissionState !== 'ready' ||
            !profile.custody ||
            profile.familyState === 'closed'
          )
            throw new SystemTeamBroadcastConflictError()
          current.assertCurrent()
          await lockExistingCanonicalLearnerProfile(tx, profile)
        }
        const broadcast = await readBroadcast(tx, command.broadcastId)
        if (broadcast.actorId !== staffId || (broadcast.state !== 'draft' && added.length > 0))
          throw new SystemTeamBroadcastConflictError()
        if (added.length && current.assertCurrent() >= broadcast.createdAt.getTime() + 30 * 60_000)
          throw new SystemTeamBroadcastConflictError()
        for (const row of added) {
          const profile = row.profile
          if (!profile) throw new SystemTeamBroadcastConflictError()
          if (
            broadcast.command.audience.kind === 'student' &&
            broadcast.command.audience.profileId !== profile.profileId
          )
            throw new SystemTeamBroadcastConflictError()
          const { displayName, familyState: _familyState, ...snapshot } = profile
          await tx
            .insert(recipients)
            .values({
              broadcastId: broadcast.id,
              profileId: row.profileId,
              profileSnapshot: snapshot,
              displayName,
              conversationId: randomUUID(),
              messageId: randomUUID(),
              status: 'pending',
            })
            .onConflictDoNothing({ target: [recipients.broadcastId, recipients.profileId] })
        }
        current.assertCurrent()
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
      throw cause
    }
  }

  async preview(proof: ResolvedStaffConversationAuthorization, idInput: string) {
    const id = IdentityUuidSchema.parse(idInput)
    return this.staffTransaction(
      proof,
      'read',
      async (tx, actorId) => {
        const row = await readBroadcast(tx, id, false)
        if (row.actorId !== actorId) throw new SystemTeamBroadcastConflictError()
        const manifest = await broadcastManifest(tx, row),
          [counts] = await tx.execute<{
            pending: number
            delivered: number
            cancelled: number
            read: number
          }>(sql`
          select count(*) filter(where r.status='pending')::int as pending,
            count(*) filter(where r.status='delivered')::int as delivered,
            count(*) filter(where r.status='cancelled')::int as cancelled,
            count(*) filter(where r.status='delivered' and c.student_read_sequence>=1 and m.id is not null)::int as read
          from ${recipients} r left join ${learningConversations} c on c.id=r.conversation_id
            and c.subject_kind='learner_profile' and c.subject_id=r.profile_id and c.audience='kids' and c.scope_key='profile' and c.broadcast_id=r.broadcast_id
          left join ${learningConversationMessages} m on m.id=r.message_id and m.conversation_id=c.id and m.sequence=1 and m.author_role='teacher'
          where r.broadcast_id=${id}::uuid`)
        if (!counts) throw new SystemTeamBroadcastConflictError()
        return {
          id,
          state: row.state,
          manifestHash: manifest.hash,
          recipients: manifest.count,
          ...counts,
        }
      },
      false,
    )
  }

  async confirm(proof: ResolvedStaffConversationAuthorization, input: ConfirmSystemTeamBroadcast) {
    const command = ConfirmSystemTeamBroadcastSchema.parse(input),
      captured = captureStaffConversationWindow(proof, 'manage', this.clock).authorization
    return this.staffTransaction(captured, 'manage', async (tx, actorId, _now, assertCurrent) => {
      const row = await readBroadcast(tx, command.broadcastId)
      if (row.actorId !== actorId) throw new SystemTeamBroadcastConflictError()
      if (row.confirmation) {
        if (canonicalJson(row.confirmation) !== canonicalJson(command))
          throw new SystemTeamBroadcastConflictError()
        return
      }
      const manifest = await broadcastManifest(tx, row),
        at = assertCurrent()
      if (
        row.state !== 'draft' ||
        at < row.createdAt.getTime() ||
        at >= row.createdAt.getTime() + 30 * 60_000 ||
        manifest.count !== command.expectedRecipients ||
        manifest.hash !== command.expectedManifestHash
      )
        throw new SystemTeamBroadcastConflictError()
      await tx
        .update(broadcasts)
        .set({
          state: 'confirmed',
          confirmedAuthority: captured,
          confirmedAt: new Date(at),
          confirmation: command,
        })
        .where(eq(broadcasts.id, row.id))
    })
  }

  async cancel(proof: ResolvedStaffConversationAuthorization, idInput: string) {
    const id = IdentityUuidSchema.parse(idInput)
    return this.staffTransaction(proof, 'manage', async (tx, actorId, _now, assertCurrent) => {
      const row = await readBroadcast(tx, id)
      if (row.actorId !== actorId) throw new SystemTeamBroadcastConflictError()
      if (row.state === 'cancelled') return
      await tx
        .update(broadcasts)
        .set({ state: 'cancelled', cancelledAt: new Date(assertCurrent()) })
        .where(eq(broadcasts.id, id))
      await tx
        .update(recipients)
        .set({ status: 'cancelled', cancellationReason: 'cancelled_by_author' })
        .where(and(eq(recipients.broadcastId, id), eq(recipients.status, 'pending')))
    })
  }

  async pending() {
    const [first] = await this.db
      .select({ id: broadcasts.id })
      .from(broadcasts)
      .where(
        sql`${broadcasts.state}='confirmed' and exists(select 1 from ${recipients} r where r.broadcast_id=${broadcasts.id} and r.status='pending')`,
      )
      .orderBy(asc(broadcasts.confirmedAt), asc(broadcasts.id))
      .limit(1)
    if (!first) return null
    const selected = await this.db
      .select({ id: recipients.profileId })
      .from(recipients)
      .where(and(eq(recipients.broadcastId, first.id), eq(recipients.status, 'pending')))
      .orderBy(asc(recipients.profileId))
      .limit(50)
    if (!selected.length) return null
    return {
      purpose: 'conversation_delivery' as const,
      operationId: first.id,
      profileIds: selected.map((row) => row.id),
    }
  }
  deliver(...args: Parameters<SystemTeamBroadcastRepository['deliver']>) {
    return new DrizzleSystemTeamBroadcastDelivery(this.db, this.clock).deliver(...args)
  }
}
