import {
  CREATION_UPLOAD_URL_TTL_SECONDS,
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
} from '@sistemazero/core/creations'
import {
  canonicalLessonCreationObjectKey,
  type LessonCreationAck,
  LessonCreationAckSchema,
  type LessonCreationProof,
  LessonCreationProofSchema,
  type LessonCreationPublication,
  type LessonCreationRequest,
  LessonCreationRequestSchema,
  type LessonCreationTicket,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningConflictError } from '../learning/learning.errors'
import type { CreationSummary } from './creation'
import { AuthorizedLessonCreationContext } from './lesson-creation-context'

export const lessonCreationHash = (value: unknown) => sha256Hex(canonicalJson(value))
export function lessonCreationPublication(
  context: AuthorizedLessonCreationContext,
): LessonCreationPublication {
  const c = context.curriculum
  if (!c) throw new LearningConflictError()
  return {
    courseId: c.courseId,
    courseVersion: c.courseVersion,
    lessonId: c.lessonId,
    blockId: c.blockId,
    blockRevision: c.blockRevision,
    publicationHash: lessonCreationHash(c.publication),
  }
}

/** The constructor accepts only the nominal operation qualified by the actual lesson source. */
export class LessonCreationStoreOrigin {
  readonly kind = 'lesson_draft'
  #context: AuthorizedLessonCreationContext
  #request: LessonCreationRequest | null
  #proof: LessonCreationProof | null
  constructor(
    context: AuthorizedLessonCreationContext,
    protocol?: { request: LessonCreationRequest } | { proof: LessonCreationProof },
  ) {
    if (!(context instanceof AuthorizedLessonCreationContext)) throw new LearningConflictError()
    context.assertCurrent()
    this.#context = context
    this.#request =
      protocol && 'request' in protocol ? LessonCreationRequestSchema.parse(protocol.request) : null
    this.#proof =
      protocol && 'proof' in protocol ? LessonCreationProofSchema.parse(protocol.proof) : null
    if (
      (context.selection.operation === 'reserve') !== (this.#request !== null) ||
      (context.selection.operation === 'confirm_accepted') !== (this.#proof !== null) ||
      (this.#request &&
        (this.#request.tool !== context.selection.tool ||
          this.#request.blockId !== context.selection.blockId))
    )
      throw new LearningConflictError()
    context.creationContext(context.selection.operation)
  }
  get context() {
    return this.#context
  }
  get request() {
    return this.#request ? structuredClone(this.#request) : null
  }
  get proof() {
    return this.#proof ? structuredClone(this.#proof) : null
  }
  assertCurrent() {
    return this.#context.assertCurrent()
  }
}

export function buildLessonCreationTicket(
  origin: LessonCreationStoreOrigin,
  revision: number,
  parts: readonly { hash: string; bytes: number; rev: number }[],
  missing: readonly { hash: string }[],
  at: Date,
): LessonCreationTicket {
  const context = origin.context,
    request = origin.request
  if (!request) throw new LearningConflictError()
  origin.assertCurrent()
  const identity = context.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    audience = identity.kind === 'adult_account' ? 'adult' : 'kids',
    key = (physical: string) =>
      canonicalLessonCreationObjectKey(identity, context.generationCreatedAt, physical),
    physical = creationStorageKey(id, request.tool, request.blockId, revision, audience),
    storageKey = key(physical),
    declarations = new Map(request.parts.map((p) => [p.hash, p])),
    missingHashes = new Set(missing.map((p) => p.hash))
  if (
    declarations.size !== parts.length ||
    parts.some((p) => !declarations.has(p.hash) || p.bytes !== declarations.get(p.hash)?.bytes)
  )
    throw new LearningConflictError()
  return LessonCreationTicketSchema.parse({
    protocol: 'lesson-creation-intent-v1',
    operationId: request.operationId,
    identity,
    generationCreatedAt: context.generationCreatedAt,
    requestHash: lessonCreationHash(request),
    curriculum: lessonCreationPublication(context),
    tool: request.tool,
    blockId: request.blockId,
    baseRevision: request.baseRevision,
    revision,
    acceptedAt: at.toISOString(),
    expiresAt: new Date(at.getTime() + CREATION_UPLOAD_URL_TTL_SECONDS * 1000).toISOString(),
    encoding: request.encoding,
    storageKey,
    uploadKey:
      request.tool === 'lesson-pinta'
        ? key(physical.replace(/\.json\.gz$/, '.upload.gz'))
        : storageKey,
    manifestBytes: request.bytes,
    totalBytes: request.bytes + parts.reduce((n, p) => n + p.bytes, 0),
    gzipSha256: request.gzipSha256,
    parts: parts.map((p) => ({
      ...p,
      gzipSha256: declarations.get(p.hash)?.gzipSha256,
      storageKey: key(
        creationPartStorageKey(id, request.tool, request.blockId, p.hash, p.rev, audience),
      ),
      upload: missingHashes.has(p.hash),
    })),
  })
}

export function verifyLessonCreationProof(
  input: unknown,
  ticket: LessonCreationTicket,
  ticketHash: string,
  request: LessonCreationRequest,
) {
  const proof = LessonCreationProofSchema.parse(input)
  if (
    lessonCreationHash(ticket) !== ticketHash ||
    ticket.requestHash !== lessonCreationHash(request) ||
    proof.operationId !== ticket.operationId ||
    proof.ticketHash !== ticketHash ||
    proof.gzipSha256 !== ticket.gzipSha256 ||
    proof.manifestBytes !== ticket.manifestBytes ||
    proof.verifiedFormatVersion !== request.formatVersion ||
    canonicalJson(proof.parts) !==
      canonicalJson(
        ticket.parts.map(({ hash, gzipSha256, bytes }) => ({ hash, gzipSha256, bytes })),
      )
  )
    throw new LearningConflictError()
  return { proof, proofHash: lessonCreationHash(proof) }
}
export function lessonCreationAck(
  ticket: LessonCreationTicket,
  ticketHash: string,
  proofHash: string,
  item: CreationSummary,
): LessonCreationAck {
  return LessonCreationAckSchema.parse({
    operationId: ticket.operationId,
    ticketHash,
    proofHash,
    item: {
      tool: item.tool,
      itemId: item.itemId,
      name: item.name,
      kind: item.kind,
      itemUpdatedAt: item.itemUpdatedAt.toISOString(),
      revision: item.revision,
      formatVersion: item.formatVersion,
      bytes: item.bytes,
      thumb: item.thumb,
      syncedAt: item.syncedAt.toISOString(),
      contentFingerprint: item.contentFingerprint,
    },
  })
}
