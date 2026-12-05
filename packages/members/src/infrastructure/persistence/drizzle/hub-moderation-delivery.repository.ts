import {
  type HubModerationDeliveryReceipt,
  HubModerationDeliveryReceiptSchema,
  type HubModerationDeliveryRequest,
  HubModerationDeliveryRequestSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import {
  clubeContributionEvents,
  muralCommentEvents,
} from '../../../domain/gamification/moderation-awards'
import {
  type AcceptedHubModerationScope,
  HubModerationDeliveryConflictError,
  HubModerationDeliveryUnavailableError,
} from '../../../domain/learning/hub-moderation-delivery'
import type { HubModerationDeliveryRepository } from '../../../domain/ports/hub-moderation-delivery.port'
import type { InternalDeliveryReadWindow } from '../../../domain/ports/learning-event-delivery-lifecycle.port'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { hubModerationDeliveryReceipts as receipts } from './hub-moderation-delivery.schema'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
import { awardLearningEvents } from './learning-award'
import { canonicalLearnerProfiles } from './schema'
import { appendAcceptedMuralMessage } from './staff-conversation.repository'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
function receiptView(row: typeof receipts.$inferSelect, request: HubModerationDeliveryRequest) {
  const receipt = HubModerationDeliveryReceiptSchema.parse(row.receipt)
  if (
    receipt.request.deliveryId !== row.deliveryId ||
    receipt.request.payloadHash !== row.payloadHash ||
    receipt.sourceHash !== row.sourceHash ||
    receipt.subject.subjectKind !== row.subjectKind ||
    receipt.subject.subjectId !== row.subjectId ||
    receipt.subject.creatorAccountSnapshotId !== row.creatorAccountSnapshotId ||
    receipt.subject.subjectCreatedAt !== row.subjectCreatedAt ||
    receipt.completedAt !== row.completedAt.toISOString() ||
    sha256Hex(JSON.stringify(receipt)) !== row.receiptHash
  )
    throw new HubModerationDeliveryUnavailableError()
  if (JSON.stringify(receipt.request) !== JSON.stringify(request))
    throw new HubModerationDeliveryConflictError()
  return receipt
}

export class DrizzleHubModerationDeliveryRepository implements HubModerationDeliveryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  private async safe<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if (
        error instanceof HubModerationDeliveryConflictError ||
        error instanceof HubModerationDeliveryUnavailableError
      )
        throw error
      throw new HubModerationDeliveryUnavailableError()
    }
  }
  private async read(tx: Tx, request: HubModerationDeliveryRequest) {
    const [row] = await tx
      .select()
      .from(receipts)
      .where(eq(receipts.deliveryId, request.deliveryId))
    return row ? receiptView(row, request) : null
  }
  accepted(
    input: HubModerationDeliveryRequest,
    window?: InternalDeliveryReadWindow,
  ): Promise<HubModerationDeliveryReceipt | null> {
    const clock = window?.clock ?? this.clock,
      started = clock().getTime(),
      deadline = Math.min(started + 2000, window?.deadline ?? Infinity)
    return this.safe(() =>
      this.db.transaction(
        async (tx) => {
          const request = HubModerationDeliveryRequestSchema.parse(input),
            remaining = deadline - clock().getTime()
          if (!Number.isFinite(remaining) || remaining <= 0)
            throw new HubModerationDeliveryUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.ceil(remaining)}ms`},true),set_config('lock_timeout',${`${Math.ceil(remaining)}ms`},true)`,
          )
          const receipt = await this.read(tx, request),
            completed = clock().getTime()
          if (!Number.isFinite(completed) || completed < started || completed >= deadline)
            throw new HubModerationDeliveryUnavailableError()
          return receipt
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }
  apply(scope: AcceptedHubModerationScope): Promise<HubModerationDeliveryReceipt> {
    return this.safe(async () => {
      scope.assertCurrent()
      return this.db.transaction(async (tx) => {
        const source = scope.source,
          subject = source.effect.subject,
          identity = scope.identity,
          budget = async () => {
            const remaining = Math.max(1, Math.ceil(scope.deadline - scope.assertCurrent()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            scope.assertCurrent()
          }
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`hub-moderation-delivery:${source.request.deliveryId}`},0))`,
        )
        await budget()
        const previous = await this.read(tx, source.request)
        if (previous) {
          if (
            previous.sourceHash !== source.sourceHash ||
            previous.decisionId !== source.decisionId
          )
            throw new HubModerationDeliveryConflictError()
          return previous
        }
        if (subject.subjectKind !== 'learner_profile' || subject.subjectCreatedAt === null)
          throw new HubModerationDeliveryConflictError()
        const birth = subject.subjectCreatedAt
        await lockCanonicalSubject(tx, identity, budget)
        let ended = scope.subjectEnded
        if (!ended) {
          await budget()
          const [profile] = await tx
            .select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
            .for('update')
          if (
            profile?.creatorAccountSnapshotId &&
            profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
          )
            throw new HubModerationDeliveryConflictError()
          ended = Boolean(profile?.deletedAt)
          if (!ended)
            await lockCanonicalLearnerProfile(
              tx,
              identity.creatorAccountSnapshotId === null
                ? { ...identity, authCreatedAtUTC6: birth }
                : identity,
              new Date(scope.assertCurrent()),
              budget,
            )
        }
        const at = new Date(scope.assertCurrent())
        if (!ended) {
          if (source.effect.kind === 'mural_moderation_message') {
            await appendAcceptedMuralMessage(tx, scope, at, budget)
          } else {
            await awardLearningEvents(
              tx,
              identity,
              source.effect.kind === 'community_contribution'
                ? clubeContributionEvents({
                    kind: source.effect.contribution,
                    contentId: source.effect.contentId,
                  })
                : muralCommentEvents(source.effect.contentId),
              at,
              budget,
            )
          }
        }
        const receipt = HubModerationDeliveryReceiptSchema.parse({
          purpose: 'hub_moderation_delivery_receipt_v1',
          request: source.request,
          sourceHash: source.sourceHash,
          decisionId: source.decisionId,
          subject,
          state: ended ? 'ignored_subject_ended' : 'applied',
          completedAt: at.toISOString(),
        })
        if (subject.subjectKind !== 'learner_profile' || subject.subjectCreatedAt === null)
          throw new HubModerationDeliveryConflictError()
        await budget()
        const [stored] = await tx
          .insert(receipts)
          .values({
            deliveryId: source.request.deliveryId,
            payloadHash: source.request.payloadHash,
            sourceHash: source.sourceHash,
            subjectKind: 'learner_profile',
            subjectId: subject.subjectId,
            creatorAccountSnapshotId: subject.creatorAccountSnapshotId,
            ...(await institutionalSubjectOriginOn(tx, identity)),
            subjectCreatedAt: subject.subjectCreatedAt,
            receipt,
            receiptHash: sha256Hex(JSON.stringify(receipt)),
            completedAt: at,
          })
          .returning()
        if (
          !stored ||
          JSON.stringify(receiptView(stored, source.request)) !== JSON.stringify(receipt)
        )
          throw new HubModerationDeliveryUnavailableError()
        scope.assertCurrent()
        return receipt
      })
    })
  }
}
