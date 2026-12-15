import { resourcesCovering } from '@sistemazero/core/access-rights'
import { sql } from 'drizzle-orm'
import {
  isPurchasedFamilyTool,
  licenseCoverage,
} from '../../../domain/access-rights/access-decision'
import {
  type AccessSelection,
  AccessSelectionSchema,
} from '../../../domain/access-rights/access-facts'
import { DrizzleAccessRightsRepository } from './access-rights.repository'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Consulta e aceite usam a mesma régua. No aceite: fonte → concessão → alocação, sem RPC. */
export async function readProfileLicenseEvidenceOn(
  tx: Tx,
  input: AccessSelection,
  at: () => number,
  budget: () => Promise<void>,
  lock: boolean,
  purchasedFamilyId?: string,
) {
  const selection = AccessSelectionSchema.parse(input)
  let keys: Set<string> | null = null,
    ids: Set<string> | null = null
  if (lock) {
    const covering = sql.join(
      resourcesCovering(selection.resource).map(
        (resource) => sql`${JSON.stringify(resource)}::jsonb`,
      ),
      sql`, `,
    )
    const eligible = sql`g.resource in (${covering}) and
      ((g.beneficiary_kind='profile' and g.beneficiary_id=${selection.profileId}::uuid) or exists (
        select 1 from members.profile_allocations a where a.source_kind=g.source_kind and a.source_id=g.source_id
          and a.profile_id=${selection.profileId}::uuid and a.state='active'))`
    await budget()
    const sources = await tx.execute<{ kind: string; id: string }>(sql`
      select s.kind,s.id from members.access_grant_sources s
      where exists(select 1 from members.access_grants g where g.source_kind=s.kind and g.source_id=s.id and ${eligible})
      order by s.kind,s.id for share`)
    keys = new Set(sources.map((source) => `${source.kind}:${source.id}`))
    await budget()
    const grants = await tx.execute<{ id: string }>(sql`select g.id from members.access_grants g
      where ${eligible} order by g.id for share`)
    ids = new Set(grants.map((grant) => grant.id))
    await budget()
    await tx.execute(sql`select a.id from members.profile_allocations a
      where a.profile_id=${selection.profileId}::uuid and a.state='active' order by a.id for share`)
  }
  await budget()
  const evidence = await new DrizzleAccessRightsRepository(tx).evidence(selection)
  const selected = evidence.filter(
    (item) =>
      (purchasedFamilyId === undefined || isPurchasedFamilyTool(item, purchasedFamilyId)) &&
      (ids === null || ids.has(item.grant.id)) &&
      (keys === null || keys.has(`${item.grant.source.kind}:${item.grant.source.id}`)),
  )
  return licenseCoverage(selection, selected, new Date(at()))
}
