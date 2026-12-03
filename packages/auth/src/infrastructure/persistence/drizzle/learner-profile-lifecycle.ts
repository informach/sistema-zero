import type { LearnerProfileLifecycle } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { learnerProfileCustodySql } from './learner-profile-custody'
import { profiles } from './schema'

/** Projeção literal compartilhada; a finalidade e a autoridade ficam no chamador. */
export async function readLearnerProfileLifecycleFacts(
  db: Pick<Database, 'execute'>,
  profileIds: readonly string[],
) {
  if (!profileIds.length) return []
  const ids = sql.join(
    profileIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  )
  const rows = await db.execute<
    { profileId: string; profile: LearnerProfileLifecycle | null } & Record<string, unknown>
  >(sql`
    with wanted as(select id,ord from unnest(array[${ids}]::uuid[]) with ordinality as target(id,ord))
    select wanted.id as "profileId",case when p.id is null then null else jsonb_build_object(
      'profileId',p.id,'creatorAccountSnapshotId',p.account_user_id,'status',p.status,'admissionState',p.admission_state,
      'detailsVersion',p.details_version,'createdAt',to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      'custody',${learnerProfileCustodySql()}
    ) end as profile from wanted left join ${profiles} p on p.id=wanted.id order by wanted.ord`)
  return Array.from(rows)
}
