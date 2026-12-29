import {
  type AdultRemovalCaseCancellationRecord,
  AdultRemovalCaseCancellationRecordSchema,
  AdultRemovalCaseCaptureRecordSchema,
  AdultRemovalCaseReceiptSchema,
  AdultRemovalScopeSchema,
  canonicalAdultRemovalCaseCancellationRecord,
  canonicalAdultRemovalCaseCaptureRecord,
  canonicalAdultRemovalScope,
  canonicalCaptureAdultRemovalCase,
} from '@sistemazero/core/account-removal/case'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import type { AdultRemovalCaseTransaction } from './adult-removal-case-context'
import { adultRemovalOperations, adultRemovalCases as cases } from './schema'

export function removalScopeCounts(
  scope: import('@sistemazero/core/account-removal/case').AdultRemovalScope,
) {
  const facts = scope.facts
  return {
    profiles: facts.profiles.length,
    guardianships: facts.guardianships.length,
    financialFamilies: facts.financialFamilies.length,
    memberships: facts.memberships.length,
    adultInstitutionLinks: facts.adultInstitutionLinks.length,
  }
}
export async function readAdultRemovalCase(
  tx: AdultRemovalCaseTransaction,
  id: string,
  lock: boolean,
) {
  const query = tx
      .select({
        row: cases,
        capturedAt: sql<string>`to_char(${cases.capturedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        expiresAt: sql<string>`to_char(${cases.expiresAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        cancelledAt: sql<
          string | null
        >`to_char(${cases.cancelledAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(cases)
      .where(eq(cases.id, id)),
    [stored] = lock ? await query.for('update') : await query
  if (!stored) return null
  const { row } = stored,
    parsed = AdultRemovalCaseCaptureRecordSchema.safeParse(row.captureRecord)
  if (!parsed.success) throw new AdultRemovalCaseUnavailableError()
  const capture = parsed.data
  // Explicit lookup avoids unqualified outer-column resolution inside a selected SQL expression.
  // Writers hold the case row; readonly callers retain their RR snapshot across both statements.
  const [confirmation] = await tx
    .select({
      target: adultRemovalOperations.targetAccountId,
      actor: adultRemovalOperations.actorId,
      captureHash: adultRemovalOperations.captureHash,
      scopeHash: adultRemovalOperations.scopeHash,
    })
    .from(adultRemovalOperations)
    .where(eq(adultRemovalOperations.caseId, row.id))
  if (
    (row.state === 'confirmed') !== (confirmation !== undefined) ||
    (confirmation &&
      (confirmation.target !== row.targetAccountId ||
        confirmation.actor !== row.actorId ||
        confirmation.captureHash !== row.captureHash ||
        confirmation.scopeHash !== row.scopeHash))
  )
    throw new AdultRemovalCaseUnavailableError()
  if (
    capture.command.id !== row.id ||
    capture.command.target.accountId !== row.targetAccountId ||
    capture.acceptance.actorId !== row.actorId ||
    capture.capturedAt !== stored.capturedAt ||
    capture.expiresAt !== stored.expiresAt ||
    capture.requestHash !== row.requestHash ||
    capture.scopeHash !== row.scopeHash ||
    sha256Hex(
      canonicalCaptureAdultRemovalCase({ actorId: row.actorId, command: capture.command }),
    ) !== row.requestHash ||
    sha256Hex(canonicalAdultRemovalCaseCaptureRecord(capture)) !== row.captureHash
  )
    throw new AdultRemovalCaseUnavailableError()
  if (row.scopeSnapshot !== null) {
    const scope = AdultRemovalScopeSchema.safeParse(row.scopeSnapshot)
    if (
      !scope.success ||
      scope.data.target.accountId !== row.targetAccountId ||
      scope.data.facts.account.role !== capture.targetRoleSnapshot ||
      scope.data.facts.account.version !== capture.command.expectedAccountVersion ||
      scope.data.facts.account.createdAt !== capture.command.expectedAccountCreatedAt ||
      scope.data.facts.legacyDeletion.prepared ||
      scope.data.facts.legacyDeletion.completed ||
      sha256Hex(canonicalAdultRemovalScope(scope.data)) !== row.scopeHash ||
      JSON.stringify(removalScopeCounts(scope.data)) !== JSON.stringify(capture.counts)
    )
      throw new AdultRemovalCaseUnavailableError()
  }
  let cancellation: AdultRemovalCaseCancellationRecord | null = null
  if (row.state === 'cancelled') {
    const result = AdultRemovalCaseCancellationRecordSchema.safeParse(row.cancellationRecord)
    if (
      !result.success ||
      result.data.command.caseId !== row.id ||
      result.data.command.expectedScopeHash !== row.scopeHash ||
      result.data.captureHash !== row.captureHash ||
      result.data.acceptance.actorId !== row.actorId ||
      result.data.cancelledAt !== stored.cancelledAt ||
      sha256Hex(canonicalAdultRemovalCaseCancellationRecord(result.data)) !== row.cancellationHash
    )
      throw new AdultRemovalCaseUnavailableError()
    cancellation = result.data
  }
  return { stored, capture, cancellation }
}
export function adultRemovalCaseReceipt(
  record: NonNullable<Awaited<ReturnType<typeof readAdultRemovalCase>>>,
  at: number,
) {
  const { stored, capture } = record,
    { row } = stored
  return AdultRemovalCaseReceiptSchema.parse({
    id: row.id,
    target: capture.command.target,
    state: row.state,
    scopeHash: row.scopeHash,
    captureHash: row.captureHash,
    capturedAt: stored.capturedAt,
    expiresAt: stored.expiresAt,
    snapshotState:
      row.scopeSnapshot === null
        ? 'purged'
        : at >= Date.parse(capture.expiresAt)
          ? 'expired'
          : 'retained',
    cancelledAt: stored.cancelledAt,
    counts: capture.counts,
  })
}
