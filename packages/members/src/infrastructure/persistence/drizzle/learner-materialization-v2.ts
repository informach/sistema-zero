import {
  type LearnerMaterializationV2Command,
  LearnerMaterializationV2CommandSchema,
  learnerMaterializationV2RequestHash,
} from '@sistemazero/core/profile-admission/materialization-v2'
import { eq, sql } from 'drizzle-orm'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type {
  KidsJourneyOwner,
  KidsJourneyPolicyRecord,
} from '../../../domain/ports/kids-journey-repository.port'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { lockCanonicalSubject } from './canonical-subject-lock'
import {
  insertCreationSubjectGenerationOn,
  readCreationSubjectGenerationOn,
} from './creation-subject-generation-sql'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { learnerMaterializationOperations } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>
type Pedagogy = {
  lockPolicy(tx: Tx, exclusive: boolean, beforeSql: Budget): Promise<void>
  readPolicy(
    tx: Tx,
    allowInitializing: boolean,
    beforeSql: Budget,
  ): Promise<KidsJourneyPolicyRecord>
  reconcileProfile(
    tx: Tx,
    owner: KidsJourneyOwner,
    policy: KidsJourneyPolicyRecord,
    beforeSql: Budget,
  ): Promise<void>
}

/** Só o chamador S2S Auth autenticado entrega este propósito durável. Não é uma sessão Study. */
export async function materializeLearnerV2(
  db: Database,
  input: LearnerMaterializationV2Command,
  clock: () => Date,
  pedagogy: Pedagogy,
): Promise<{ policyVersion: number } | null> {
  const command = LearnerMaterializationV2CommandSchema.parse(input),
    requestHash = learnerMaterializationV2RequestHash(command),
    identity = {
      kind: 'learner_profile' as const,
      profileId: command.learner.profileId,
      creatorAccountSnapshotId: command.creatorAccountSnapshotId,
    },
    owner = { userId: identity.profileId, accountId: identity.creatorAccountSnapshotId },
    started = clock().getTime()
  let last = started
  const current = () => {
    const at = clock().getTime()
    if (!Number.isFinite(started) || !Number.isFinite(at) || at < last || at >= started + 2000)
      throw new LearningIdentityUnavailableError()
    last = at
    return new Date(at)
  }
  current()
  return withPrivateLearningStorage(() =>
    db.transaction(async (tx) => {
      const beforeSql = async () => {
        const remaining = Math.max(1, Math.ceil(started + 2000 - current().getTime()))
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        current()
      }
      await beforeSql()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`learner-materialization:${command.operationId}`},0))`,
      )
      await beforeSql()
      const [previous] = await tx
        .select()
        .from(learnerMaterializationOperations)
        .where(eq(learnerMaterializationOperations.id, command.operationId))
      if (previous && (previous.requestHash !== requestHash || previous.profileId !== owner.userId))
        throw new LearnerProfileConflictError()
      await lockCanonicalSubject(tx, identity, beforeSql)
      const generation = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
      if (
        generation &&
        (generation.origin !== owner.accountId ||
          generation.birth !== command.authProfileCreatedAtUTC6 ||
          generation.hashValid !== true)
      )
        throw new LearnerProfileConflictError()
      if (!generation) {
        await beforeSql()
        // Nunca adotar configuração/earned antigo pelo UUID; adulto de UUID igual é outro namespace.
        const [old] = await tx.execute<{ exists: boolean }>(sql`select (
        exists(select 1 from members.canonical_learner_profiles where profile_id=${owner.userId}::uuid)
        or exists(select 1 from members.kids_journey_earned where user_id=${owner.userId}::uuid)
        or exists(select 1 from members.gamification_profiles where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.avatar_configs where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.avatar_inventory where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.room_state where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.room_inventory where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.morada_houses where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.xp_events where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.user_badges where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.mission_claims where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.creator_journey_course_grants where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.mastery_submissions where user_id=${owner.userId}::uuid and audience='kids')
        or exists(select 1 from members.mastery_awards where user_id=${owner.userId}::uuid and audience='kids')
      ) as "exists"`)
        if (!old || old.exists) throw new LearnerProfileConflictError()
      }
      await lockCanonicalLearnerProfile(tx, identity, current(), beforeSql)
      if (!generation) {
        await insertCreationSubjectGenerationOn(
          tx,
          {
            identity,
            authCreatedAtUTC6: command.authProfileCreatedAtUTC6,
            sourceFrameSha256: command.sourceHash,
            acceptedAt: current(),
          },
          beforeSql,
        )
        const inserted = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
        if (
          !inserted ||
          inserted.origin !== owner.accountId ||
          inserted.birth !== command.authProfileCreatedAtUTC6 ||
          inserted.hashValid !== true
        )
          throw new LearnerProfileConflictError()
      }
      if (previous?.completedAt) {
        if (!previous.firstPolicyVersion || previous.firstPolicyVersion < 1)
          throw new LearnerProfileConflictError()
        current()
        return { policyVersion: previous.firstPolicyVersion }
      }
      if (!previous) {
        await beforeSql()
        await tx.insert(learnerMaterializationOperations).values({
          id: command.operationId,
          profileId: owner.userId,
          requestHash,
          createdAt: current(),
        })
      }
      await beforeSql()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${owner.userId}`},0))`,
      )
      await pedagogy.lockPolicy(tx, false, beforeSql)
      const policy = await pedagogy.readPolicy(tx, true, beforeSql)
      if (policy.phase !== 'published') {
        current()
        return null
      }
      await pedagogy.reconcileProfile(tx, owner, policy, beforeSql)
      await beforeSql()
      await tx
        .update(learnerMaterializationOperations)
        .set({ firstPolicyVersion: policy.version, completedAt: current() })
        .where(eq(learnerMaterializationOperations.id, command.operationId))
      current()
      return { policyVersion: policy.version }
    }),
  )
}
