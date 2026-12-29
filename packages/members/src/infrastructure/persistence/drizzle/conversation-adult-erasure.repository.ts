import {
  type AdultRemovalPeerRequest,
  canonicalAdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  type ConversationAdultErasureRecord,
  ConversationAdultErasureRecordSchema,
  conversationErasureHash,
  ERASED_CONVERSATION_REASON,
} from '../../../domain/account-removal/conversation-erasure'
import { AdultRemovalPeerConflictError } from '../../../domain/account-removal/peer-errors'
import type { AdultRemovalPeerPurposeWindow } from '../../../domain/ports/adult-removal-peer.port'
import {
  type ConversationRedactionKind,
  conversationMetadataDigest,
  verifiedConversationRedaction,
} from './conversation-adult-erasure-record'
import { readConversationHistoryBackup } from './conversation-history-backup-record'
import { readConversationHistoryImport } from './conversation-history-import-record'
import { legacyConversationHashSql } from './conversation-history-source'
import { readConversationHistoryTargetHash } from './conversation-history-target'
import {
  assertCanonicalConversationSource,
  lockConversationSource,
  readConversationSourceControl,
} from './conversation-source-control'
import type { Database } from './db'
import {
  conversationHistoryBackups as backups,
  systemTeamBroadcasts as broadcasts,
  conversationHistoryClassifications as classifications,
  learningConversations as conversations,
  conversationHistoryClassificationHeads as heads,
  conversationHistoryImports as imports,
  conversationAdultPurgeIntents as intents,
  learningConversationMessages as messages,
  conversationHistoryPlans as plans,
  learningConversationStaffReads as reads,
  systemTeamBroadcastRecipients as recipients,
  conversationAdultPurgeRoots as roots,
  teacherMessages,
  teacherThreadStaffReads,
  teacherThreads,
} from './schema'
import { validateBroadcastRecord } from './system-team-broadcast-record'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Caller holds account/quota locks and the original Auth purpose until its final receipt. */
export async function eraseAdultConversationsInTransaction(
  tx: Tx,
  command: AdultRemovalPeerRequest,
  purpose: AdultRemovalPeerPurposeWindow,
  clock: () => Date,
) {
  const accountId = command.target.accountId,
    assertCurrent = purpose.assertCurrent
  assertCurrent()
  // Historical document hashes were captured in UTC; connection defaults cannot change their proof.
  await tx.execute(sql`set local time zone 'UTC'`)
  assertCurrent()
  // Fonte `legacy` (08/12/2026, política members v7): os recados V1 ainda são a fonte viva e nada
  // foi importado. As conversas do próprio adulto (`audience='adult'`, dono = a conta) saem direto
  // (o gatilho da 0213 deixa o DELETE no `legacy`); as de público Kids com o mesmo UUID podem ser do
  // perfil-padrão legado da criança e ficam guardadas sem travar. `frozen` (ou sem controle)
  // continua pendente; `canonical` segue o caminho qualificado abaixo, com raiz e redação. A
  // intenção vale nos dois: o apagamento dos contatos antigos a confere.
  await lockConversationSource(tx, false)
  const legacySource = (await readConversationSourceControl(tx)).mode === 'legacy'
  if (!legacySource) await assertCanonicalConversationSource(tx)
  assertCurrent()
  const at = clock()
  const deleted: Record<string, number> = {
    learning_conversations: 0,
    learning_conversation_messages: 0,
    learning_conversation_staff_reads: 0,
    teacher_threads: 0,
    teacher_messages: 0,
    teacher_thread_staff_reads: 0,
    conversation_backup_payloads: 0,
    conversation_history_free_text: 0,
    system_team_broadcasts: 0,
    system_team_broadcast_recipients: 0,
  }
  await tx.insert(intents).values({
    operationId: command.operationId,
    targetAccountId: accountId,
    purposeHash: command.expectedPurposeHash,
    requestHash: conversationPeerRequestHash(command),
    purposeCheckedAt: new Date(purpose.checkedAt),
    purposeValidUntil: new Date(purpose.validUntil),
    createdAt: at,
  })
  if (legacySource) {
    const own = sql`${teacherThreads.userId}=${accountId}::uuid and ${teacherThreads.audience}='adult'`
    const owned = await tx
      .select({ id: teacherThreads.id })
      .from(teacherThreads)
      .where(own)
      .orderBy(asc(teacherThreads.id))
      .for('update')
    if (owned.length) {
      const ids = owned.map((thread) => thread.id)
      const [inner] = await tx.execute<{ messages: number; reads: number }>(sql`select
        (select count(*)::int from ${teacherMessages} where ${inArray(teacherMessages.threadId, ids)}) as messages,
        (select count(*)::int from ${teacherThreadStaffReads} where ${inArray(teacherThreadStaffReads.threadId, ids)}) as reads`)
      assertCurrent()
      await tx.delete(teacherThreads).where(inArray(teacherThreads.id, ids))
      deleted.teacher_threads = ids.length
      deleted.teacher_messages = Number(inner?.messages ?? 0)
      deleted.teacher_thread_staff_reads = Number(inner?.reads ?? 0)
    }
    assertCurrent()
  } else {
    const redactionProofs: ConversationAdultErasureRecord['redactions'] = []
    const recordRedaction = async (
      kind: ConversationRedactionKind,
      id: string,
      work: () => Promise<unknown>,
    ) => {
      assertCurrent()
      const staged = redactionProofs.find((proof) => proof.kind === kind && proof.id === id)
      if (staged) {
        if (staged.redactedRecordHash !== (await conversationMetadataDigest(tx, kind, id)))
          throw new AdultRemovalPeerConflictError()
        return
      }
      const old = await verifiedConversationRedaction(tx, kind, id)
      if (old) return
      const originalRecordHash = await conversationMetadataDigest(tx, kind, id)
      if (!originalRecordHash) throw new AdultRemovalPeerConflictError()
      await work()
      assertCurrent()
      const redactedRecordHash = await conversationMetadataDigest(tx, kind, id)
      if (!redactedRecordHash) throw new AdultRemovalPeerConflictError()
      redactionProofs.push({ kind, id, originalRecordHash, redactedRecordHash })
      deleted.conversation_history_free_text = (deleted.conversation_history_free_text ?? 0) + 1
    }
    const targets = await tx
      .select()
      .from(conversations)
      .where(
        and(
          eq(conversations.subjectKind, 'adult_account'),
          eq(conversations.subjectId, accountId),
          eq(conversations.creatorAccountSnapshotId, accountId),
        ),
      )
      .orderBy(asc(conversations.id))
      .for('update')
    const prepared: {
      target: (typeof targets)[number]
      nativeHash: string
      nativeCounts: { messages: number; reads: number }
      source: {
        importRow: typeof imports.$inferSelect
        decisions: (typeof classifications.$inferSelect)[]
        images: (typeof backups.$inferSelect)[]
      } | null
    }[] = []
    if (targets.length) {
      const ids = targets.map((target) => target.id),
        metadataPlans = await tx.execute<{ id: string }>(sql`
      select distinct plan_id as id from (
        select plan_id from ${imports} where ${inArray(imports.conversationId, ids)}
        union select classification_plan_id as plan_id from ${imports} where ${inArray(imports.conversationId, ids)}
        union select plan_id from ${classifications} where ${inArray(classifications.conversationId, ids)}
        union select plan_id from ${backups} where ${inArray(backups.conversationId, ids)}
      ) metadata order by plan_id`)
      // Captures may be shared by different adults. Acquire their full union in one order,
      // before image locks or redaction, rather than per conversation in differing orders.
      for (const plan of metadataPlans) {
        assertCurrent()
        await tx.select({ id: plans.id }).from(plans).where(eq(plans.id, plan.id)).for('update')
        assertCurrent()
      }
    }
    for (const target of targets) {
      assertCurrent()
      const [oldRoot] = await tx.select().from(roots).where(eq(roots.conversationId, target.id))
      if (oldRoot) throw new AdultRemovalPeerConflictError()
      const nativeHash = await readConversationHistoryTargetHash(tx, target.id)
      if (!nativeHash) throw new AdultRemovalPeerConflictError()
      const [nativeCounts] = await tx.execute<{ messages: number; reads: number }>(
          sql`select (select count(*)::int from ${messages} where conversation_id=${target.id}::uuid) as messages,(select count(*)::int from ${reads} where conversation_id=${target.id}::uuid) as reads`,
        ),
        [importRow] = await tx.select().from(imports).where(eq(imports.conversationId, target.id)),
        [legacy] = await tx.execute<{ hash: string; userId: string }>(
          sql`select ${legacyConversationHashSql()} as hash, legacy.user_id as "userId" from ${teacherThreads} legacy where legacy.id=${target.id}::uuid`,
        )
      let source: (typeof prepared)[number]['source'] = null
      if (importRow) {
        const imported = await readConversationHistoryImport(tx, importRow.id, clock),
          [head] = await tx.select().from(heads).where(eq(heads.conversationId, target.id))
        if (
          !imported ||
          imported.erased ||
          imported.identity.kind !== 'adult_account' ||
          imported.identity.accountId !== accountId ||
          importRow.creatorAccountSnapshotId !== accountId ||
          !head ||
          head.classificationId !== importRow.classificationId ||
          head.planId !== importRow.classificationPlanId ||
          !legacy ||
          legacy.userId !== accountId ||
          legacy.hash !== importRow.sourceHash
        )
          throw new AdultRemovalPeerConflictError()
        const decisions = await tx
            .select()
            .from(classifications)
            .where(
              and(
                eq(classifications.conversationId, target.id),
                eq(classifications.sourceUserId, accountId),
              ),
            )
            .orderBy(asc(classifications.id))
            .for('update'),
          images = await tx
            .select()
            .from(backups)
            .where(and(eq(backups.conversationId, target.id), eq(backups.sourceUserId, accountId)))
            .orderBy(asc(backups.id))
            .for('update')
        // Qualify every image before changing any command or payload.
        for (const image of images) {
          assertCurrent()
          if (!(await readConversationHistoryBackup(tx, image.id, clock)))
            throw new AdultRemovalPeerConflictError()
        }
        source = { importRow, decisions, images }
      }
      prepared.push({
        target,
        nativeHash,
        nativeCounts: nativeCounts ?? { messages: 0, reads: 0 },
        source,
      })
    }
    // All original roots/images are qualified before the first redaction, including shared captures.
    for (const { target, nativeHash, nativeCounts, source } of prepared) {
      let legacyFacts: ConversationAdultErasureRecord['legacy'] = null
      const ownProofs: ConversationAdultErasureRecord['redactions'] = []
      if (source) {
        const { importRow, decisions, images } = source
        const proofStart = redactionProofs.length
        for (const decision of decisions)
          await recordRedaction('classification', decision.id, () =>
            tx
              .update(classifications)
              .set({ reason: ERASED_CONVERSATION_REASON })
              .where(eq(classifications.id, decision.id)),
          )
        const planIds = [
          ...new Set([
            importRow.planId,
            ...decisions.map((row) => row.planId),
            ...images.map((row) => row.planId),
          ]),
        ].sort()
        for (const planId of planIds) {
          const [plan] = await tx.select().from(plans).where(eq(plans.id, planId)).for('update')
          if (!plan) throw new AdultRemovalPeerConflictError()
          await recordRedaction('plan', planId, () =>
            tx
              .update(plans)
              .set({ command: { ...plan.command, reason: ERASED_CONVERSATION_REASON } })
              .where(eq(plans.id, planId)),
          )
        }
        for (const image of images) {
          await recordRedaction('backup', image.id, () =>
            tx
              .update(backups)
              .set({
                command: { ...image.command, reason: ERASED_CONVERSATION_REASON },
                payload: null,
                purgedAt: at,
                purgeReason: 'erasure',
                purgeOperationId: command.operationId,
              })
              .where(eq(backups.id, image.id)),
          )
          if (image.payload !== null)
            deleted.conversation_backup_payloads = (deleted.conversation_backup_payloads ?? 0) + 1
        }
        await recordRedaction('import', importRow.id, () =>
          tx
            .update(imports)
            .set({ command: { ...importRow.command, reason: ERASED_CONVERSATION_REASON } })
            .where(eq(imports.id, importRow.id)),
        )
        ownProofs.push(...redactionProofs.slice(proofStart))
        const redactedImportRecordHash = await conversationMetadataDigest(
          tx,
          'import',
          importRow.id,
        )
        if (!redactedImportRecordHash) throw new AdultRemovalPeerConflictError()
        legacyFacts = {
          importId: importRow.id,
          planId: importRow.planId,
          classificationId: importRow.classificationId,
          sourceHash: importRow.sourceHash,
          targetHash: importRow.targetHash,
          importResultHash: importRow.resultHash,
          importRequestHash: importRow.requestHash,
          importActorId: importRow.actorId,
          importedAt: importRow.importedAt.toISOString(),
          messageCount: importRow.messageCount,
          staffReadCount: importRow.staffReadCount,
          redactedImportRecordHash,
          classificationIds: decisions.map((row) => row.id),
        }
      }
      const record = ConversationAdultErasureRecordSchema.parse({
        version: 'members-conversation-erasure-v1',
        operationId: command.operationId,
        conversationId: target.id,
        targetAccountId: accountId,
        purposeHash: command.expectedPurposeHash,
        requestHash: conversationPeerRequestHash(command),
        namespace: 'adult_account',
        kind: legacyFacts ? 'imported' : 'native',
        redactions: ownProofs,
        nativeHash,
        legacy: legacyFacts,
        deleted: {
          nativeMessages: nativeCounts?.messages ?? 0,
          nativeStaffReads: nativeCounts?.reads ?? 0,
          legacyMessages: legacyFacts?.messageCount ?? 0,
          legacyStaffReads: legacyFacts?.staffReadCount ?? 0,
        },
        purgedAt: at.toISOString(),
      })
      await tx.insert(roots).values({
        conversationId: target.id,
        operationId: command.operationId,
        targetAccountId: accountId,
        kind: record.kind,
        importId: legacyFacts?.importId ?? null,
        record,
        recordHash: conversationErasureHash(record),
      })
      assertCurrent()
      if (legacyFacts) {
        // Row guards still see the original import/head qualification throughout these cascades.
        await tx.delete(teacherThreads).where(eq(teacherThreads.id, target.id))
        deleted.teacher_threads = (deleted.teacher_threads ?? 0) + 1
        deleted.teacher_messages = (deleted.teacher_messages ?? 0) + legacyFacts.messageCount
        deleted.teacher_thread_staff_reads =
          (deleted.teacher_thread_staff_reads ?? 0) + legacyFacts.staffReadCount
      }
      await tx
        .delete(conversations)
        .where(
          and(
            eq(conversations.id, target.id),
            eq(conversations.subjectKind, 'adult_account'),
            eq(conversations.subjectId, accountId),
            eq(conversations.creatorAccountSnapshotId, accountId),
          ),
        )
      deleted.learning_conversations = (deleted.learning_conversations ?? 0) + 1
      deleted.learning_conversation_messages =
        (deleted.learning_conversation_messages ?? 0) + (nativeCounts?.messages ?? 0)
      deleted.learning_conversation_staff_reads =
        (deleted.learning_conversation_staff_reads ?? 0) + (nativeCounts?.reads ?? 0)
      assertCurrent()
    }
  }
  // Staff read markers are adult actor facts; they are not the learner subject of the thread.
  const nativeReads = await tx
    .delete(reads)
    .where(eq(reads.staffUserId, accountId))
    .returning({ id: reads.conversationId })
  deleted.learning_conversation_staff_reads =
    (deleted.learning_conversation_staff_reads ?? 0) + nativeReads.length
  const ownedBroadcasts = await tx
    .select()
    .from(broadcasts)
    .where(eq(broadcasts.actorId, accountId))
    .orderBy(asc(broadcasts.id))
    .for('update')
  let childDeliveries = 0
  for (const broadcast of ownedBroadcasts) {
    assertCurrent()
    validateBroadcastRecord(broadcast)
    await tx
      .update(recipients)
      .set({ status: 'cancelled', cancellationReason: 'author_removed' })
      .where(and(eq(recipients.broadcastId, broadcast.id), eq(recipients.status, 'pending')))
    const [count] = await tx.execute<{ n: number }>(
      sql`select count(*)::int as n from ${recipients} where broadcast_id=${broadcast.id}::uuid and status='delivered'`,
    )
    if (count?.n) {
      childDeliveries += count.n
      continue
    }
    const removed = await tx
      .delete(recipients)
      .where(eq(recipients.broadcastId, broadcast.id))
      .returning({ id: recipients.profileId })
    await tx.delete(broadcasts).where(eq(broadcasts.id, broadcast.id))
    deleted.system_team_broadcasts = (deleted.system_team_broadcasts ?? 0) + 1
    deleted.system_team_broadcast_recipients =
      (deleted.system_team_broadcast_recipients ?? 0) + removed.length
  }
  const [childParticipation] = legacySource
      ? await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${teacherMessages} m join ${teacherThreads} t on t.id=m.thread_id where m.author_role='teacher' and m.author_id=${accountId}::uuid and t.user_id<>${accountId}::uuid`,
        )
      : await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${messages} m join ${conversations} c on c.id=m.conversation_id where c.subject_kind='learner_profile' and m.author_role='teacher' and m.author_id=${accountId}::uuid`,
        ),
    [unknown] = legacySource
      ? [{ n: 0 }]
      : await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${teacherThreads} legacy where legacy.user_id=${accountId}::uuid and not exists(select 1 from ${heads} h join ${classifications} d on d.id=h.classification_id and d.plan_id=h.plan_id and d.conversation_id=h.conversation_id where h.conversation_id=legacy.id and d.source_user_id=legacy.user_id and d.state='classified' and d.subject_kind='learner_profile')`,
        ),
    [ambiguousLegacy] = legacySource
      ? await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${teacherThreads} where user_id=${accountId}::uuid`,
        )
      : [{ n: 0 }]
  const [legacyChildReads] = legacySource
    ? await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from ${teacherThreadStaffReads} r join ${teacherThreads} t on t.id=r.thread_id where r.staff_user_id=${accountId}::uuid and t.user_id<>${accountId}::uuid`,
      )
    : await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from ${teacherThreadStaffReads} r join ${heads} h on h.conversation_id=r.thread_id join ${classifications} d on d.id=h.classification_id and d.plan_id=h.plan_id and d.conversation_id=h.conversation_id where r.staff_user_id=${accountId}::uuid and d.state='classified' and d.subject_kind='learner_profile'`,
      )
  const [proofInventory] = await tx.execute<{
    roots: number
    intents: number
    redactions: number
  }>(sql`select
    (select count(*)::int from ${roots} where target_account_id=${accountId}::uuid) as roots,
    (select count(*)::int from ${intents} where target_account_id=${accountId}::uuid) as intents,
    (select coalesce(sum(jsonb_array_length(record->'redactions')),0)::int from ${roots} where target_account_id=${accountId}::uuid) as redactions`)
  assertCurrent()
  return {
    deleted,
    retained: {
      conversation_erasure_roots: Number(proofInventory?.roots ?? 0),
      conversation_erasure_intents: Number(proofInventory?.intents ?? 0),
      conversation_history_redactions: Number(proofInventory?.redactions ?? 0),
      conversation_history_unqualified: Number(unknown?.n ?? 0),
      ambiguous_legacy_teacher_threads: Number(ambiguousLegacy?.n ?? 0),
      learning_conversation_child_participations:
        Number(childParticipation?.n ?? 0) + Number(legacyChildReads?.n ?? 0),
      system_team_broadcast_child_deliveries: childDeliveries,
    },
  }
}

// Keep the exact request seal shared with the peer receipt, without a second idempotency namespace.

function conversationPeerRequestHash(command: AdultRemovalPeerRequest) {
  return sha256Hex(canonicalAdultRemovalPeerRequest(command))
}
