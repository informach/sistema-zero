import { randomUUID } from 'node:crypto'
import { CREATION_OBJECT_RELEASE_GRACE_MS } from '@sistemazero/core/creations'
import {
  type LessonCreationTicket,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { CreationObjectNotPromotableError } from '../../../domain/creations/creation-object-state.errors'
import type { AuthorizedLessonCreationContext } from '../../../domain/creations/lesson-creation-context'
import { lessonCreationHash } from '../../../domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  lessonCreationIntents as intents,
  learningLessonCreationObjects as objects,
} from './lesson-creation-intent.schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export function lessonCreationObjectDeclarations(ticket: LessonCreationTicket) {
  const main = {
    objectKey: ticket.storageKey,
    role: 'main' as const,
    gzipSha256: ticket.gzipSha256,
    bytes: ticket.manifestBytes,
  }
  return [
    main,
    ...(ticket.uploadKey !== ticket.storageKey
      ? [{ ...main, objectKey: ticket.uploadKey, role: 'staged' as const }]
      : []),
    ...ticket.parts
      .filter((part) => part.upload)
      .map((part) => ({
        objectKey: part.storageKey,
        role: 'part' as const,
        gzipSha256: part.gzipSha256,
        bytes: part.bytes,
      })),
  ]
}
/** Same check consumed by SQL promotion, including the *original* intent of reused parts. */
export function assertLessonCreationObjectRow(
  row: typeof objects.$inferSelect,
  originalTicketInput: unknown,
  authCreatedAtUTC6: string,
) {
  const ticket = LessonCreationTicketSchema.parse(originalTicketInput),
    identity = ticket.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    creator =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
  if (
    row.subjectKind !== identity.kind ||
    row.subjectId !== id ||
    row.creatorAccountSnapshotId !== creator ||
    row.operationId !== ticket.operationId ||
    row.tool !== ticket.tool ||
    row.blockId !== ticket.blockId ||
    row.revision !== ticket.revision ||
    authCreatedAtUTC6 !== ticket.generationCreatedAt ||
    row.ticketHash !== lessonCreationHash(ticket) ||
    row.attempts !== 0 ||
    row.lockedAt !== null ||
    row.completedAt !== null ||
    row.receiptHash !== null ||
    !lessonCreationObjectDeclarations(ticket).some(
      (record) =>
        record.objectKey === row.objectKey &&
        record.role === row.role &&
        record.gzipSha256 === row.gzipSha256 &&
        record.bytes === row.bytes,
    )
  )
    throw new CreationObjectNotPromotableError()
}
function owner(context: AuthorizedLessonCreationContext) {
  const id = learningSubjectCoordinates(context.identity)
  return and(
    eq(objects.subjectKind, context.identity.kind),
    eq(objects.subjectId, id.userId),
    creatorAccountMatches(objects.creatorAccountSnapshotId, id.accountId),
    eq(objects.authCreatedAt, context.generationCreatedAt),
    eq(objects.tool, context.selection.tool),
    eq(objects.blockId, context.selection.blockId),
  )
}
/** Admission precedes any presign. Conflict never overwrites an older lease/attempt or origin. */
export async function trackLessonCreationTicket(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  ticket: LessonCreationTicket,
  ticketHash: string,
  beforeSql: () => Promise<void>,
) {
  const coordinates = learningSubjectCoordinates(context.identity),
    common = {
      subjectKind: context.identity.kind,
      subjectId: coordinates.userId,
      creatorAccountSnapshotId: coordinates.accountId,
      authCreatedAt: context.generationCreatedAt,
      operationId: ticket.operationId,
      tool: ticket.tool,
      blockId: ticket.blockId,
      revision: ticket.revision,
      ticketHash,
      notBefore: new Date(Date.parse(ticket.expiresAt) + CREATION_OBJECT_RELEASE_GRACE_MS),
    },
    records = lessonCreationObjectDeclarations(ticket)
  await beforeSql()
  await tx
    .insert(objects)
    .values(records.map((record) => ({ id: randomUUID(), ...common, ...record })))
    .onConflictDoNothing({ target: objects.objectKey })
  await beforeSql()
  const found = await tx
    .select()
    .from(objects)
    .where(
      and(
        owner(context),
        inArray(
          objects.objectKey,
          records.map((record) => record.objectKey),
        ),
      ),
    )
  if (
    found.length !== records.length ||
    records.some(
      (record) =>
        !found.some(
          (row) =>
            row.objectKey === record.objectKey &&
            row.operationId === ticket.operationId &&
            row.revision === ticket.revision &&
            row.ticketHash === ticketHash &&
            row.role === record.role &&
            row.gzipSha256 === record.gzipSha256 &&
            row.bytes === record.bytes,
        ),
    )
  )
    throw new LearningConflictError()
  await assertLessonCreationObjectsPromotable(tx, context, ticket, beforeSql, 'update')
}
/** A released DELETE lease is still terminal for promotion: attempts is monotonic. */
export async function assertLessonCreationObjectsPromotable(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  ticket: LessonCreationTicket,
  beforeSql: () => Promise<void>,
  lockRows: 'snapshot' | 'update' = 'snapshot',
) {
  const wanted = [
    { key: ticket.storageKey, hash: ticket.gzipSha256, bytes: ticket.manifestBytes, role: 'main' },
    ...(ticket.uploadKey !== ticket.storageKey
      ? [
          {
            key: ticket.uploadKey,
            hash: ticket.gzipSha256,
            bytes: ticket.manifestBytes,
            role: 'staged',
          },
        ]
      : []),
    ...ticket.parts.map((part) => ({
      key: part.storageKey,
      hash: part.gzipSha256,
      bytes: part.bytes,
      role: 'part',
    })),
  ]
  const keys = wanted.map((row) => row.key)
  if (lockRows === 'update') {
    // PostgreSQL refuses `FOR UPDATE OF "schema"."table"` (Drizzle qualifies a pgSchema table).
    // Lock only the object rows, in key order, before the joined read below.
    await beforeSql()
    await tx
      .select({ id: objects.id })
      .from(objects)
      .where(and(owner(context), inArray(objects.objectKey, keys)))
      .orderBy(asc(objects.objectKey))
      .for('update')
  }
  await beforeSql()
  const query = tx
    .select({
      row: objects,
      ticket: intents.ticket,
      authUTC6: sql<string>`to_char(${objects.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(objects)
    .leftJoin(
      intents,
      and(
        eq(intents.subjectKind, objects.subjectKind),
        eq(intents.subjectId, objects.subjectId),
        eq(intents.operationId, objects.operationId),
        eq(intents.ticketHash, objects.ticketHash),
      ),
    )
    .where(and(owner(context), inArray(objects.objectKey, keys)))
    .orderBy(asc(objects.objectKey))
  const found = await query
  for (const record of found) {
    // Virada, lote V4: a parte reaproveitada de um rascunho importado do histórico não tem
    // intenção nativa (nem bilhete). Vale a linha da fila, conferida abaixo como as outras.
    // Lote M: a parte copiada pela junção do perfil da escola também não tem intenção nativa.
    if (record.row.provenance === 'history_import' || record.row.provenance === 'profile_merge') {
      if (
        record.row.role !== 'part' ||
        record.row.ticketHash !== null ||
        (record.row.provenance === 'history_import'
          ? record.row.importAdmissionId === null
          : record.row.profileMergeRunId === null)
      )
        throw new CreationObjectNotPromotableError()
      continue
    }
    if (record.ticket === null) throw new CreationObjectNotPromotableError()
    assertLessonCreationObjectRow(record.row, record.ticket, record.authUTC6)
  }
  const rows = found.map((record) => record.row)
  if (
    rows.length !== wanted.length ||
    wanted.some(
      (want) =>
        !rows.some(
          (row) =>
            row.objectKey === want.key &&
            row.gzipSha256 === want.hash &&
            row.bytes === want.bytes &&
            row.role === want.role &&
            row.attempts === 0 &&
            row.lockedAt === null &&
            row.completedAt === null &&
            row.receiptHash === null,
        ),
    )
  )
    throw new CreationObjectNotPromotableError()
  context.assertCurrent()
}
/** Same TX as pointer replacement/removal. This enqueues metadata; it never performs a DELETE. */
export async function retireLessonCreationReferences(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  keysInput: readonly string[],
  retainedInput: readonly string[],
  at: Date,
  beforeSql: () => Promise<void>,
) {
  const retained = new Set(retainedInput),
    keys = [...new Set(keysInput)].filter((key) => !retained.has(key))
  if (!keys.length) return
  await beforeSql()
  const changed = await tx
    .update(objects)
    .set({
      // A raw Date parameter breaks postgres.js under Bun: send the ISO instant with its cast.
      notBefore: sql`greatest(${objects.notBefore},${new Date(at.getTime() + CREATION_OBJECT_RELEASE_GRACE_MS).toISOString()}::timestamptz)`,
    })
    .where(and(owner(context), inArray(objects.objectKey, keys)))
    .returning({ key: objects.objectKey })
  if (changed.length !== keys.length) throw new LearningConflictError()
  context.assertCurrent()
}
