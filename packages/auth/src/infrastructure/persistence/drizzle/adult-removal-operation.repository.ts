import {
  AdultRemovalScopeSchema,
  canonicalAdultRemovalScope,
} from '@sistemazero/core/account-removal/case'
import {
  AdultRemovalConfirmationRecordSchema,
  type ConfirmAdultRemovalRequest,
  ConfirmAdultRemovalRequestSchema,
  canonicalAdultRemovalConfirmation,
  canonicalConfirmAdultRemoval,
  type ReadAdultRemovalOperationRequest,
  ReadAdultRemovalOperationRequestSchema,
} from '@sistemazero/core/account-removal/confirmation'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, or, sql } from 'drizzle-orm'
import type { AdultRemovalOperationRepository } from '../../../domain/ports/adult-removal-operation.port'
import {
  AdultRemovalCaseConflictError,
  AdultRemovalCaseNotFoundError,
  AdultRemovalCaseUnavailableError,
  AdultRemovalOwnProfilePendingError,
} from '../../../domain/user/adult-removal-case.errors'
import { adultRemovalUtc6, withAdultRemovalCaseAdministrator } from './adult-removal-case-context'
import { readAdultRemovalCase } from './adult-removal-case-record'
import { adultRemovalInventoryDocument } from './adult-removal-inventory'
import {
  adultRemovalOperationReceipt,
  readAdultRemovalOperation,
} from './adult-removal-operation-record'
import type { Database } from './db'
import { adultRemovalCases as cases, adultRemovalOperations as operations, users } from './schema'

/** Prepared only. Not composed until the native consumer/peer-removal cutover is qualified. */
export class DrizzleAdultRemovalOperationRepository implements AdultRemovalOperationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async confirm(input: ConfirmAdultRemovalRequest) {
    const { actor, command } = ConfirmAdultRemovalRequestSchema.parse(input),
      requestHash = sha256Hex(canonicalConfirmAdultRemoval({ actorId: actor.userId, command }))
    return withAdultRemovalCaseAdministrator(
      this.db,
      actor,
      this.clock,
      true,
      [command.target.accountId],
      async (tx, current) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${command.operationId}`},0))`,
        )
        const previous = await readAdultRemovalOperation(tx, command.operationId, true)
        if (previous) {
          if (
            previous.stored.row.actorId !== actor.userId ||
            previous.stored.row.requestHash !== requestHash
          )
            throw new AdultRemovalCaseConflictError()
          return adultRemovalOperationReceipt(previous)
        }
        if (actor.userId === command.target.accountId)
          throw new ForbiddenError('Você não pode confirmar a própria remoção.')
        const found = await readAdultRemovalCase(tx, command.caseId, true)
        if (!found) throw new AdultRemovalCaseNotFoundError()
        const row = found.stored.row,
          capture = found.capture
        if (row.actorId !== actor.userId)
          throw new ForbiddenError('Somente o autor pode confirmar esta análise.')
        if (
          row.state !== 'draft' ||
          row.scopeSnapshot === null ||
          current.assertCurrent() >= Date.parse(capture.expiresAt) ||
          row.captureHash !== command.expectedCaptureHash ||
          row.scopeHash !== command.expectedScopeHash ||
          row.targetAccountId !== command.target.accountId
        )
          throw new AdultRemovalCaseConflictError()
        // Case retention is also an effect-wide deadline, not only an entry-time check.
        await current.restrictUntil(Date.parse(capture.expiresAt))
        const [existing] = await tx
          .select({ id: operations.id })
          .from(operations)
          .where(
            or(eq(operations.caseId, row.id), eq(operations.targetAccountId, row.targetAccountId)),
          )
          .limit(1)
        if (existing) throw new AdultRemovalCaseConflictError()
        const [target] = await tx.select().from(users).where(eq(users.id, row.targetAccountId))
        if (
          !target ||
          target.version !== capture.command.expectedAccountVersion ||
          target.version >= 2_147_483_647
        )
          throw new AdultRemovalCaseConflictError()
        if (target.role === 'admin' || target.role === 'superadmin')
          throw new ForbiddenError(
            'Contas operacionais não podem ser removidas por este protocolo.',
          )
        const [document] = await tx.execute<{ facts: unknown }>(
          sql`select ${adultRemovalInventoryDocument(row.targetAccountId, { kind: 'whole' })} as facts`,
        )
        const parsed = AdultRemovalScopeSchema.safeParse({
          target: command.target,
          facts: document?.facts,
        })
        if (!parsed.success) throw new AdultRemovalCaseUnavailableError()
        // Antes de bloquear o login: a remoção do seu histórico exige a confirmação própria
        // e os quatro pares do protocolo de perfil. O caso administrativo não a substitui.
        if (parsed.data.facts.profiles.some((profile) => profile.adultOwnership))
          throw new AdultRemovalOwnProfilePendingError()
        if (sha256Hex(canonicalAdultRemovalScope(parsed.data)) !== row.scopeHash)
          throw new AdultRemovalCaseConflictError()
        const at = current.assertCurrent(),
          record = AdultRemovalConfirmationRecordSchema.parse({
            command,
            capture: { hash: row.captureHash, record: capture },
            acceptance: current.acceptance('adult_removal_confirm_v2'),
            requestHash,
            confirmedAt: adultRemovalUtc6(at),
            fencedAccountVersion: target.version + 1,
          }),
          purposeHash = sha256Hex(canonicalAdultRemovalConfirmation(record))
        await tx.insert(operations).values({
          id: command.operationId,
          caseId: row.id,
          targetAccountId: row.targetAccountId,
          actorId: actor.userId,
          captureHash: row.captureHash,
          scopeHash: row.scopeHash,
          requestHash,
          purposeHash,
          confirmationRecord: record,
          confirmedAt: new Date(at),
        })
        await tx.update(cases).set({ state: 'confirmed' }).where(eq(cases.id, row.id))
        await tx
          .update(users)
          .set({ status: 'blocked', version: record.fencedAccountVersion, updatedAt: new Date(at) })
          .where(eq(users.id, row.targetAccountId))
        const stored = await readAdultRemovalOperation(tx, command.operationId, true)
        if (!stored) throw new AdultRemovalCaseUnavailableError()
        return adultRemovalOperationReceipt(stored)
      },
    )
  }
  async read(input: ReadAdultRemovalOperationRequest) {
    const { actor, operationId } = ReadAdultRemovalOperationRequestSchema.parse(input)
    return withAdultRemovalCaseAdministrator(this.db, actor, this.clock, false, [], async (tx) => {
      const stored = await readAdultRemovalOperation(tx, operationId, false)
      if (!stored) throw new AdultRemovalCaseNotFoundError()
      return adultRemovalOperationReceipt(stored)
    })
  }
}
