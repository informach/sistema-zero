import { REALIZADOR_SIMULADO_FAMILY_PREFIX } from '@sistemazero/core/activity-learning'
import { sql } from 'drizzle-orm'
import { activityAttempts } from './schema'

/** Basta uma questão privada na variante fixada para excluir a prova inteira do acompanhamento. */
export function realizadorVariant(variant: ReturnType<typeof sql>) {
  return sql<boolean>`exists (select 1 from jsonb_array_elements(${variant}->'steps') rs
    where starts_with(rs->'learning'->>'problemFamilyKey', ${REALIZADOR_SIMULADO_FAMILY_PREFIX}))`
}

export const realizadorAttempt = sql<boolean>`exists (select 1 from members.activity_revisions r
  cross join lateral jsonb_array_elements(r.content->'variants') v
  where r.id=${activityAttempts.revisionId} and v->>'id'=${activityAttempts.variantId}::text
    and ${realizadorVariant(sql`v`)})`

/** A prova de Educação financeira, em qualquer faixa (`simulado-<faixa>:educacao-financeira:…`). */
export const financeAttempt = sql<boolean>`exists (select 1 from members.activity_revisions r
  cross join lateral jsonb_array_elements(r.content->'variants') v
  cross join lateral jsonb_array_elements(v->'steps') s
  where r.id=${activityAttempts.revisionId} and v->>'id'=${activityAttempts.variantId}::text
    and s->'learning'->>'problemFamilyKey' like 'simulado-%:educacao-financeira:%')`
