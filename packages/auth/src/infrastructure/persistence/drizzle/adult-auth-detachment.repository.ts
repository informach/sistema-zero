import {
  AdultAuthDetachmentRecordSchema,
  canonicalAdultAuthDetachment,
  canonicalDetachAdultAuth,
  type DetachAdultAuthRequest,
  DetachAdultAuthRequestSchema,
} from '@sistemazero/core/account-removal/auth-detachment'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import type { AdultAuthDetachmentRepository } from '../../../domain/ports/adult-auth-detachment.port'
import {
  AdultAuthDetachmentReviewRequiredError,
  AdultAuthDetachmentUnavailableError,
} from '../../../domain/user/adult-auth-detachment.errors'
import {
  AdultRemovalCaseConflictError,
  AdultRemovalCaseNotFoundError,
} from '../../../domain/user/adult-removal-case.errors'
import { withAdultAuthDetachmentTransaction } from './adult-auth-detachment-context'
import { detachAdultAuthRelations } from './adult-auth-detachment-mutations'
import { adultAuthDetachmentReceipt, readAdultAuthDetachment } from './adult-auth-detachment-record'
import { adultRemovalUtc6 } from './adult-removal-case-context'
import {
  adultRemovalConfirmedPurpose,
  readAdultRemovalOperation,
} from './adult-removal-operation-record'
import type { Database } from './db'
import { adultAuthDetachments as detachments, users } from './schema'

/** Prepared only. Ends adult-owned Auth relationships; never deletes identity/profile or fakes peer receipts. */
export class DrizzleAdultAuthDetachmentRepository implements AdultAuthDetachmentRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async detach(input: DetachAdultAuthRequest) {
    const command = DetachAdultAuthRequestSchema.parse(input),
      requestHash = sha256Hex(canonicalDetachAdultAuth(command))
    return withAdultAuthDetachmentTransaction(this.db, command, this.clock, async (tx, window) => {
      const previous = await readAdultAuthDetachment(tx, command.operationId)
      if (previous) {
        if (previous.stored.row.requestHash !== requestHash)
          throw new AdultRemovalCaseConflictError()
        return adultAuthDetachmentReceipt(previous)
      }
      await window.limitStatement()
      const operation = await readAdultRemovalOperation(tx, command.operationId, true)
      if (!operation) throw new AdultRemovalCaseNotFoundError()
      const confirmation = adultRemovalConfirmedPurpose(operation)
      if (
        confirmation.target.accountId !== command.target.accountId ||
        confirmation.purposeHash !== command.expectedPurposeHash
      )
        throw new AdultRemovalCaseConflictError()
      if (window.assertCurrent() < Date.parse(confirmation.confirmedAt))
        throw new AdultAuthDetachmentUnavailableError()
      await window.limitStatement()
      const [target] = await tx.select().from(users).where(eq(users.id, command.target.accountId))
      if (!target) throw new AdultAuthDetachmentReviewRequiredError()
      if (
        target.status !== 'blocked' ||
        target.version !== confirmation.fencedAccountVersion ||
        target.role === 'admin' ||
        target.role === 'superadmin'
      )
        throw new AdultAuthDetachmentReviewRequiredError()
      const counts = await detachAdultAuthRelations(
          tx,
          { id: target.id, email: target.email },
          window,
        ),
        at = window.assertCurrent(),
        record = AdultAuthDetachmentRecordSchema.parse({
          command,
          requestHash,
          confirmation,
          startedAt: adultRemovalUtc6(window.started),
          detachedAt: adultRemovalUtc6(at),
          counts,
        }),
        receiptHash = sha256Hex(canonicalAdultAuthDetachment(record))
      await window.limitStatement()
      await tx.insert(detachments).values({
        operationId: command.operationId,
        targetAccountId: target.id,
        purposeHash: confirmation.purposeHash,
        requestHash,
        receiptHash,
        record,
        detachedAt: new Date(at),
      })
      const stored = await readAdultAuthDetachment(tx, command.operationId)
      if (!stored) throw new AdultAuthDetachmentUnavailableError()
      return adultAuthDetachmentReceipt(stored)
    })
  }
}
