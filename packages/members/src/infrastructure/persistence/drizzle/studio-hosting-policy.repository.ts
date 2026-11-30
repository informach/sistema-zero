import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  HOSTING_POLICY_VERSION,
  type PublicationBinding,
  PublicationBindingSchema,
  type RightsInterval,
  resolveHostingRights,
} from '@sistemazero/core/multiplayer'
import { and, asc, eq, gt, notExists, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { StudioHostingPolicyRepository } from '../../../domain/ports/studio-hosting-policy.port'
import { PublicationOwnershipUnresolvedError } from '../../../domain/studio/publication-binding.errors'
import type { Database } from './db'
import { hostingOutbox, studioHostingIntervals, studioHostingProjection } from './hosting-schema'
import { lockLearningOwner } from './learning-owner-lock'
import { accountDeletionFences } from './schema'

/** Current, complete source snapshots only; writers must use the same owner lock (MP-13). */
export class DrizzleStudioHostingPolicyRepository implements StudioHostingPolicyRepository {
  constructor(
    private readonly db: Database,
    private readonly newId = randomUUID,
  ) {}
  async resolve(rawBinding: PublicationBinding, clock: () => Date) {
    const binding = PublicationBindingSchema.parse(rawBinding)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      await lockLearningOwner(
        tx,
        { accountId: binding.accountId, userId: binding.profileId },
        { allowDeleted: true },
      )
      const [fence] = await tx
        .select()
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, binding.accountId))
        .limit(1)
      const [previous] = await tx
        .select()
        .from(studioHostingProjection)
        .where(eq(studioHostingProjection.profileId, binding.profileId))
        .for('update')
      if (previous && previous.accountId !== binding.accountId)
        throw new PublicationOwnershipUnresolvedError('binding-conflict')
      if (previous && previous.policyVersion > HOSTING_POLICY_VERSION)
        throw new Error('A projeção exige uma versão mais nova da política de hospedagem.')
      const deletionFencedAt = previous?.deletionFencedAt ?? fence?.createdAt ?? null
      const newer = alias(studioHostingIntervals, 'newer_hosting_source')
      const rows = await tx
        .select()
        .from(studioHostingIntervals)
        .where(
          and(
            eq(studioHostingIntervals.profileId, binding.profileId),
            eq(studioHostingIntervals.accountId, binding.accountId),
            notExists(
              tx
                .select({ id: newer.id })
                .from(newer)
                .where(
                  and(
                    eq(newer.profileId, studioHostingIntervals.profileId),
                    eq(newer.accountId, studioHostingIntervals.accountId),
                    eq(newer.sourceKind, studioHostingIntervals.sourceKind),
                    eq(newer.sourceId, studioHostingIntervals.sourceId),
                    gt(newer.sourceVersion, studioHostingIntervals.sourceVersion),
                  ),
                ),
            ),
          ),
        )
        .orderBy(asc(studioHostingIntervals.id))
        .limit(4097)
      if (rows.length > 4096) throw new Error('Fontes acima do limite da projeção de hospedagem.')
      for (const row of rows)
        if (
          !['confirmed', 'revoked'].includes(row.status) ||
          !['single-player', 'multiplayer'].includes(row.capability) ||
          !['purchase', 'subscription', 'manual', 'institution'].includes(row.sourceKind)
        )
          throw new Error('A fonte exige uma versão mais nova da política de hospedagem.')
      const evidence = rows.map((row) => ({
        id: row.id,
        sourceKind: row.sourceKind,
        sourceId: row.sourceId,
        sourceVersion: row.sourceVersion,
        capability: row.capability,
        startsAt: row.startsAt.toISOString(),
        endsAt: row.endsAt?.toISOString() ?? null,
        status: row.status,
        revokedAt: row.revokedAt?.toISOString() ?? null,
        evidenceHash: row.evidenceHash,
      }))
      const projectionHash = createHash('sha256')
        .update(
          canonicalJson({
            policyVersion: HOSTING_POLICY_VERSION,
            accountId: binding.accountId,
            profileId: binding.profileId,
            deletionFence: deletionFencedAt?.toISOString() ?? null,
            sources: evidence,
          }),
        )
        .digest('hex')
      const changed = previous?.projectionHash !== projectionHash
      const rightsEpoch = changed ? (previous?.rightsEpoch ?? 0) + 1 : previous!.rightsEpoch
      if (!Number.isSafeInteger(rightsEpoch)) throw new Error('Época de direitos esgotada.')
      const intervals: RightsInterval[] = []
      if (!fence && !previous?.deletionFencedAt)
        for (const row of rows) {
          const endsAt =
            row.status === 'revoked'
              ? Math.min(row.endsAt?.getTime() ?? Infinity, row.revokedAt!.getTime())
              : (row.endsAt?.getTime() ?? Infinity)
          if (endsAt <= row.startsAt.getTime()) continue
          intervals.push({
            startsAt: row.startsAt.toISOString(),
            endsAt: Number.isFinite(endsAt) ? new Date(endsAt).toISOString() : null,
            sourceId: `${row.sourceKind}:${row.sourceId}`,
            sourceVersion: row.sourceVersion,
            benefits: {
              singlePlayer: row.capability === 'single-player',
              multiplayer: row.capability === 'multiplayer',
            },
          })
        }
      // Read the authoritative clock after locks and source reads, not before a queued transaction.
      const now = new Date(clock().getTime())
      if (!Number.isFinite(now.getTime())) throw new Error('Relógio de hospedagem inválido.')
      const decisions = resolveHostingRights({
        now: now.toISOString(),
        binding,
        intervals,
        policyVersion: HOSTING_POLICY_VERSION,
        rightsEpoch,
        legacyGraceEnd: null,
      })
      const values = {
        accountId: binding.accountId,
        policyVersion: HOSTING_POLICY_VERSION,
        rightsEpoch,
        singlePlayerAllowed: decisions.individual.allowed,
        multiplayerAllowed: decisions.multiplayer.allowed,
        singlePlayerEnd: decisions.individual.effectiveEnd
          ? new Date(decisions.individual.effectiveEnd)
          : null,
        multiplayerEnd: decisions.multiplayer.effectiveEnd
          ? new Date(decisions.multiplayer.effectiveEnd)
          : null,
        recheckAt: new Date(decisions.individual.recheckAt),
        intervalIds: rows.map((row) => row.id),
        projectionHash,
        deletionFencedAt,
        updatedAt: now,
      }
      await tx
        .insert(studioHostingProjection)
        .values({ profileId: binding.profileId, ...values })
        .onConflictDoUpdate({ target: studioHostingProjection.profileId, set: values })
      if (changed) {
        const payload = {
          version: 1,
          accountId: binding.accountId,
          profileId: binding.profileId,
          policyVersion: HOSTING_POLICY_VERSION,
          rightsEpoch,
          projectionHash,
          deletionFenced: deletionFencedAt !== null,
        }
        await tx.insert(hostingOutbox).values({
          eventId: this.newId(),
          aggregateId: binding.profileId,
          aggregateVersion: rightsEpoch,
          kind: 'studio.hosting-policy-changed',
          payload,
          payloadHash: createHash('sha256').update(canonicalJson(payload)).digest('hex'),
          createdAt: now,
          availableAt: now,
        })
      }
      return decisions
    })
  }
}
