import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  type BroadcastEligibility,
  captureBroadcastEligibility,
} from '../../../domain/conversations/broadcast-eligibility'
import { captureBroadcastLegacyProfiles } from '../../../domain/conversations/broadcast-legacy-profiles'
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
import type {
  SystemTeamBroadcastListQuery,
  SystemTeamBroadcastRecipientsQuery,
} from '../../../domain/conversations/system-team-broadcast-query'
import type { SystemTeamBroadcastRepository } from '../../../domain/ports/system-team-broadcast-repository.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  systemTeamBroadcasts as broadcasts,
  conversationSourceControls,
  systemTeamBroadcastRecipients as recipients,
} from './schema'
import { DrizzleSystemTeamBroadcastReader } from './system-team-broadcast.reader'
import { emptyBroadcastCounts, readBroadcastCounts } from './system-team-broadcast-counts'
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
          await assertAdultNamespaceOpen(tx, actorId)
          await assertCanonicalConversationSource(tx)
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
      return withPrivateLearningStorage(() => Promise.reject(cause))
    }
  }

  prepared(proof: ResolvedStaffConversationAuthorization, idInput: string) {
    const id = IdentityUuidSchema.parse(idInput)
    return this.staffTransaction(
      proof,
      'manage',
      async (tx, actorId) => {
        const [row] = await tx.select().from(broadcasts).where(eq(broadcasts.id, id))
        if (!row) return null
        const checked = await readBroadcast(tx, id, false)
        if (checked.actorId !== actorId) throw new SystemTeamBroadcastConflictError()
        return checked.command
      },
      false,
    )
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

  async append(
    input: StaffRecipientDirectory,
    commandInput: AppendSystemTeamBroadcastRecipients,
    eligibility?: BroadcastEligibility,
    management?: ResolvedStaffConversationAuthorization,
  ) {
    const command = AppendSystemTeamBroadcastRecipientsSchema.parse(commandInput),
      expected = {
        actor: input.request.actor,
        query: { kind: 'select' as const, profileIds: command.profileIds },
      },
      current = captureStaffRecipientDirectory(input, expected, this.clock),
      staffId = current.directory.operator.request.actor.userId,
      legacy = captureBroadcastLegacyProfiles(
        eligibility?.legacyProfiles,
        command.broadcastId,
        current.directory.records,
        this.clock,
      )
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
        await assertAdultNamespaceOpen(tx, staffId)
        for (const row of [...added].sort((a, b) => a.profileId.localeCompare(b.profileId))) {
          const profile = row.profile
          if (
            profile?.status !== 'active' ||
            profile.admissionState !== 'ready' ||
            (!profile.custody && !legacy.allowed.has(row.profileId)) ||
            profile.familyState === 'closed'
          )
            throw new SystemTeamBroadcastConflictError()
          current.assertCurrent()
          legacy.assertCurrent()
          await lockExistingCanonicalLearnerProfile(tx, profile)
        }
        await assertCanonicalConversationSource(tx)
        const broadcast = await readBroadcast(tx, command.broadcastId)
        let currentLicense: ReturnType<typeof captureBroadcastEligibility> | null = null,
          manage: ReturnType<typeof captureStaffConversationWindow> | null = null
        if (broadcast.command.selection) {
          if (
            command.profileIds.some(
              (id) => !broadcast.command.selection?.profileIds.includes(id),
            ) ||
            !management
          )
            throw new SystemTeamBroadcastConflictError()
          manage = captureStaffConversationWindow(management, 'manage', this.clock)
          if (
            manage.authorization.request.actor.userId !== staffId ||
            manage.authorization.request.actor.sessionId !== input.request.actor.sessionId
          )
            throw new SystemTeamBroadcastConflictError()
          currentLicense = captureBroadcastEligibility(
            eligibility,
            {
              broadcastId: broadcast.id,
              audience: broadcast.command.audience,
              profileIds: command.profileIds,
            },
            this.clock,
          )
          if (currentLicense.facts.records.some((record) => record.state !== 'eligible'))
            throw new SystemTeamBroadcastConflictError()
          manage.assertCurrent()
          currentLicense.assertCurrent()
        }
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
        legacy.assertCurrent()
        manage?.assertCurrent()
        currentLicense?.assertCurrent()
        current.assertCurrent()
      })
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
      return withPrivateLearningStorage(() => Promise.reject(cause))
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
          counts = await readBroadcastCounts(tx, [id])
        return {
          id,
          state: row.state,
          manifestHash: manifest.hash,
          ...(counts.get(id) ?? emptyBroadcastCounts),
        }
      },
      false,
    )
  }

  list(proof: ResolvedStaffConversationAuthorization, query: SystemTeamBroadcastListQuery) {
    return new DrizzleSystemTeamBroadcastReader(this.db, this.clock).list(proof, query)
  }
  detail(
    proof: ResolvedStaffConversationAuthorization,
    id: string,
    query: SystemTeamBroadcastRecipientsQuery,
  ) {
    return new DrizzleSystemTeamBroadcastReader(this.db, this.clock).detail(proof, id, query)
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
        manifest.hash !== command.expectedManifestHash ||
        (row.command.selection &&
          canonicalJson(row.command.selection.profileIds) !== canonicalJson(manifest.profileIds))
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

  async deliveryAudience(
    request: Parameters<SystemTeamBroadcastRepository['deliveryAudience']>[0],
  ) {
    return this.db.transaction(
      async (tx) => {
        await assertCanonicalConversationSource(tx)
        const row = await readBroadcast(tx, request.operationId, false),
          manifest = await broadcastManifest(tx, row)
        if (
          !row.confirmation ||
          row.state !== 'confirmed' ||
          manifest.hash !== row.confirmation.expectedManifestHash ||
          manifest.count !== row.confirmation.expectedRecipients ||
          (row.command.selection &&
            canonicalJson(row.command.selection.profileIds) !== canonicalJson(manifest.profileIds))
        )
          throw new SystemTeamBroadcastConflictError()
        const targets = await tx
          .select({ id: recipients.profileId })
          .from(recipients)
          .where(
            and(
              eq(recipients.broadcastId, row.id),
              inArray(recipients.profileId, request.profileIds),
            ),
          )
        if (targets.length !== request.profileIds.length)
          throw new SystemTeamBroadcastConflictError()
        return row.command.audience
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
  async pending(id?: string) {
    if (id !== undefined) IdentityUuidSchema.parse(id)
    const [first] = await this.db
      .select({ id: broadcasts.id })
      .from(broadcasts)
      .where(
        sql`${broadcasts.state}='confirmed' ${id ? sql`and ${broadcasts.id}=${id}::uuid` : sql``}
          and exists(select 1 from ${conversationSourceControls} s where s.source='teacher-conversations-v1' and s.mode='canonical' and s.version>=2 and s.operation_id is not null)
          and exists(select 1 from ${recipients} r where r.broadcast_id=${broadcasts.id} and r.status='pending')`,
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
