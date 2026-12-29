import {
  AdultAuthDetachmentReceiptSchema,
  AdultAuthDetachmentRecordSchema,
  canonicalAdultAuthDetachment,
  canonicalDetachAdultAuth,
} from '@sistemazero/core/account-removal/auth-detachment'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { AdultAuthDetachmentUnavailableError } from '../../../domain/user/adult-auth-detachment.errors'
import type { AdultAuthDetachmentTransaction } from './adult-auth-detachment-context'
import { adultAuthDetachments as detachments } from './schema'

export async function readAdultAuthDetachment(
  tx: AdultAuthDetachmentTransaction,
  operationId: string,
) {
  const [stored] = await tx
    .select({
      row: detachments,
      detachedAt: sql<string>`to_char(${detachments.detachedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(detachments)
    .where(eq(detachments.operationId, operationId))
    .for('update')
  if (!stored) return null
  const parsed = AdultAuthDetachmentRecordSchema.safeParse(stored.row.record)
  if (!parsed.success) throw new AdultAuthDetachmentUnavailableError()
  const record = parsed.data,
    row = stored.row
  if (
    record.command.operationId !== row.operationId ||
    record.command.target.accountId !== row.targetAccountId ||
    record.command.expectedPurposeHash !== row.purposeHash ||
    record.detachedAt !== stored.detachedAt ||
    record.requestHash !== row.requestHash ||
    sha256Hex(canonicalDetachAdultAuth(record.command)) !== row.requestHash ||
    sha256Hex(canonicalAdultAuthDetachment(record)) !== row.receiptHash
  )
    throw new AdultAuthDetachmentUnavailableError()
  return { stored, record }
}
export function adultAuthDetachmentReceipt(
  value: NonNullable<Awaited<ReturnType<typeof readAdultAuthDetachment>>>,
) {
  const {
    stored: { row, detachedAt },
    record,
  } = value
  return AdultAuthDetachmentReceiptSchema.parse({
    operationId: row.operationId,
    caseId: record.confirmation.caseId,
    target: record.command.target,
    state: 'auth_detached',
    purposeHash: row.purposeHash,
    receiptHash: row.receiptHash,
    detachedAt,
    counts: record.counts,
  })
}
