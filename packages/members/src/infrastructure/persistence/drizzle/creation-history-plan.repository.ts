import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
import {
  type CaptureCreationHistory,
  CaptureCreationHistorySchema,
  CreationHistoryConflictError,
  type CreationHistoryPlan,
  type CreationHistoryPlanRecord,
  CreationHistoryPlanSchema,
  creationHistorySummaryHash,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import type {
  CreationHistoryAuthorityInput,
  CreationHistoryPlanRepository,
} from '../../../domain/ports/creation-history-repository.port'
import {
  type CreationHistoryContext,
  type CreationHistoryTransaction,
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  creationHistoryCohortHash,
  creationHistoryKeyHash,
  creationHistoryRequestHash,
  readCreationHistoryPlanRecord,
} from './creation-history-records'
import { readCreationHistorySource } from './creation-history-source'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import { creationHistoryItems, creationHistoryPlans } from './schema'

/** Congela referências e SHA; nunca copia conteúdo ou classifica o namespace por presença. */
export class DrizzleCreationHistoryPlanRepository implements CreationHistoryPlanRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  read(authority: CreationHistoryAuthorityInput, input: string) {
    const id = IdentityUuidSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => (await readCreationHistoryPlanRecord(tx, current, id)).view,
    )
  }

  capture(authority: CreationHistoryAuthorityInput, input: CaptureCreationHistory) {
    const command = CaptureCreationHistorySchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        return captureCreationHistoryInTransaction(tx, current, command, at)
      },
    )
  }
}

/** Same V1 capture, inside the caller's already qualified transaction and original budget. */
export async function captureCreationHistoryInTransaction(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  command: CaptureCreationHistory,
  at: Date,
): Promise<{ plan: CreationHistoryPlan; state: 'recorded' | 'replayed' }> {
  const requestHash = creationHistoryRequestHash('capture', current.audit.actorId, command)
  await current.beforeSql(tx)
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`creation-history-plan:${command.id}`},0))`,
  )
  await current.beforeSql(tx)
  const [existing] = await tx
    .select({ id: creationHistoryPlans.id })
    .from(creationHistoryPlans)
    .where(eq(creationHistoryPlans.id, command.id))
    .limit(1)
  if (existing) {
    const previous = await readCreationHistoryPlanRecord(tx, current, command.id)
    if (
      previous.audit.actorId !== current.audit.actorId ||
      previous.view.requestHash !== requestHash
    )
      throw new CreationHistoryConflictError()
    return { plan: previous.view, state: 'replayed' as const }
  }
  // A captura não pede quota depois desta trava. A fonte inteira vem de um único SELECT.
  await lockCreationSource(tx, current, 'shared')
  const source = await readCreationSourceState(tx, current, 'share')
  await current.beforeSql(tx)
  const snapshot = await readCreationHistorySource(tx, command)
  current.assertCurrent()
  const plan = CreationHistoryPlanSchema.parse({
      id: command.id,
      capturedBy: current.audit.actorId,
      createdAt: creationHistoryAuditInstant(at),
      command,
      requestHash,
      sourceHash: creationHistoryCohortHash(source, snapshot.items),
      source,
      ...snapshot,
    }),
    record: CreationHistoryPlanRecord = {
      version: 'creation-history-plan-v1',
      view: plan,
      audit: current.audit,
    }
  await current.beforeSql(tx)
  await tx.insert(creationHistoryPlans).values({
    id: plan.id,
    actorId: current.audit.actorId,
    actorSessionId: current.audit.actorSessionId,
    requestHash,
    record,
    recordHash: creationHistoryValueHash('plan_record', record),
    createdAt: at,
  })
  if (plan.items.length) {
    await current.beforeSql(tx)
    await tx.insert(creationHistoryItems).values(
      plan.items.map((summary) => ({
        planId: plan.id,
        ...summary.key,
        keyHash: creationHistoryKeyHash(summary.key),
        sourceHash: summary.sourceHash,
        summary,
        summaryHash: creationHistorySummaryHash(summary),
      })),
    )
  }
  current.assertCurrent()
  return { plan, state: 'recorded' as const }
}
