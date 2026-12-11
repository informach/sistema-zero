import { type SQL, sql } from 'drizzle-orm'

/** SQL counterpart of Core isFamilyBaseDelivery, applied before queue/page limits. */
export function familyBaseDeliveryPredicate(delivery: SQL): SQL<boolean> {
  return sql<boolean>`(
    ${delivery}->>'kind' = 'resource_access'
    and ${delivery}->>'profileCapacity' is not null
    and (
      ${delivery}->'resources' @> '[{"kind":"digital_catalog","audience":"family"}]'::jsonb
      or (
        ${delivery}->'resources' @> '[{"kind":"journey","audience":"kids"}]'::jsonb
        and not ${delivery}->'resources' @> '[{"kind":"activity_library"}]'::jsonb
      )
    )
  )`
}
