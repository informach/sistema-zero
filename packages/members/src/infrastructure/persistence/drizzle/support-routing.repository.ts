import { randomUUID } from 'node:crypto'
import type { HelpPendingReason, HelpQueueSummary } from '@sistemazero/core/support-routing'
import { and, asc, desc, eq, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm'
import type {
  HelpActor,
  HelpRouteEventRecord,
  HelpRouteRecord,
  NewHelpRequest,
  SupportRoutingRepository,
} from '../../../domain/ports/support-routing.port'
import {
  type HelpDelivery,
  type HelpRequestRecord,
  helpErrors,
  helpEventId,
  nextDeliveryAttempt,
  type StoredHelpRoute,
} from '../../../domain/support-routing/support-route'
import type { Database } from './db'
import { helpRequests, helpRouteEvents, helpRoutes, teacherThreads } from './schema'

/** Tempo para a requisição que criou a entrega terminá-la antes de o ciclo assumir. */
const DELIVERY_GRACE_MS = 2 * 60_000
const LEASE_MS = 2 * 60_000

type Row = typeof helpRequests.$inferSelect
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

function toRecord(row: Row): HelpRequestRecord {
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

function toRoute(row: typeof helpRoutes.$inferSelect): HelpRouteRecord {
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
  constructor(private readonly db: Database) {}

  async find(requestId: string) {
    const [row] = await this.db
      .select()
      .from(helpRequests)
      .where(eq(helpRequests.id, requestId))
      .limit(1)
    return row ? toRecord(row) : null
  }

  async create(
    request: NewHelpRequest,
    event: { kind: 'pending' | 'routed'; reason: string; actor: HelpActor },
    now: Date,
  ) {
    return this.db.transaction(async (tx) => {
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
      return toRecord(row)
    })
  }

  async startDelivery(
    requestId: string,
    expectedVersion: number,
    route: StoredHelpRoute,
    actor: HelpActor,
    now: Date,
  ) {
    return this.transition(
      requestId,
      expectedVersion,
      actor,
      now,
      'retried',
      route.decision.reason,
      {
        state: 'delivering',
        pendingReason: null,
        route: route as unknown as Record<string, unknown>,
        nextAttemptAt: new Date(now.getTime() + DELIVERY_GRACE_MS),
      },
    )
  }

  async keepPending(
    requestId: string,
    expectedVersion: number,
    reason: HelpPendingReason,
    actor: HelpActor,
    now: Date,
  ) {
    return this.transition(requestId, expectedVersion, actor, now, 'retried', reason, {
      pendingReason: reason,
    })
  }

  async cancel(requestId: string, expectedVersion: number, actor: HelpActor, now: Date) {
    return this.transition(requestId, expectedVersion, actor, now, 'canceled', null, {
      state: 'canceled',
      pendingReason: null,
      body: null,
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
  ) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(helpRequests)
        .set({ ...set, version: sql`${helpRequests.version} + 1`, updatedAt: now })
        .where(
          and(
            eq(helpRequests.id, requestId),
            eq(helpRequests.state, 'route_pending'),
            eq(helpRequests.version, expectedVersion),
          ),
        )
        .returning()
      if (!row) {
        const [current] = await tx
          .select({ state: helpRequests.state, version: helpRequests.version })
          .from(helpRequests)
          .where(eq(helpRequests.id, requestId))
          .limit(1)
        if (!current) throw helpErrors.notFound()
        if (current.state !== 'route_pending') throw helpErrors.state()
        throw helpErrors.version()
      }
      await this.appendEvent(tx, row.id, null, kind, reason, actor, now)
      return toRecord(row)
    })
  }

  async completeDelivery(
    requestId: string,
    deliver: (request: HelpRequestRecord) => Promise<string>,
    now: Date,
  ) {
    return this.db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(helpRequests)
        .where(eq(helpRequests.id, requestId))
        .for('update')
      if (!locked) throw helpErrors.notFound()
      if (locked.state === 'delivered') return toRecord(locked)
      const route = locked.route as unknown as StoredHelpRoute | null
      if (locked.state !== 'delivering' || !route) throw helpErrors.state()
      // O recado é gravado pelo núcleo de recados (outra conexão) com a linha travada aqui:
      // duas tentativas do mesmo pedido nunca gravam em paralelo.
      const conversationId = await deliver(toRecord(locked))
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
        .where(eq(helpRequests.id, requestId))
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
      await tx
        .insert(helpRouteEvents)
        .values({
          id: helpEventId(locked.id, 'delivered'),
          requestId: locked.id,
          conversationId,
          kind: 'delivered',
          reason: decision.reason,
          actorKind: 'system',
          actorId: null,
          occurredAt: now,
        })
        .onConflictDoNothing()
      return toRecord(row)
    })
  }

  async deferDelivery(requestId: string, now: Date) {
    const [row] = await this.db
      .select({ attempts: helpRequests.attempts })
      .from(helpRequests)
      .where(and(eq(helpRequests.id, requestId), eq(helpRequests.state, 'delivering')))
      .limit(1)
    if (!row) return
    await this.db
      .update(helpRequests)
      .set({
        attempts: sql`${helpRequests.attempts} + 1`,
        nextAttemptAt: nextDeliveryAttempt(now, row.attempts + 1),
        leaseUntil: null,
        updatedAt: now,
      })
      .where(and(eq(helpRequests.id, requestId), eq(helpRequests.state, 'delivering')))
  }

  async claimStalled(now: Date, limit: number) {
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select({ id: helpRequests.id })
        .from(helpRequests)
        .where(
          and(
            eq(helpRequests.state, 'delivering'),
            or(isNull(helpRequests.nextAttemptAt), lte(helpRequests.nextAttemptAt, now)),
            or(isNull(helpRequests.leaseUntil), lt(helpRequests.leaseUntil, now)),
          ),
        )
        .orderBy(asc(helpRequests.nextAttemptAt))
        .limit(limit)
        .for('update', { skipLocked: true })
      if (due.length === 0) return []
      const rows = await tx
        .update(helpRequests)
        .set({ leaseUntil: new Date(now.getTime() + LEASE_MS) })
        .where(
          inArray(
            helpRequests.id,
            due.map((row) => row.id),
          ),
        )
        .returning()
      return rows.map(toRecord)
    })
  }

  async listForProfile(profileId: string, limit: number) {
    const rows = await this.db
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
    return rows.map(toRecord)
  }

  async routesOf(conversationIds: readonly string[]) {
    if (conversationIds.length === 0) return new Map<string, HelpRouteRecord>()
    const rows = await this.db
      .select()
      .from(helpRoutes)
      .where(inArray(helpRoutes.conversationId, [...conversationIds]))
    return new Map(rows.map((row) => [row.conversationId, toRoute(row)]))
  }

  async routeHistory(conversationId: string) {
    const [route] = await this.db
      .select()
      .from(helpRoutes)
      .where(eq(helpRoutes.conversationId, conversationId))
      .limit(1)
    const events = await this.db
      .select({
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
      .orderBy(asc(helpRouteEvents.occurredAt), asc(helpRouteEvents.id))
      .limit(200)
    return {
      route: route ? toRoute(route) : null,
      events: events.map((event) => ({
        kind: event.kind as HelpRouteEventRecord['kind'],
        reason: event.reason,
        actorKind: event.actorKind as HelpActor['kind'],
        occurredAt: event.occurredAt,
      })),
    }
  }

  async queueSummary(now: Date): Promise<HelpQueueSummary> {
    const bucket = async (state: 'route_pending' | 'delivering') => {
      const [row] = await this.db
        .select({
          count: sql<number>`count(*)::int`,
          oldestAt: sql<string | null>`min(${helpRequests.createdAt})`,
        })
        .from(helpRequests)
        .where(eq(helpRequests.state, state))
      return { count: row?.count ?? 0, oldestAt: iso(row?.oldestAt ?? null) }
    }
    // Recados da ajuda já entregues ao Sistema Zero e aguardando a equipe (leitura do núcleo).
    const [team] = await this.db
      .select({
        count: sql<number>`count(*)::int`,
        oldestAt: sql<string | null>`min(${teacherThreads.lastMessageAt})`,
      })
      .from(teacherThreads)
      .innerJoin(helpRoutes, eq(helpRoutes.conversationId, teacherThreads.id))
      .where(
        and(
          eq(helpRoutes.ownerKind, 'platform'),
          eq(teacherThreads.workflowStatus, 'waiting_teacher'),
        ),
      )
    return {
      pending: await bucket('route_pending'),
      delivering: await bucket('delivering'),
      awaitingTeam: { count: team?.count ?? 0, oldestAt: iso(team?.oldestAt ?? null) },
      generatedAt: now.toISOString(),
    }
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
