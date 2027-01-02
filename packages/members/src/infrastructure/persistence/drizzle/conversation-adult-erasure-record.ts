import {
  AdultRemovalPeerRecordSchema,
  canonicalAdultRemovalPeerRecord,
} from '@sistemazero/core/account-removal/peer'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import {
  type ConversationAdultErasureRecord,
  ConversationAdultErasureRecordSchema,
  conversationErasureHash,
} from '../../../domain/account-removal/conversation-erasure'
import { AdultRemovalPeerConflictError } from '../../../domain/account-removal/peer-errors'
import type { Database } from './db'
import {
  adultRemovalPeerReceipts,
  conversationAdultPurgeIntents,
  conversationAdultPurgeRoots,
  conversationHistoryBackups,
  conversationHistoryClassifications,
  conversationHistoryImports,
  conversationHistoryPlans,
  conversationSourceOperations,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export type ConversationRedactionKind = ConversationAdultErasureRecord['redactions'][number]['kind']
const tables = {
  classification: conversationHistoryClassifications,
  import: conversationHistoryImports,
  backup: conversationHistoryBackups,
  plan: conversationHistoryPlans,
  source_operation: conversationSourceOperations,
}

/** PostgreSQL's complete row image in one fixed timezone. No source content leaves this query. */
export async function conversationMetadataDigest(
  tx: Tx,
  kind: ConversationRedactionKind,
  id: string,
) {
  await tx.execute(sql`set local time zone 'UTC'`)
  const [row] = await tx.execute<{ hash: string }>(
    sql`select encode(sha256(convert_to(to_jsonb(r)::text,'UTF8')),'hex') as hash from ${tables[kind]} r where r.id=${id}::uuid`,
  )
  return row?.hash ?? null
}

/** Historical proof only: an expired intent is not authority, and cannot authorize another effect. */
export async function readConversationAdultErasure(tx: Tx, conversationId: string) {
  const [row] = await tx
    .select()
    .from(conversationAdultPurgeRoots)
    .where(eq(conversationAdultPurgeRoots.conversationId, conversationId))
  if (!row) return null
  const record = ConversationAdultErasureRecordSchema.parse(row.record)
  const [intent] = await tx
      .select()
      .from(conversationAdultPurgeIntents)
      .where(eq(conversationAdultPurgeIntents.operationId, row.operationId)),
    [receipt] = await tx
      .select()
      .from(adultRemovalPeerReceipts)
      .where(eq(adultRemovalPeerReceipts.operationId, row.operationId))
  if (!intent || !receipt) throw new AdultRemovalPeerConflictError()
  const peer = AdultRemovalPeerRecordSchema.parse(receipt.record)
  if (
    row.recordHash !== conversationErasureHash(record) ||
    row.conversationId !== record.conversationId ||
    row.operationId !== record.operationId ||
    row.targetAccountId !== record.targetAccountId ||
    row.kind !== record.kind ||
    row.importId !== (record.legacy?.importId ?? null) ||
    intent.targetAccountId !== row.targetAccountId ||
    receipt.targetAccountId !== row.targetAccountId ||
    // V4 extends creation inventory; the sealed conversation-erasure protocol
    // remains identical. Historical V3 receipts retain their original hash.
    (peer.policy !== 'members-adult-namespace-v3' &&
      peer.policy !== 'members-adult-namespace-v4' &&
      peer.policy !== 'members-adult-namespace-v5' &&
      peer.policy !== 'members-adult-namespace-v6' &&
      peer.policy !== 'members-adult-namespace-v7' &&
      peer.policy !== 'members-adult-namespace-v8' &&
      peer.policy !== 'members-adult-namespace-v9' &&
      peer.policy !== 'members-adult-namespace-v10' &&
      peer.policy !== 'members-adult-namespace-v11' &&
      peer.policy !== 'members-adult-namespace-v12') ||
    peer.command.namespace !== 'members' ||
    peer.command.target.accountId !== row.targetAccountId ||
    peer.command.operationId !== row.operationId ||
    peer.command.expectedPurposeHash !== intent.purposeHash ||
    record.purposeHash !== intent.purposeHash ||
    record.requestHash !== intent.requestHash ||
    record.purgedAt !== intent.createdAt.toISOString() ||
    Date.parse(peer.completedAt) < Date.parse(record.purgedAt) ||
    peer.requestHash !== intent.requestHash ||
    receipt.requestHash !== intent.requestHash ||
    receipt.purposeHash !== intent.purposeHash ||
    receipt.receiptHash !== sha256Hex(canonicalAdultRemovalPeerRecord(peer))
  )
    throw new AdultRemovalPeerConflictError()
  return record
}

/** A rewritten field is accepted only as an explicitly sealed redaction of this complete row. */
export async function verifiedConversationRedaction(
  tx: Tx,
  kind: ConversationRedactionKind,
  id: string,
) {
  const rows = await tx
    .select({ conversationId: conversationAdultPurgeRoots.conversationId })
    .from(conversationAdultPurgeRoots)
    .where(
      sql`${conversationAdultPurgeRoots.record}->'redactions' @> ${JSON.stringify([{ kind, id }])}::jsonb`,
    )
  if (!rows.length) return null
  const digest = await conversationMetadataDigest(tx, kind, id)
  for (const row of rows) {
    const root = await readConversationAdultErasure(tx, row.conversationId),
      proof = root?.redactions.find((item) => item.kind === kind && item.id === id)
    if (!root || !proof || proof.redactedRecordHash !== digest)
      throw new AdultRemovalPeerConflictError()
    return { root, proof }
  }
  throw new AdultRemovalPeerConflictError()
}
