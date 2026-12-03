import {
  canonicalAdultRemovalCaseCaptureRecord,
  canonicalCaptureAdultRemovalCase,
} from '@sistemazero/core/account-removal/case'
import {
  AdultRemovalConfirmationRecordSchema,
  AdultRemovalOperationReceiptSchema,
  canonicalAdultRemovalConfirmation,
  canonicalConfirmAdultRemoval,
} from '@sistemazero/core/account-removal/confirmation'
import { AdultRemovalConfirmedPurposeSchema } from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import type { AdultRemovalCaseTransaction } from './adult-removal-case-context'
import { adultRemovalOperations as operations } from './schema'

export async function readAdultRemovalOperation(
  tx: AdultRemovalCaseTransaction,
  id: string,
  lock: boolean,
) {
  const query = tx
      .select({
        row: operations,
        confirmedAt: sql<string>`to_char(${operations.confirmedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(operations)
      .where(eq(operations.id, id)),
    [stored] = lock ? await query.for('update') : await query
  if (!stored) return null
  const parsed = AdultRemovalConfirmationRecordSchema.safeParse(stored.row.confirmationRecord)
  if (!parsed.success) throw new AdultRemovalCaseUnavailableError()
  const record = parsed.data,
    row = stored.row,
    capture = record.capture.record
  if (
    record.command.operationId !== row.id ||
    record.command.caseId !== row.caseId ||
    record.command.target.accountId !== row.targetAccountId ||
    record.acceptance.actorId !== row.actorId ||
    record.confirmedAt !== stored.confirmedAt ||
    record.capture.hash !== row.captureHash ||
    capture.scopeHash !== row.scopeHash ||
    record.requestHash !== row.requestHash ||
    sha256Hex(canonicalConfirmAdultRemoval({ actorId: row.actorId, command: record.command })) !==
      row.requestHash ||
    sha256Hex(canonicalAdultRemovalConfirmation(record)) !== row.purposeHash ||
    sha256Hex(canonicalAdultRemovalCaseCaptureRecord(capture)) !== row.captureHash ||
    sha256Hex(
      canonicalCaptureAdultRemovalCase({ actorId: row.actorId, command: capture.command }),
    ) !== capture.requestHash
  )
    throw new AdultRemovalCaseUnavailableError()
  return { stored, record }
}
export function adultRemovalOperationReceipt(
  result: NonNullable<Awaited<ReturnType<typeof readAdultRemovalOperation>>>,
) {
  const {
    record,
    stored: { row, confirmedAt },
  } = result
  return AdultRemovalOperationReceiptSchema.parse({
    operationId: row.id,
    caseId: row.caseId,
    target: record.command.target,
    state: 'confirmed',
    purposeHash: row.purposeHash,
    confirmedAt,
    counts: record.capture.record.counts,
  })
}

export function adultRemovalConfirmedPurpose(
  result: NonNullable<Awaited<ReturnType<typeof readAdultRemovalOperation>>>,
) {
  return AdultRemovalConfirmedPurposeSchema.parse({
    ...adultRemovalOperationReceipt(result),
    captureHash: result.stored.row.captureHash,
    scopeHash: result.stored.row.scopeHash,
    fencedAccountVersion: result.record.fencedAccountVersion,
  })
}
