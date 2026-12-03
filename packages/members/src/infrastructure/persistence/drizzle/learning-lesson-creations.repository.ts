import { CREATION_LIMITS, canonicalJson } from '@sistemazero/core/creations'
import {
  type LessonCreationProof,
  LessonCreationProofSchema,
  type LessonCreationRequest,
  LessonCreationRequestSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { z } from 'zod'
import { AuthorizedLessonCreationContext } from '../../../domain/creations/lesson-creation-context'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { CreationListCursor } from '../../../domain/ports/creations-repository.port'
import type {
  LearningLessonCreationsRepository,
  LessonCreationRetirementEffect,
} from '../../../domain/ports/learning-lesson-creations-repository.port'
import { canonicalLessonCreationStore } from './creations.repository'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'

/** Prepared adapter only. Uses the existing quota/index/CAS engine and never reads the V1 source. */
export class DrizzleLearningLessonCreationsRepository implements LearningLessonCreationsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private store(
    context: AuthorizedLessonCreationContext,
    operation: AuthorizedLessonCreationContext['selection']['operation'],
    protocol?: { request: LessonCreationRequest } | { proof: LessonCreationProof },
  ) {
    if (
      !(context instanceof AuthorizedLessonCreationContext) ||
      context.selection.operation !== operation
    )
      throw new LearningConflictError()
    context.assertCurrent()
    return {
      store: canonicalLessonCreationStore(this.db, context, this.clock, protocol),
      owner: learningSubjectCoordinates(context.identity),
      at: new Date(context.assertCurrent()),
    }
  }
  private retirement(context: AuthorizedLessonCreationContext): LessonCreationRetirementEffect {
    return {
      source: 'lesson_creation_objects_v1',
      identity: structuredClone(context.identity),
      generationCreatedAt: context.generationCreatedAt,
      tool: context.selection.tool,
      blockId: context.selection.blockId,
    }
  }
  list(
    context: AuthorizedLessonCreationContext,
    input: { limit: number; cursor?: CreationListCursor },
  ) {
    const query = structuredClone(input),
      { store, owner } = this.store(context, 'read_own')
    z.number().int().min(1).max(500).parse(query.limit)
    return store.listPage(owner.userId, context.selection.tool, query)
  }
  get(context: AuthorizedLessonCreationContext) {
    const { store, owner } = this.store(context, context.selection.operation)
    if (context.selection.operation !== 'read_own' && context.selection.operation !== 'export_own')
      throw new LearningConflictError()
    return store.get(owner.userId, context.selection.tool, context.selection.blockId)
  }
  usage(context: AuthorizedLessonCreationContext) {
    const { store, owner } = this.store(context, 'read_own')
    return store.usage(owner.userId)
  }
  async reserve(context: AuthorizedLessonCreationContext, input: LessonCreationRequest) {
    const request = LessonCreationRequestSchema.parse(input),
      { store, owner, at } = this.store(context, 'reserve', { request })
    const limits = {
      maxItemBytes: CREATION_LIMITS.maxItemBytes,
      maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
      maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
    }
    if (canonicalJson(request.limits) !== canonicalJson(limits)) throw new LearningConflictError()
    const reservation = await store.reserveUpload({
      ...owner,
      tool: request.tool,
      itemId: request.blockId,
      now: at,
      name: request.name,
      kind: request.kind,
      itemUpdatedAt: new Date(request.itemUpdatedAt),
      bytes: request.bytes,
      thumb: request.thumb,
      baseRevision: request.baseRevision,
      formatVersion: request.formatVersion,
      maxReadFormatVersion: request.maxReadFormatVersion ?? undefined,
      contentFingerprint: request.contentFingerprint,
      limits,
      parts: request.parts.map(({ hash, bytes, upload }) => ({
        hash,
        bytes,
        ...(upload ? { upload: true as const } : {}),
      })),
    })
    return {
      reservation,
      intent: reservation.ok ? await store.getLessonIntent(request.operationId) : null,
    }
  }
  intent(context: AuthorizedLessonCreationContext, input: { operationId: string }) {
    const operationId = z.uuid().parse(input.operationId),
      { store } = this.store(context, 'inspect_accepted')
    return store.getLessonIntent(operationId)
  }
  async confirm(context: AuthorizedLessonCreationContext, input: LessonCreationProof) {
    const proof = LessonCreationProofSchema.parse(input),
      { store, owner, at } = this.store(context, 'confirm_accepted', { proof }),
      intent = await store.getLessonIntent(proof.operationId)
    if (intent.state !== 'pending' && intent.state !== 'committed')
      throw new LearningConflictError()
    const revision = intent.state === 'pending' ? intent.ticket.revision : intent.ack.item.revision,
      result = await store.commit({
        userId: owner.userId,
        tool: context.selection.tool,
        itemId: context.selection.blockId,
        revision,
        storageRef: intent.state === 'pending' ? intent.ticket.storageKey : '',
        now: at,
        limits: {
          maxItemBytes: CREATION_LIMITS.maxItemBytes,
          maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
          maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
        },
        uploadedParts: proof.parts.map((p) => p.hash),
        verifiedPartHashes: proof.parts.map((p) => p.hash),
        verifiedFormatVersion: proof.verifiedFormatVersion,
      })
    return {
      result,
      intent: result.ok ? await store.getLessonIntent(proof.operationId) : null,
      retirement: result.ok && !result.alreadyCommitted ? this.retirement(context) : null,
    }
  }
  async remove(
    context: AuthorizedLessonCreationContext,
    input: { baseRevision: number; maxFormatVersion: number },
  ) {
    const command = z
        .strictObject({
          baseRevision: z.number().int().nonnegative(),
          maxFormatVersion: z.number().int().positive(),
        })
        .parse(input),
      { store, owner, at } = this.store(context, 'remove_own'),
      result = await store.softDelete(
        owner.userId,
        context.selection.tool,
        context.selection.blockId,
        command.baseRevision,
        at,
        command.maxFormatVersion,
      )
    return { result, retirement: result.ok ? this.retirement(context) : null }
  }
}
