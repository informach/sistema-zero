import {
  ADULT_REMOVAL_DRAFT_RETENTION_MS,
  AdultRemovalCaseCancellationRecordSchema,
  AdultRemovalCaseCaptureRecordSchema,
  AdultRemovalScopeSchema,
  type CancelAdultRemovalCaseRequest,
  CancelAdultRemovalCaseRequestSchema,
  type CaptureAdultRemovalCaseRequest,
  CaptureAdultRemovalCaseRequestSchema,
  canonicalAdultRemovalCaseCancellationRecord,
  canonicalAdultRemovalCaseCaptureRecord,
  canonicalAdultRemovalScope,
  canonicalCaptureAdultRemovalCase,
  type ReadAdultRemovalCaseRequest,
  ReadAdultRemovalCaseRequestSchema,
} from '@sistemazero/core/account-removal/case'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNotNull, lte, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { AdultRemovalCaseRepository } from '../../../domain/ports/adult-removal-case.port'
import {
  AdultRemovalCaseConflictError,
  AdultRemovalCaseNotFoundError,
  AdultRemovalCaseReviewRequiredError,
  AdultRemovalCaseUnavailableError,
} from '../../../domain/user/adult-removal-case.errors'
import { UserNotFoundError } from '../../../domain/user/user.errors'
import { adultRemovalUtc6, withAdultRemovalCaseAdministrator } from './adult-removal-case-context'
import {
  adultRemovalCaseReceipt,
  readAdultRemovalCase,
  removalScopeCounts,
} from './adult-removal-case-record'
import { adultRemovalInventoryDocument } from './adult-removal-inventory'
import type { Database } from './db'
import { adultRemovalOperations, adultRemovalCases as cases, users } from './schema'

/** Drafts/cancellation only. No credential suspension, family mutation, job or deletion authorization. */
export class DrizzleAdultRemovalCaseRepository implements AdultRemovalCaseRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async capture(input: CaptureAdultRemovalCaseRequest) {
    const request = CaptureAdultRemovalCaseRequestSchema.parse(input),
      { actor, command } = request,
      requestHash = sha256Hex(canonicalCaptureAdultRemovalCase({ actorId: actor.userId, command }))
    return withAdultRemovalCaseAdministrator(
      this.db,
      actor,
      this.clock,
      true,
      [command.target.accountId],
      async (tx, current) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-case:${command.id}`},0))`,
        )
        const previous = await readAdultRemovalCase(tx, command.id, true)
        if (previous) {
          if (
            previous.stored.row.actorId !== actor.userId ||
            previous.stored.row.requestHash !== requestHash
          )
            throw new AdultRemovalCaseConflictError()
          return adultRemovalCaseReceipt(previous, current.assertCurrent())
        }
        if (actor.userId === command.target.accountId)
          throw new ForbiddenError('Você não pode preparar a própria remoção.')
        const [confirmed] = await tx
          .select({ id: adultRemovalOperations.id })
          .from(adultRemovalOperations)
          .where(eq(adultRemovalOperations.targetAccountId, command.target.accountId))
          .limit(1)
        if (confirmed) throw new AdultRemovalCaseConflictError()
        const [target] = await tx.select().from(users).where(eq(users.id, command.target.accountId))
        if (!target) throw new UserNotFoundError()
        if (target.role === 'admin' || target.role === 'superadmin')
          throw new ForbiddenError(
            'Contas admin/superadmin não podem ser removidas por este protocolo.',
          )
        if (target.version !== command.expectedAccountVersion)
          throw new AdultRemovalCaseConflictError()
        const [document] = await tx.execute<{ facts: unknown }>(
          sql`select ${adultRemovalInventoryDocument(command.target.accountId, { kind: 'whole' })} as facts`,
        )
        if (!document) throw new AdultRemovalCaseUnavailableError()
        const parsed = AdultRemovalScopeSchema.safeParse({
          target: command.target,
          facts: document.facts,
        })
        if (!parsed.success) throw new AdultRemovalCaseUnavailableError()
        const scope = parsed.data
        if (
          scope.facts.account.createdAt !== command.expectedAccountCreatedAt ||
          scope.facts.account.version !== command.expectedAccountVersion
        )
          throw new AdultRemovalCaseConflictError()
        if (scope.facts.legacyDeletion.prepared || scope.facts.legacyDeletion.completed)
          throw new AdultRemovalCaseReviewRequiredError()
        const at = current.assertCurrent(),
          capturedAt = adultRemovalUtc6(at),
          expiresAt = adultRemovalUtc6(at + ADULT_REMOVAL_DRAFT_RETENTION_MS),
          scopeHash = sha256Hex(canonicalAdultRemovalScope(scope)),
          capture = AdultRemovalCaseCaptureRecordSchema.parse({
            command,
            targetRoleSnapshot: target.role,
            acceptance: current.acceptance('adult_removal_case_capture_v1'),
            capturedAt,
            expiresAt,
            retentionPolicy: 'adult-removal-draft-30d-v1',
            counts: removalScopeCounts(scope),
            requestHash,
            scopeHash,
          }),
          captureHash = sha256Hex(canonicalAdultRemovalCaseCaptureRecord(capture))
        await tx.insert(cases).values({
          id: command.id,
          targetAccountId: command.target.accountId,
          actorId: actor.userId,
          state: 'draft',
          requestHash,
          scopeHash,
          captureHash,
          captureRecord: capture,
          scopeSnapshot: scope,
          capturedAt: new Date(at),
          expiresAt: new Date(at + ADULT_REMOVAL_DRAFT_RETENTION_MS),
        })
        const stored = await readAdultRemovalCase(tx, command.id, true)
        if (!stored) throw new AdultRemovalCaseUnavailableError()
        return adultRemovalCaseReceipt(stored, current.assertCurrent())
      },
    )
  }
  async read(input: ReadAdultRemovalCaseRequest) {
    const request = ReadAdultRemovalCaseRequestSchema.parse(input)
    return withAdultRemovalCaseAdministrator(
      this.db,
      request.actor,
      this.clock,
      false,
      [],
      async (tx, current) => {
        const stored = await readAdultRemovalCase(tx, request.caseId, false)
        if (!stored) throw new AdultRemovalCaseNotFoundError()
        return adultRemovalCaseReceipt(stored, current.assertCurrent())
      },
    )
  }
  async cancel(input: CancelAdultRemovalCaseRequest) {
    const request = CancelAdultRemovalCaseRequestSchema.parse(input),
      { actor, command } = request
    return withAdultRemovalCaseAdministrator(
      this.db,
      actor,
      this.clock,
      true,
      [],
      async (tx, current) => {
        const stored = await readAdultRemovalCase(tx, command.caseId, true)
        if (!stored) throw new AdultRemovalCaseNotFoundError()
        const { row } = stored.stored
        if (row.actorId !== actor.userId)
          throw new ForbiddenError('Somente o autor pode cancelar este rascunho.')
        if (row.scopeHash !== command.expectedScopeHash) throw new AdultRemovalCaseConflictError()
        if (row.state === 'confirmed') throw new AdultRemovalCaseConflictError()
        if (row.state === 'cancelled') {
          if (!stored.cancellation) throw new AdultRemovalCaseUnavailableError()
          if (JSON.stringify(stored.cancellation.command) !== JSON.stringify(command))
            throw new AdultRemovalCaseConflictError()
          return adultRemovalCaseReceipt(stored, current.assertCurrent())
        }
        const at = current.assertCurrent(),
          cancelledAt = adultRemovalUtc6(at),
          cancellation = AdultRemovalCaseCancellationRecordSchema.parse({
            captureHash: row.captureHash,
            command,
            acceptance: current.acceptance('adult_removal_case_cancel_v1'),
            cancelledAt,
          })
        await tx
          .update(cases)
          .set({
            state: 'cancelled',
            cancellationRecord: cancellation,
            cancellationHash: sha256Hex(canonicalAdultRemovalCaseCancellationRecord(cancellation)),
            cancelledAt: new Date(at),
          })
          .where(eq(cases.id, row.id))
        const updated = await readAdultRemovalCase(tx, row.id, true)
        if (!updated) throw new AdultRemovalCaseUnavailableError()
        return adultRemovalCaseReceipt(updated, current.assertCurrent())
      },
    )
  }
  /** Internal bounded retention, not an HTTP/browser capability. Clears only expired draft payloads. */
  async purgeExpired(input: { operationId: string; limit: number }) {
    const command = z
        .strictObject({ operationId: IdentityUuidSchema, limit: z.number().int().min(1).max(200) })
        .parse(input),
      at = this.clock().getTime()
    if (!Number.isFinite(at)) throw new AdultRemovalCaseUnavailableError()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('statement_timeout','2000ms',true)`)
      const selected = await tx
        .select({ id: cases.id })
        .from(cases)
        .where(and(isNotNull(cases.scopeSnapshot), lte(cases.expiresAt, new Date(at))))
        .orderBy(asc(cases.expiresAt), asc(cases.id))
        .limit(command.limit)
        .for('update', { skipLocked: true })
      for (const row of selected)
        await tx
          .update(cases)
          .set({
            scopeSnapshot: null,
            payloadPurgedAt: new Date(at),
            payloadPurgeOperationId: command.operationId,
            payloadPurgeReason: 'retention',
          })
          .where(eq(cases.id, row.id))
      const completed = this.clock().getTime()
      if (!Number.isFinite(completed) || completed < at)
        throw new AdultRemovalCaseUnavailableError()
      return { purged: selected.length }
    })
  }
}
