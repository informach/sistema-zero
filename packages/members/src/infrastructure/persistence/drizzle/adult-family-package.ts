import { sql } from 'drizzle-orm'
import { TRIAL_POLICY, trialSourceId } from '../../../domain/access-rights/family-trial'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O adulto usa o pacote familiar vigente sem consumir uma vaga de criança. */
export async function adultFamilyPackageUntilOn(
  tx: Tx,
  familyIds: readonly string[],
  at: string,
  lock = false,
) {
  return familyPackageUntilOn(tx, familyIds, at, lock, 'purchase_or_trial')
}

/** O convite só é ocultado por uma compra. O próprio teste deve continuar visível. */
export function paidFamilyPackageUntilOn(tx: Tx, familyId: string, at: string) {
  return familyPackageUntilOn(tx, [familyId], at, false, 'purchase')
}

/** Mesma prova comercial do adulto, limitada à vaga vigente do próprio perfil. */
export function learnerFamilyPackageUntilOn(
  tx: Tx,
  familyId: string,
  profileId: string,
  at: string,
) {
  return familyPackageUntilOn(tx, [familyId], at, false, 'purchase_or_trial', profileId)
}

async function familyPackageUntilOn(
  tx: Tx,
  familyIds: readonly string[],
  at: string,
  lock: boolean,
  sources: 'purchase' | 'purchase_or_trial',
  profileId?: string,
) {
  if (!familyIds.length) return null
  const purchase = sql`s.kind='purchase' and g.policy_version=${PURCHASE_FULFILLMENT_POLICY}
      and exists (select 1 from members.purchase_source_periods p
        where p.source_kind=s.kind and p.source_id=s.id and p.base_source_id is null
          and p.period_starts_at<=${at}::timestamptz and p.period_ends_at>g.starts_at
          ${lock ? sql`for share of p` : sql``})`
  // Exige a ativação gravada para a mesma família e a mesma janela de sete dias.
  // Uma concessão manual avulsa não equivale à experiência gratuita.
  const trial =
    sources === 'purchase'
      ? sql``
      : sql`or (
    s.kind='manual' and g.policy_version=${TRIAL_POLICY}
    and (s.beneficiary_id, s.id) in (${sql.join(
      familyIds.map((id) => sql`(${id}::uuid, ${trialSourceId(id)}::uuid)`),
      sql`,`,
    )})
    and exists (select 1 from members.family_trials t
      where t.family_id=s.beneficiary_id and t.started_at=g.starts_at and t.ends_at=g.ends_at
      ${lock ? sql`for share of t` : sql``})
  )`
  const seat =
    profileId === undefined
      ? sql``
      : sql`
    join members.profile_allocations a on a.source_kind=s.kind and a.source_id=s.id
      and a.beneficiary_kind=s.beneficiary_kind and a.beneficiary_id=s.beneficiary_id
      and a.profile_id=${profileId}::uuid and a.state='active'
      and a.starts_at<=${at}::timestamptz and (a.ends_at is null or a.ends_at>${at}::timestamptz)`
  const end = profileId === undefined ? sql`g.ends_at` : sql`least(g.ends_at,a.ends_at)`
  const [row] = await tx.execute<{ until: string | null }>(sql`
    select floor(extract(epoch from ${end})*1000)::text as until
    from members.access_grant_sources s
    join members.access_grants g on g.source_kind=s.kind and g.source_id=s.id
      and g.beneficiary_kind=s.beneficiary_kind and g.beneficiary_id=s.beneficiary_id
      and g.source_version=s.version
    ${seat}
    where s.beneficiary_kind='family' and s.beneficiary_id in (${sql.join(
      familyIds.map((id) => sql`${id}::uuid`),
      sql`,`,
    )})
      and s.state='confirmed'
      and g.status='active' and g.revoked_at is null
      and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
      and g.actions @> '["read","start"]'::jsonb
      and g.starts_at<=${at}::timestamptz and g.ends_at>${at}::timestamptz
      and ((${purchase}) ${trial})
      order by ${end} desc, g.id
      limit 1
      ${lock ? sql`for share of s, g` : sql``}
  `)
  return row?.until ? Number(row.until) : null
}
