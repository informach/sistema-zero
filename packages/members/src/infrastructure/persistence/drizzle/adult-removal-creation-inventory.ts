import { sql } from 'drizzle-orm'
import type { Database } from './db'

/**
 * Só inventaria. Virada, lote V2: a remoção adulta apaga as criações do adulto ANTES desta leitura
 * (o apagamento de um sujeito, com a retirada dos prefixos no R2), então os fatos canônicos do
 * adulto contam zero. Ficam, e contam: a âncora (`creation_subject_generations`), os recibos da
 * retirada canônica e o histórico da virada (planos, itens, cabeças e decisões), que são só chaves,
 * contagens e hashes; e os registros operacionais do perfil de UUID igual (outro sujeito).
 */
export async function readAdultCreationInventory(
  tx: Pick<Database, 'execute'>,
  accountId: string,
): Promise<Record<string, number>> {
  const rows = await tx.execute<{ key: string; n: number }>(sql`
    with native_facts as (
      select 'learning_creations' as key,subject_kind,subject_id from members.learning_creations where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_creation_inventory_floors',subject_kind,subject_id from members.learning_creation_inventory_floors where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_studio_sealed_heads',subject_kind,subject_id from members.learning_studio_sealed_heads where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_studio_sealed_objects',subject_kind,subject_id from members.learning_studio_sealed_objects where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_pinta_causal_units',subject_kind,subject_id from members.learning_pinta_causal_units where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_pinta_causal_objects',subject_kind,subject_id from members.learning_pinta_causal_objects where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'numbered_creation_intents',subject_kind,subject_id from members.numbered_creation_intents where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'learning_molda_objects',subject_kind,subject_id from members.learning_molda_objects where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'creation_subject_bindings',subject_kind,user_id from members.creation_subject_bindings where subject_kind in ('adult_account','learner_profile') and user_id=${accountId}::uuid
      union all select 'creation_subject_generations',subject_kind,subject_id from members.creation_subject_generations where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
      union all select 'canonical_creation_retirement_receipts',subject_kind,subject_id from members.canonical_creation_retirement_receipts where subject_kind in ('adult_account','learner_profile') and subject_id=${accountId}::uuid
    ), categories(key) as (values
      ('learning_creations'),('learning_creation_inventory_floors'),('learning_studio_sealed_heads'),
      ('learning_studio_sealed_objects'),('learning_pinta_causal_units'),('learning_pinta_causal_objects'),('learning_molda_objects'),('numbered_creation_intents'),('creation_subject_bindings'),('creation_subject_generations'),('canonical_creation_retirement_receipts')
    )
    select c.key,(select count(*)::int from native_facts f where f.key=c.key
      and f.subject_kind='adult_account' and f.subject_id=${accountId}::uuid) as n from categories c
    union all select 'creation_history_items',count(*)::int from members.creation_history_items where user_id=${accountId}::uuid
    union all select 'creation_history_heads',count(*)::int from members.creation_history_heads where user_id=${accountId}::uuid
    union all select 'creation_history_plans',count(*)::int from members.creation_history_plans p
      where exists(select 1 from members.creation_history_items i where i.plan_id=p.id and i.user_id=${accountId}::uuid)
    union all select 'creation_history_adult_decisions',count(*)::int from members.creation_history_decisions
      where user_id=${accountId}::uuid and target_kind='adult_account'
    union all select 'creation_history_unclassified_decisions',count(*)::int from members.creation_history_decisions
      where user_id=${accountId}::uuid and target_kind is null
    union all select 'hub_moderation_delivery_receipts',count(*)::int from members.hub_moderation_delivery_receipts
      where subject_kind='learner_profile' and subject_id=${accountId}::uuid
    union all select 'creation_child_operational_records',(
      (select count(*) from native_facts where subject_kind='learner_profile' and subject_id=${accountId}::uuid)
      +(select count(*) from members.creation_history_decisions where user_id=${accountId}::uuid and target_kind='learner_profile')
    )::int
  `)
  // Planos/itens/cabeças contêm só chaves, contagens e hashes. Não classificam a obra.
  // Controles e operações da fonte são governança global, não propriedade do operador.
  return Object.fromEntries(rows.map((row) => [row.key, Number(row.n)]))
}
