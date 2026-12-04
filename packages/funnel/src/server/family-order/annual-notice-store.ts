import {
  FAMILY_SUBSCRIPTION_RULES,
  isFamilyBaseDelivery,
  type PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import { sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { annualRenewalNotices } from '../../db/schema'
import type { AnnualNoticeStore } from './annual-notices'

/**
 * Bases de 12 meses entregues (a operação concluída guarda o período que o Members gravou) que
 * terminam na janela, sem o último aviso enviado e sem renovação já paga pela mesma família (o
 * componente financiado com `renew_license` que começa no fim deste período).
 */
export function createAnnualNoticeStore(db: Database): AnnualNoticeStore {
  return {
    async candidates({ now, until, limit }) {
      const rows = await db.execute<{
        order_id: string
        account_id: string
        component_id: string
        ends_at: string
        component: PurchasedOfferComponent
        sent: number[] | null
      }>(sql`
        select o.id as order_id, o.account_id, f.component_id, f.period->>'endsAt' as ends_at,
          c.value as component,
          (select array_agg(n.notice_days) from funil.annual_renewal_notices n
            where n.order_id = f.order_id and n.component_id = f.component_id) as sent
        from funil.fulfillment_operations f
        join funil.family_orders o on o.id = f.order_id
        join funil.purchased_components pc
          on pc.order_id = f.order_id and pc.component_id = f.component_id
        cross join lateral jsonb_array_elements(o.snapshot->'components') as c(value)
        -- Mesma régua civil do Core, ANTES do LIMIT: o menor prazo já alcançado.
        cross join lateral (
          select min(days) as days
          from (values ${sql.join(
            FAMILY_SUBSCRIPTION_RULES.annualNoticeDays.map((days) => sql`(${days}::int)`),
            sql`, `,
          )}) as notices(days)
          where days >= (
            ((f.period->>'endsAt')::timestamptz at time zone 'America/Sao_Paulo')::date
            - (${now.toISOString()}::timestamptz at time zone 'America/Sao_Paulo')::date)
        ) due
        where f.state = 'completed' and pc.review_reason is null
          and c.value->>'id' = f.component_id::text
          and c.value->'duration'->>'kind' = 'calendar_months'
          and c.value->'duration'->>'months' = '12'
          -- Espelho estreito de isFamilyBaseDelivery (o Core decide de novo abaixo): sem ele as
          -- bibliotecas de 12 meses ocupariam o lote para sempre.
          and c.value->'delivery'->>'kind' = 'resource_access'
          and c.value->'delivery'->'resources' @> '[{"kind":"journey","audience":"kids"}]'::jsonb
          and not c.value->'delivery'->'resources' @> '[{"kind":"activity_library"}]'::jsonb
          and f.period->>'endsAt' is not null
          and (f.period->>'endsAt')::timestamptz > ${now.toISOString()}::timestamptz
          and (f.period->>'endsAt')::timestamptz <= ${until.toISOString()}::timestamptz
          and ((f.period->>'endsAt')::timestamptz at time zone 'America/Sao_Paulo')::date
            > (${now.toISOString()}::timestamptz at time zone 'America/Sao_Paulo')::date
          and due.days is not null
          and not exists (
            select 1 from funil.annual_renewal_notices n
            where n.order_id = f.order_id and n.component_id = f.component_id
              and n.notice_days <= due.days)
          and not exists (
            select 1 from funil.family_orders r
            join funil.purchased_components rc
              on rc.order_id = r.id and rc.funding_state = 'funded'
            cross join lateral jsonb_array_elements(r.snapshot->'components') as rv(value)
            where r.family_id = o.family_id and rv.value->>'id' = rc.component_id::text
              and rv.value->'acquisition'->>'kind' = 'renew_license'
              and (rv.value->'acquisition'->>'acquiredStartsAt')::timestamptz
                = (f.period->>'endsAt')::timestamptz)
        order by (f.period->>'endsAt')::timestamptz, f.order_id, f.component_id
        limit ${limit}`)
      const seen = new Set<string>()
      return [...rows].flatMap((row) => {
        const key = `${row.order_id}:${row.component_id}`
        if (seen.has(key) || !isFamilyBaseDelivery(row.component.delivery)) return []
        seen.add(key)
        return [
          {
            orderId: row.order_id,
            componentId: row.component_id,
            accountId: row.account_id,
            periodEnd: new Date(row.ends_at).toISOString(),
            sentDays: (row.sent ?? []).map(Number),
          },
        ]
      })
    },
    async record(input) {
      await db
        .insert(annualRenewalNotices)
        .values({
          orderId: input.orderId,
          componentId: input.componentId,
          noticeDays: input.noticeDays,
          periodEndsAt: new Date(input.periodEnd),
          sentAt: input.sentAt,
        })
        .onConflictDoNothing()
    },
  }
}
