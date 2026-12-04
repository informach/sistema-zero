import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  PublicationBindingCandidateSchema,
  PublicationBindingSchema,
  PublicationBoundEventSchema,
} from '@sistemazero/core/multiplayer'
import { and, eq, max, ne, or, sql } from 'drizzle-orm'
import type {
  StoredPublicationBinding,
  StudioPublicationBindingRepository,
} from '../../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../../domain/studio/publication-binding.errors'
import type { Database } from './db'
import { hostingOutbox, studioPublicationBindings } from './hosting-schema'
import { lockLearningOwner } from './learning-owner-lock'
import { nativeStudioPublicationBindings } from './native-publication-binding.schema'

export class DrizzleStudioPublicationBindingRepository
  implements StudioPublicationBindingRepository
{
  constructor(private readonly db: Database) {}
  async bindVerified(
    input: Parameters<StudioPublicationBindingRepository['bindVerified']>[0],
  ): Promise<StoredPublicationBinding> {
    const candidate = PublicationBindingCandidateSchema.parse(input.binding),
      captured = {
        receiptId: input.receiptId,
        receiptHash: input.receiptHash,
        createdAt: new Date(input.createdAt.getTime()),
      }
    return this.db.transaction(async (tx) => {
      const binding = candidate
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      await lockLearningOwner(tx, { accountId: binding.accountId, userId: binding.profileId })
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-publication-binding:${binding.publicationId}`},0))`,
      )
      // A native subject must never be reinterpreted by the historical account/profile writer.
      const [native] = await tx
        .select({ publicationId: nativeStudioPublicationBindings.publicationId })
        .from(nativeStudioPublicationBindings)
        .where(eq(nativeStudioPublicationBindings.publicationId, binding.publicationId))
        .limit(1)
      if (native) throw new PublicationOwnershipUnresolvedError('binding-conflict')
      const ownerRows = await tx
        .select()
        .from(studioPublicationBindings)
        .where(
          and(
            eq(studioPublicationBindings.publicationId, binding.publicationId),
            or(
              ne(studioPublicationBindings.accountId, binding.accountId),
              ne(studioPublicationBindings.profileId, binding.profileId),
              ne(studioPublicationBindings.audience, binding.audience),
            ),
          ),
        )
        .limit(1)
      const owner = ownerRows[0]
      if (owner) throw new PublicationOwnershipUnresolvedError('binding-conflict')
      const [existing] = await tx
        .select()
        .from(studioPublicationBindings)
        .where(
          and(
            eq(studioPublicationBindings.publicationId, binding.publicationId),
            eq(studioPublicationBindings.revision, binding.revision),
          ),
        )
        .for('update')
      if (existing) {
        const stored = PublicationBindingSchema.parse({
          publicationId: existing.publicationId,
          revision: existing.revision,
          accountId: existing.accountId,
          profileId: existing.profileId,
          audience: existing.audience,
          ownershipVersion: existing.ownershipVersion,
          space: { kind: existing.spaceKind, id: existing.spaceId },
        })
        const { ownershipVersion: _version, ...storedCandidate } = stored
        if (
          canonicalJson(storedCandidate) !== canonicalJson(candidate) ||
          existing.receiptHash !== captured.receiptHash
        )
          throw new PublicationOwnershipUnresolvedError('binding-conflict')
        return { binding: stored, receiptId: existing.receiptId, receiptHash: existing.receiptHash }
      }
      const [latest] = await tx
        .select({ version: max(studioPublicationBindings.ownershipVersion) })
        .from(studioPublicationBindings)
        .where(eq(studioPublicationBindings.publicationId, candidate.publicationId))
      const ownershipVersion = (latest?.version ?? 0) + 1
      if (!Number.isSafeInteger(ownershipVersion))
        throw new PublicationOwnershipUnresolvedError('binding-conflict')
      const storedBinding = PublicationBindingSchema.parse({ ...candidate, ownershipVersion })
      await tx.insert(studioPublicationBindings).values({
        publicationId: binding.publicationId,
        revision: binding.revision,
        accountId: binding.accountId,
        profileId: binding.profileId,
        audience: binding.audience,
        ownershipVersion,
        spaceKind: binding.space.kind,
        spaceId: binding.space.id,
        ...captured,
      })
      const payload = PublicationBoundEventSchema.parse({
        version: 1,
        publicationId: binding.publicationId,
        revision: binding.revision,
        accountId: binding.accountId,
        profileId: binding.profileId,
        audience: binding.audience,
        receiptHash: captured.receiptHash,
        ownershipVersion,
      })
      await tx.insert(hostingOutbox).values({
        eventId: captured.receiptId,
        aggregateId: binding.publicationId,
        aggregateVersion: ownershipVersion,
        kind: 'studio.publication-bound',
        payload,
        payloadHash: createHash('sha256').update(canonicalJson(payload)).digest('hex'),
        createdAt: captured.createdAt,
        availableAt: captured.createdAt,
      })
      return {
        binding: storedBinding,
        receiptId: captured.receiptId,
        receiptHash: captured.receiptHash,
      }
    })
  }
}
