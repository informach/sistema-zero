import {
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
} from '@sistemazero/core/creations'
import {
  canonicalLessonCreationObjectKey,
  type LessonCreationAck,
  LessonCreationAckSchema,
  LessonCreationRequestSchema,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { and, eq, getTableColumns, isNull, sql } from 'drizzle-orm'
import type { CreationPartRef, CreationSummary } from '../../../domain/creations/creation'
import type { AuthorizedLessonCreationContext } from '../../../domain/creations/lesson-creation-context'
import {
  buildLessonCreationTicket,
  type LessonCreationStoreOrigin,
  lessonCreationAck,
  lessonCreationHash,
} from '../../../domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lessonCreationIntents as table } from './lesson-creation-intent.schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const where = (context: AuthorizedLessonCreationContext, operationId: string) =>
  and(
    eq(table.subjectKind, context.identity.kind),
    eq(table.subjectId, learningSubjectCoordinates(context.identity).userId),
    eq(table.operationId, operationId),
  )
/** A historical ACK is returned before expiry checks; no receipt adopts data from the old store. */
export async function readLessonCreationIntent(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  operationId: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [row] = await tx
    .select({
      ...getTableColumns(table),
      authUTC6: sql<string>`to_char(${table.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(table)
    .where(where(context, operationId))
    .limit(1)
  if (!row) return null
  const ticket = LessonCreationTicketSchema.parse(row.ticket),
    request = LessonCreationRequestSchema.parse(row.request),
    owner = learningSubjectCoordinates(context.identity),
    audience = context.identity.kind === 'adult_account' ? 'adult' : 'kids',
    key = (physical: string) =>
      canonicalLessonCreationObjectKey(context.identity, context.generationCreatedAt, physical),
    physical = creationStorageKey(
      owner.userId,
      ticket.tool,
      ticket.blockId,
      ticket.revision,
      audience,
    )
  if (
    row.creatorAccountSnapshotId !== owner.accountId ||
    row.authUTC6 !== context.generationCreatedAt ||
    ticket.generationCreatedAt !== context.generationCreatedAt ||
    canonicalJson(ticket.identity) !== canonicalJson(context.identity) ||
    row.operationId !== ticket.operationId ||
    ticket.operationId !== operationId ||
    row.tool !== ticket.tool ||
    row.blockId !== ticket.blockId ||
    row.revision !== ticket.revision ||
    ticket.tool !== context.selection.tool ||
    ticket.blockId !== context.selection.blockId ||
    row.requestHash !== lessonCreationHash(request) ||
    row.ticketHash !== lessonCreationHash(ticket) ||
    ticket.requestHash !== row.requestHash ||
    request.operationId !== operationId ||
    request.tool !== ticket.tool ||
    request.blockId !== ticket.blockId ||
    request.baseRevision !== ticket.baseRevision ||
    request.bytes !== ticket.manifestBytes ||
    request.gzipSha256 !== ticket.gzipSha256 ||
    canonicalJson(request.encoding) !== canonicalJson(ticket.encoding) ||
    row.acceptedAt.getTime() !== Date.parse(ticket.acceptedAt) ||
    row.expiresAt.getTime() !== Date.parse(ticket.expiresAt) ||
    ticket.storageKey !== key(physical) ||
    ticket.uploadKey !==
      (ticket.tool === 'lesson-pinta'
        ? key(physical.replace(/\.json\.gz$/, '.upload.gz'))
        : ticket.storageKey) ||
    request.parts.length !== ticket.parts.length ||
    ticket.parts.some(
      (p, i) =>
        p.hash !== request.parts[i]?.hash ||
        p.bytes !== request.parts[i]?.bytes ||
        p.gzipSha256 !== request.parts[i]?.gzipSha256 ||
        p.storageKey !==
          key(
            creationPartStorageKey(
              owner.userId,
              ticket.tool,
              ticket.blockId,
              p.hash,
              p.rev,
              audience,
            ),
          ),
    )
  )
    throw new LearningConflictError()
  let ack: LessonCreationAck | null = null
  if (row.ack !== null) {
    ack = LessonCreationAckSchema.parse(row.ack)
    if (
      row.ackHash !== lessonCreationHash(ack) ||
      ack.operationId !== operationId ||
      ack.ticketHash !== row.ticketHash ||
      ack.proofHash !== row.proofHash ||
      ack.item.tool !== ticket.tool ||
      ack.item.itemId !== ticket.blockId ||
      ack.item.revision !== ticket.revision ||
      ack.item.bytes !== ticket.totalBytes ||
      ack.item.formatVersion !== request.formatVersion ||
      ack.item.name !== request.name ||
      ack.item.kind !== request.kind ||
      Date.parse(ack.item.itemUpdatedAt) !== Date.parse(request.itemUpdatedAt) ||
      ack.item.thumb !== request.thumb ||
      ack.item.contentFingerprint !== request.contentFingerprint
    )
      throw new LearningConflictError()
  } else if (row.ackHash !== null || row.proofHash !== null) throw new LearningConflictError()
  context.assertCurrent()
  return { request, ticket, ticketHash: row.ticketHash, ack }
}
export type StoredLessonCreationIntent = NonNullable<
  Awaited<ReturnType<typeof readLessonCreationIntent>>
>

export async function acceptLessonCreationIntent(
  tx: Tx,
  origin: LessonCreationStoreOrigin,
  revision: number,
  parts: readonly CreationPartRef[],
  missing: readonly CreationPartRef[],
  at: Date,
  beforeSql: () => Promise<void>,
) {
  const numbered = parts.map((part) => {
      if (!('rev' in part)) throw new LearningConflictError()
      return { hash: part.hash, bytes: part.bytes, rev: part.rev }
    }),
    ticket = buildLessonCreationTicket(origin, revision, numbered, missing, at),
    request = origin.request,
    owner = learningSubjectCoordinates(origin.context.identity),
    ticketHash = lessonCreationHash(ticket)
  if (!request) throw new LearningConflictError()
  await beforeSql()
  await tx.insert(table).values({
    subjectKind: origin.context.identity.kind,
    subjectId: owner.userId,
    creatorAccountSnapshotId: owner.accountId,
    authCreatedAt: origin.context.generationCreatedAt,
    operationId: ticket.operationId,
    tool: ticket.tool,
    blockId: ticket.blockId,
    revision,
    request,
    requestHash: ticket.requestHash,
    ticket,
    ticketHash,
    acceptedAt: at,
    expiresAt: new Date(ticket.expiresAt),
  })
  return { request, ticket, ticketHash, ack: null }
}
export async function finishLessonCreationIntent(
  tx: Tx,
  context: AuthorizedLessonCreationContext,
  stored: StoredLessonCreationIntent,
  proofHash: string,
  item: CreationSummary,
  beforeSql: () => Promise<void>,
) {
  const ack = lessonCreationAck(stored.ticket, stored.ticketHash, proofHash, item)
  await beforeSql()
  const updated = await tx
    .update(table)
    .set({ ack, ackHash: lessonCreationHash(ack), proofHash })
    .where(
      and(
        where(context, stored.ticket.operationId),
        eq(table.ticketHash, stored.ticketHash),
        isNull(table.ack),
      ),
    )
    .returning({ id: table.operationId })
  if (updated.length !== 1) throw new LearningConflictError()
  context.assertCurrent()
  return ack
}
