import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type SQLWrapper, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { FamilyDependencyLicense } from '../../../domain/access-rights/access-facts'
import type { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import {
  CONTINUITY_ACTIONS,
  WORK_CONTINUITY_POLICY,
} from '../../../domain/access-rights/work-continuity'
import { accessResourceCoverageSql } from './access-resource-coverage'
import {
  familyDependencyRevisionFloorSql,
  familyDependentSourcePredicate,
} from './family-dependency-state'
import {
  accessGrantSources,
  accessGrants,
  accessSourceEndings,
  accessWorkContinuity,
  accessWorkStarts,
  profileAllocations,
} from './schema'

const ms = (value: SQLWrapper) => sql`(extract(epoch from ${value}) * 1000)::float8`

/** Same effective revocation for the candidate and its subsequently read receipt. */
export function workGrantRevocationSql() {
  return sql`coalesce(g.revoked_at, case when g.status = 'revoked' then coalesce(e.ended_at, s.updated_at) end)`
}

const Context = z.strictObject({
  qualified: z.boolean(),
  financial: z.boolean(),
  profileId: IdentityUuidSchema,
  familyId: IdentityUuidSchema.nullable(),
  allocationState: z.enum(['active', 'ended']).nullable(),
  allocationAgeVersion: z.number().int().positive().nullable(),
  minimumAgeVersion: z.number().int().nonnegative(),
  cachedCutMs: z.number().finite().nullable(),
  allocationEndMs: z.number().finite().nullable(),
  grantEndMs: z.number().finite().nullable(),
  grantRevokedMs: z.number().finite().nullable(),
  segmentStartMs: z.number().finite(),
  startedAtMs: z.number().finite(),
  coveredFromMs: z.number().finite(),
  coveredUntilMs: z.number().finite(),
})

/** Original native graph, not the derived source's own family classification. */
export function workContinuityContextSql(targetProfile: SQLWrapper) {
  const financial = familyDependentSourcePredicate({
    kind: sql`g.source_kind`,
    id: sql`g.source_id`,
    version: sql`g.source_version`,
    beneficiaryKind: sql`g.beneficiary_kind`,
  })
  return sql<unknown>`case when ${accessGrantSources.kind} = 'work_continuity' then (
    select jsonb_build_object(
      'qualified', c.cause <> 'security_revoked' and ws.profile_id=${targetProfile}
        and ${accessGrants.beneficiaryKind}='profile' and ${accessGrants.beneficiaryId}=ws.profile_id
        and ${accessGrants.resource}=ws.work and ${accessGrants.policyVersion}=${WORK_CONTINUITY_POLICY}
        and ${accessGrants.actions} <@ ws.allowed_actions
        and ${accessGrants.actions} <@ ${JSON.stringify(CONTINUITY_ACTIONS)}::jsonb
        and g.source_kind=ws.source_kind and g.source_id=ws.source_id
        and ${accessResourceCoverageSql(sql`g.resource`, sql`ws.licensed_resource`)}
        and (g.beneficiary_kind='profile' and g.beneficiary_id=ws.profile_id and c.allocation_id is null
          or a.id is not null and a.profile_id=ws.profile_id
            and a.source_kind=g.source_kind and a.source_id=g.source_id
            and a.beneficiary_kind=g.beneficiary_kind and a.beneficiary_id=g.beneficiary_id)
        and not exists (select 1 from ${accessSourceEndings} security_end
          where security_end.source_kind=ws.source_kind and security_end.source_id=ws.source_id
            and security_end.cause='security_revoked'),
      'financial', ${financial},
      'profileId', ws.profile_id, 'familyId', case when a.beneficiary_kind='family' then a.beneficiary_id end,
      'allocationState', a.state, 'allocationAgeVersion', a.family_dependency_age_version,
      'minimumAgeVersion', case when ${financial} and a.state='active'
        then ${familyDependencyRevisionFloorSql(sql`ws.profile_id`)} else 0 end,
      'cachedCutMs', ${ms(sql`a.family_dependent_until`)},
      'allocationEndMs', ${ms(sql`a.ends_at`)},
      'grantEndMs', ${ms(sql`g.ends_at`)},
      'grantRevokedMs', ${ms(workGrantRevocationSql())},
      'segmentStartMs', ${ms(sql`greatest(g.starts_at,coalesce(a.starts_at,g.starts_at))`)},
      'startedAtMs', ${ms(sql`ws.started_at`)},
      'coveredFromMs', ${ms(sql`c.covered_from`)}, 'coveredUntilMs', ${ms(sql`c.covered_until`)}
    )
    from ${accessWorkContinuity} c
    join ${accessWorkStarts} ws on ws.id=c.work_start_id
    join ${accessGrants} g on g.id=c.grant_id
    join ${accessGrantSources} s on s.kind=g.source_kind and s.id=g.source_id
    left join ${profileAllocations} a on a.id=c.allocation_id
    left join ${accessSourceEndings} e on e.source_kind=g.source_kind and e.source_id=g.source_id
    where c.receipt_id=${accessGrantSources.id}
  ) else null end`
}

type Resolution = { qualified: boolean; dependency: FamilyDependencyLicense | null }
/** A live financial allocation can change its end; a terminal allocation retains its recorded end. */
export function resolveWorkContinuityContext(
  input: unknown,
  facts?: FamilyDependencySnapshot,
): Resolution {
  const parsed = Context.safeParse(input)
  if (!parsed.success || !parsed.data.qualified) return { qualified: false, dependency: null }
  const row = parsed.data
  let dependency: FamilyDependencyLicense | null = null
  let cut: number | null = null
  if (row.financial) {
    if (row.allocationState === 'active') {
      const current = facts?.license(row.profileId, row.minimumAgeVersion)
      if (current?.state !== 'known' || current.familyId !== row.familyId)
        return { qualified: true, dependency: { state: 'unavailable' } }
      dependency = current
      cut = Date.parse(current.dependentUntil)
    } else if (
      row.allocationState === 'ended' &&
      row.allocationEndMs !== null &&
      row.cachedCutMs !== null &&
      row.allocationAgeVersion !== null
    )
      cut = row.cachedCutMs
    else return { qualified: false, dependency: null }
  }
  const until = Math.min(
    ...[row.grantEndMs, row.grantRevokedMs, row.allocationEndMs, cut].map(
      (value) => value ?? Infinity,
    ),
  )
  const matches =
    Number.isFinite(until) &&
    until === row.coveredUntilMs &&
    row.segmentStartMs === row.coveredFromMs &&
    row.segmentStartMs < until &&
    row.startedAtMs < until
  return matches
    ? { qualified: true, dependency }
    : row.financial && row.allocationState === 'active'
      ? { qualified: true, dependency: { state: 'unavailable' } }
      : { qualified: false, dependency: null }
}
