import {
  CREATION_UPLOAD_URL_TTL_SECONDS,
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  NumberedCreationAcceptanceSchema,
  type NumberedCreationAck,
  NumberedCreationAckSchema,
  type NumberedCreationProof,
  NumberedCreationProofSchema,
  type NumberedCreationRequest,
  NumberedCreationRequestSchema,
  type NumberedCreationTicket,
  NumberedCreationTicketSchema,
} from '@sistemazero/core/creations/numbered-intent'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, getTableColumns, isNull, sql } from 'drizzle-orm'
import type { CreationPartRef, CreationSummary } from '../../../domain/creations/creation'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { CreationUploadInput } from '../../../domain/ports/creations-repository.port'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { numberedCreationIntents as table } from './numbered-creation-intent.schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export const numberedHash = (value: unknown) => sha256Hex(canonicalJson(value))
export function numberedRequest(input: CreationUploadInput): NumberedCreationRequest {
  return NumberedCreationRequestSchema.parse({
    acceptance: NumberedCreationAcceptanceSchema.parse(input.numberedIntent),
    limits: input.limits,
    tool: input.tool,
    itemId: input.itemId,
    baseRevision: input.baseRevision,
    name: input.name,
    kind: input.kind,
    itemUpdatedAt: input.itemUpdatedAt.toISOString(),
    bytes: input.bytes,
    formatVersion: input.formatVersion ?? 1,
    maxReadFormatVersion: input.maxReadFormatVersion ?? null,
    thumbSha256: numberedHash(input.thumb),
    contentFingerprint: input.contentFingerprint ?? null,
    parts: (input.parts ?? []).map((p) => ({
      hash: p.hash,
      bytes: p.bytes ?? null,
      upload: p.upload === true,
    })),
  })
}
function where(context: LearningCreationContext, operationId: string) {
  const identity = context.identity,
    owner = learningSubjectCoordinates(identity)
  return and(
    eq(table.subjectKind, identity.kind),
    eq(table.subjectId, owner.userId),
    eq(table.operationId, operationId),
  )
}
export async function readNumberedIntent(
  tx: Tx,
  context: LearningCreationContext,
  operationId: string,
  budget: () => Promise<void>,
) {
  await budget()
  const [row] = await tx
    .select({
      ...getTableColumns(table),
      authUTC6: sql<string>`to_char(${table.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(table)
    .where(where(context, operationId))
    .limit(1)
  if (!row) return null
  const ticket = NumberedCreationTicketSchema.parse(row.ticket),
    request = NumberedCreationRequestSchema.parse(row.request),
    owner = learningSubjectCoordinates(context.identity)
  const dates = [ticket.acceptedAt, ticket.expiresAt].map(Date.parse)
  if (
    numberedHash(ticket) !== row.ticketHash ||
    numberedHash(request) !== row.requestHash ||
    ticket.requestHash !== row.requestHash ||
    ticket.operationId !== operationId ||
    canonicalJson(ticket.identity) !== canonicalJson(context.identity) ||
    ticket.authCreatedAtUTC6 !== context.authCreatedAtUTC6 ||
    row.authUTC6 !== context.authCreatedAtUTC6 ||
    row.creatorAccountSnapshotId !== owner.accountId ||
    row.tool !== ticket.tool ||
    row.itemId !== ticket.itemId ||
    row.revision !== ticket.revision ||
    row.acceptedAt.getTime() !== dates[0] ||
    row.expiresAt.getTime() !== dates[1] ||
    request.acceptance.operationId !== operationId ||
    request.tool !== ticket.tool ||
    request.itemId !== ticket.itemId ||
    request.baseRevision !== ticket.baseRevision ||
    request.acceptance.gzipSha256 !== ticket.gzipSha256 ||
    request.bytes !== ticket.manifestBytes ||
    canonicalJson({
      name: request.name,
      kind: request.kind,
      itemUpdatedAt: request.itemUpdatedAt,
      formatVersion: request.formatVersion,
      maxReadFormatVersion: request.maxReadFormatVersion,
      thumbSha256: request.thumbSha256,
      contentFingerprint: request.contentFingerprint,
    }) !== canonicalJson(ticket.metadata) ||
    request.acceptance.parts.length !== ticket.parts.length ||
    ticket.parts.length !== request.parts.length ||
    ticket.parts.some(
      (p, i) =>
        p.hash !== request.parts[i]?.hash ||
        p.gzipSha256 !== request.acceptance.parts.find((a) => a.hash === p.hash)?.gzipSha256,
    )
  )
    throw new LearningConflictError()
  const audience = learningAudience(context.identity.kind)
  if (
    ticket.storageKey !==
      canonicalCreationObjectKey(
        context.identity,
        creationStorageKey(owner.userId, ticket.tool, ticket.itemId, ticket.revision, audience),
      ) ||
    ticket.parts.some(
      (p) =>
        p.storageKey !==
        canonicalCreationObjectKey(
          context.identity,
          creationPartStorageKey(owner.userId, ticket.tool, ticket.itemId, p.hash, p.rev, audience),
        ),
    )
  )
    throw new LearningConflictError()
  let ack: NumberedCreationAck | null = null
  if (row.ack !== null) {
    ack = NumberedCreationAckSchema.parse(row.ack)
    if (
      numberedHash(ack) !== row.ackHash ||
      ack.operationId !== operationId ||
      ack.ticketHash !== row.ticketHash ||
      ack.proofHash !== row.proofHash ||
      ack.item.tool !== ticket.tool ||
      ack.item.itemId !== ticket.itemId ||
      ack.item.revision !== ticket.revision ||
      ack.item.bytes !== ticket.totalBytes ||
      ack.item.formatVersion !== ticket.metadata.formatVersion
    )
      throw new LearningConflictError()
  } else if (row.ackHash !== null || row.proofHash !== null) throw new LearningConflictError()
  return { ticket, request, ticketHash: row.ticketHash, ack }
}
export async function acceptNumberedIntent(
  tx: Tx,
  context: LearningCreationContext,
  input: CreationUploadInput,
  revision: number,
  parts: readonly CreationPartRef[],
  missing: readonly CreationPartRef[],
  at: Date,
  budget: () => Promise<void>,
) {
  const request = numberedRequest(input),
    owner = learningSubjectCoordinates(context.identity),
    audience = learningAudience(context.identity.kind),
    declarations = request.acceptance.parts,
    declared = new Map(declarations.map((p) => [p.hash, p.gzipSha256])),
    missingHashes = new Set(missing.map((p) => p.hash))
  if (
    declarations.length !== parts.length ||
    parts.some((p) => !('rev' in p) || !declared.has(p.hash))
  )
    throw new LearningConflictError()
  const ticket = NumberedCreationTicketSchema.parse({
    protocol: 'numbered-creation-intent-v1',
    operationId: request.acceptance.operationId,
    identity: context.identity,
    authCreatedAtUTC6: context.authCreatedAtUTC6,
    requestHash: numberedHash(request),
    acceptedAt: at.toISOString(),
    expiresAt: new Date(at.getTime() + CREATION_UPLOAD_URL_TTL_SECONDS * 1000).toISOString(),
    tool: request.tool,
    itemId: request.itemId,
    baseRevision: request.baseRevision,
    revision,
    storageKey: canonicalCreationObjectKey(
      context.identity,
      creationStorageKey(owner.userId, request.tool, request.itemId, revision, audience),
    ),
    manifestBytes: request.bytes,
    totalBytes: request.bytes + parts.reduce((sum, p) => sum + p.bytes, 0),
    gzipSha256: request.acceptance.gzipSha256,
    metadata: {
      name: request.name,
      kind: request.kind,
      itemUpdatedAt: request.itemUpdatedAt,
      formatVersion: request.formatVersion,
      maxReadFormatVersion: request.maxReadFormatVersion,
      thumbSha256: request.thumbSha256,
      contentFingerprint: request.contentFingerprint,
    },
    parts: parts.map((p) => {
      if (!('rev' in p)) throw new LearningConflictError()
      return {
        ...p,
        gzipSha256: declared.get(p.hash),
        upload: missingHashes.has(p.hash),
        storageKey: canonicalCreationObjectKey(
          context.identity,
          creationPartStorageKey(
            owner.userId,
            request.tool,
            request.itemId,
            p.hash,
            p.rev,
            audience,
          ),
        ),
      }
    }),
  })
  // A derivação das partes usa o helper único, conferido também na leitura.
  const ticketHash = numberedHash(ticket)
  await budget()
  await tx.insert(table).values({
    subjectKind: context.identity.kind,
    subjectId: owner.userId,
    creatorAccountSnapshotId: owner.accountId,
    authCreatedAt: context.authCreatedAtUTC6,
    operationId: ticket.operationId,
    tool: ticket.tool,
    itemId: ticket.itemId,
    revision,
    request,
    requestHash: ticket.requestHash,
    ticket,
    ticketHash,
    acceptedAt: at,
    expiresAt: new Date(ticket.expiresAt),
  })
  return { ticket, ticketHash }
}
export function verifyNumberedProof(
  input: unknown,
  stored: NonNullable<Awaited<ReturnType<typeof readNumberedIntent>>>,
) {
  const proof = NumberedCreationProofSchema.parse(input),
    ticket = stored.ticket
  if (
    proof.operationId !== ticket.operationId ||
    proof.ticketHash !== stored.ticketHash ||
    proof.gzipSha256 !== ticket.gzipSha256 ||
    proof.manifestBytes !== ticket.manifestBytes ||
    proof.verifiedFormatVersion !== ticket.metadata.formatVersion ||
    proof.parts.length !== ticket.parts.length ||
    ticket.parts.some(
      (p, i) =>
        proof.parts[i]?.hash !== p.hash ||
        proof.parts[i]?.gzipSha256 !== p.gzipSha256 ||
        proof.parts[i]?.bytes !== p.bytes,
    )
  )
    throw new LearningConflictError()
  return { proof, proofHash: numberedHash(proof) }
}
export function numberedAckItem(ack: NumberedCreationAck): CreationSummary {
  return {
    ...ack.item,
    itemUpdatedAt: new Date(ack.item.itemUpdatedAt),
    syncedAt: new Date(ack.item.syncedAt),
  }
}
export async function finishNumberedIntent(
  tx: Tx,
  context: LearningCreationContext,
  ticket: NumberedCreationTicket,
  ticketHash: string,
  proof: NumberedCreationProof,
  item: CreationSummary,
  budget: () => Promise<void>,
) {
  const ack = NumberedCreationAckSchema.parse({
    operationId: ticket.operationId,
    ticketHash,
    proofHash: numberedHash(proof),
    item: {
      ...item,
      itemUpdatedAt: item.itemUpdatedAt.toISOString(),
      syncedAt: item.syncedAt.toISOString(),
    },
  })
  await budget()
  const rows = await tx
    .update(table)
    .set({ ack, ackHash: numberedHash(ack), proofHash: ack.proofHash })
    .where(and(where(context, ticket.operationId), isNull(table.ack)))
    .returning({ id: table.operationId })
  if (rows.length !== 1) throw new LearningConflictError()
  return ack
}
