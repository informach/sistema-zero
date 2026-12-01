import {
  type AdultRemovalPurpose,
  type AdultRemovalPurposeRequest,
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import type { AdultRemovalPurposeRepository } from '../../../domain/ports/adult-removal-purpose.port'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import { AdultRemovalPurposeUnavailableError } from '../../../domain/user/adult-removal-purpose.errors'
import {
  adultRemovalOperationReceipt,
  readAdultRemovalOperation,
} from './adult-removal-operation-record'
import type { Database } from './db'
import { adultRemovalOperations as operations } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

/** Current persisted Auth purpose only. Does not borrow the operator's historical session. */
export class DrizzleAdultRemovalPurposeRepository implements AdultRemovalPurposeRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: AdultRemovalPurposeRequest): Promise<AdultRemovalPurpose> {
    const request = AdultRemovalPurposeRequestSchema.parse(input),
      started = this.clock().getTime(),
      deadline = started + 2000,
      assertCurrent = () => {
        const at = this.clock().getTime()
        if (!Number.isFinite(started) || !Number.isFinite(at) || at < started || at >= deadline)
          throw new AdultRemovalPurposeUnavailableError()
        return at
      }
    assertCurrent()
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const [selected] = await tx
              .select({ id: operations.id })
              .from(operations)
              .where(
                and(
                  eq(operations.id, request.operationId),
                  eq(operations.targetAccountId, request.target.accountId),
                ),
              ),
            stored = selected ? await readAdultRemovalOperation(tx, selected.id, false) : null
          if (selected && !stored) throw new AdultRemovalPurposeUnavailableError()
          const confirmation = stored
              ? {
                  ...adultRemovalOperationReceipt(stored),
                  captureHash: stored.stored.row.captureHash,
                  scopeHash: stored.stored.row.scopeHash,
                  fencedAccountVersion: stored.record.fencedAccountVersion,
                }
              : null,
            checkedAt = assertCurrent(),
            result = AdultRemovalPurposeSchema.safeParse({
              source: 'auth-adult-removal-purpose-v2',
              request,
              confirmation,
              checkedAt: new Date(checkedAt).toISOString(),
              validUntil: new Date(deadline).toISOString(),
              snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
            })
          if (!result.success) throw new AdultRemovalPurposeUnavailableError()
          assertCurrent()
          return result.data
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause) || cause instanceof AdultRemovalCaseUnavailableError)
        throw new AdultRemovalPurposeUnavailableError()
      throw cause
    }
  }
}
