import type { RightsInterval } from '@sistemazero/core/multiplayer/hosted-play'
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
  // Uma vaga adicional exige duas fontes vigentes na mesma família. A sua
  // validade termina junto com a primeira delas ou com a alocação do aluno.
  const seat =
    profileId === undefined
      ? sql``
      : sql`
    join eligible e on e.family_id=b.family_id and e.kind=b.kind
      and coalesce(e.base_source_id,e.id)=b.id
    join members.profile_allocations a on a.source_kind=e.kind and a.source_id=e.id
      and a.beneficiary_kind='family' and a.beneficiary_id=e.family_id
      and a.profile_id=${profileId}::uuid and a.state='active'
      and a.starts_at<=${at}::timestamptz and (a.ends_at is null or a.ends_at>${at}::timestamptz)`
  const end = profileId === undefined ? sql`b.ends_at` : sql`least(b.ends_at,e.ends_at,a.ends_at)`
  const [row] = await tx.execute<{ until: string | null }>(sql`
    with eligible as (
    select s.kind,s.id,s.beneficiary_id as family_id,g.ends_at,p.base_source_id
    from members.access_grant_sources s
    join members.access_grants g on g.source_kind=s.kind and g.source_id=s.id
      and g.beneficiary_kind=s.beneficiary_kind and g.beneficiary_id=s.beneficiary_id
      and g.source_version=s.version
    left join lateral (
      select term.base_source_id,term.source_id from members.purchase_source_periods term
      where term.source_kind=s.kind and term.source_id=s.id
        and term.period_starts_at<=${at}::timestamptz and term.period_ends_at>g.starts_at
        ${lock ? sql`for share of term` : sql``}
    ) p on true
    where s.beneficiary_kind='family' and s.beneficiary_id in (${sql.join(
      familyIds.map((id) => sql`${id}::uuid`),
      sql`,`,
    )})
      and s.state='confirmed'
      and g.status='active' and g.revoked_at is null
      and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
      and g.actions @> '["read","start"]'::jsonb
      and g.starts_at<=${at}::timestamptz and g.ends_at>${at}::timestamptz
      and ((s.kind='purchase' and g.policy_version=${PURCHASE_FULFILLMENT_POLICY} and p.source_id is not null) ${trial})
      ${lock ? sql`for share of s, g` : sql``}
    )
    select floor(extract(epoch from max(${end}))*1000)::text as until
    from eligible b
    ${seat}
    where b.base_source_id is null
  `)
  return row?.until ? Number(row.until) : null
}

/**
 * MP-11 (Passo 2): os PERÍODOS do pacote base da Família (o mesmo que o adulto usa no editor:
 * catálogo digital da família, compra conferida com período gravado ou a experiência gratuita
 * gravada), vigentes e passados, para o T do jogo hospedado do adulto. A vaga adicional (extra)
 * não entra: é de criança. Fonte revogada (estorno) vale até a revogação.
 */
export async function familyPackageIntervalsOn(
  db: Pick<Database, 'execute'>,
  familyIds: readonly string[],
): Promise<readonly RightsInterval[]> {
  if (!familyIds.length) return []
  const rows = await db.execute<{
    grant_id: string
    version: number
    starts_at: string
    ends_at: string | null
    revoked_until: string | null
  }>(sql`
    select g.id as grant_id, s.version,
      to_char(g.starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as starts_at,
      to_char(g.ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ends_at,
      case when g.status = 'revoked' or s.state = 'revoked'
        then to_char(coalesce(g.revoked_at, s.updated_at) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      end as revoked_until
    from members.access_grant_sources s
    join members.access_grants g on g.source_kind=s.kind and g.source_id=s.id
      and g.beneficiary_kind=s.beneficiary_kind and g.beneficiary_id=s.beneficiary_id
      and g.source_version=s.version
    where s.beneficiary_kind='family' and s.beneficiary_id in (${sql.join(
      familyIds.map((id) => sql`${id}::uuid`),
      sql`,`,
    )})
      and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
      and g.actions @> '["read","start"]'::jsonb
      and (
        (s.kind='purchase' and g.policy_version=${PURCHASE_FULFILLMENT_POLICY}
          and exists (select 1 from members.purchase_source_periods term
            where term.source_kind=s.kind and term.source_id=s.id)
          and not exists (select 1 from members.purchase_source_periods term
            where term.source_kind=s.kind and term.source_id=s.id and term.base_source_id is not null))
        or (s.kind='manual' and g.policy_version=${TRIAL_POLICY}
          and (s.beneficiary_id, s.id) in (${sql.join(
            familyIds.map((id) => sql`(${id}::uuid, ${trialSourceId(id)}::uuid)`),
            sql`,`,
          )})
          and exists (select 1 from members.family_trials t
            where t.family_id=s.beneficiary_id and t.started_at=g.starts_at and t.ends_at=g.ends_at))
      )
    order by g.starts_at, g.id
    limit 500
  `)
  return [...rows].flatMap((row) => {
    const start = Date.parse(row.starts_at)
    const ends = [row.ends_at, row.revoked_until]
      .filter((value): value is string => value !== null)
      .map((value) => Date.parse(value))
    const end = ends.length ? Math.min(...ends) : null
    if (!Number.isFinite(start) || (end !== null && end <= start)) return []
    return [
      {
        startsAt: new Date(start).toISOString(),
        endsAt: end === null ? null : new Date(end).toISOString(),
        sourceId: `family-package:${row.grant_id}`,
        sourceVersion: Math.max(1, Number(row.version)),
        benefits: { singlePlayer: true, multiplayer: false },
      },
    ]
  })
}
