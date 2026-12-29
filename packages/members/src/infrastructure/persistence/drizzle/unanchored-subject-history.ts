import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'

/** An originally institutional subject cannot silently adopt files written by a V1 account path. */
export async function hasLegacyInstitutionalCreationHistoryOn(
  tx: Pick<Database, 'execute'>,
  profileId: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [row] = await tx.execute<{ present: boolean }>(sql`select exists (
    select 1 from members.creations where user_id=${profileId}::uuid and audience='kids'
    union all select 1 from members.creation_inventory_floors where user_id=${profileId}::uuid and audience='kids'
    union all select 1 from members.studio_sealed_heads where user_id=${profileId}::uuid and audience='kids'
    union all select 1 from members.studio_sealed_objects where user_id=${profileId}::uuid and audience='kids'
    union all select 1 from members.pinta_causal_units where user_id=${profileId}::uuid and audience='kids'
    union all select 1 from members.pinta_causal_objects where user_id=${profileId}::uuid and audience='kids'
  ) as present`)
  if (!row || typeof row.present !== 'boolean') throw new Error('Origem de arquivos indisponível.')
  return row.present
}

/** Só recusa adoção: não atribui namespace, geração, licença ou conteúdo antigo ao sujeito atual.
 * O escritor detém A → perfil → quota; leitores usam o próprio snapshot e nunca inserem222. */
export async function hasUnanchoredSubjectHistoryOn(
  tx: Pick<Database, 'execute'>,
  input: LearningStorageIdentity,
  beforeSql: () => Promise<void>,
): Promise<boolean> {
  const identity = LearningStorageIdentitySchema.parse(input),
    owner = learningSubjectCoordinates(identity),
    audience = learningAudience(identity.kind),
    profileOnly =
      identity.kind === 'learner_profile'
        ? sql`(
      exists(select 1 from members.kids_journey_earned where user_id=${owner.userId}::uuid)
      or exists(select 1 from members.parent_controls where user_id=${owner.userId}::uuid)
      or exists(select 1 from members.usage_time_days where user_id=${owner.userId}::uuid)
      or exists(select 1 from members.usage_time_clocks where user_id=${owner.userId}::uuid)
      or exists(select 1 from members.live_enrollments where learner_id=${owner.userId}::uuid)
    )`
        : sql`(
      exists(select 1 from members.adult_journey_grants where user_id=${owner.userId}::uuid)
      or exists(select 1 from members.adult_journey_reached where user_id=${owner.userId}::uuid)
    )`
  await beforeSql()
  const [row] = await tx.execute<{ exists: boolean }>(sql`select (
    exists(select 1 from members.gamification_profiles where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.xp_events where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.coin_events where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.user_badges where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.mission_claims where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.avatar_configs where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.avatar_inventory where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.room_state where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.room_inventory where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.morada_houses where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.creator_journey_course_grants where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.mastery_submissions where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.mastery_awards where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.studio_block_grants where user_id=${owner.userId}::uuid and audience=${audience})
    or exists(select 1 from members.learning_lesson_subjects where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid)
    or exists(select 1 from (
      select subject_kind,subject_id from members.learning_creations
      union all select subject_kind,subject_id from members.learning_creation_inventory_floors
      union all select subject_kind,subject_id from members.learning_studio_sealed_heads
      union all select subject_kind,subject_id from members.learning_studio_sealed_objects
      union all select subject_kind,subject_id from members.learning_pinta_causal_units
      union all select subject_kind,subject_id from members.learning_pinta_causal_objects
    ) facts where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid)
    or ${profileOnly}) as "exists"`)
  if (!row || typeof row.exists !== 'boolean') throw new Error('Histórico do sujeito indisponível.')
  return row.exists
}
