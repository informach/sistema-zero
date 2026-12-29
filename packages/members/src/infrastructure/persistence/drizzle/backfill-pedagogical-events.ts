import { pedagogicalCreationEventKey, pensaHasContent } from '@sistemazero/core/pedagogical-events'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'
import {
  canonicalLearnerProfiles,
  pedagogicalCreationEvents,
  pensaBoards,
  pensaBoardVersions,
} from './schema'
/** Maintenance-only. Reuses namespace locks; never creates an identity or grants access. */
export async function backfillPensaPedagogicalEvents(
  db: Database,
  limit = 20,
  cursor?: { boardId: string; revision: number },
) {
  const candidates = await db
    .select({ board: pensaBoards, version: pensaBoardVersions })
    .from(pensaBoardVersions)
    .innerJoin(pensaBoards, eq(pensaBoards.id, pensaBoardVersions.boardId))
    .where(
      and(
        isNull(pensaBoards.deletedAt),
        cursor
          ? sql`(${pensaBoards.id}>${cursor.boardId}::uuid or (${pensaBoards.id}=${cursor.boardId}::uuid and ${pensaBoardVersions.revision}>${cursor.revision}))`
          : undefined,
        sql`not exists (select 1 from ${pedagogicalCreationEvents} e where e.subject_kind=${pensaBoards.subjectKind} and e.subject_id=${pensaBoards.subjectId} and to_char(e.subject_generation at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')=${pensaBoards.subjectGeneration} and e.tool='pensa' and e.item_id=${pensaBoards.id}::text and e.revision=${pensaBoardVersions.revision})`,
      ),
    )
    .orderBy(asc(pensaBoards.id), asc(pensaBoardVersions.revision))
    .limit(Math.min(100, Math.max(1, limit)))
  let written = 0,
    unreadable = 0,
    unavailable = 0
  for (const candidate of candidates) {
    const parsed = PensaBoardDocumentSchema.safeParse(candidate.version.document)
    if (
      !parsed.success ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(candidate.board.subjectGeneration)
    ) {
      unreadable++
      continue
    }
    const accepted = await db.transaction(async (tx) => {
      const b = candidate.board,
        subjectId = b.subjectId
      if (b.subjectKind === 'adult_account') {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${subjectId}`},0))`,
        )
        if (await isAdultNamespaceClosed(tx, subjectId)) return false
      } else {
        const [before] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, subjectId))
        if (!before || before.deletedAt) return false
        if (before.creatorAccountSnapshotId)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${before.creatorAccountSnapshotId}`},0))`,
          )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${subjectId}`},0))`,
        )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${subjectId}`},0))`,
        )
        const [current] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, subjectId))
          .for('update')
        if (
          !current ||
          current.deletedAt ||
          current.creatorAccountSnapshotId !== before.creatorAccountSnapshotId
        )
          return false
      }
      const [current] = await tx
        .select({ board: pensaBoards, version: pensaBoardVersions })
        .from(pensaBoardVersions)
        .innerJoin(pensaBoards, eq(pensaBoards.id, pensaBoardVersions.boardId))
        .where(
          and(
            eq(pensaBoards.id, b.id),
            eq(pensaBoards.subjectKind, b.subjectKind),
            eq(pensaBoards.subjectId, b.subjectId),
            eq(pensaBoards.subjectGeneration, b.subjectGeneration),
            isNull(pensaBoards.deletedAt),
            eq(pensaBoardVersions.revision, candidate.version.revision),
          ),
        )
      if (!current) return false
      const document = PensaBoardDocumentSchema.safeParse(current.version.document)
      if (!document.success) return false
      const hash = sha256Hex(canonicalJson(document.data)),
        v = current.version
      const [previous] = await tx
        .select({ semantic: pedagogicalCreationEvents.semanticSha256 })
        .from(pedagogicalCreationEvents)
        .where(
          and(
            eq(pedagogicalCreationEvents.subjectKind, b.subjectKind),
            eq(pedagogicalCreationEvents.subjectId, b.subjectId),
            eq(pedagogicalCreationEvents.subjectGeneration, b.subjectGeneration),
            eq(pedagogicalCreationEvents.tool, 'pensa'),
            eq(pedagogicalCreationEvents.itemId, b.id),
            eq(pedagogicalCreationEvents.revision, v.revision - 1),
          ),
        )
      const rows = await tx
        .insert(pedagogicalCreationEvents)
        .values({
          eventKey: pedagogicalCreationEventKey({
            subjectKind: b.subjectKind,
            subjectId,
            generation: b.subjectGeneration,
            tool: 'pensa',
            itemId: b.id,
            revision: v.revision,
          }),
          subjectKind: b.subjectKind,
          subjectId,
          subjectGeneration: b.subjectGeneration,
          creatorAccountSnapshotId: b.subjectKind === 'adult_account' ? subjectId : null,
          tool: 'pensa',
          itemId: b.id,
          revision: v.revision,
          occurredAt: v.createdAt,
          source: 'pensa_backfill',
          documentVersion: document.data.version,
          documentSha256: hash,
          semanticSha256: hash,
          hasContent: pensaHasContent(document.data),
          contentChanged:
            v.revision === 1 ? true : previous?.semantic ? previous.semantic !== hash : null,
          firstProjectSave: v.revision === 1,
          criteriaVersion: 1,
        })
        .onConflictDoNothing()
        .returning({ key: pedagogicalCreationEvents.eventKey })
      return rows.length > 0
    })
    if (accepted) written++
    else unavailable++
  }
  return {
    examined: candidates.length,
    written,
    unreadable,
    unavailable,
    cursor: candidates.at(-1)
      ? { boardId: candidates.at(-1)!.board.id, revision: candidates.at(-1)!.version.revision }
      : null,
  }
}
