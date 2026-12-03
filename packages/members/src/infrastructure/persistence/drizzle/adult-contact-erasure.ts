import {
  type AdultRemovalPeerRequest,
  canonicalAdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, ne, or, sql } from 'drizzle-orm'
import { AdultRemovalPeerConflictError } from '../../../domain/account-removal/peer-errors'
import type { AdultRemovalPeerPurposeWindow } from '../../../domain/ports/adult-removal-peer.port'
import type { Database } from './db'
import {
  adultNamespacePurgeArtifacts as artifacts,
  teacherBroadcasts as broadcasts,
  conversationAdultPurgeIntents as intents,
  teacherBroadcastRecipients as recipients,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Qualified adult contact projection only. The child's name, identity, status and header are excluded. */
async function contactDigest(tx: Tx, broadcastId: string, profileId: string, accountId: string) {
  const [row] = await tx.execute<{
    hash: string
  }>(sql`select encode(sha256(convert_to(jsonb_build_object(
    'scope','legacy_broadcast_account_contact','broadcastId',broadcast_id,'profileId',profile_id,
    'accountId',account_id,'accountName',account_name,'accountEmail',account_email)::text,'UTF8')),'hex') as hash
    from ${recipients} where broadcast_id=${broadcastId}::uuid and profile_id=${profileId}::uuid and account_id=${accountId}::uuid`)
  if (!row) throw new AdultRemovalPeerConflictError()
  return row.hash
}

/** Invoked only inside the same private TX as the original intent, conversation purge and receipt. */
export async function eraseAdultLegacyContacts(
  tx: Tx,
  command: AdultRemovalPeerRequest,
  purpose: AdultRemovalPeerPurposeWindow,
  clock: () => Date,
) {
  const accountId = command.target.accountId,
    assertCurrent = purpose.assertCurrent
  assertCurrent()
  const [intent] = await tx
      .select()
      .from(intents)
      .where(
        and(eq(intents.operationId, command.operationId), eq(intents.targetAccountId, accountId)),
      ),
    [transaction] = await tx.execute<{ id: string }>(sql`select pg_current_xact_id()::text as id`)
  if (
    !intent ||
    !transaction ||
    intent.transactionId !== transaction.id ||
    intent.purposeHash !== command.expectedPurposeHash ||
    intent.purposeHash !== purpose.purposeHash ||
    intent.requestHash !== sha256Hex(canonicalAdultRemovalPeerRequest(command)) ||
    purpose.request.operationId !== command.operationId ||
    purpose.request.target.accountId !== accountId
  )
    throw new AdultRemovalPeerConflictError()
  const selected = await tx
    .select({
      broadcastId: recipients.broadcastId,
      profileId: recipients.profileId,
      fields: sql<number>`(case when ${recipients.accountName}<>'' then 1 else 0 end)+(case when ${recipients.accountEmail}<>'' then 1 else 0 end)`,
    })
    .from(recipients)
    .where(
      and(
        eq(recipients.accountId, accountId),
        or(ne(recipients.accountName, ''), ne(recipients.accountEmail, '')),
      ),
    )
    .orderBy(asc(recipients.broadcastId), asc(recipients.profileId))
    .for('update')
  let fieldCount = 0
  for (const row of selected) {
    assertCurrent()
    const originalHash = await contactDigest(tx, row.broadcastId, row.profileId, accountId)
    const updated = await tx
      .update(recipients)
      .set({ accountName: '', accountEmail: '' })
      .where(
        and(
          eq(recipients.broadcastId, row.broadcastId),
          eq(recipients.profileId, row.profileId),
          eq(recipients.accountId, accountId),
        ),
      )
      .returning({ profileId: recipients.profileId })
    if (updated.length !== 1) throw new AdultRemovalPeerConflictError()
    const redactedHash = await contactDigest(tx, row.broadcastId, row.profileId, accountId)
    assertCurrent()
    await tx.insert(artifacts).values({
      operationId: command.operationId,
      targetAccountId: accountId,
      purposeHash: intent.purposeHash,
      requestHash: intent.requestHash,
      kind: 'legacy_broadcast_account_contact',
      artifactId: row.broadcastId,
      recipientProfileId: row.profileId,
      originalHash,
      redactedHash,
      fieldCount: row.fields,
      createdAt: clock(),
    })
    fieldCount += row.fields
    assertCurrent()
  }
  await assertAdultContactArtifacts(tx, command)
  const [remaining] = await tx.execute<{
    links: number
    privateFields: number
    unknownAuthors: number
    artifacts: number
  }>(sql`select
    (select count(*)::int from ${recipients} where account_id=${accountId}::uuid) as links,
    (select count(*)::int from ${recipients} where account_id=${accountId}::uuid and (account_name<>'' or account_email<>'')) as "privateFields",
    (select count(*)::int from ${broadcasts} where author_id=${accountId}::uuid) as "unknownAuthors",
    (select count(*)::int from ${artifacts} where target_account_id=${accountId}::uuid) as artifacts`)
  assertCurrent()
  return {
    deleted: { legacy_broadcast_account_contact_fields: fieldCount },
    retained: {
      legacy_broadcast_account_links: Number(remaining?.links ?? 0),
      legacy_broadcast_contact_artifacts: Number(remaining?.artifacts ?? 0),
      legacy_broadcast_unredacted_contacts: Number(remaining?.privateFields ?? 0),
      legacy_broadcast_author_unknown: Number(remaining?.unknownAuthors ?? 0),
    },
  }
}

/** Verify only the redacted account projection, never mistake its hash for the original payload. */
export async function assertAdultContactArtifacts(tx: Tx, command: AdultRemovalPeerRequest) {
  const rows = await tx
    .select()
    .from(artifacts)
    .where(eq(artifacts.operationId, command.operationId))
  for (const row of rows) {
    if (
      row.targetAccountId !== command.target.accountId ||
      row.purposeHash !== command.expectedPurposeHash ||
      row.requestHash !== sha256Hex(canonicalAdultRemovalPeerRequest(command)) ||
      row.redactedHash !==
        (await contactDigest(tx, row.artifactId, row.recipientProfileId, row.targetAccountId))
    )
      throw new AdultRemovalPeerConflictError()
    const [actual] = await tx
      .select({ accountName: recipients.accountName, accountEmail: recipients.accountEmail })
      .from(recipients)
      .where(
        and(
          eq(recipients.broadcastId, row.artifactId),
          eq(recipients.profileId, row.recipientProfileId),
          eq(recipients.accountId, row.targetAccountId),
        ),
      )
    if (!actual || actual.accountName !== '' || actual.accountEmail !== '')
      throw new AdultRemovalPeerConflictError()
  }
}
