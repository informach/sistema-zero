import { type AnyColumn, type SQL, sql } from 'drizzle-orm'

/**
 * Virada, lote V4: uma linha canônica que veio da importação do histórico (`history_import`) só
 * vale para leitores e trabalhadores vivos depois da ativação (a fonte em `canonical`). Antes, ela
 * é uma cópia no escuro: igual ao V1 durante a pausa e apagada pela volta ao legado. Toda linha
 * nativa (`native_intent`) segue valendo como sempre.
 */
export function canonicalRowIsLive(provenance: AnyColumn | SQL): SQL {
  return sql`(${provenance} = 'native_intent' or exists(select 1 from members.creation_source_controls s
    where s.id = 'creations' and s.mode = 'canonical'))`
}
