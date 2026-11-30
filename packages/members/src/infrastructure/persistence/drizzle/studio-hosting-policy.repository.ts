import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  HOSTING_POLICY_VERSION,
  hostingSourceIntervalId,
  type PublicationBinding,
  PublicationBindingSchema,
  resolveHostingRights,
} from '@sistemazero/core/multiplayer'
import { eq, sql } from 'drizzle-orm'
import type { StudioHostingPolicyRepository } from '../../../domain/ports/studio-hosting-policy.port'
import { PublicationOwnershipUnresolvedError } from '../../../domain/studio/publication-binding.errors'
import type { Database } from './db'
import { hostingOutbox, studioHostingProjection } from './hosting-schema'
import { readCurrentHostingSources } from './hosting-source.reader'
import { lockLearningOwner } from './learning-owner-lock'
import { accountDeletionFences } from './schema'

type MembersTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Current, complete source snapshots only; writers must use the same owner lock (MP-13). */
export class DrizzleStudioHostingPolicyRepository implements StudioHostingPolicyRepository {
  constructor(
    private readonly db: Database,
    private readonly newId = randomUUID,
  ) {}
  async resolve(rawBinding: PublicationBinding, clock: () => Date) {
    const binding = PublicationBindingSchema.parse(rawBinding)
    return this.db.transaction((tx) => projectStudioHosting(tx, binding, clock, this.newId))
  }
}

/** Local SQL only: joins the caller's real transaction and never opens another connection. */
export async function projectStudioHosting(
  tx: MembersTransaction,
  rawBinding: PublicationBinding,
  clock: () => Date,
  newId: () => string = randomUUID,
) {
  const binding = PublicationBindingSchema.parse(rawBinding)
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
  const current = deletionFencedAt
    ? { intervals: [], evidence: [], eventIds: [], financialLeases: [] }
    : await readCurrentHostingSources(tx, binding)
  // Sample after locks, metadata, full proof validation and source reads. Never start a new
  // financial lease from this clock: its absolute bound belongs to the original observation.
  const now = new Date(clock().getTime())
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio de hospedagem inválido.')
  const expired = new Set<string>(),
    validFinancialEnds: number[] = []
  for (const lease of current.financialLeases) {
    const observedAt = Date.parse(lease.observedAt),
      expiresAt = Date.parse(lease.expiresAt)
    if (
      !Number.isFinite(observedAt) ||
      !Number.isFinite(expiresAt) ||
      observedAt > now.getTime() ||
      expiresAt <= now.getTime()
    )
      expired.add(hostingSourceIntervalId({ kind: lease.sourceKind, id: lease.sourceId }))
    else validFinancialEnds.push(expiresAt)
  }
  const sources = {
    intervals: current.intervals.filter((interval) => !expired.has(interval.sourceId)),
    evidence: current.evidence.map((source) =>
      expired.has(hostingSourceIntervalId({ kind: source.sourceKind, id: source.sourceId }))
        ? { ...source, status: 'review' as const }
        : source,
    ),
    eventIds: current.eventIds,
  }
  const projectionHash = createHash('sha256')
    .update(
      canonicalJson({
        policyVersion: HOSTING_POLICY_VERSION,
        accountId: binding.accountId,
        profileId: binding.profileId,
        deletionFence: deletionFencedAt?.toISOString() ?? null,
        sources: sources.evidence,
      }),
    )
    .digest('hex')
  const changed = previous?.projectionHash !== projectionHash
  const rightsEpoch = changed ? (previous?.rightsEpoch ?? 0) + 1 : previous!.rightsEpoch
  if (!Number.isSafeInteger(rightsEpoch)) throw new Error('Época de direitos esgotada.')
  const decisions = resolveHostingRights({
    now: now.toISOString(),
    binding,
    intervals: sources.intervals,
    policyVersion: HOSTING_POLICY_VERSION,
    rightsEpoch,
    legacyGraceEnd: null,
  })
  for (const decision of [decisions.individual, decisions.multiplayer]) {
    decision.recheckAt = new Date(
      Math.min(Date.parse(decision.recheckAt), ...validFinancialEnds),
    ).toISOString()
  }
  if (!deletionFencedAt && sources.evidence.some((source) => source.status === 'review')) {
    for (const decision of [decisions.individual, decisions.multiplayer])
      if (!decision.allowed) {
        decision.reason = 'SERVICE_UNAVAILABLE'
        decision.effectiveEnd = null
        if (!decisions.individual.allowed) decision.singlePlayerEnd = null
      }
  }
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
    intervalIds: [],
    sourceEventIds: sources.eventIds,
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
      eventId: newId(),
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
}
