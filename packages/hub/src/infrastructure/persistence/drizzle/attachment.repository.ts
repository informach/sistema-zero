import { and, eq, inArray } from 'drizzle-orm'
import type { Attachment } from '../../../domain/attachment/attachment'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  HubSubjectClassificationRequiredError,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import type {
  AttachmentRepository,
  CreateAttachmentInput,
} from '../../../domain/ports/attachment-repository.port'
import type { Database } from './db'
import {
  readGeneralContentSubject,
  recordGeneralContentSubject,
  requireGeneralContentSubject,
  withGeneralHubOperation,
} from './general-subject-context'
import { type AttachmentRow, attachments } from './schema'

function toDomain(r: AttachmentRow): Attachment {
  return {
    id: r.id,
    ownerId: r.ownerId,
    threadId: r.threadId,
    commentId: r.commentId,
    kind: r.kind,
    storageRef: r.storageRef,
    mime: r.mime,
    sizeBytes: Number(r.sizeBytes),
    width: r.width,
    height: r.height,
    durationSeconds: r.durationSeconds,
    originalName: r.originalName,
    status: r.status,
    createdAt: r.createdAt,
  }
}

export class DrizzleAttachmentRepository implements AttachmentRepository {
  constructor(
    private readonly db: Database,
    private readonly readContext?: HubActorIdentityContext,
  ) {}

  async create(input: CreateAttachmentInput): Promise<Attachment> {
    return withGeneralHubOperation(this.db, input.context, input.ownerId, async (scope) => {
      await scope.budget()
      const [row] = await scope.tx
        .insert(attachments)
        .values({
          id: input.id,
          ownerId: input.ownerId,
          threadId: null,
          commentId: null,
          kind: input.kind,
          storageRef: input.storageRef,
          mime: input.mime,
          sizeBytes: input.sizeBytes,
          originalName: input.originalName,
          status: 'pending_upload',
          createdAt: input.now,
        })
        .returning()
      if (!row) throw new HubSubjectClassificationRequiredError()
      await recordGeneralContentSubject(scope, { kind: 'attachment', id: row.id }, input.now)
      return { ...toDomain(row), ownerSubject: scope.subject }
    })
  }

  async findById(id: string, context?: HubActorIdentityContext): Promise<Attachment | null> {
    return withGeneralHubOperation(
      this.db,
      context ?? this.readContext,
      undefined,
      async (scope) => {
        await scope.budget()
        const [row] = await scope.tx
          .select()
          .from(attachments)
          .where(eq(attachments.id, id))
          .limit(1)
        if (!row) return null
        await scope.budget()
        const subject = await readGeneralContentSubject(scope.tx, {
          kind: 'attachment',
          id: row.id,
        })
        if (subject && subject.subjectId !== row.ownerId)
          throw new HubSubjectClassificationRequiredError()
        return { ...toDomain(row), ownerSubject: subject }
      },
    )
  }

  async findOwnedPending(
    ownerId: string,
    ids: string[],
    context?: HubActorIdentityContext,
  ): Promise<Attachment[]> {
    return withGeneralHubOperation(this.db, context, ownerId, async (scope) => {
      if (!ids.length) return []
      await scope.budget()
      const rows = await scope.tx
        .select()
        .from(attachments)
        .where(
          and(
            eq(attachments.ownerId, ownerId),
            eq(attachments.status, 'pending_upload'),
            inArray(attachments.id, ids),
          ),
        )
      for (const row of rows)
        await requireGeneralContentSubject(
          scope.tx,
          { kind: 'attachment', id: row.id },
          scope.subject,
        )
      return rows.map((row) => ({ ...toDomain(row), ownerSubject: scope.subject }))
    })
  }

  async listByThreadIds(
    threadIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Attachment[]>> {
    return withGeneralHubOperation(
      this.db,
      context ?? this.readContext,
      undefined,
      async (scope) => {
        const result = new Map<string, Attachment[]>()
        if (threadIds.length === 0) return result
        await scope.budget()
        const rows = await scope.tx
          .select()
          .from(attachments)
          .where(and(inArray(attachments.threadId, threadIds), eq(attachments.status, 'ready')))
          .orderBy(attachments.createdAt)
        for (const r of rows) {
          if (!r.threadId) continue
          const list = result.get(r.threadId) ?? []
          list.push(toDomain(r))
          result.set(r.threadId, list)
        }
        return result
      },
    )
  }

  async listByCommentIds(
    commentIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Attachment[]>> {
    return withGeneralHubOperation(
      this.db,
      context ?? this.readContext,
      undefined,
      async (scope) => {
        const result = new Map<string, Attachment[]>()
        if (commentIds.length === 0) return result
        await scope.budget()
        const rows = await scope.tx
          .select()
          .from(attachments)
          .where(and(inArray(attachments.commentId, commentIds), eq(attachments.status, 'ready')))
          .orderBy(attachments.createdAt)
        for (const r of rows) {
          if (!r.commentId) continue
          const list = result.get(r.commentId) ?? []
          list.push(toDomain(r))
          result.set(r.commentId, list)
        }
        return result
      },
    )
  }
}
