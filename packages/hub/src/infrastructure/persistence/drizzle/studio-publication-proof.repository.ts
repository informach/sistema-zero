import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type StudioPublicationProvenanceReply,
  StudioPublicationProvenanceSchema,
} from '@sistemazero/core/multiplayer'
import { StudioReservationContextSchema } from '@sistemazero/core/studio/publication-reservation'
import { and, eq, sql } from 'drizzle-orm'
import type { StudioPublicationProofRepository } from '../../../domain/ports/studio-reservation-repository.port'
import type { Database } from './db'
import { channels, spaces, studioPublicationReservations, threads } from './schema'

/** Reads only this service's facts; legacy identifiers are never completed from a display name. */
export class DrizzleStudioPublicationProofRepository implements StudioPublicationProofRepository {
  constructor(private readonly db: Database) {}
  async readProvenance(
    rawId: string,
    audience: 'kids' | 'adult',
  ): Promise<StudioPublicationProvenanceReply> {
    const publicationId = IdentityUuidSchema.parse(rawId)
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local statement_timeout='5000ms'`)
        const entries = await tx
          .select({
            reservation: studioPublicationReservations,
            thread: threads,
            channel: channels,
            space: spaces,
          })
          .from(studioPublicationReservations)
          .leftJoin(threads, eq(threads.id, studioPublicationReservations.threadId))
          .leftJoin(channels, eq(channels.id, threads.channelId))
          .leftJoin(spaces, eq(spaces.id, channels.spaceId))
          .where(
            and(
              eq(studioPublicationReservations.playId, publicationId),
              eq(studioPublicationReservations.audience, audience),
            ),
          )
          .limit(2)
        if (!entries.length) return { status: 'not-found' }
        if (entries.length !== 1) return { status: 'unresolved', reason: 'ambiguous' }
        const entry = entries[0]!,
          { reservation, thread, channel, space } = entry
        const aliases = await tx
          .select({ id: threads.id })
          .from(threads)
          // Runtime publication IDs are global, including across Kids and adult.
          .where(eq(threads.playId, publicationId))
          .limit(2)
        if (aliases.length > 1) return { status: 'unresolved', reason: 'ambiguous' }
        if (
          !reservation.authorIdentity ||
          !reservation.accountId ||
          !reservation.snapshotHash ||
          !reservation.context
        )
          return { status: 'unresolved', reason: 'legacy-identity' }
        if (
          reservation.phase !== 'finalized' ||
          !thread ||
          !channel ||
          !space ||
          thread.playId !== publicationId ||
          !thread.isShowcase ||
          thread.authorId !== reservation.authorId ||
          thread.authorAccountId?.toLowerCase() !== reservation.accountId ||
          space.audience !== audience
        )
          return { status: 'unresolved', reason: 'incomplete' }
        if (thread.status !== 'visible' || channel.status !== 'active' || space.status !== 'active')
          return { status: 'unresolved', reason: 'not-visible' }
        let publicationSpace: { kind: 'public'; id: null } | { kind: 'institution'; id: string }
        if (space.institutionId) {
          if (
            space.wallKind !== 'instituicao' ||
            space.institutionStatus !== 'em_uso' ||
            !space.wallOpen
          )
            return { status: 'unresolved', reason: 'scope-unavailable' }
          publicationSpace = { kind: 'institution', id: space.institutionId }
        } else if (space.slug === CREATOR_SHOWCASE_SLUGS[audience]) {
          publicationSpace = { kind: 'public', id: null }
        } else return { status: 'unresolved', reason: 'scope-unavailable' }
        let context: unknown
        try {
          if (reservation.context.length > 1024)
            return { status: 'unresolved', reason: 'incomplete' }
          context = JSON.parse(reservation.context)
        } catch {
          return { status: 'unresolved', reason: 'incomplete' }
        }
        const checkedContext = StudioReservationContextSchema.safeParse(context)
        if (!checkedContext.success) return { status: 'unresolved', reason: 'incomplete' }
        const proof = StudioPublicationProvenanceSchema.safeParse({
          version: 1,
          publicationId,
          reservationId: reservation.id,
          threadId: thread.id,
          authorId: reservation.authorId,
          accountId: reservation.accountId,
          authorIdentity: reservation.authorIdentity,
          audience,
          snapshotHash: reservation.snapshotHash,
          context: checkedContext.data,
          space: publicationSpace,
        })
        return proof.success
          ? { status: 'available', proof: proof.data }
          : { status: 'unresolved', reason: 'incomplete' }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
