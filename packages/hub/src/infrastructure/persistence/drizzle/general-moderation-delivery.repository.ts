import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalHubModerationDeliverySource,
  GeneralModerationEffectSchema,
  type HubModerationDeliveryPurpose,
  HubModerationDeliveryPurposeSchema,
  type HubModerationDeliveryReceipt,
  HubModerationDeliveryReceiptSchema,
  type HubModerationDeliveryRequest,
  HubModerationDeliveryRequestSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNull, lte, sql } from 'drizzle-orm'
import {
  HubGeneralStorageUnavailableError,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import { GeneralModerationResultSchema } from '../../../domain/moderation/general-moderation-decision'
import type { GeneralModerationDeliveryRepository } from '../../../domain/ports/general-moderation-delivery.port'
import type { Database } from './db'
import {
  generalModerationDecisions as decisions,
  generalModerationOutbox as outbox,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof outbox.$inferSelect
type Budget = {
  start: number
  deadline: number
  assertCurrent(): number
  beforeSql(): Promise<void>
}
type DeliveryWindow = Pick<Budget, 'start' | 'deadline' | 'assertCurrent'>

export class DrizzleGeneralModerationDeliveryRepository
  implements GeneralModerationDeliveryRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  private async safe<T>(work: () => Promise<T>) {
    try {
      return await work()
    } catch {
      throw new HubGeneralStorageUnavailableError()
    }
  }
  private window(): DeliveryWindow {
    const start = this.clock().getTime(),
      deadline = start + 2000
    let last = start,
      closed = false
    const assertCurrent = () => {
      const now = this.clock().getTime()
      if (
        closed ||
        !Number.isFinite(start) ||
        !Number.isFinite(now) ||
        now < last ||
        now >= deadline
      ) {
        closed = true
        throw new HubGeneralStorageUnavailableError()
      }
      last = now
      return now
    }
    return { start, deadline, assertCurrent }
  }
  private budget(tx: Tx, window: DeliveryWindow): Budget {
    return {
      ...window,
      async beforeSql() {
        const remaining = Math.max(1, Math.ceil(window.deadline - window.assertCurrent()))
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        window.assertCurrent()
      },
    }
  }
  private async qualify(tx: Tx, row: Row, budget: Budget): Promise<HubModerationDeliveryPurpose> {
    const effect = GeneralModerationEffectSchema.parse(row.payload)
    if (
      sha256Hex(canonicalJson(effect)) !== row.payloadHash ||
      !sameHubSubject(effect.subject, row.subject)
    )
      throw new HubGeneralStorageUnavailableError()
    await budget.beforeSql()
    const [decision] = await tx
      .select({
        id: decisions.id,
        action: decisions.action,
        moderatorId: decisions.moderatorId,
        targetType: decisions.targetType,
        targetId: decisions.targetId,
        subject: decisions.subject,
        createdAt: sql<string>`to_char(${decisions.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        result: decisions.result,
      })
      .from(decisions)
      .where(eq(decisions.id, row.decisionId))
    const result = decision ? GeneralModerationResultSchema.safeParse(decision.result) : null
    if (
      !decision?.subject ||
      !sameHubSubject(effect.subject, decision.subject) ||
      decision.action !== row.decisionAction ||
      effect.transitionId !== decision.id ||
      effect.contentId !== decision.targetId ||
      !['thread', 'comment'].includes(decision.targetType) ||
      !result?.success ||
      result.data.legacyState !== 'known' ||
      result.data.operationId !== decision.id ||
      result.data.targetId !== decision.targetId ||
      result.data.targetType !== decision.targetType
    )
      throw new HubGeneralStorageUnavailableError()
    const purpose = HubModerationDeliveryPurposeSchema.parse({
      purpose: 'hub_moderation_delivery_purpose_v1',
      request: {
        purpose: 'hub_moderation_delivery_v1',
        deliveryId: row.id,
        payloadHash: row.payloadHash,
      },
      decisionId: decision.id,
      decisionAction: decision.action,
      moderatorId: decision.moderatorId,
      acceptedAt: decision.createdAt,
      effect,
      sourceHash: '0'.repeat(64),
      checkedAt: new Date(budget.start).toISOString(),
      validUntil: new Date(budget.deadline).toISOString(),
    })
    budget.assertCurrent()
    return HubModerationDeliveryPurposeSchema.parse({
      ...purpose,
      sourceHash: sha256Hex(canonicalHubModerationDeliverySource(purpose)),
    })
  }
  claim(inputNow: Date): Promise<HubModerationDeliveryPurpose | null> {
    const window = this.window()
    return this.safe(async () => {
      const request = await this.db.transaction(async (tx) => {
        const now = new Date(inputNow.getTime()),
          budget = this.budget(tx, window)
        await budget.beforeSql()
        const [row] = await tx
          .select()
          .from(outbox)
          .where(and(isNull(outbox.deliveredAt), lte(outbox.nextAttemptAt, now)))
          .orderBy(asc(outbox.nextAttemptAt), asc(outbox.id))
          .limit(1)
          .for('update', { skipLocked: true })
        if (!row) {
          budget.assertCurrent()
          return null
        }
        await budget.beforeSql()
        await tx
          .update(outbox)
          .set({
            attempts: Math.min(2147483647, Math.max(0, row.attempts) + 1),
            nextAttemptAt: new Date(
              now.getTime() +
                Math.min(3600_000, 120_000 * 2 ** Math.max(0, Math.min(row.attempts, 5))),
            ),
          })
          .where(eq(outbox.id, row.id))
        budget.assertCurrent()
        return {
          purpose: 'hub_moderation_delivery_v1' as const,
          deliveryId: row.id,
          payloadHash: row.payloadHash,
        }
      })
      if (!request) return null
      // Retry é durável antes da qualificação: um registro inválido não prende toda a fila.
      // A validação/fonte mantém o orçamento original; nenhum efeito é confirmado aqui.
      return this.readPurpose(HubModerationDeliveryRequestSchema.parse(request), window)
    })
  }
  purpose(input: HubModerationDeliveryRequest): Promise<HubModerationDeliveryPurpose> {
    return this.readPurpose(input, this.window())
  }
  private readPurpose(
    input: HubModerationDeliveryRequest,
    window: DeliveryWindow,
  ): Promise<HubModerationDeliveryPurpose> {
    return this.safe(() =>
      this.db.transaction(
        async (tx) => {
          const request = HubModerationDeliveryRequestSchema.parse(input),
            budget = this.budget(tx, window)
          await budget.beforeSql()
          const [row] = await tx
            .select()
            .from(outbox)
            .where(
              and(eq(outbox.id, request.deliveryId), eq(outbox.payloadHash, request.payloadHash)),
            )
          if (!row) throw new HubGeneralStorageUnavailableError()
          return this.qualify(tx, row, budget)
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }
  acknowledge(input: HubModerationDeliveryReceipt, inputNow: Date): Promise<void> {
    const window = this.window()
    return this.safe(() =>
      this.db.transaction(async (tx) => {
        const receipt = HubModerationDeliveryReceiptSchema.parse(input),
          budget = this.budget(tx, window)
        await budget.beforeSql()
        const [row] = await tx
          .select()
          .from(outbox)
          .where(
            and(
              eq(outbox.id, receipt.request.deliveryId),
              eq(outbox.payloadHash, receipt.request.payloadHash),
            ),
          )
          .for('update')
        if (!row) throw new HubGeneralStorageUnavailableError()
        const purpose = await this.qualify(tx, row, budget)
        if (
          purpose.sourceHash !== receipt.sourceHash ||
          purpose.decisionId !== receipt.decisionId ||
          !sameHubSubject(purpose.effect.subject, receipt.subject) ||
          Date.parse(receipt.completedAt) < Date.parse(purpose.acceptedAt) ||
          Date.parse(receipt.completedAt) > budget.assertCurrent()
        )
          throw new HubGeneralStorageUnavailableError()
        if (row.deliveredAt) return
        await budget.beforeSql()
        await tx
          .update(outbox)
          .set({ deliveredAt: new Date(inputNow.getTime()) })
          .where(eq(outbox.id, row.id))
        budget.assertCurrent()
      }),
    )
  }
}
