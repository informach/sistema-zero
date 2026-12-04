import { type SQL, sql } from 'drizzle-orm'
import { PARTIAL_REFUND_LIMIT } from '../../../domain/payment/partial-refund'

/** Financial projection only. The caller passes a fixed internal SQL table/alias, never input. */
function instant(value: SQL): SQL {
  return sql`case when jsonb_typeof(${value})='string'
    and (${value}#>>'{}') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$'
    then isfinite((${value}#>>'{}')::timestamptz)
      and to_char((${value}#>>'{}')::timestamptz at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')=(${value}#>>'{}')
    else false end`
}

/**
 * One bounded lateral projection per payment, aggregated entirely in PostgreSQL.
 * Missing partialRefunds is legacy absence; malformed present facts are signalled, never zero.
 * Native financial fields stay authoritative even if attribution gains additional fields.
 * Full REFUNDED is the total ceiling: its cash event is only the remainder after succeeded
 * partials, whose own completedAt events survive. No pending reservation is settled cash.
 */
export function settledRefundsSql(payment: SQL): SQL {
  const meta = sql`${payment}.metadata`,
    amount = sql`${payment}.amount_in_cents`
  const operation = sql`${meta}->'refundOperation'`
  return sql`(
    with entries as materialized (
      select value as v from jsonb_array_elements(case when jsonb_typeof(${meta}->'partialRefunds')='array'
        then ${meta}->'partialRefunds' else '[]'::jsonb end)
    ), facts as materialized (
      select v,
        case when jsonb_typeof(v->'amountInCents')='string' and v->>'amountInCents' ~ '^[1-9][0-9]{0,15}$'
          then (v->>'amountInCents')::bigint else null end as cents,
        case when ${instant(sql`v->'completedAt'`)} then (v->>'completedAt')::timestamptz end as completed_at,
        coalesce(jsonb_typeof(v)='object'
          and v->>'id' ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
          and v->>'paymentId'=${payment}.id::text and v->>'consumerId'=${payment}.consumer_id
          and v->>'txid'=${payment}.txid
          and jsonb_typeof(v->'key')='string' and length(trim(v->>'key')) between 1 and 200
          and jsonb_typeof(v->'providerRefundId')='string' and v->>'providerRefundId' ~ '^[A-Za-z0-9]{1,35}$'
          and jsonb_typeof(v->'state')='string' and v->>'state' in ('EXECUTING','UNKNOWN','PENDING','SUCCEEDED','REJECTED')
          and ${instant(sql`v->'requestedAt'`)} and ${instant(sql`v->'startedAt'`)}
          and (v->'observedAt'='null'::jsonb or ${instant(sql`v->'observedAt'`)})
          and case when v->>'state' in ('SUCCEEDED','REJECTED')
            then ${instant(sql`v->'completedAt'`)} and ${instant(sql`v->'observedAt'`)}
              and jsonb_typeof(v->'providerStatus')='string' and length(trim(v->>'providerStatus')) between 1 and 200
            else v->'completedAt'='null'::jsonb end,false) as valid
      from entries
    ), partial as (
      select coalesce(bool_and(valid and cents is not null),true)
          and count(*)<=${PARTIAL_REFUND_LIMIT} and count(*)=count(distinct v->>'id')
          and count(*)=count(distinct (v->>'consumerId',v->>'key'))
          and count(*)=count(distinct v->>'providerRefundId')
          and count(*) filter(where v->>'state' not in ('SUCCEEDED','REJECTED'))<=1
          and coalesce(sum(cents) filter(where v->>'state'<>'REJECTED'),0)<=${amount} as valid,
        coalesce(sum(cents) filter(where v->>'state'='SUCCEEDED'),0)::bigint as settled,
        coalesce(jsonb_agg(jsonb_build_object('amount',cents,'at',completed_at))
          filter(where v->>'state'='SUCCEEDED'),'[]'::jsonb) as events
      from facts
    ), full_fact as (
      select case when ${operation} is null then true else coalesce(
        jsonb_typeof(${operation})='object'
        and ${operation}->>'paymentId'=${payment}.id::text
        and ${operation}->>'consumerId'=${payment}.consumer_id
        and jsonb_typeof(${operation}->'amountInCents')='string'
        and ${operation}->>'amountInCents' ~ '^[1-9][0-9]*$'
        and (${operation}->>'amountInCents')::bigint=${amount}
        and ${operation}->>'state' in ('EXECUTING','UNKNOWN','PENDING','SUCCEEDED','REJECTED')
        and case when ${operation}->>'state' in ('SUCCEEDED','REJECTED')
          then ${instant(sql`${operation}->'completedAt'`)} and ${instant(sql`${operation}->'observedAt'`)}
          else ${operation}->'completedAt'='null'::jsonb end
        and (${payment}.status<>'REFUNDED' or ${operation}->>'state'='SUCCEEDED'),false) end as valid,
        case when ${payment}.status='REFUNDED' then
          case when ${operation} is not null then
            case when ${instant(sql`${operation}->'completedAt'`)} then (${operation}->>'completedAt')::timestamptz end
          when ${meta}?'refundedAt' then
            case when ${instant(sql`${meta}->'refundedAt'`)} then (${meta}->>'refundedAt')::timestamptz end
          else ${payment}.updated_at end end as completed_at
    )
    select coalesce(partial.valid and full_fact.valid
      and (not(${meta}?'partialRefunds') or jsonb_typeof(${meta}->'partialRefunds')='array')
      and (not exists(select 1 from entries) or ${payment}.status in ('PAID','REFUNDED'))
      and (${payment}.status<>'REFUNDED' or full_fact.completed_at is not null),false) as valid,
      case when ${payment}.status='REFUNDED' then ${amount} else partial.settled end as settled,
      partial.events || case when ${payment}.status='REFUNDED' and ${amount}>partial.settled
        then jsonb_build_array(jsonb_build_object('amount',${amount}-partial.settled,'at',full_fact.completed_at))
        else '[]'::jsonb end as events
    from partial cross join full_fact
  )`
}

/** Never publish plausible zeroes from a corrupt persisted financial source. No SQL/PII in error. */
export function assertRefundProjectionValid(invalid: boolean | number | null | undefined): void {
  if (invalid !== false && invalid !== 0)
    throw new Error('Fonte de devoluções dos indicadores indisponível.')
}
