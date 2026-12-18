import { sql } from 'drizzle-orm'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Mesma base paga para a comunidade e as oficinas. Na reserva, a vigência é
 * conferida de novo sob os locks da transação, sem chamada à Auth. */
export async function adultFamilyPackageUntilOn(
  tx: Tx,
  familyIds: readonly string[],
  at: string,
  lock = false,
) {
  if (!familyIds.length) return null
  // O contrato do pacote completo exige globalCommunity e digitalCatalog juntos.
  // A vigência da concessão já inclui a tolerância mensal. Exige a base paga,
  // sem usar a vaga de uma criança, o comprador histórico ou o adicional.
  const [row] = await tx.execute<{ until: string | null }>(sql`
    select floor(extract(epoch from g.ends_at)*1000)::text as until
    from members.access_grant_sources s
    join members.access_grants g on g.source_kind=s.kind and g.source_id=s.id
      and g.beneficiary_kind=s.beneficiary_kind and g.beneficiary_id=s.beneficiary_id
      and g.source_version=s.version
    where s.beneficiary_kind='family' and s.beneficiary_id in (${sql.join(
      familyIds.map((id) => sql`${id}::uuid`),
      sql`,`,
    )})
      and s.kind='purchase' and s.state='confirmed'
      and g.status='active' and g.revoked_at is null
      and g.policy_version=${PURCHASE_FULFILLMENT_POLICY}
      and g.resource='{"kind":"digital_catalog","audience":"family"}'::jsonb
      and g.actions @> '["read","start"]'::jsonb
      and g.starts_at<=${at}::timestamptz and g.ends_at>${at}::timestamptz
      and exists (select 1 from members.purchase_source_periods p
        where p.source_kind=s.kind and p.source_id=s.id and p.base_source_id is null
          and p.period_starts_at<=${at}::timestamptz and p.period_ends_at>g.starts_at
          ${lock ? sql`for share of p` : sql``})
      order by g.ends_at desc, g.id
      limit 1
      ${lock ? sql`for share of s, g` : sql``}
  `)
  return row?.until ? Number(row.until) : null
}
