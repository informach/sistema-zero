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
import { and, eq, inArray, or, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import {
  AdultRemovalPeerConflictError,
  type AdultRemovalPeerRepository,
} from '../../../domain/account-removal/adult-removal'
import type { Database } from './db'
import {
  adultRemovalPeerReceipts,
  appeals,
  channels,
  comments,
  moderationSeen,
  mutesBans,
  reactions,
  readState,
  spaces,
  threads,
} from './schema'

export const HUB_ADULT_NAMESPACE_POLICY = 'hub-adult-namespace-v1'

type Step = { key: string; table: PgTable; where: (accountId: string) => SQL | undefined }

const adultSpaces = () =>
  sql`(select ${spaces.id} from ${spaces} where ${spaces.audience} = 'adult')`
const adultChannels = () =>
  sql`(select ${channels.id} from ${channels} where ${channels.spaceId} in ${adultSpaces()})`
const adultThreads = () =>
  sql`(select ${threads.id} from ${threads} where ${threads.channelId} in ${adultChannels()})`
const adultComments = () =>
  sql`(select ${comments.id} from ${comments} where ${comments.threadId} in ${adultThreads()})`

/**
 * Namespace adulto no Hub (regra v1): estado de interação da conta em espaços ADULTOS. O
 * perfil-padrão legado tem o mesmo UUID da conta, então nada é apagado só pelo `user_id`:
 * o espaço precisa ser adulto. Conteúdo publicado (tópicos/comentários) é histórico público e só
 * é contado; anonimizar é decisão à parte.
 */
const DELETE_STEPS: Step[] = [
  {
    key: 'reactions',
    table: reactions,
    where: (a) =>
      and(
        eq(reactions.userId, a),
        or(
          and(eq(reactions.targetType, 'thread'), inArray(reactions.targetId, adultThreads())),
          and(eq(reactions.targetType, 'comment'), inArray(reactions.targetId, adultComments())),
        ),
      ),
  },
  {
    key: 'read_state',
    table: readState,
    where: (a) => and(eq(readState.userId, a), inArray(readState.channelId, adultChannels())),
  },
  {
    key: 'mutes_bans',
    table: mutesBans,
    where: (a) => and(eq(mutesBans.userId, a), inArray(mutesBans.spaceId, adultSpaces())),
  },
  {
    key: 'appeals',
    table: appeals,
    where: (a) => and(eq(appeals.authorId, a), eq(appeals.spaceAudience, 'adult')),
  },
]
const RETAINED_STEPS: Step[] = [
  {
    key: 'threads',
    table: threads,
    where: (a) => and(eq(threads.authorId, a), inArray(threads.channelId, adultChannels())),
  },
  {
    key: 'comments',
    table: comments,
    where: (a) => and(eq(comments.authorId, a), inArray(comments.threadId, adultThreads())),
  },
  // Sem espaço/audiência: pode ser do perfil-padrão Kids de UUID igual.
  { key: 'moderation_seen', table: moderationSeen, where: (a) => eq(moderationSeen.userId, a) },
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
      const [previous] = await tx
        .select()
        .from(adultRemovalPeerReceipts)
        .where(eq(adultRemovalPeerReceipts.operationId, command.operationId))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new AdultRemovalPeerConflictError()
        return receiptOf(previous)
      }
      // O propósito confirmado é imutável; basta estar atual ao começar o efeito.
      assertPurposeCurrent()
      await tx.execute(sql`select set_config('statement_timeout','60000ms',true)`)
      const deleted: Record<string, number> = {},
        retained: Record<string, number> = {}
      for (const step of DELETE_STEPS) {
        const rows = await tx
          .delete(step.table)
          .where(step.where(accountId))
          .returning({ one: sql<number>`1` })
        deleted[step.key] = rows.length
      }
      for (const step of RETAINED_STEPS) {
        const [row] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(step.table)
          .where(step.where(accountId))
        retained[step.key] = Number(row?.n ?? 0)
      }
      const completedAt = this.clock()
      if (!Number.isFinite(completedAt.getTime())) throw new Error('Relógio inválido.')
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
      return receiptOf(stored)
    })
  }
}
