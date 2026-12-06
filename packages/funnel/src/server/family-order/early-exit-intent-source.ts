import {
  canonicalEarlyExitAcceptance,
  canonicalEarlyExitIntentSource,
  EarlyExitAcceptanceRecordSchema,
  EarlyExitIntentReadRequestSchema,
  EarlyExitIntentSourceSchema,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { componentEarlyExits } from '../../db/schema'
import { EarlyExitAuthorityUnavailableError } from './early-exit-authority'
/** Fato aceito durável, não uma nova aprovação humana. SQL termina antes da entrega Members. */
export async function readEarlyExitIntentSource(
  db: Database,
  input: unknown,
  clock: () => Date = () => new Date(),
) {
  const startedMonotonic = performance.now(),
    request = EarlyExitIntentReadRequestSchema.parse(input),
    started = clock().getTime(),
    deadline = Math.min(started + 2000, Date.parse(request.window.validUntil))
  let last = started,
    lastMonotonic = startedMonotonic,
    closed = false
  const current = () => {
    const at = clock().getTime(),
      monotonic = performance.now()
    if (
      closed ||
      !Number.isFinite(startedMonotonic) ||
      !Number.isFinite(at) ||
      !Number.isFinite(monotonic) ||
      at < last ||
      at < Date.parse(request.window.checkedAt) ||
      at >= deadline ||
      monotonic < lastMonotonic ||
      monotonic - startedMonotonic >= deadline - started
    ) {
      closed = true
      throw new EarlyExitAuthorityUnavailableError()
    }
    last = at
    lastMonotonic = monotonic
    return at
  }
  current()
  const result = await db.transaction(
    async (tx) => {
      const beforeSql = async () => {
        const at = current(),
          remaining = Math.max(
            1,
            Math.floor(
              Math.min(deadline - at, deadline - started - (lastMonotonic - startedMonotonic)),
            ),
          )
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        current()
      }
      await beforeSql()
      const [row] = await tx
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.operationId, request.delivery.command.operationId))
      current()
      let decision: ReturnType<typeof EarlyExitIntentSourceSchema.parse>['decision'] = {
        state: 'unqualified',
        reason: 'not_found',
      }
      if (row) {
        if (!row.acceptanceRecord)
          decision = { state: 'unqualified', reason: 'acceptance_required' }
        else {
          const record = EarlyExitAcceptanceRecordSchema.parse(row.acceptanceRecord)
          if (
            record.recordHash !== sha256Hex(canonicalEarlyExitAcceptance(record)) ||
            record.familyId !== row.familyId ||
            record.command.operationId !== row.operationId ||
            record.command.orderId !== row.orderId ||
            record.command.componentId !== row.componentId ||
            record.command.reason !== row.reason ||
            record.operator.accountId !== row.actorId ||
            record.endsAt !== row.endsAt.toISOString()
          )
            throw new EarlyExitAuthorityUnavailableError()
          const command = request.delivery.command
          decision =
            record.recordHash === request.delivery.acceptanceHash &&
            record.command.orderId === command.orderId &&
            record.command.componentId === command.componentId &&
            record.endsAt === command.endsAt
              ? { state: 'accepted', record }
              : { state: 'unqualified', reason: 'command_mismatch' }
        }
      }
      const source = EarlyExitIntentSourceSchema.parse({
        source: 'funnel-family-early-exit-intent-v2',
        request,
        decision,
        checkedAt: new Date(current()).toISOString(),
        validUntil: new Date(deadline).toISOString(),
        snapshotHash: '0'.repeat(64),
      })
      return { ...source, snapshotHash: sha256Hex(canonicalEarlyExitIntentSource(source)) }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
  current()
  return result
}
