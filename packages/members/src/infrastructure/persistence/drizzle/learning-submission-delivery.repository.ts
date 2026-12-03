import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { studioSubmittedEvents } from '../../../domain/gamification/learning-awards'
import { deterministicSourceId } from '../../../domain/gamification/source-id'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import { LearningSubmissionCommandSchema } from '../../../domain/learning/submission-command'
import type {
  LearningSubmissionDeliveryCommand,
  LearningSubmissionDeliveryRepository,
} from '../../../domain/ports/learning-submission-delivery-repository.port'
import type { SaveLearningSubmission } from '../../../domain/ports/learning-submission-repository.port'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { awardLearningEvents } from './learning-award'
import {
  postLearningConversationInTransaction,
  readAcceptedLearningConversationMessage,
} from './learning-conversation.repository'
import { withLearningLessonRead, withLearningLessonWrite } from './learning-lesson-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  captureLearningSubmission,
  readAcceptedLearningSubmissionReceipt,
  saveLearningSubmissionInTransaction,
} from './learning-submission.repository'
import { assertLearningSubmissionSource } from './learning-submission-source'
import { withPrivateLearningStorage } from './private-learning-storage'
import { lessonEvidence, lessons } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const markerSchema = z.strictObject({
  version: z.literal(1),
  kind: z.enum(['studio', 'pinta', 'molda']),
  scope: z.strictObject({ audience: z.enum(['kids', 'adult']), scopeKey: z.literal('profile') }),
  noteMessageId: IdentityUuidSchema.nullable(),
})
const noteId = (id: string) =>
  deterministicSourceId('4a250e86-0c7b-4a2e-8f07-b3a12715e5b6', `native-delivery:${id}`)
function noteCommand(command: SaveLearningSubmission) {
  return {
    id: noteId(command.id),
    target: {
      kind: 'context' as const,
      contextType: 'studio_submission' as const,
      contextRef: command.blockId,
    },
    body: command.message ?? '',
    spoken: command.messageSpoken,
    authorName: null,
    helpContext: null,
  }
}
function identity(context: LearningStorageContext) {
  return context.kind === 'adult_account'
    ? { kind: context.kind, accountId: context.accountId }
    : context.scope.identity
}

/** An ordinary storage receipt cannot stand in for the composite delivery's immutable confirmation. */
async function readDeliveryReceipt(
  tx: Transaction,
  context: LearningStorageContext,
  command: SaveLearningSubmission,
  kind: LearningSubmissionDeliveryCommand['kind'],
) {
  const subject = identity(context),
    receipt = await readAcceptedLearningSubmissionReceipt(
      tx,
      learningSubjectCoordinates(subject),
      command,
    )
  if (!receipt) return null
  const [row] = await tx
    .select({ payload: lessonEvidence.payload })
    .from(lessonEvidence)
    .where(eq(lessonEvidence.id, command.id))
  if (!row?.payload || typeof row.payload !== 'object' || !('delivery' in row.payload))
    throw new LearningConflictError()
  const parsed = markerSchema.safeParse(row.payload.delivery)
  if (
    !parsed.success ||
    parsed.data.kind !== kind ||
    (context.kind === 'learner_profile' && parsed.data.scope.audience !== 'kids') ||
    parsed.data.noteMessageId !== (command.message ? noteId(command.id) : null)
  )
    throw new LearningConflictError()
  if (
    command.message &&
    !(await readAcceptedLearningConversationMessage(
      tx,
      subject,
      parsed.data.scope,
      noteCommand(command),
    ))
  )
    throw new LearningConflictError()
  return receipt
}

/** No job or fabricated session: submission, note, evidence and composite marker commit together. */
export class DrizzleLearningSubmissionDeliveryRepository
  implements LearningSubmissionDeliveryRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async lookup(
    contextInput: LearningStorageContext,
    input: Parameters<LearningSubmissionDeliveryRepository['lookup']>[1],
  ) {
    const context = LearningStorageContextSchema.parse(contextInput),
      query = z
        .strictObject({
          id: IdentityUuidSchema,
          lessonId: IdentityUuidSchema,
          blockId: IdentityUuidSchema,
          revision: z.string().min(1),
          kind: markerSchema.shape.kind.optional(),
        })
        .parse(input)
    return withPrivateLearningStorage(() =>
      withLearningLessonRead(this.db, context, query.lessonId, this.clock, async (tx, owner) => {
        await assertCanonicalConversationSource(tx)
        const [row] = await tx.select().from(lessonEvidence).where(eq(lessonEvidence.id, query.id))
        if (!row) return null
        if (
          row.userId !== owner.userId ||
          row.accountId !== owner.accountId ||
          row.lessonId !== query.lessonId ||
          row.blockId !== query.blockId ||
          row.kind !== 'studio' ||
          row.revision !== query.revision
        )
          throw new LearningConflictError()
        const envelope = z
          .object({
            project: z.unknown(),
            delivery: markerSchema,
            receipt: z.strictObject({
              message: z.string().nullable(),
              messageSpoken: z.boolean(),
              contentFingerprint: z.string().nullable(),
            }),
          })
          .safeParse(row.payload)
        if (!envelope.success) throw new LearningConflictError()
        const kind = envelope.data.delivery.kind
        if (query.kind !== undefined && query.kind !== kind) throw new LearningConflictError()
        const command = LearningSubmissionCommandSchema.parse({
            id: query.id,
            lessonId: query.lessonId,
            blockId: query.blockId,
            revision: query.revision,
            project: envelope.data.project,
            ...envelope.data.receipt,
          }),
          receipt = await readDeliveryReceipt(tx, context, command, kind)
        if (!receipt) throw new LearningConflictError()
        return { command: { ...command, kind }, submittedAt: receipt.submittedAt }
      }),
    )
  }
  async findReceipt(
    contextInput: LearningStorageContext,
    input: LearningSubmissionDeliveryCommand,
  ) {
    const { kind: kindInput, ...body } = input,
      kind = markerSchema.shape.kind.parse(kindInput)
    const context = LearningStorageContextSchema.parse(contextInput),
      { command } = captureLearningSubmission(body)
    return withPrivateLearningStorage(() =>
      withLearningLessonRead(this.db, context, command.lessonId, this.clock, async (tx) => {
        await assertCanonicalConversationSource(tx)
        return readDeliveryReceipt(tx, context, command, kind)
      }),
    )
  }
  async deliver(
    contextInput: LearningStorageContext,
    input: LearningSubmissionDeliveryCommand,
    publication: LearningLessonPublication,
  ) {
    const { kind: kindInput, ...body } = input,
      kind = markerSchema.shape.kind.parse(kindInput)
    const context = LearningStorageContextSchema.parse(contextInput),
      captured = captureLearningSubmission(body),
      { command } = captured,
      expected = LearningLessonPublicationSchema.parse(publication)
    return withPrivateLearningStorage(() =>
      withLearningLessonWrite(
        this.db,
        context,
        command.lessonId,
        this.clock,
        async (tx, owner, at, course) => {
          await assertCanonicalConversationSource(tx)
          const previous = await readDeliveryReceipt(tx, context, command, kind)
          if (previous) return previous
          await assertLearningSubmissionSource(tx, identity(context), { ...command, kind })
          const receipt = await saveLearningSubmissionInTransaction(
              tx,
              owner,
              at,
              course,
              captured,
              expected,
              this.clock,
            ),
            scope = { audience: course.audience, scopeKey: 'profile' },
            marker = markerSchema.parse({
              version: 1,
              kind,
              scope,
              noteMessageId: command.message ? noteId(command.id) : null,
            })
          if (command.message) {
            const [lesson] = await tx
              .select({ title: lessons.title })
              .from(lessons)
              .where(eq(lessons.id, command.lessonId))
            await postLearningConversationInTransaction(
              tx,
              identity(context),
              scope,
              noteCommand(command),
              { courseId: course.id, lessonId: command.lessonId, title: lesson?.title ?? null },
              at,
            )
          }
          const changed = await tx
            .update(lessonEvidence)
            .set({
              payload: sql`jsonb_set(${lessonEvidence.payload}, '{delivery}', ${JSON.stringify(marker)}::jsonb, true)`,
            })
            .where(eq(lessonEvidence.id, command.id))
            .returning({ id: lessonEvidence.id })
          if (changed.length !== 1) throw new LearningConflictError()
          await awardLearningEvents(
            tx,
            identity(context),
            course.learner === 'parents' ? [] : studioSubmittedEvents(command.blockId),
            at,
          )
          return receipt
        },
      ),
    )
  }
}
