import {
  type AdultRemovalRecoveryCase,
  AdultRemovalRecoveryFactsSchema,
  type ReadAdultRemovalRecoveryRequest,
  ReadAdultRemovalRecoveryRequestSchema,
} from '@sistemazero/core/account-removal/admin'
import { and, asc, eq, gt, ne } from 'drizzle-orm'
import type { AdultRemovalRecoveryRepository } from '../../../domain/ports/adult-removal-recovery.port'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import { withAdultRemovalCaseAdministrator } from './adult-removal-case-context'
import { adultRemovalCaseReceipt, readAdultRemovalCase } from './adult-removal-case-record'
import {
  adultRemovalOperationReceipt,
  readAdultRemovalOperation,
} from './adult-removal-operation-record'
import type { Database } from './db'
import { adultRemovalCases as cases, adultRemovalOperations as operations } from './schema'

/** Recovery by canonical target survives reload and physical removal of the adult login. */
export class DrizzleAdultRemovalRecoveryRepository implements AdultRemovalRecoveryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(input: ReadAdultRemovalRecoveryRequest) {
    const request = ReadAdultRemovalRecoveryRequestSchema.parse(input)
    return withAdultRemovalCaseAdministrator(
      this.db,
      request.actor,
      this.clock,
      false,
      [],
      async (tx, current) => {
        const [operation] = await tx
          .select({ id: operations.id })
          .from(operations)
          .where(eq(operations.targetAccountId, request.target.accountId))
          .limit(1)
        if (operation) {
          const stored = await readAdultRemovalOperation(tx, operation.id, false)
          if (!stored) throw new AdultRemovalCaseUnavailableError()
          const receipt = adultRemovalOperationReceipt(stored)
          if (receipt.target.accountId !== request.target.accountId)
            throw new AdultRemovalCaseUnavailableError()
          return AdultRemovalRecoveryFactsSchema.parse({ state: 'operation', operation: receipt })
        }
        const rows = await tx
          .select({ id: cases.id })
          .from(cases)
          .where(
            and(
              eq(cases.targetAccountId, request.target.accountId),
              eq(cases.actorId, request.actor.userId),
              ne(cases.state, 'cancelled'),
              request.cursor ? gt(cases.id, request.cursor) : undefined,
            ),
          )
          .orderBy(asc(cases.id))
          .limit(request.limit + 1)
        const visible = rows.slice(0, request.limit),
          items: AdultRemovalRecoveryCase[] = []
        for (const row of visible) {
          current.assertCurrent()
          const stored = await readAdultRemovalCase(tx, row.id, false)
          if (!stored) throw new AdultRemovalCaseUnavailableError()
          const receipt = adultRemovalCaseReceipt(stored, current.assertCurrent())
          if (
            receipt.target.accountId !== request.target.accountId ||
            stored.stored.row.actorId !== request.actor.userId ||
            receipt.state !== 'draft'
          )
            throw new AdultRemovalCaseUnavailableError()
          const canConfirm = receipt.snapshotState === 'retained'
          if (canConfirm) await current.restrictUntil(Date.parse(receipt.expiresAt))
          items.push({
            receipt,
            canConfirm,
            reason: canConfirm ? stored.capture.command.reason : null,
          })
        }
        return AdultRemovalRecoveryFactsSchema.parse({
          state: 'cases',
          cases: items,
          page: {
            limit: request.limit,
            nextCursor: rows.length > request.limit ? (visible.at(-1)?.id ?? null) : null,
          },
        })
      },
    )
  }
}
