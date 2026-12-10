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
import { and, eq, isNull, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import {
  AdultRemovalPeerConflictError,
  type AdultRemovalPeerRepository,
} from '../../../domain/account-removal/adult-removal'
import { eraseAdultHubNativeContent } from './adult-removal-native-erasure'
import {
  readAdultHubNativeInventory,
  unclassifiedHubTarget,
} from './adult-removal-native-inventory'
import type { Database } from './db'
import { lockLearningSubject } from './learning-subject-lock'
import {
  adultRemovalPeerReceipts,
  appeals,
  comments,
  communityAgreementReceipts,
  generalModerationSeen,
  moderationSeen,
  mutesBans,
  reactions,
  readState,
  threads,
} from './schema'

export const HUB_ADULT_NAMESPACE_POLICY = 'hub-adult-namespace-v4'

type Step = { key: string; table: PgTable; where: (accountId: string) => SQL | undefined }

/**
 * Interações tipadas usam o namespace persistido; conteúdo nativo é inventariado,
 * sem declarar limpeza externa. O legado sem vínculo continua ambíguo. A audiência
 * atual do catálogo e o UUID da conta criadora não classificam o sujeito.
 */
const DELETE_STEPS: Step[] = [
  {
    key: 'community_agreement_receipts',
    table: communityAgreementReceipts,
    where: (a) => eq(communityAgreementReceipts.accountId, a),
  },
  {
    key: 'native_reactions',
    table: reactions,
    where: (a) => and(eq(reactions.userId, a), eq(reactions.subjectKind, 'adult_account')),
  },
  {
    key: 'native_read_state',
    table: readState,
    where: (a) => and(eq(readState.userId, a), eq(readState.subjectKind, 'adult_account')),
  },
  {
    key: 'native_mutes_bans',
    table: mutesBans,
    where: (a) => and(eq(mutesBans.userId, a), eq(mutesBans.subjectKind, 'adult_account')),
  },
  {
    key: 'general_moderation_seen',
    table: generalModerationSeen,
    where: (a) =>
      and(
        eq(generalModerationSeen.subjectId, a),
        eq(generalModerationSeen.subjectKind, 'adult_account'),
      ),
  },
  {
    key: 'appeals',
    table: appeals,
    where: (a) =>
      and(
        eq(appeals.authorId, a),
        eq(appeals.spaceAudience, 'adult'),
        unclassifiedHubTarget('appeal', sql`${appeals.id}`, a),
      ),
  },
]
const RETAINED_STEPS: Step[] = [
  {
    key: 'ambiguous_reactions',
    table: reactions,
    where: (a) => and(eq(reactions.userId, a), isNull(reactions.subjectKind)),
  },
  {
    key: 'ambiguous_read_state',
    table: readState,
    where: (a) => and(eq(readState.userId, a), isNull(readState.subjectKind)),
  },
  {
    key: 'ambiguous_mutes_bans',
    table: mutesBans,
    where: (a) => and(eq(mutesBans.userId, a), isNull(mutesBans.subjectKind)),
  },
  {
    key: 'ambiguous_threads',
    table: threads,
    where: (a) =>
      and(eq(threads.authorId, a), unclassifiedHubTarget('thread', sql`${threads.id}`, a)),
  },
  {
    key: 'ambiguous_comments',
    table: comments,
    where: (a) =>
      and(eq(comments.authorId, a), unclassifiedHubTarget('comment', sql`${comments.id}`, a)),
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
      // v4: o conteúdo do adulto (tópicos, comentários, anexos e reservas) antes da contagem.
      const content = await eraseAdultHubNativeContent(tx, accountId, this.clock(), () => {
        assertPurposeCurrent()
      })
      Object.assign(deleted, content.deleted)
      for (const [key, value] of Object.entries(content.queued)) deleted[`queued_${key}`] = value
      for (const step of RETAINED_STEPS) {
        assertPurposeCurrent()
        const [row] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(step.table)
          .where(step.where(accountId))
        retained[step.key] = Number(row?.n ?? 0)
      }
      assertPurposeCurrent()
      Object.assign(retained, await readAdultHubNativeInventory(tx, accountId))
      assertPurposeCurrent()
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
