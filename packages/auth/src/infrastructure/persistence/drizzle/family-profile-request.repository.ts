import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import {
  FamilyProfileRequestAcknowledgementSchema,
  type FamilyProfileRequestListQuery,
  FamilyProfileRequestListQuerySchema,
  FamilyProfileRequestPageSchema,
  type FamilyProfileRequestReference,
  FamilyProfileRequestReferenceSchema,
  type FamilyProfileRequestResolution,
  FamilyProfileRequestResolutionSchema,
} from '@sistemazero/core/profile-admission/requests'
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { FamilyProfileRequestRepository } from '../../../domain/ports/family-profile-request-repository.port'
import {
  ProfileCreationConflictError,
  ProfileNotFoundError,
} from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import {
  auditLogs,
  closedProfileRequests,
  familyAccounts,
  familyMembers,
  profileAdmissionChanges,
  profileCreationIntents,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type OwnedRecord =
  | { kind: 'create'; row: typeof profileCreationIntents.$inferSelect }
  | { kind: 'change'; row: typeof profileAdmissionChanges.$inferSelect }

function parentActor(input: VerifiedActor) {
  const actor = VerifiedActorSchema.parse(input)
  if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
    throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
  return actor
}
async function recorded(
  tx: Transaction,
  userId: string,
  ref: FamilyProfileRequestReference,
): Promise<OwnedRecord | null> {
  if (ref.kind === 'create') {
    const [row] = await tx
      .select()
      .from(profileCreationIntents)
      .where(
        and(
          eq(profileCreationIntents.userId, userId),
          eq(profileCreationIntents.requestId, ref.requestId),
        ),
      )
      .limit(1)
    return row ? { kind: 'create', row } : null
  }
  const [row] = await tx
    .select()
    .from(profileAdmissionChanges)
    .where(
      and(
        eq(profileAdmissionChanges.userId, userId),
        eq(profileAdmissionChanges.requestId, ref.requestId),
      ),
    )
    .limit(1)
  return row ? { kind: 'change', row } : null
}
async function closed(tx: Transaction, userId: string, ref: FamilyProfileRequestReference) {
  const [row] = await tx
    .select()
    .from(closedProfileRequests)
    .where(
      and(
        eq(closedProfileRequests.userId, userId),
        eq(closedProfileRequests.kind, ref.kind),
        eq(closedProfileRequests.requestId, ref.requestId),
      ),
    )
    .limit(1)
  return row ?? null
}

/** Existing receipts plus negative resolution; no queue, RPC or admission nudge. */
export class DrizzleFamilyProfileRequestRepository implements FamilyProfileRequestRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  private async resolve(
    tx: Transaction,
    userId: string,
    ref: FamilyProfileRequestReference,
    at: Date,
  ) {
    const receipt = await recorded(tx, userId, ref),
      tombstone = await closed(tx, userId, ref)
    if (receipt && tombstone) throw new ProfileCreationConflictError()
    const frame = (value: FamilyProfileRequestResolution, validUntil = Infinity) => ({
      value,
      validUntil,
    })
    if (tombstone)
      return frame(
        FamilyProfileRequestResolutionSchema.parse({
          ...ref,
          state: 'closed_without_effect',
          closedAt: tombstone.closedAt.toISOString(),
        }),
      )
    if (!receipt)
      return frame(FamilyProfileRequestResolutionSchema.parse({ ...ref, state: 'not_observed' }))
    const unavailable = () =>
      frame(FamilyProfileRequestResolutionSchema.parse({ ...ref, state: 'recorded_unavailable' }))
    const [context] = await tx
      .select({ profile: profiles, family: familyAccounts, member: familyMembers })
      .from(profiles)
      .innerJoin(familyAccounts, eq(familyAccounts.id, profiles.familyId))
      .innerJoin(
        familyMembers,
        and(eq(familyMembers.familyId, familyAccounts.id), eq(familyMembers.userId, userId)),
      )
      .where(eq(profiles.id, receipt.row.profileId))
      .limit(1)
    if (
      context?.profile.status !== 'active' ||
      context.profile.custodyKind !== 'family_account' ||
      context.family.state !== 'active' ||
      !context.member.permissions.includes('manage_family') ||
      context.member.startsAt > at ||
      (context.member.endsAt && context.member.endsAt <= at) ||
      (receipt.kind === 'create' && receipt.row.familyId !== context.family.id)
    )
      return unavailable()
    const authority = await readGuardianAuthority(
      tx,
      userId,
      receipt.row.profileId,
      'read_progress',
      at,
      false,
    )
    if (!authority) return unavailable()
    const validUntil = Math.min(
      authority.validUntil?.getTime() ?? Infinity,
      context.member.endsAt?.getTime() ?? Infinity,
    )
    return receipt.kind === 'create'
      ? frame(
          FamilyProfileRequestResolutionSchema.parse({
            ...ref,
            kind: 'create',
            state: 'recorded',
            profileLabel: context.profile.publicNickname || context.profile.name,
            preparation: {
              requestId: ref.requestId,
              profileId: receipt.row.profileId,
              familyId: context.family.id,
              admission: context.profile.admissionState,
              responsibility: 'confirmed',
            },
          }),
          validUntil,
        )
      : frame(
          FamilyProfileRequestResolutionSchema.parse({
            ...ref,
            kind: 'change',
            state: 'recorded',
            profileId: receipt.row.profileId,
            familyId: context.family.id,
            profileLabel: context.profile.publicNickname || context.profile.name,
            recordedAttemptId: receipt.row.attemptId,
          }),
          validUntil,
        )
  }

  read(actorInput: VerifiedActor, refInput: FamilyProfileRequestReference) {
    const actor = parentActor(actorInput),
      ref = FamilyProfileRequestReferenceSchema.parse(refInput),
      at = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, at, (tx, userId) =>
      this.resolve(tx, userId, ref, at),
    )
  }

  list(actorInput: VerifiedActor, queryInput: FamilyProfileRequestListQuery) {
    const actor = parentActor(actorInput),
      query = FamilyProfileRequestListQuerySchema.parse(queryInput),
      at = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, at, async (tx, userId) => {
      const rows =
        query.kind === 'create'
          ? await tx
              .select({ requestId: profileCreationIntents.requestId })
              .from(profileCreationIntents)
              .where(
                and(
                  eq(profileCreationIntents.userId, userId),
                  isNull(profileCreationIntents.acknowledgedAt),
                  query.cursor ? gt(profileCreationIntents.requestId, query.cursor) : undefined,
                ),
              )
              .orderBy(asc(profileCreationIntents.requestId))
              .limit(query.limit + 1)
          : await tx
              .select({ requestId: profileAdmissionChanges.requestId })
              .from(profileAdmissionChanges)
              .where(
                and(
                  eq(profileAdmissionChanges.userId, userId),
                  isNull(profileAdmissionChanges.acknowledgedAt),
                  query.cursor ? gt(profileAdmissionChanges.requestId, query.cursor) : undefined,
                ),
              )
              .orderBy(asc(profileAdmissionChanges.requestId))
              .limit(query.limit + 1)
      const visible = rows.slice(0, query.limit),
        requests: FamilyProfileRequestResolution[] = []
      let validUntil = Infinity
      for (const row of visible) {
        const result = await this.resolve(
          tx,
          userId,
          { kind: query.kind, requestId: row.requestId },
          at,
        )
        requests.push(result.value)
        validUntil = Math.min(validUntil, result.validUntil)
      }
      return {
        validUntil,
        value: FamilyProfileRequestPageSchema.parse({
          kind: query.kind,
          requests,
          page: {
            limit: query.limit,
            nextCursor: rows.length > query.limit ? (visible.at(-1)?.requestId ?? null) : null,
          },
        }),
      }
    })
  }

  private mutate<T>(
    actorInput: VerifiedActor,
    requireRecent: boolean,
    work: (tx: Transaction, userId: string, at: Date) => Promise<T>,
  ) {
    const actor = parentActor(actorInput)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '2s'`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`},0))`,
      )
      await tx.select({ id: users.id }).from(users).where(eq(users.id, actor.actorId)).for('update')
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        requireRecent,
        ({ now }) => work(tx, actor.actorId, now),
      )
    })
  }

  async closeIfUncommitted(actor: VerifiedActor, refInput: FamilyProfileRequestReference) {
    const ref = FamilyProfileRequestReferenceSchema.parse(refInput)
    const result = await this.mutate(actor, true, async (tx, userId, at) => {
      const receipt = await recorded(tx, userId, ref),
        previous = await closed(tx, userId, ref)
      if (receipt && previous) throw new ProfileCreationConflictError()
      if (receipt) return { recorded: true as const }
      if (previous) return { recorded: false as const, closedAt: previous.closedAt }
      await tx.insert(closedProfileRequests).values({ userId, ...ref, closedAt: at })
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: userId,
        action: 'auth.profile_request.closed',
        method: 'POST',
        path: '/auth/parents/profile-requests/close-if-uncommitted',
        targetId: ref.requestId,
        requestId: ref.requestId,
        status: 200,
        createdAt: at,
      })
      return { recorded: false as const, closedAt: at }
    })
    return result.recorded
      ? this.read(actor, ref)
      : FamilyProfileRequestResolutionSchema.parse({
          ...ref,
          state: 'closed_without_effect',
          closedAt: result.closedAt.toISOString(),
        })
  }

  acknowledge(actor: VerifiedActor, refInput: FamilyProfileRequestReference) {
    const ref = FamilyProfileRequestReferenceSchema.parse(refInput)
    return this.mutate(actor, false, async (tx, userId, at) => {
      const receipt = await recorded(tx, userId, ref),
        tombstone = await closed(tx, userId, ref)
      if (receipt && tombstone) throw new ProfileCreationConflictError()
      if (!receipt) throw new ProfileNotFoundError()
      let acknowledgedAt = receipt.row.acknowledgedAt
      if (!acknowledgedAt) {
        const rows =
          ref.kind === 'create'
            ? await tx
                .update(profileCreationIntents)
                .set({ acknowledgedAt: at })
                .where(
                  and(
                    eq(profileCreationIntents.userId, userId),
                    eq(profileCreationIntents.requestId, ref.requestId),
                    isNull(profileCreationIntents.acknowledgedAt),
                  ),
                )
                .returning({ at: profileCreationIntents.acknowledgedAt })
            : await tx
                .update(profileAdmissionChanges)
                .set({ acknowledgedAt: at })
                .where(
                  and(
                    eq(profileAdmissionChanges.userId, userId),
                    eq(profileAdmissionChanges.requestId, ref.requestId),
                    isNull(profileAdmissionChanges.acknowledgedAt),
                  ),
                )
                .returning({ at: profileAdmissionChanges.acknowledgedAt })
        acknowledgedAt = rows[0]?.at ?? null
        if (!acknowledgedAt) throw new FamilyAuthorityUnavailableError()
        await tx.insert(auditLogs).values({
          id: this.newId(),
          actorId: userId,
          action: 'auth.profile_request.acknowledged',
          method: 'POST',
          path: '/auth/parents/profile-requests/acknowledgement',
          targetId: ref.requestId,
          requestId: ref.requestId,
          status: 200,
          createdAt: at,
        })
      }
      return FamilyProfileRequestAcknowledgementSchema.parse({
        ...ref,
        state: 'acknowledged',
        acknowledgedAt: acknowledgedAt.toISOString(),
      })
    })
  }
}
