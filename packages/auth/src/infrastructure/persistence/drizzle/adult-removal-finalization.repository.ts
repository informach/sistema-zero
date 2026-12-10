import {
  type AdultRemovalFinalizationReceipt,
  AdultRemovalFinalizationReceiptSchema,
  type AdultRemovalFinalizationRecord,
  AdultRemovalFinalizationRecordSchema,
  adultRemovalPeerReceiptHash,
  canonicalAdultRemovalFinalization,
  type FinalizeAdultRemovalRequest,
  FinalizeAdultRemovalRequestSchema,
  qualifyAdultRemovalPeerDestination,
} from '@sistemazero/core/account-removal/peer'
import { canonicalDemoPrivateCleanup } from '@sistemazero/core/activity-demo-private'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { AdultAuthDetachmentReviewRequiredError } from '../../../domain/user/adult-auth-detachment.errors'
import {
  AdultRemovalCaseConflictError,
  AdultRemovalCaseNotFoundError,
} from '../../../domain/user/adult-removal-case.errors'
import {
  AdultRemovalDestinationReviewRequiredError,
  AdultRemovalFinalizationPendingError,
} from '../../../domain/user/adult-removal-finalization.errors'
import { readAdultAuthDetachment } from './adult-auth-detachment-record'
import {
  adultRemovalConfirmedPurpose,
  readAdultRemovalOperation,
} from './adult-removal-operation-record'
import type { Database } from './db'
import {
  adultRemovalOperations,
  familyAccounts,
  adultRemovalFinalizations as finalizations,
  institutionLinks,
  profileAdultOwners,
  profileGuardians,
  refreshTokenFamilies,
  refreshTokens,
  studyDevices,
  users,
} from './schema'

function receiptOf(row: typeof finalizations.$inferSelect): AdultRemovalFinalizationReceipt {
  const record = AdultRemovalFinalizationRecordSchema.parse(row.record),
    recordHash = sha256Hex(canonicalAdultRemovalFinalization(record))
  if (recordHash !== row.recordHash) throw new Error('Finalização da remoção adulta corrompida.')
  return AdultRemovalFinalizationReceiptSchema.parse({ ...record, state: 'finalized', recordHash })
}

/**
 * Último passo da remoção adulta V2 (P1-02/A6). Exige a operação confirmada, o encerramento dos
 * vínculos no Auth e um recibo íntegro de CADA par (Members e Hub) para o mesmo propósito. Só então
 * apaga o login adulto e as credenciais dele. Perfis não têm FK para `users`: a criança fica, com a
 * família em recuperação e a guarda de B intacta. Nenhum HTTP aqui; o worker leva os recibos.
 */
export class DrizzleAdultRemovalFinalizationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  /** Recibo da finalização, ou `null` enquanto a operação está pendente. */
  async read(operationId: string): Promise<AdultRemovalFinalizationReceipt | null> {
    const [row] = await this.db
      .select()
      .from(finalizations)
      .where(eq(finalizations.operationId, operationId))
    return row ? receiptOf(row) : null
  }
  /** Operações confirmadas ainda sem finalização, das mais antigas para as mais novas. */
  async listPending(limit: number) {
    const rows = await this.db
      .select({
        operationId: adultRemovalOperations.id,
        accountId: adultRemovalOperations.targetAccountId,
        purposeHash: adultRemovalOperations.purposeHash,
      })
      .from(adultRemovalOperations)
      .leftJoin(finalizations, eq(finalizations.operationId, adultRemovalOperations.id))
      .where(isNull(finalizations.operationId))
      .orderBy(asc(adultRemovalOperations.confirmedAt), asc(adultRemovalOperations.id))
      .limit(Math.max(1, Math.min(limit, 50)))
    return rows
  }
  async finalize(input: FinalizeAdultRemovalRequest): Promise<AdultRemovalFinalizationReceipt> {
    const command = FinalizeAdultRemovalRequestSchema.parse(input),
      accountId = command.target.accountId,
      requestHash = sha256Hex(
        JSON.stringify({
          purpose: 'adult_removal_finalize_request_v2',
          operationId: command.operationId,
          accountId,
          purposeHash: command.expectedPurposeHash,
          peers: [...command.peers]
            .sort((a, b) => (a.namespace < b.namespace ? -1 : 1))
            .map((peer) => [peer.namespace, peer.receiptHash]),
        }),
      )
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout','5000ms',true)`)
      await tx.execute(sql`select set_config('statement_timeout','30000ms',true)`)
      // Mesma ordem do detachment e dos demais escritores da conta. O login
      // pode já ter sumido no replay; a cerca advisory continua existindo.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${accountId}`},0))`,
      )
      const [target] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, accountId))
        .for('update')
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${command.operationId}`},0))`,
      )
      const [previous] = await tx
        .select()
        .from(finalizations)
        .where(eq(finalizations.operationId, command.operationId))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new AdultRemovalCaseConflictError()
        return receiptOf(previous)
      }
      const operation = await readAdultRemovalOperation(tx, command.operationId, true)
      if (!operation) throw new AdultRemovalCaseNotFoundError()
      const confirmation = adultRemovalConfirmedPurpose(operation)
      if (
        confirmation.target.accountId !== accountId ||
        confirmation.purposeHash !== command.expectedPurposeHash
      )
        throw new AdultRemovalCaseConflictError()
      const detachment = await readAdultAuthDetachment(tx, command.operationId)
      if (!detachment || detachment.stored.row.purposeHash !== confirmation.purposeHash)
        throw new AdultRemovalFinalizationPendingError()
      const namespaces = new Set(command.peers.map((peer) => peer.namespace))
      if (namespaces.size !== 2 || !namespaces.has('members') || !namespaces.has('hub'))
        throw new AdultRemovalFinalizationPendingError()
      for (const peer of command.peers) {
        if (
          peer.privateCleanup &&
          (peer.namespace !== 'members' ||
            peer.privateCleanup.operationId !== command.operationId ||
            peer.privateCleanup.accountId !== accountId ||
            sha256Hex(canonicalDemoPrivateCleanup(peer.privateCleanup)) !==
              peer.privateCleanup.receiptHash)
        )
          throw new AdultRemovalCaseConflictError()
        if (
          peer.operationId !== command.operationId ||
          peer.target.accountId !== accountId ||
          peer.purposeHash !== confirmation.purposeHash ||
          adultRemovalPeerReceiptHash(peer) !== peer.receiptHash
        )
          throw new AdultRemovalCaseConflictError()
        if (qualifyAdultRemovalPeerDestination(peer).state !== 'qualified')
          throw new AdultRemovalDestinationReviewRequiredError()
      }
      if (!target) throw new AdultAuthDetachmentReviewRequiredError()
      // O encerramento precisa continuar valendo: nada de principal ou guarda reaberta.
      const [reopened] = await tx.execute<{ present: boolean }>(sql`select exists(
        select 1 from ${familyAccounts} where principal_user_id=${accountId}::uuid
        union all select 1 from ${profileGuardians} where user_id=${accountId}::uuid and state<>'revoked'
        union all select 1 from ${profileAdultOwners} where user_id=${accountId}::uuid
      ) as present`)
      if (!reopened || reopened.present) throw new AdultAuthDetachmentReviewRequiredError()
      const count = async (rows: Promise<unknown[]>) => (await rows).length
      const deleted = {
        refresh_tokens: await count(
          tx
            .delete(refreshTokens)
            .where(eq(refreshTokens.userId, accountId))
            .returning({ one: sql`1` }),
        ),
        refresh_token_families: await count(
          tx
            .delete(refreshTokenFamilies)
            .where(eq(refreshTokenFamilies.userId, accountId))
            .returning({ one: sql`1` }),
        ),
        legacy_study_devices: await count(
          tx
            .delete(studyDevices)
            .where(and(eq(studyDevices.accountUserId, accountId), isNull(studyDevices.familyId)))
            .returning({ one: sql`1` }),
        ),
        adult_institution_links: await count(
          tx
            .delete(institutionLinks)
            .where(
              and(
                eq(institutionLinks.subjectId, accountId),
                eq(institutionLinks.subjectKind, 'account'),
              ),
            )
            .returning({ one: sql`1` }),
        ),
        users: await count(
          tx.delete(users).where(eq(users.id, accountId)).returning({ one: sql`1` }),
        ),
      }
      if (deleted.users !== 1) throw new AdultAuthDetachmentReviewRequiredError()
      const finalizedAt = this.clock()
      if (!Number.isFinite(finalizedAt.getTime())) throw new Error('Relógio inválido.')
      const record: AdultRemovalFinalizationRecord = AdultRemovalFinalizationRecordSchema.parse({
          operationId: command.operationId,
          target: command.target,
          purposeHash: confirmation.purposeHash,
          detachmentReceiptHash: detachment.stored.row.receiptHash,
          peers: [...command.peers]
            .sort((a, b) => (a.namespace < b.namespace ? -1 : 1))
            .map((peer) => ({
              namespace: peer.namespace,
              policy: peer.policy,
              receiptHash: peer.receiptHash,
            })),
          deleted,
          finalizedAt: finalizedAt.toISOString(),
        }),
        recordHash = sha256Hex(canonicalAdultRemovalFinalization(record))
      const [stored] = await tx
        .insert(finalizations)
        .values({
          operationId: command.operationId,
          targetAccountId: accountId,
          purposeHash: confirmation.purposeHash,
          requestHash,
          record,
          recordHash,
          finalizedAt,
        })
        .returning()
      if (!stored) throw new Error('Finalização da remoção adulta não gravada.')
      return receiptOf(stored)
    })
  }
}
