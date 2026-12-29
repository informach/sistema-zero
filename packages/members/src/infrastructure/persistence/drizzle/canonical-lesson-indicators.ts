import { type SQL, sql } from 'drizzle-orm'
import { canonicalLearnerProfiles, learningLessonSubjects } from './schema'
/** Counts-only reporting. A current course audience never classifies an old learner fact. */
export function canonicalLessonIndicatorFact(
  alias: 'p' | 'lc' | 'evidence' | 'milestone',
  excludeAccountIds: readonly string[],
): SQL {
  const kind = sql.raw(`${alias}.subject_kind`),
    person = sql.raw(`${alias}.user_id`),
    lesson = sql.raw(`${alias}.lesson_id`)
  const excluded = excludeAccountIds.length
    ? sql`and (case when binding.subject_kind='adult_account' then binding.subject_id not in (${sql.join(
        excludeAccountIds.map((id) => sql`${id}::uuid`),
        sql`,`,
      )}) else coalesce(binding.creator_account_snapshot_id not in (${sql.join(
        excludeAccountIds.map((id) => sql`${id}::uuid`),
        sql`,`,
      )}),true) end)`
    : sql``
  return sql`exists (select 1 from ${learningLessonSubjects} binding
  left join ${canonicalLearnerProfiles} profile on profile.profile_id=binding.subject_id and binding.subject_kind='learner_profile'
  where binding.subject_id=${person} and binding.subject_kind=${kind} and binding.lesson_id=${lesson} ${alias === 'evidence' || alias === 'milestone' ? sql`and binding.creator_account_snapshot_id is not distinct from ${sql.raw(`${alias}.account_id`)}` : sql``}
  and ((binding.subject_kind='adult_account' and binding.creator_account_snapshot_id=binding.subject_id)
    or (binding.subject_kind='learner_profile' and profile.profile_id is not null and profile.deleted_at is null and profile.creator_account_snapshot_id is not distinct from binding.creator_account_snapshot_id)) ${excluded})`
}
