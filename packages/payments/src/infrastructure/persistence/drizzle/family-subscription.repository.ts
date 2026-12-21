import { and, asc, desc, eq, gt, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
import type {
  FamilySubscriptionAction,
  FamilySubscriptionActionRepository,
  FamilySubscriptionNotice,
  FamilySubscriptionNoticeLease,
  FamilySubscriptionNoticeRepository,
  FamilySubscriptionReadRepository,
} from '../../../domain/family-billing/family-billing'
import { ValidationError } from '../../../domain/shared/errors'
import { SubscriptionAggregate } from '../../../domain/subscription/subscription.aggregate'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import {
  familySubscriptionActions,
  familySubscriptionNotices as notices,
  subscriptions,
} from './schema'
import { rowToSnapshot } from './subscription.repository'

/** Teto defensivo: uma família tem poucas assinaturas do pacote, nunca centenas. */
const LIST_LIMIT = 50
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Leitura das assinaturas do pacote da família (Mesa da família, lote 6). O escopo é SEMPRE o
 * `familyId` que o Auth devolveu para a conta: `metadata->>'familyId'` E a origem do pedido
 * familiar (`billingAudienceSource = 'family-order-v1'`), o mesmo predicado do índice parcial
 * `subscriptions_family_order_family_idx`. Outra família ou assinatura comum = nada (404).
 */
export class DrizzleFamilySubscriptionReadRepository implements FamilySubscriptionReadRepository {
  constructor(private readonly db: Database) {}

  async listByFamily(familyId: string): Promise<SubscriptionAggregate[]> {
    if (!UUID.test(familyId)) return []
    const rows = await this.db
      .select()
      .from(subscriptions)
      .where(familyMatches(familyId))
      .orderBy(desc(subscriptions.createdAt))
      .limit(LIST_LIMIT)
    return rows.map((row) => SubscriptionAggregate.restore(rowToSnapshot(row)))
  }

  async findByFamilyAndId(familyId: string, id: string): Promise<SubscriptionAggregate | null> {
    if (!UUID.test(familyId) || !UUID.test(id)) return null
    const [row] = await this.db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.id, id), familyMatches(familyId)))
      .limit(1)
    return row ? SubscriptionAggregate.restore(rowToSnapshot(row)) : null
  }
}

function familyMatches(familyId: string) {
  return sql`(${subscriptions.metadata} ->> 'billingAudienceSource') = 'family-order-v1' and (${subscriptions.metadata} ->> 'familyId') = ${familyId.toLowerCase()}`
}

/**
 * A trava da primeira ação aceita (`family_subscription_actions`, chave primária na assinatura):
 * `INSERT ... ON CONFLICT DO NOTHING` decide quem venceu numa instrução só; o perdedor relê a
 * linha gravada. `release` apaga só a própria linha (mesma ação, ator e hora).
 */
export class DrizzleFamilySubscriptionActionRepository
  implements FamilySubscriptionActionRepository
{
  constructor(private readonly db: Database) {}

  async find(subscriptionId: string): Promise<FamilySubscriptionAction | null> {
    const [row] = await this.db
      .select()
      .from(familySubscriptionActions)
      .where(eq(familySubscriptionActions.subscriptionId, subscriptionId))
      .limit(1)
    return row ? toAction(row) : null
  }

  async claim(
    action: FamilySubscriptionAction,
    attempt = 0,
  ): Promise<{ claimed: boolean; current: FamilySubscriptionAction }> {
    const [created] = await this.db
      .insert(familySubscriptionActions)
      .values({
        subscriptionId: action.subscriptionId,
        familyId: action.familyId.toLowerCase(),
        action: action.action,
        actorAccountId: action.actorAccountId.toLowerCase(),
        requestedAt: action.requestedAt,
        reminderDays: action.action === 'pause' ? (action.reminderDays ?? null) : null,
      })
      .onConflictDoNothing()
      .returning()
    if (created) return { claimed: true, current: toAction(created) }
    const current = await this.find(action.subscriptionId)
    // A linha só some pelo `release` de quem a gravou: perder a corrida para ele é repetir.
    if (!current) {
      if (attempt >= 2) throw new ConcurrencyConflictError(`family-action:${action.subscriptionId}`)
      return this.claim(action, attempt + 1)
    }
    return { claimed: false, current }
  }

  async release(action: FamilySubscriptionAction): Promise<void> {
    await this.db
      .delete(familySubscriptionActions)
      .where(
        and(
          eq(familySubscriptionActions.subscriptionId, action.subscriptionId),
          eq(familySubscriptionActions.action, action.action),
          eq(familySubscriptionActions.actorAccountId, action.actorAccountId.toLowerCase()),
          eq(familySubscriptionActions.requestedAt, action.requestedAt),
        ),
      )
  }
}

function toAction(row: typeof familySubscriptionActions.$inferSelect): FamilySubscriptionAction {
  return {
    subscriptionId: row.subscriptionId,
    familyId: row.familyId,
    action: row.action,
    actorAccountId: row.actorAccountId,
    requestedAt: row.requestedAt,
    reminderDays: row.reminderDays,
  }
}

type NoticeRow = typeof notices.$inferSelect
function toNotice(row: NoticeRow): FamilySubscriptionNotice {
  return {
    subscriptionId: row.subscriptionId,
    accountId: row.accountId,
    familyId: row.familyId,
    action: row.action,
    actorAccountId: row.actorAccountId,
    reminderDays: row.reminderDays,
    state: row.state,
    attempts: row.attempts,
    nextAttemptAt: row.nextAttemptAt,
  }
}

function validClock(now: Date): void {
  if (!Number.isFinite(now.getTime())) throw new ValidationError('Relógio inválido')
}

/**
 * Os avisos aos adultos (Mesa da família, lote 6, revisão): um registro por destinatário, gravado
 * depois do aceite, e a posse curta do trabalhador (`FOR UPDATE SKIP LOCKED`, como os lembretes
 * da pausa). O resultado só é gravado com a posse viva do mesmo token.
 */
export class DrizzleFamilySubscriptionNoticeRepository
  implements FamilySubscriptionNoticeRepository
{
  constructor(private readonly db: Database) {}

  async enqueue(input: Parameters<FamilySubscriptionNoticeRepository['enqueue']>[0]) {
    validClock(input.now)
    const recipients = [...new Set(input.recipients.map((id) => id.toLowerCase()))].filter((id) =>
      UUID.test(id),
    )
    const { action } = input
    return this.db.transaction(async (tx) => {
      // Só a ação gravada (a trava) vira aviso: uma ação liberada não avisa ninguém.
      const [current] = await tx
        .select()
        .from(familySubscriptionActions)
        .where(
          and(
            eq(familySubscriptionActions.subscriptionId, action.subscriptionId),
            eq(familySubscriptionActions.action, action.action),
            eq(familySubscriptionActions.actorAccountId, action.actorAccountId.toLowerCase()),
            eq(familySubscriptionActions.requestedAt, action.requestedAt),
          ),
        )
        .for('update')
      if (!current) return 0
      const created = recipients.length
        ? await tx
            .insert(notices)
            .values(
              recipients.map((accountId) => ({
                subscriptionId: action.subscriptionId,
                accountId,
                familyId: current.familyId,
                action: current.action,
                actorAccountId: current.actorAccountId,
                reminderDays:
                  current.action === 'pause'
                    ? (input.reminderDays ?? current.reminderDays ?? null)
                    : null,
                nextAttemptAt: input.now,
                createdAt: input.now,
                updatedAt: input.now,
              })),
            )
            .onConflictDoNothing()
            .returning({ accountId: notices.accountId })
        : []
      if (!current.noticesEnqueuedAt)
        await tx
          .update(familySubscriptionActions)
          .set({ noticesEnqueuedAt: input.now })
          .where(eq(familySubscriptionActions.subscriptionId, action.subscriptionId))
      return created.length
    })
  }

  async listUnnotified(input: { now: Date; olderThan: Date; limit: number }) {
    validClock(input.now)
    if (!Number.isSafeInteger(input.limit) || input.limit < 1 || input.limit > 100)
      throw new ValidationError('Lote de avisos inválido')
    // Aceita = o pedido de encerramento da assinatura foi gravado (o mesmo critério que solta a
    // trava quando o pedido falha antes). Ações de mais de 30 dias saem da varredura.
    const rows = await this.db
      .select({ action: familySubscriptionActions })
      .from(familySubscriptionActions)
      .innerJoin(subscriptions, eq(subscriptions.id, familySubscriptionActions.subscriptionId))
      .where(
        and(
          isNull(familySubscriptionActions.noticesEnqueuedAt),
          lte(familySubscriptionActions.requestedAt, input.olderThan),
          gt(
            familySubscriptionActions.requestedAt,
            new Date(input.now.getTime() - 30 * 24 * 3_600_000),
          ),
          or(isNotNull(subscriptions.cancelRequestedAt), isNotNull(subscriptions.canceledAt)),
        ),
      )
      .orderBy(asc(familySubscriptionActions.requestedAt))
      .limit(input.limit)
    return rows.map(
      (row) =>
        toAction(row.action) as FamilySubscriptionAction & {
          reminderDays: number | null
        },
    )
  }

  async claimDue(input: {
    now: Date
    limit: number
    leaseMs: number
  }): Promise<FamilySubscriptionNoticeLease[]> {
    validClock(input.now)
    if (!Number.isSafeInteger(input.limit) || input.limit < 1 || input.limit > 100)
      throw new ValidationError('Lote de avisos inválido')
    if (!Number.isSafeInteger(input.leaseMs) || input.leaseMs < 30_000 || input.leaseMs > 900_000)
      throw new ValidationError('Posse de aviso inválida')
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(notices)
        .where(
          and(
            eq(notices.state, 'PENDING'),
            lte(notices.nextAttemptAt, input.now),
            or(isNull(notices.leaseUntil), lte(notices.leaseUntil, input.now)),
          ),
        )
        .orderBy(asc(notices.nextAttemptAt), asc(notices.subscriptionId), asc(notices.accountId))
        .limit(input.limit)
        .for('update', { skipLocked: true })
      const leases: FamilySubscriptionNoticeLease[] = []
      for (const row of rows) {
        const token = crypto.randomUUID()
        const leaseUntil = new Date(input.now.getTime() + input.leaseMs)
        await tx
          .update(notices)
          .set({ leaseToken: token, leaseUntil, updatedAt: input.now })
          .where(
            and(
              eq(notices.subscriptionId, row.subscriptionId),
              eq(notices.accountId, row.accountId),
            ),
          )
        leases.push({ notice: toNotice(row), token, leaseUntil })
      }
      return leases
    })
  }

  async markSent(lease: FamilySubscriptionNoticeLease, messageId: string, now: Date) {
    if (!messageId.trim()) throw new ValidationError('Mensagem do aviso inválida')
    await this.finish(lease, now, {
      state: 'SENT',
      messageId,
      attempts: lease.notice.attempts + 1,
      resolvedAt: now,
    })
  }

  async markSkipped(lease: FamilySubscriptionNoticeLease, now: Date) {
    await this.finish(lease, now, { state: 'SKIPPED', resolvedAt: now })
  }

  async postpone(lease: FamilySubscriptionNoticeLease, nextAttemptAt: Date, now: Date) {
    if (!Number.isFinite(nextAttemptAt.getTime()) || nextAttemptAt <= now)
      throw new ValidationError('Próxima tentativa inválida')
    await this.finish(lease, now, { nextAttemptAt, attempts: lease.notice.attempts + 1 })
  }

  async markFailed(lease: FamilySubscriptionNoticeLease, now: Date) {
    await this.finish(lease, now, {
      state: 'FAILED',
      attempts: lease.notice.attempts + 1,
      resolvedAt: now,
    })
  }

  private async finish(
    lease: FamilySubscriptionNoticeLease,
    now: Date,
    values: Partial<typeof notices.$inferInsert>,
  ): Promise<void> {
    validClock(now)
    const updated = await this.db
      .update(notices)
      .set({ ...values, leaseToken: null, leaseUntil: null, updatedAt: now })
      .where(
        and(
          eq(notices.subscriptionId, lease.notice.subscriptionId),
          eq(notices.accountId, lease.notice.accountId),
          eq(notices.state, 'PENDING'),
          eq(notices.leaseToken, lease.token),
          gt(notices.leaseUntil, now),
        ),
      )
      .returning({ accountId: notices.accountId })
    if (updated.length !== 1)
      throw new ConcurrencyConflictError(
        `family-notice:${lease.notice.subscriptionId}:${lease.notice.accountId}`,
      )
  }
}
