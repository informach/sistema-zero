import { randomUUID } from 'node:crypto'
import type {
  LearnerStorageIdentity,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { HelpPendingReason, HelpQueueSummary } from '@sistemazero/core/support-routing'
import { and, asc, desc, eq, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import type { StaffConversationTarget } from '../../../domain/conversations/learning-conversation'
import type { GuardianActionAuthorization } from '../../../domain/guardians/guardian-action-authorization'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type {
  HelpActor,
  HelpRequestAcceptance,
  HelpRequestCancellationAuthority,
  HelpRouteEventRecord,
  HelpRouteRecord,
  NewHelpRequest,
  SupportRoutingRepository,
} from '../../../domain/ports/support-routing.port'
import { stableJson } from '../../../domain/shared/stable-json'
import {
  HelpAcceptedLearningSourceSchema,
  type HelpDelivery,
  type HelpRequestRecord,
  helpErrors,
  helpEventId,
  isDeliverableRoute,
  nextDeliveryAttempt,
  type StoredHelpRoute,
} from '../../../domain/support-routing/support-route'
import {
  guardianConversationHeader,
  readGuardianConversationContext,
} from './conversation-lesson-context'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withGuardianConversationWrite } from './guardian-learning-read'
import { captureHelpAcceptance, withHelpAcceptance } from './help-request-context'
import { findOwnedLearningConversation } from './learning-conversation.repository'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  canonicalLearnerProfiles,
  helpRequests,
  helpRouteEvents,
  helpRoutes,
  learningConversationMessages,
  learningConversations,
} from './schema'
import { withStaffConversationContext } from './staff-conversation-context'
import { withSystemTeamConversationRead } from './system-team-conversation-context'

/** Tempo para a requisição que criou a entrega terminá-la antes de o ciclo assumir. */
const DELIVERY_GRACE_MS = 2 * 60_000

type Row = typeof helpRequests.$inferSelect
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

export function toHelpRequestRecord(row: Row): HelpRequestRecord {
  return {
    id: row.id,
    operationId: row.operationId,
    requestHash: row.requestHash,
    profileId: row.profileId,
    accountId: row.accountId,
    purpose: row.purpose as HelpRequestRecord['purpose'],
    origin: row.origin,
    delivery: row.delivery as unknown as HelpDelivery,
    body: row.body,
    spoken: row.spoken,
    state: row.state as HelpRequestRecord['state'],
    pendingReason: row.pendingReason as HelpPendingReason | null,
    route: row.route as unknown as StoredHelpRoute | null,
    conversationId: row.conversationId,
    messageId: row.messageId,
    version: row.version,
    attempts: row.attempts,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function qualifyHelpRequest(row: Row, identity: LearnerStorageIdentity) {
  const source = HelpAcceptedLearningSourceSchema.safeParse(row.delivery.learningSource)
  if (!source.success) throw new LearningSubjectClassificationRequiredError()
  if (
    row.profileId !== identity.profileId ||
    source.data.identity.profileId !== identity.profileId ||
    source.data.identity.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
  )
    throw new LearningConflictError()
  return toHelpRequestRecord(row)
}

export function toHelpRouteRecord(row: typeof helpRoutes.$inferSelect): HelpRouteRecord {
  return {
    conversationId: row.conversationId,
    purpose: row.purpose as HelpRouteRecord['purpose'],
    originKind: row.originKind as HelpRouteRecord['originKind'],
    ownerKind: row.ownerKind as HelpRouteRecord['ownerKind'],
    ownerInstitutionId: row.ownerInstitutionId,
    state: row.state as HelpRouteRecord['state'],
    reason: row.reason as HelpRouteRecord['reason'],
    policyVersion: row.policyVersion,
    decidedAt: row.decidedAt,
  }
}

export class DrizzleSupportRoutingRepository implements SupportRoutingRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async find(requestId: string) {
    const [row] = await this.db
      .select()
      .from(helpRequests)
      .where(eq(helpRequests.id, requestId))
      .limit(1)
    return row ? toHelpRequestRecord(row) : null
  }

  private learnerRead<T>(
    context: LearningStorageContext,
    work: (tx: Tx, identity: LearnerStorageIdentity) => Promise<T>,
  ) {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
        if (identity.kind !== 'learner_profile') throw helpErrors.notFound()
        await assertCanonicalConversationSource(tx)
        return work(tx, identity)
      }),
    )
  }

  private async assertKnownLearner(tx: Tx, identity: LearnerStorageIdentity) {
    const [profile] = await tx
      .select()
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
    if (!profile) throw new LearningSubjectClassificationRequiredError()
    if (profile.deletedAt || profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
      throw new LearningConflictError()
  }

  findForLearner(requestId: string, context: LearningStorageContext) {
    return this.learnerRead(context, async (tx, identity) => {
      const [row] = await tx
        .select()
        .from(helpRequests)
        .where(and(eq(helpRequests.id, requestId), eq(helpRequests.profileId, identity.profileId)))
      if (!row) return null
      await this.assertKnownLearner(tx, identity)
      return qualifyHelpRequest(row, identity)
    })
  }

  async create(
    request: NewHelpRequest,
    event: { kind: 'pending' | 'routed'; reason: string; actor: HelpActor },
    now: Date,
    accepted?: HelpRequestAcceptance,
  ) {
    const current = captureHelpAcceptance(
      accepted,
      request.id,
      request.profileId,
      this.clock,
      request.delivery,
    )
    if (
      event.actor.kind !== 'learner' ||
      event.actor.id !== request.profileId ||
      request.accountId !== current.context.scope.actor.userId
    )
      throw helpErrors.notFound()
    return withHelpAcceptance(this.db, current, this.clock, async (tx) => {
      const [row] = await tx
        .insert(helpRequests)
        .values({
          id: request.id,
          operationId: request.operationId,
          requestHash: request.requestHash,
          profileId: request.profileId,
          accountId: request.accountId,
          purpose: request.purpose,
          originKind: request.origin.kind,
          origin: request.origin,
          delivery: request.delivery as unknown as Record<string, unknown>,
          body: request.body,
          spoken: request.spoken,
          state: request.state,
          pendingReason: request.pendingReason,
          route: request.route as unknown as Record<string, unknown> | null,
          messageId: request.messageId,
          nextAttemptAt:
            request.state === 'delivering' ? new Date(now.getTime() + DELIVERY_GRACE_MS) : null,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning()
      if (!row) return null
      await this.appendEvent(tx, row.id, null, event.kind, event.reason, event.actor, now)
      return toHelpRequestRecord(row)
    })
  }

  async startDelivery(
    requestId: string,
    expectedVersion: number,
    route: StoredHelpRoute,
    actor: HelpActor,
    now: Date,
    accepted?: HelpRequestAcceptance & Readonly<{ delivery: HelpDelivery }>,
  ) {
    if (!accepted) throw helpErrors.unavailable()
    const current = captureHelpAcceptance(
      accepted,
      requestId,
      accepted.context.scope.identity.profileId,
      this.clock,
      accepted.delivery,
    )
    return this.transition(
      requestId,
      expectedVersion,
      actor,
      now,
      'retried',
      route.decision.reason,
      {
        state: 'delivering',
        delivery: accepted.delivery,
        pendingReason: null,
        route: route as unknown as Record<string, unknown>,
        nextAttemptAt: new Date(now.getTime() + DELIVERY_GRACE_MS),
      },
      current,
    )
  }

  async keepPending(
    requestId: string,
    expectedVersion: number,
    reason: HelpPendingReason,
    actor: HelpActor,
    now: Date,
    accepted?: HelpRequestAcceptance,
  ) {
    if (!accepted) throw helpErrors.unavailable()
    const current = captureHelpAcceptance(
      accepted,
      requestId,
      accepted.context.scope.identity.profileId,
      this.clock,
    )
    return this.transition(
      requestId,
      expectedVersion,
      actor,
      now,
      'retried',
      reason,
      { pendingReason: reason },
      current,
    )
  }

  async cancel(
    requestId: string,
    expectedVersion: number,
    actor: HelpActor,
    now: Date,
    authorization?: HelpRequestCancellationAuthority,
  ) {
    if (!authorization) throw helpErrors.unavailable()
    const work = (tx: Tx, identity: LearnerStorageIdentity) =>
      this.transitionInTransaction(
        tx,
        requestId,
        expectedVersion,
        actor,
        now,
        'canceled',
        null,
        {
          state: 'canceled',
          pendingReason: null,
          body: null,
          route: null,
          nextAttemptAt: null,
          leaseUntil: null,
        },
        identity,
      )
    if ('guardian' in authorization) {
      if (actor.kind !== 'guardian' || actor.id !== authorization.guardian.actor.userId)
        throw helpErrors.notFound()
      return withGuardianConversationWrite(
        this.db,
        authorization.guardian,
        this.clock,
        (tx, identity) => work(tx, identity),
      )
    }
    const current = captureLearningStorageWindow(authorization.context, this.clock)
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(this.db, current.context, this.clock, async (tx, identity) => {
        if (
          identity.kind !== 'learner_profile' ||
          actor.kind !== 'learner' ||
          actor.id !== identity.profileId
        )
          throw helpErrors.notFound()
        await assertCanonicalConversationSource(tx)
        return work(tx, identity)
      }),
    )
  }

  async withdrawConversation(
    conversationId: string,
    expected: Readonly<{
      lastMessageSequence: number
      workflowStatus: 'waiting_teacher' | 'waiting_student' | 'resolved'
    }>,
    actor: HelpActor,
    now: Date,
    guardian: GuardianActionAuthorization,
  ) {
    if (actor.kind !== 'guardian' || actor.id !== guardian.actor.userId) throw helpErrors.notFound()
    return withGuardianConversationWrite(this.db, guardian, this.clock, async (tx, identity) => {
      // Conversa de outra criança (ou de outra família) não é achada: 404 sem revelar.
      const row = await findOwnedLearningConversation(
        tx,
        identity,
        { audience: 'kids', scopeKey: 'profile' },
        conversationId,
        true,
      )
      const [route] = await tx
        .select()
        .from(helpRoutes)
        .where(eq(helpRoutes.conversationId, conversationId))
      if (route && (route.subjectKind !== 'profile' || route.subjectId !== identity.profileId))
        throw new LearningConflictError()
      // A linha está travada: a resposta da equipe e a mensagem da criança esperam por nós.
      if (
        row.lastMessageSequence !== expected.lastMessageSequence ||
        row.workflowStatus !== expected.workflowStatus
      )
        throw helpErrors.version()
      if (!route || row.workflowStatus !== 'waiting_teacher') throw helpErrors.state()
      const [replied] = await tx
        .select({ id: learningConversationMessages.id })
        .from(learningConversationMessages)
        .where(
          and(
            eq(learningConversationMessages.conversationId, conversationId),
            eq(learningConversationMessages.authorRole, 'teacher'),
          ),
        )
        .limit(1)
      if (replied) throw helpErrors.state()
      // O evento se liga ao pedido entregue mais recente desta conversa (sem migration).
      const [request] = await tx
        .select()
        .from(helpRequests)
        .where(
          and(
            eq(helpRequests.profileId, identity.profileId),
            eq(helpRequests.state, 'delivered'),
            eq(helpRequests.conversationId, conversationId),
          ),
        )
        .orderBy(desc(helpRequests.updatedAt), desc(helpRequests.id))
        .limit(1)
      if (!request) throw helpErrors.state()
      qualifyHelpRequest(request, identity)
      const [updated] = await tx
        .update(learningConversations)
        .set({ workflowStatus: 'resolved' })
        .where(
          and(
            eq(learningConversations.id, conversationId),
            eq(learningConversations.workflowStatus, 'waiting_teacher'),
            eq(learningConversations.lastMessageSequence, expected.lastMessageSequence),
          ),
        )
        .returning()
      if (!updated) throw helpErrors.version()
      await this.appendEvent(
        tx,
        request.id,
        conversationId,
        'canceled',
        'guardian_withdrawn',
        actor,
        now,
      )
      const contexts = await readGuardianConversationContext(tx, [updated])
      return {
        conversation: guardianConversationHeader(updated, contexts.get(updated.id)),
        route: toHelpRouteRecord(route),
      }
    })
  }

  /** Só sai de `route_pending`, com a versão esperada; texto restrito nunca vai ao evento. */
  private async transition(
    requestId: string,
    expectedVersion: number,
    actor: HelpActor,
    now: Date,
    kind: 'retried' | 'canceled',
    reason: string | null,
    set: Partial<typeof helpRequests.$inferInsert>,
    current: ReturnType<typeof captureHelpAcceptance>,
  ) {
    return withHelpAcceptance(this.db, current, this.clock, (tx, identity) =>
      this.transitionInTransaction(
        tx,
        requestId,
        expectedVersion,
        actor,
        now,
        kind,
        reason,
        set,
        identity,
        current.source.profileSnapshot.createdAt,
      ),
    )
  }

  private async transitionInTransaction(
    tx: Tx,
    requestId: string,
    expectedVersion: number,
    actor: HelpActor,
    now: Date,
    kind: 'retried' | 'canceled',
    reason: string | null,
    set: Partial<typeof helpRequests.$inferInsert>,
    identity: LearnerStorageIdentity,
    acceptedCreatedAt?: string,
  ) {
    const profileId = identity.profileId
    if (kind === 'retried' && (actor.kind !== 'learner' || actor.id !== profileId))
      throw helpErrors.notFound()
    const [previous] = await tx
      .select()
      .from(helpRequests)
      .where(and(eq(helpRequests.id, requestId), eq(helpRequests.profileId, profileId)))
      .for('update')
    if (!previous) throw helpErrors.notFound()
    const source = HelpAcceptedLearningSourceSchema.safeParse(previous.delivery.learningSource)
    if (
      !source.success ||
      source.data.identity.profileId !== identity.profileId ||
      source.data.identity.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId ||
      (acceptedCreatedAt && source.data.profileSnapshot.createdAt !== acceptedCreatedAt)
    )
      throw helpErrors.state()
    const at = this.clock(),
      cancelable =
        previous.state === 'route_pending' ||
        (kind === 'canceled' &&
          previous.state === 'delivering' &&
          previous.attempts >= 1 &&
          (previous.leaseUntil === null || previous.leaseUntil.getTime() <= at.getTime()))
    if (!cancelable) throw helpErrors.state()
    if (previous.version !== expectedVersion) throw helpErrors.version()
    const [row] = await tx
      .update(helpRequests)
      .set({ ...set, version: sql`${helpRequests.version}+1`, updatedAt: now })
      .where(
        and(
          eq(helpRequests.id, requestId),
          eq(helpRequests.profileId, profileId),
          eq(helpRequests.state, previous.state),
          eq(helpRequests.version, expectedVersion),
        ),
      )
      .returning()
    if (!row) throw helpErrors.version()
    await this.appendEvent(tx, row.id, null, kind, reason, actor, now)
    return toHelpRequestRecord(row)
  }

  async deferDelivery(requestId: string, now: Date) {
    await this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({ attempts: helpRequests.attempts })
        .from(helpRequests)
        .where(and(eq(helpRequests.id, requestId), eq(helpRequests.state, 'delivering')))
        .for('update')
      if (!row) return
      await tx
        .update(helpRequests)
        .set({
          attempts: row.attempts + 1,
          nextAttemptAt: nextDeliveryAttempt(now, row.attempts + 1),
          leaseUntil: null,
          updatedAt: now,
        })
        .where(and(eq(helpRequests.id, requestId), eq(helpRequests.state, 'delivering')))
    })
  }

  async listStalled(now: Date, limit: number) {
    const rows = await this.db
      .select()
      .from(helpRequests)
      .where(
        and(
          eq(helpRequests.state, 'delivering'),
          or(isNull(helpRequests.nextAttemptAt), lte(helpRequests.nextAttemptAt, now)),
          or(isNull(helpRequests.leaseUntil), lte(helpRequests.leaseUntil, now)),
        ),
      )
      .orderBy(asc(helpRequests.nextAttemptAt), asc(helpRequests.id))
      .limit(limit)
    return rows.map(toHelpRequestRecord)
  }

  async listForProfile(profileId: string, limit: number, context: LearningStorageContext) {
    return this.learnerRead(context, async (tx, identity) => {
      if (identity.profileId !== profileId) throw helpErrors.notFound()
      const rows = await tx
        .select()
        .from(helpRequests)
        .where(
          and(
            eq(helpRequests.profileId, profileId),
            inArray(helpRequests.state, ['route_pending', 'delivering']),
          ),
        )
        .orderBy(desc(helpRequests.createdAt), desc(helpRequests.id))
        .limit(limit)
      if (rows.length) await this.assertKnownLearner(tx, identity)
      return rows.map((row) => qualifyHelpRequest(row, identity))
    })
  }

  async routesOf(conversationIds: readonly string[]) {
    if (conversationIds.length === 0) return new Map<string, HelpRouteRecord>()
    const rows = await this.db
      .select()
      .from(helpRoutes)
      .where(inArray(helpRoutes.conversationId, [...conversationIds]))
    return new Map(rows.map((row) => [row.conversationId, toHelpRouteRecord(row)]))
  }

  async routeHistory(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ) {
    return withStaffConversationContext(
      this.db,
      authority,
      target,
      'read',
      this.clock,
      false,
      async (tx, identity) => {
        const conversation = await findOwnedLearningConversation(
          tx,
          identity,
          target.scope,
          conversationId,
        )
        const [route] = await tx
          .select()
          .from(helpRoutes)
          .where(eq(helpRoutes.conversationId, conversationId))
          .limit(1)
        if (
          route &&
          (route.subjectId !== conversation.subjectId ||
            conversation.subjectKind !== 'learner_profile')
        )
          throw new LearningConflictError()
        const events = await tx
          .select({
            request: helpRequests,
            kind: helpRouteEvents.kind,
            reason: helpRouteEvents.reason,
            actorKind: helpRouteEvents.actorKind,
            occurredAt: helpRouteEvents.occurredAt,
          })
          .from(helpRouteEvents)
          .innerJoin(helpRequests, eq(helpRequests.id, helpRouteEvents.requestId))
          .where(
            or(
              eq(helpRequests.conversationId, conversationId),
              eq(helpRouteEvents.conversationId, conversationId),
            ),
          )
          .orderBy(asc(helpRouteEvents.sequence))
          .limit(200)
        return {
          route: route ? toHelpRouteRecord(route) : null,
          events: events.map((event) => {
            if (identity.kind !== 'learner_profile') throw new LearningConflictError()
            qualifyHelpRequest(event.request, identity)
            return {
              kind: event.kind as HelpRouteEventRecord['kind'],
              reason: event.reason,
              actorKind: event.actorKind as HelpActor['kind'],
              occurredAt: event.occurredAt,
            }
          }),
        }
      },
    )
  }

  async queueSummary(
    authority: ResolvedStaffConversationAuthorization,
    now: Date,
  ): Promise<HelpQueueSummary> {
    return withSystemTeamConversationRead(this.db, authority, this.clock, async (tx) => {
      const bucket = async (state: 'route_pending' | 'delivering') => {
        const [row] = await tx
          .select({
            count: sql<number>`count(*)::int`,
            oldestAt: sql<string | null>`min(${helpRequests.createdAt})`,
          })
          .from(helpRequests)
          .where(eq(helpRequests.state, state))
        return { count: row?.count ?? 0, oldestAt: iso(row?.oldestAt ?? null) }
      }
      // Recados da ajuda já entregues ao Sistema Zero e aguardando a equipe (leitura do núcleo).
      const [team] = await tx
        .select({
          count: sql<number>`count(*)::int`,
          oldestAt: sql<string | null>`min(${learningConversations.lastMessageAt})`,
        })
        .from(learningConversations)
        .innerJoin(helpRoutes, eq(helpRoutes.conversationId, learningConversations.id))
        .where(
          and(
            eq(helpRoutes.ownerKind, 'platform'),
            eq(learningConversations.subjectKind, 'learner_profile'),
            eq(learningConversations.subjectId, helpRoutes.subjectId),
            eq(learningConversations.audience, 'kids'),
            eq(learningConversations.scopeKey, 'profile'),
            eq(learningConversations.workflowStatus, 'waiting_teacher'),
          ),
        )
      return {
        pending: await bucket('route_pending'),
        delivering: await bucket('delivering'),
        awaitingTeam: { count: team?.count ?? 0, oldestAt: iso(team?.oldestAt ?? null) },
        generatedAt: now.toISOString(),
      }
    })
  }

  private async appendEvent(
    tx: Tx,
    requestId: string,
    conversationId: string | null,
    kind: HelpRouteEventRecord['kind'],
    reason: string | null,
    actor: HelpActor,
    now: Date,
  ) {
    await tx.insert(helpRouteEvents).values({
      id: randomUUID(),
      requestId,
      conversationId,
      kind,
      reason,
      actorKind: actor.kind,
      actorId: actor.id,
      occurredAt: now,
    })
  }
}

/** `min()` volta do postgres.js como texto: normaliza para ISO sem passar por fuso local. */
function iso(value: string | Date | null): string | null {
  if (value === null) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isFinite(date.getTime()) ? date.toISOString() : null
}

/** Caller holds account/profile/source/request locks. No independent transaction or remote effect. */
export async function completeHelpRequestDeliveryInTransaction(
  tx: Tx,
  locked: Row,
  conversationId: string,
  now: Date,
) {
  const route = locked.route as unknown as StoredHelpRoute | null
  // A escola só recebe a oficina mediada pela educadora (F2 da P1-14): a régua da decisão.
  if (locked.state !== 'delivering' || !route || !isDeliverableRoute(route.decision))
    throw helpErrors.state()
  const [row] = await tx
    .update(helpRequests)
    .set({
      state: 'delivered',
      conversationId,
      body: null,
      leaseUntil: null,
      nextAttemptAt: null,
      version: sql`${helpRequests.version} + 1`,
      updatedAt: now,
    })
    .where(eq(helpRequests.id, locked.id))
    .returning()
  if (!row) throw helpErrors.notFound()
  const { decision } = route
  await tx
    .insert(helpRoutes)
    .values({
      conversationId,
      subjectKind: 'profile',
      subjectId: locked.profileId,
      purpose: locked.purpose,
      originKind: locked.originKind,
      origin: locked.origin,
      ownerKind: decision.owner.kind,
      ownerInstitutionId:
        decision.owner.kind === 'institution' ? decision.owner.institutionId : null,
      responsibleAdultId: decision.responsibleAdultId,
      state: decision.state,
      reason: decision.reason,
      policyVersion: route.policyVersion,
      affiliationVersion: route.affiliationVersion,
      firstRequestId: locked.id,
      decidedAt: now,
    })
    .onConflictDoNothing()
  const [storedRoute] = await tx
    .select()
    .from(helpRoutes)
    .where(eq(helpRoutes.conversationId, conversationId))
  if (
    storedRoute?.subjectKind !== 'profile' ||
    storedRoute.subjectId !== locked.profileId ||
    storedRoute.purpose !== locked.purpose ||
    storedRoute.originKind !== locked.originKind ||
    stableJson(storedRoute.origin) !== stableJson(locked.origin) ||
    storedRoute.ownerKind !== decision.owner.kind ||
    storedRoute.ownerInstitutionId !==
      (decision.owner.kind === 'institution' ? decision.owner.institutionId : null)
  )
    throw helpErrors.state()
  await tx.insert(helpRouteEvents).values({
    id: helpEventId(locked.id, 'delivered'),
    requestId: locked.id,
    conversationId,
    kind: 'delivered',
    reason: decision.reason,
    actorKind: 'system',
    actorId: null,
    occurredAt: now,
  })
  return toHelpRequestRecord(row)
}
