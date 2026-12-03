import { randomUUID } from 'node:crypto'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type {
  FamilyAdmissionChangeCommand,
  ProfileCapacityCancellation,
  ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'
import {
  FamilyAdmissionChangeCommandSchema,
  FamilyAdmissionViewSchema,
  ProfileCapacityCancellationSchema,
  ProfileCapacityReservationSchema,
} from '@sistemazero/core/profile-admission'
import {
  type LearnerMaterializationV2Receipt as FamilyLearnerMaterializationReceipt,
  LearnerMaterializationV2ReceiptSchema as FamilyLearnerMaterializationReceiptSchema,
  LearnerMaterializationV2CommandSchema,
  learnerMaterializationV2RequestHash,
  learnerMaterializationV2SourceHash,
} from '@sistemazero/core/profile-admission/materialization-v2'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { FamilyAdmissionRepository } from '../../../domain/ports/family-admission-repository.port'
import {
  type FamilyAdmissionFailure,
  type FamilyAdmissionJob,
  FamilyAdmissionJobSchema,
} from '../../../domain/profile/family-admission'
import { ProfileCreationConflictError } from '../../../domain/profile/profile.errors'
import { readCurrentProfileEducationQualification } from './age-assessment.repository'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import { assertProfileRequestOpen } from './profile-request-fence'
import {
  auditLogs,
  familyAccounts,
  familyMembers,
  profileAdmissionAttempts,
  profileAdmissionChanges,
  profileAdmissions,
  profileCreationIntents,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const familyClaim = alias(profileAdmissions, 'family_admission_claim')
type Attempt = typeof profileAdmissionAttempts.$inferSelect
type Intent = typeof profileCreationIntents.$inferSelect
type Admission = typeof profileAdmissions.$inferSelect
type State = {
  attempt: Attempt
  intent: Intent
  admission: Admission
  profile: typeof profiles.$inferSelect
  profileCreatedAtUTC6: string
  intentCreatedAtUTC6: string
}

type GenerationProjection = {
  profileCreatedAtUTC6: string | null
  intentCreatedAtUTC6: string | null
}
/** O birth é lido do profile em SQL UTC6 e precisa corresponder à criação original preservada. */
function commands(
  attempt: Attempt,
  intent: Intent,
  profile: typeof profiles.$inferSelect | null,
  generation: GenerationProjection,
) {
  if (
    !profile ||
    profile.id !== intent.profileId ||
    attempt.profileId !== intent.profileId ||
    profile.accountUserId !== intent.userId ||
    profile.familyId !== intent.familyId ||
    profile.custodyKind !== 'family_account' ||
    !generation.profileCreatedAtUTC6 ||
    generation.profileCreatedAtUTC6 !== generation.intentCreatedAtUTC6
  )
    return null
  const learner = {
    profileId: attempt.profileId,
    admission: 'pending' as const,
    custody: { kind: 'family_account' as const, familyId: intent.familyId },
  }
  try {
    const source = {
      purpose: 'family_learner_materialization_v2' as const,
      operationId: attempt.materializationOperationId,
      admissionAttemptId: attempt.id,
      learner,
      creatorAccountSnapshotId: intent.userId,
      authProfileCreatedAtUTC6: generation.profileCreatedAtUTC6,
      creation: {
        requestId: intent.requestId,
        requestHash: intent.requestHash,
        authorityRef: intent.authorityRef,
        createdAtUTC6: generation.intentCreatedAtUTC6,
      },
    }
    return {
      reservation: {
        operationId: attempt.reservationOperationId,
        allocationId: attempt.allocationId,
        source: { kind: attempt.sourceKind, id: attempt.sourceId, version: attempt.sourceVersion },
        learner,
      },
      materialization: LearnerMaterializationV2CommandSchema.parse({
        ...source,
        sourceHash: learnerMaterializationV2SourceHash(source),
      }),
      cancellationOperationId: attempt.cancellationOperationId,
    }
  } catch {
    return null
  }
}
const QUARANTINED_GENERATION = Symbol('quarantined-generation')

function view(attempt: Attempt) {
  return FamilyAdmissionViewSchema.parse({
    profileId: attempt.profileId,
    attemptId: attempt.id,
    version: attempt.version,
    state: attempt.state,
    source: { kind: attempt.sourceKind, id: attempt.sourceId, version: attempt.sourceVersion },
    failureCode: attempt.failureCode,
  })
}
function now(clock: () => Date) {
  const date = clock()
  if (!Number.isFinite(date.getTime())) throw new FamilyAuthorityUnavailableError()
  return new Date(date.getTime())
}
function windowCheck(clock: () => Date, start: Date, deadline: number) {
  const end = now(clock)
  if (end < start || end.getTime() >= Math.min(start.getTime() + 2000, deadline))
    throw new FamilyAuthorityUnavailableError()
}
async function lockScope(tx: Transaction, userId: string, familyId: string, profileId: string) {
  await tx.execute(sql`set local lock_timeout = '2s'`)
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`)
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update')
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`family:${familyId}`}, 0))`)
  await tx
    .select({ id: familyAccounts.id })
    .from(familyAccounts)
    .where(eq(familyAccounts.id, familyId))
    .for('update')
  await tx
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .for('update')
}
async function membership(tx: Transaction, userId: string, familyId: string, at: Date) {
  const [row] = await tx
    .select({ member: familyMembers, family: familyAccounts })
    .from(familyMembers)
    .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
    .where(and(eq(familyMembers.familyId, familyId), eq(familyMembers.userId, userId)))
    .for('update')
  return row?.family.state === 'active' &&
    row.member.permissions.includes('manage_family') &&
    row.member.startsAt <= at &&
    (!row.member.endsAt || row.member.endsAt > at)
    ? row.member
    : null
}

/** Existing queue; all HTTP effects occur after these local transactions have committed. */
export class DrizzleFamilyAdmissionRepository implements FamilyAdmissionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string = randomUUID,
  ) {}

  async claim(at: Date, leaseUntil: Date, profileId?: string): Promise<FamilyAdmissionJob | null> {
    if (
      !Number.isFinite(at.getTime()) ||
      !Number.isFinite(leaseUntil.getTime()) ||
      leaseUntil <= at
    )
      throw new FamilyAuthorityUnavailableError()
    // Limite operacional, sem recursão/uma transação longa. Cada poison libera a fila ao commit.
    for (let skipped = 0; skipped < 100; skipped++) {
      const claimed = await this.db.transaction<
        FamilyAdmissionJob | null | typeof QUARANTINED_GENERATION
      >(async (tx) => {
        const [candidate] = await tx
          .select({
            admission: familyClaim,
            attempt: profileAdmissionAttempts,
            intent: profileCreationIntents,
            profile: profiles,
            profileCreatedAtUTC6: sql<
              string | null
            >`to_char(${profiles.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
            intentCreatedAtUTC6: sql<string>`to_char(${profileCreationIntents.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(familyClaim)
          .innerJoin(
            profileAdmissionAttempts,
            and(
              eq(profileAdmissionAttempts.id, familyClaim.currentAttemptId),
              eq(profileAdmissionAttempts.profileId, familyClaim.profileId),
            ),
          )
          .innerJoin(
            profileCreationIntents,
            eq(profileCreationIntents.profileId, familyClaim.profileId),
          )
          .leftJoin(profiles, eq(profiles.id, familyClaim.profileId))
          .where(
            and(
              eq(familyClaim.status, 'pending'),
              profileId ? eq(familyClaim.profileId, profileId) : undefined,
              inArray(profileAdmissionAttempts.state, ['pending', 'cancelling']),
              lte(familyClaim.nextAttemptAt, at),
              or(isNull(familyClaim.leaseUntil), lte(familyClaim.leaseUntil, at)),
            ),
          )
          .orderBy(asc(familyClaim.nextAttemptAt), asc(familyClaim.profileId))
          .limit(1)
          .for('update', { of: familyClaim, skipLocked: true })
        if (!candidate) return null
        const projected = commands(
          candidate.attempt,
          candidate.intent,
          candidate.profile,
          candidate,
        )
        if (!projected) {
          await tx
            .update(profileAdmissionAttempts)
            .set({
              state: 'needs_action',
              cancelAction: null,
              failureCode: 'PROFILE_CUSTODY_CHANGED',
              version: candidate.attempt.version + 1,
              updatedAt: at,
            })
            .where(eq(profileAdmissionAttempts.id, candidate.attempt.id))
          await tx
            .update(profileAdmissions)
            .set({
              leaseId: null,
              leaseUntil: null,
              lastErrorCode: 'PROFILE_CUSTODY_CHANGED',
              updatedAt: at,
            })
            .where(eq(profileAdmissions.profileId, candidate.admission.profileId))
          return QUARANTINED_GENERATION
        }
        const leaseId = this.newId(),
          count = candidate.admission.attempts + 1
        await tx
          .update(profileAdmissions)
          .set({ leaseId, leaseUntil, attempts: count, updatedAt: at })
          .where(eq(profileAdmissions.profileId, candidate.admission.profileId))
        return FamilyAdmissionJobSchema.parse({
          profileId: candidate.attempt.profileId,
          attemptId: candidate.attempt.id,
          attemptVersion: candidate.attempt.version,
          state: candidate.attempt.state,
          leaseId,
          leaseUntil: leaseUntil.toISOString(),
          attempts: count,
          ...projected,
        })
      })
      if (claimed !== QUARANTINED_GENERATION) return claimed
    }
    return null
  }

  private async withJob<T>(
    input: FamilyAdmissionJob,
    action: (tx: Transaction, state: State, at: Date, deadline: number) => Promise<T>,
  ): Promise<T | 'lost'> {
    const job = FamilyAdmissionJobSchema.parse(input)
    const [route] = await this.db
      .select({
        userId: profileAdmissionAttempts.userId,
        familyId: profileCreationIntents.familyId,
      })
      .from(profileAdmissionAttempts)
      .innerJoin(
        profileCreationIntents,
        eq(profileCreationIntents.profileId, profileAdmissionAttempts.profileId),
      )
      .where(
        and(
          eq(profileAdmissionAttempts.id, job.attemptId),
          eq(profileAdmissionAttempts.profileId, job.profileId),
        ),
      )
    if (!route) return 'lost'
    const started = now(this.clock)
    return this.db.transaction(async (tx) => {
      await lockScope(tx, route.userId, route.familyId, job.profileId)
      const [state] = await tx
        .select({
          admission: profileAdmissions,
          attempt: profileAdmissionAttempts,
          intent: profileCreationIntents,
          profile: profiles,
          profileCreatedAtUTC6: sql<string>`to_char(${profiles.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          intentCreatedAtUTC6: sql<string>`to_char(${profileCreationIntents.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        })
        .from(profileAdmissions)
        .innerJoin(
          profileAdmissionAttempts,
          and(
            eq(profileAdmissionAttempts.id, profileAdmissions.currentAttemptId),
            eq(profileAdmissionAttempts.profileId, profileAdmissions.profileId),
          ),
        )
        .innerJoin(
          profileCreationIntents,
          eq(profileCreationIntents.profileId, profileAdmissions.profileId),
        )
        .innerJoin(profiles, eq(profiles.id, profileAdmissions.profileId))
        .where(eq(profileAdmissions.profileId, job.profileId))
        .for('update')
      const at = now(this.clock)
      const projected = state ? commands(state.attempt, state.intent, state.profile, state) : null
      if (
        state?.admission.status !== 'pending' ||
        !projected ||
        state.admission.leaseId !== job.leaseId ||
        !state.admission.leaseUntil ||
        state.admission.leaseUntil <= at ||
        state.attempt.id !== job.attemptId ||
        state.attempt.version !== job.attemptVersion ||
        state.attempt.state !== job.state ||
        JSON.stringify(projected) !==
          JSON.stringify({
            reservation: job.reservation,
            materialization: job.materialization,
            cancellationOperationId: job.cancellationOperationId,
          })
      )
        return 'lost'
      const deadline = Math.min(started.getTime() + 2000, state.admission.leaseUntil.getTime())
      const value = await action(tx, state, at, deadline)
      windowCheck(this.clock, started, deadline)
      return value
    })
  }

  private async qualification(
    tx: Transaction,
    state: State,
    at: Date,
  ): Promise<
    | { state: 'denied'; failure: FamilyAdmissionFailure }
    | { state: 'unavailable' }
    | { state: 'allowed'; deadline: number }
  > {
    if (
      state.profile.status !== 'active' ||
      state.profile.admissionState !== 'pending' ||
      state.profile.custodyKind !== 'family_account' ||
      state.profile.familyId !== state.intent.familyId
    )
      return { state: 'denied', failure: 'PROFILE_CUSTODY_CHANGED' }
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('guardianship-policy-published', 0))`,
    )
    const authority = await readGuardianAuthority(
      tx,
      state.attempt.userId,
      state.profile.id,
      'organize_activities',
      at,
      false,
    )
    const member = await membership(tx, state.attempt.userId, state.intent.familyId, at)
    if (
      !authority ||
      authority.guardian.authorityDecisionRef !== state.attempt.authorityRef ||
      !member
    )
      return { state: 'denied', failure: 'RESPONSIBILITY_REQUIRED' }
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`age-assessment:profile:${state.profile.id}:educational_access`}, 0))`,
    )
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('assurance-policy:educational_access:profile', 0))`,
    )
    const age = await readCurrentProfileEducationQualification(tx, state.profile.id, this.clock)
    if (age.status === 'temporarily_unavailable') return { state: 'unavailable' }
    if (age.status !== 'confirmed' && age.status !== 'restricted_education')
      return { state: 'denied', failure: 'AGE_REGULARIZATION_REQUIRED' }
    return {
      state: 'allowed',
      deadline: Math.min(
        authority.validUntil?.getTime() ?? Infinity,
        member.endsAt?.getTime() ?? Infinity,
        Date.parse(age.validUntil),
      ),
    }
  }

  private async cancelling(
    tx: Transaction,
    state: State,
    at: Date,
    failureCode: FamilyAdmissionFailure,
  ) {
    await tx
      .update(profileAdmissionAttempts)
      .set({
        state: 'cancelling',
        cancelAction: 'regularize',
        failureCode,
        version: state.attempt.version + 1,
        updatedAt: at,
      })
      .where(eq(profileAdmissionAttempts.id, state.attempt.id))
    await tx
      .update(profileAdmissions)
      .set({
        leaseId: null,
        leaseUntil: null,
        nextAttemptAt: at,
        lastErrorCode: failureCode,
        updatedAt: at,
      })
      .where(eq(profileAdmissions.profileId, state.profile.id))
  }

  async authorize(job: FamilyAdmissionJob) {
    return this.withJob(job, async (tx, state, at, deadline) => {
      if (state.attempt.state !== 'pending') return 'lost' as const
      const qualified = await this.qualification(tx, state, at)
      if (qualified.state === 'denied') {
        await this.cancelling(tx, state, at, qualified.failure)
        return 'cancelling' as const
      }
      if (qualified.state === 'unavailable') return 'unavailable' as const
      windowCheck(this.clock, at, Math.min(deadline, qualified.deadline))
      return 'allowed' as const
    })
  }

  async complete(
    job: FamilyAdmissionJob,
    reservationInput: ProfileCapacityReservation,
    materializationInput: FamilyLearnerMaterializationReceipt,
  ) {
    const receipt = ProfileCapacityReservationSchema.parse(reservationInput),
      materialization = FamilyLearnerMaterializationReceiptSchema.parse(materializationInput)
    const expected = job.reservation,
      custody = expected.learner.custody
    if (
      custody.kind !== 'family_account' ||
      receipt.operationId !== expected.operationId ||
      receipt.allocationId !== expected.allocationId ||
      receipt.profileId !== job.profileId ||
      JSON.stringify(receipt.source) !== JSON.stringify(expected.source) ||
      receipt.allocationVersion !== 1 ||
      materialization.operationId !== job.materialization.operationId ||
      materialization.purpose !== job.materialization.purpose ||
      materialization.admissionAttemptId !== job.attemptId ||
      materialization.authProfileCreatedAtUTC6 !== job.materialization.authProfileCreatedAtUTC6 ||
      materialization.sourceHash !== job.materialization.sourceHash ||
      materialization.requestHash !== learnerMaterializationV2RequestHash(job.materialization) ||
      materialization.profileId !== job.profileId ||
      materialization.familyId !== custody.familyId ||
      materialization.creatorAccountSnapshotId !== job.materialization.creatorAccountSnapshotId
    )
      return 'unavailable' as const
    return this.withJob(job, async (tx, state, at, leaseDeadline) => {
      if (state.attempt.state !== 'pending') return 'lost' as const
      if (
        Date.parse(receipt.checkedAt) > at.getTime() ||
        Date.parse(receipt.validUntil) <= at.getTime()
      )
        return 'unavailable' as const
      const qualified = await this.qualification(tx, state, at)
      if (qualified.state === 'denied') {
        await this.cancelling(tx, state, at, qualified.failure)
        return 'cancelling' as const
      }
      if (qualified.state === 'unavailable') return 'unavailable' as const
      const deadline = Math.min(leaseDeadline, qualified.deadline, Date.parse(receipt.validUntil))
      windowCheck(this.clock, at, deadline)
      await tx
        .update(profiles)
        .set({ admissionState: 'ready', updatedAt: at })
        .where(eq(profiles.id, job.profileId))
      await tx
        .update(profileAdmissionAttempts)
        .set({
          state: 'admitted',
          version: state.attempt.version + 1,
          failureCode: null,
          updatedAt: at,
        })
        .where(eq(profileAdmissionAttempts.id, job.attemptId))
      await tx
        .update(profileAdmissions)
        .set({
          status: 'completed',
          completedAt: at,
          leaseId: null,
          leaseUntil: null,
          lastErrorCode: null,
          updatedAt: at,
        })
        .where(eq(profileAdmissions.profileId, job.profileId))
      windowCheck(this.clock, at, deadline)
      return 'ready' as const
    })
  }

  async beginCancellation(job: FamilyAdmissionJob, reason: FamilyAdmissionFailure) {
    const result = await this.withJob(job, async (tx, state, at) => {
      if (state.attempt.state !== 'pending') return false
      await this.cancelling(tx, state, at, reason)
      return true
    })
    return result === true
  }

  async retry(job: FamilyAdmissionJob, nextAttemptAt: Date, failure: FamilyAdmissionFailure) {
    const result = await this.withJob(job, async (tx, state, at) => {
      if (!Number.isFinite(nextAttemptAt.getTime()) || nextAttemptAt < at)
        throw new FamilyAuthorityUnavailableError()
      await tx
        .update(profileAdmissions)
        .set({
          nextAttemptAt,
          lastErrorCode: failure,
          leaseId: null,
          leaseUntil: null,
          updatedAt: at,
        })
        .where(eq(profileAdmissions.profileId, state.profile.id))
      return true
    })
    return result === true
  }

  async cancelled(job: FamilyAdmissionJob, input: ProfileCapacityCancellation) {
    const receipt = ProfileCapacityCancellationSchema.parse(input),
      expected = job.reservation
    if (
      receipt.operationId !== job.cancellationOperationId ||
      receipt.reservationOperationId !== expected.operationId ||
      receipt.allocationId !== expected.allocationId ||
      receipt.profileId !== job.profileId ||
      JSON.stringify(receipt.source) !== JSON.stringify(expected.source)
    )
      return false
    const result = await this.withJob(job, async (tx, state, at) => {
      if (state.attempt.state !== 'cancelling') return false
      const [successor] = await tx
        .select()
        .from(profileAdmissionAttempts)
        .where(eq(profileAdmissionAttempts.predecessorId, state.attempt.id))
        .for('update')
      if (state.attempt.cancelAction === 'replace' && successor?.state !== 'waiting_predecessor')
        throw new ProfileCreationConflictError()
      await tx
        .update(profileAdmissionAttempts)
        .set({
          state: state.attempt.cancelAction === 'regularize' ? 'needs_action' : 'cancelled',
          cancelAction: null,
          version: state.attempt.version + 1,
          updatedAt: at,
        })
        .where(eq(profileAdmissionAttempts.id, state.attempt.id))
      if (state.attempt.cancelAction === 'replace' && successor) {
        await tx
          .update(profileAdmissionAttempts)
          .set({ state: 'pending', version: successor.version + 1, updatedAt: at })
          .where(eq(profileAdmissionAttempts.id, successor.id))
        await tx
          .update(profileAdmissions)
          .set({
            currentAttemptId: successor.id,
            leaseId: null,
            leaseUntil: null,
            nextAttemptAt: at,
            lastErrorCode: null,
            updatedAt: at,
          })
          .where(eq(profileAdmissions.profileId, job.profileId))
      } else {
        const terminal = state.attempt.cancelAction === 'cancel'
        await tx
          .update(profileAdmissions)
          .set({
            status: terminal ? 'cancelled' : 'pending',
            completedAt: terminal ? at : null,
            leaseId: null,
            leaseUntil: null,
            updatedAt: at,
          })
          .where(eq(profileAdmissions.profileId, job.profileId))
      }
      return true
    })
    return result === true
  }

  async change(actorInput: VerifiedActor, input: FamilyAdmissionChangeCommand) {
    const actor = VerifiedActorSchema.parse(actorInput),
      command = FamilyAdmissionChangeCommandSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
    const [intent] = await this.db
      .select()
      .from(profileCreationIntents)
      .where(eq(profileCreationIntents.profileId, command.profileId))
    if (!intent) throw new ForbiddenError('Perfil indisponível.')
    const requestHash = sha256Hex(JSON.stringify({ purpose: 'family_admission_change', command })),
      start = now(this.clock)
    return this.db.transaction(async (tx) => {
      await lockScope(tx, actor.actorId, intent.familyId, command.profileId)
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now: at, limitUntil }) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('guardianship-policy-published', 0))`,
          )
          const authority = await readGuardianAuthority(
              tx,
              actor.actorId,
              command.profileId,
              'organize_activities',
              at,
              false,
            ),
            member = await membership(tx, actor.actorId, intent.familyId, at)
          if (!authority || !member)
            throw new ForbiddenError('Responsabilidade e gestão familiar atuais são necessárias.')
          limitUntil(authority.validUntil)
          limitUntil(member.endsAt)
          const [profile] = await tx
            .select()
            .from(profiles)
            .where(eq(profiles.id, command.profileId))
          if (
            profile?.status !== 'active' ||
            profile.custodyKind !== 'family_account' ||
            profile.familyId !== intent.familyId
          )
            throw new ProfileCreationConflictError()
          await assertProfileRequestOpen(tx, actor.actorId, {
            kind: 'change',
            requestId: command.requestId,
          })
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`family-admission-change:${actor.actorId}:${command.requestId}`}, 0))`,
          )
          const [replay] = await tx
            .select()
            .from(profileAdmissionChanges)
            .where(
              and(
                eq(profileAdmissionChanges.userId, actor.actorId),
                eq(profileAdmissionChanges.requestId, command.requestId),
              ),
            )
          if (replay) {
            if (replay.requestHash !== requestHash || replay.profileId !== command.profileId)
              throw new ProfileCreationConflictError()
            const [attempt] = await tx
              .select()
              .from(profileAdmissionAttempts)
              .where(eq(profileAdmissionAttempts.id, replay.attemptId))
            if (!attempt) throw new ProfileCreationConflictError()
            return view(attempt)
          }
          const [admission] = await tx
            .select()
            .from(profileAdmissions)
            .where(eq(profileAdmissions.profileId, command.profileId))
            .for('update')
          if (profile.admissionState !== 'pending') throw new ProfileCreationConflictError()
          const [current] = await tx
            .select()
            .from(profileAdmissionAttempts)
            .where(eq(profileAdmissionAttempts.id, command.expectedAttemptId))
            .for('update')
          if (
            !admission ||
            !current ||
            admission.currentAttemptId !== current.id ||
            current.profileId !== command.profileId ||
            current.version !== command.expectedVersion ||
            ['cancelling', 'waiting_predecessor', 'admitted'].includes(current.state)
          )
            throw new ProfileCreationConflictError()
          let target = current
          if (command.action === 'replace_source') {
            const waiting = current.state === 'pending'
            const [successor] = await tx
              .insert(profileAdmissionAttempts)
              .values({
                id: this.newId(),
                profileId: command.profileId,
                userId: actor.actorId,
                authorityRef: authority.guardian.authorityDecisionRef,
                sourceKind: command.source.kind,
                sourceId: command.source.id,
                sourceVersion: command.source.version,
                allocationId: this.newId(),
                reservationOperationId: this.newId(),
                cancellationOperationId: this.newId(),
                materializationOperationId: this.newId(),
                predecessorId: current.id,
                state: waiting ? 'waiting_predecessor' : 'pending',
                createdAt: at,
                updatedAt: at,
              })
              .returning()
            if (!successor) throw new FamilyAuthorityUnavailableError()
            target = successor
            if (waiting)
              await tx
                .update(profileAdmissionAttempts)
                .set({
                  state: 'cancelling',
                  cancelAction: 'replace',
                  version: current.version + 1,
                  updatedAt: at,
                })
                .where(eq(profileAdmissionAttempts.id, current.id))
            await tx
              .update(profileAdmissions)
              .set({
                currentAttemptId: waiting ? current.id : successor.id,
                status: 'pending',
                completedAt: null,
                leaseId: null,
                leaseUntil: null,
                nextAttemptAt: at,
                lastErrorCode: null,
                updatedAt: at,
              })
              .where(eq(profileAdmissions.profileId, command.profileId))
          } else if (current.state === 'pending') {
            const [changed] = await tx
              .update(profileAdmissionAttempts)
              .set({
                state: 'cancelling',
                cancelAction: 'cancel',
                version: current.version + 1,
                updatedAt: at,
              })
              .where(eq(profileAdmissionAttempts.id, current.id))
              .returning()
            if (!changed) throw new FamilyAuthorityUnavailableError()
            target = changed
            await tx
              .update(profileAdmissions)
              .set({ leaseId: null, leaseUntil: null, nextAttemptAt: at, updatedAt: at })
              .where(eq(profileAdmissions.profileId, command.profileId))
          } else if (current.state === 'needs_action') {
            // Its reservation already has a terminal cancellation receipt.
            const [changed] = await tx
              .update(profileAdmissionAttempts)
              .set({ state: 'cancelled', version: current.version + 1, updatedAt: at })
              .where(eq(profileAdmissionAttempts.id, current.id))
              .returning()
            if (!changed) throw new FamilyAuthorityUnavailableError()
            target = changed
            await tx
              .update(profileAdmissions)
              .set({
                status: 'cancelled',
                completedAt: at,
                leaseId: null,
                leaseUntil: null,
                updatedAt: at,
              })
              .where(eq(profileAdmissions.profileId, command.profileId))
          }
          await tx.insert(profileAdmissionChanges).values({
            id: this.newId(),
            userId: actor.actorId,
            requestId: command.requestId,
            requestHash,
            profileId: command.profileId,
            attemptId: target.id,
            createdAt: at,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: actor.actorId,
            action: `auth.family_admission.${command.action}`,
            method: 'POST',
            path: '/auth/families/profiles/admission',
            targetId: command.profileId,
            requestId: command.requestId,
            status: 202,
            createdAt: at,
          })
          windowCheck(this.clock, start, Infinity)
          return view(target)
        },
      )
    })
  }

  /** Read-only: current attempt only for a guardian who can follow this child right now. */
  async view(actorInput: VerifiedActor, profileId: string) {
    const actor = VerifiedActorSchema.parse(actorInput),
      at = now(this.clock)
    return readForCurrentParent(this.db, this.clock, actor, at, async (tx, userId) => {
      const authority = await readGuardianAuthority(
        tx,
        userId,
        profileId,
        'read_progress',
        at,
        false,
      )
      if (!authority) throw new ForbiddenError('Perfil indisponível.')
      const [row] = await tx
        .select({ attempt: profileAdmissionAttempts, profile: profiles })
        .from(profileAdmissions)
        .innerJoin(profiles, eq(profiles.id, profileAdmissions.profileId))
        .innerJoin(
          profileAdmissionAttempts,
          eq(profileAdmissionAttempts.id, profileAdmissions.currentAttemptId),
        )
        .where(eq(profileAdmissions.profileId, profileId))
      if (
        row?.profile.status !== 'active' ||
        row.profile.custodyKind !== 'family_account' ||
        row.attempt.profileId !== profileId
      )
        throw new ForbiddenError('Perfil indisponível.')
      return {
        value: view(row.attempt),
        validUntil: authority.validUntil?.getTime() ?? Number.POSITIVE_INFINITY,
      }
    })
  }
}
