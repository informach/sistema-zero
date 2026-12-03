import {
  type AdultRemovalPeerReceipt,
  AdultRemovalPeerReceiptSchema,
  type AdultRemovalPeerRecord,
  AdultRemovalPeerRecordSchema,
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import {
  AdultRemovalPeerConflictError,
  type AdultRemovalPeerRepository,
} from '../../../domain/account-removal/adult-removal'
import type { Database } from './db'
import { lockLearningSubject } from './learning-subject-lock'
import {
  adultRemovalPeerReceipts,
  appeals,
  comments,
  moderationSeen,
  mutesBans,
  reactions,
  readState,
  threads,
} from './schema'

export const HUB_ADULT_NAMESPACE_POLICY = 'hub-adult-namespace-v2'

type Step = { key: string; table: PgTable; where: (accountId: string) => SQL | undefined }

/**
 * Namespace adulto no Hub: appeals têm snapshot histórico de audiência próprio.
 * Outros fatos não têm namespace imutável do sujeito. O catálogo atual não o prova:
 * preservar e contar ambiguidade, inclusive quando o perfil Kids tem UUID igual.
 * A destinação desses resíduos precisa de revisão antes da finalização (046003).
 */
const DELETE_STEPS: Step[] = [
  {
    key: 'appeals',
    table: appeals,
    where: (a) => and(eq(appeals.authorId, a), eq(appeals.spaceAudience, 'adult')),
  },
]
const RETAINED_STEPS: Step[] = [
  { key: 'ambiguous_reactions', table: reactions, where: (a) => eq(reactions.userId, a) },
  { key: 'ambiguous_read_state', table: readState, where: (a) => eq(readState.userId, a) },
  { key: 'ambiguous_mutes_bans', table: mutesBans, where: (a) => eq(mutesBans.userId, a) },
  {
    key: 'ambiguous_threads',
    table: threads,
    where: (a) => eq(threads.authorId, a),
  },
  {
    key: 'ambiguous_comments',
    table: comments,
    where: (a) => eq(comments.authorId, a),
  },
  // Sem espaço/audiência: pode ser do perfil-padrão Kids de UUID igual.
  {
    key: 'ambiguous_moderation_seen',
    table: moderationSeen,
    where: (a) => eq(moderationSeen.userId, a),
  },
]

function receiptOf(row: typeof adultRemovalPeerReceipts.$inferSelect): AdultRemovalPeerReceipt {
  const record = AdultRemovalPeerRecordSchema.parse(row.record),
    receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
  if (receiptHash !== row.receiptHash || record.requestHash !== row.requestHash)
    throw new Error('Recibo da remoção adulta corrompido.')
  return AdultRemovalPeerReceiptSchema.parse({
    namespace: record.command.namespace,
    operationId: record.command.operationId,
    target: record.command.target,
    state: 'peer_purged',
    purposeHash: record.command.expectedPurposeHash,
    policy: record.policy,
    receiptHash,
    completedAt: record.completedAt,
    deleted: record.deleted,
    retained: record.retained,
  })
}

export class DrizzleAdultRemovalPeerRepository implements AdultRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async purge(input: AdultRemovalPeerRequest, assertPurposeCurrent: () => number) {
    const command = AdultRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'hub') throw new AdultRemovalPeerConflictError()
    const requestHash = sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      accountId = command.target.accountId
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout','5000ms',true)`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-peer:${command.operationId}`},0))`,
      )
      // Mesmo protocolo dos escritores nativos: sujeito antes de reserva/conteúdo.
      await lockLearningSubject(tx, command.target)
      assertPurposeCurrent()
      const [previous] = await tx
        .select()
        .from(adultRemovalPeerReceipts)
        .where(eq(adultRemovalPeerReceipts.operationId, command.operationId))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new AdultRemovalPeerConflictError()
        return receiptOf(previous)
      }
      // A prova original acompanha todos os efeitos e o recibo, sem renovar a janela.
      assertPurposeCurrent()
      await tx.execute(sql`select set_config('statement_timeout','60000ms',true)`)
      const deleted: Record<string, number> = {},
        retained: Record<string, number> = {}
      for (const step of DELETE_STEPS) {
        assertPurposeCurrent()
        const rows = await tx
          .delete(step.table)
          .where(step.where(accountId))
          .returning({ one: sql<number>`1` })
        deleted[step.key] = rows.length
      }
      for (const step of RETAINED_STEPS) {
        assertPurposeCurrent()
        const [row] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(step.table)
          .where(step.where(accountId))
        retained[step.key] = Number(row?.n ?? 0)
      }
      const completedAt = this.clock()
      if (!Number.isFinite(completedAt.getTime())) throw new Error('Relógio inválido.')
      assertPurposeCurrent()
      const record: AdultRemovalPeerRecord = AdultRemovalPeerRecordSchema.parse({
          command,
          requestHash,
          policy: HUB_ADULT_NAMESPACE_POLICY,
          completedAt: completedAt.toISOString(),
          deleted,
          retained,
        }),
        receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
      const [stored] = await tx
        .insert(adultRemovalPeerReceipts)
        .values({
          operationId: command.operationId,
          targetAccountId: accountId,
          purposeHash: command.expectedPurposeHash,
          requestHash,
          record,
          receiptHash,
          completedAt,
        })
        .returning()
      if (!stored) throw new Error('Recibo da remoção adulta não gravado.')
      assertPurposeCurrent()
      return receiptOf(stored)
    })
  }
}
