import { type SQL, sql } from 'drizzle-orm'

/**
 * Virada, lote V4: o hash de uma linha V1 ou canônica da importação, por uma projeção FIXA e
 * versionada (as colunas que existiam na importação), nunca pela linha inteira. Um `ADD COLUMN`
 * numa destas tabelas durante o freeze não muda o hash: a volta ao legado, a adoção e a prova
 * seguem valendo. Uma coluna removida, renomeada ou com outro tipo muda o hash e recusa (só
 * migration aditiva é permitida nestas tabelas durante um freeze).
 *
 * O livro (`creation_history_import_rows.digest_version`) guarda a versão de cada linha; quem
 * confere recalcula com a mesma versão. Uma versão nova acrescenta outra lista, nunca muda a 1.
 */
export const CREATION_HISTORY_ROW_DIGEST_VERSION = 1

const V1_CREATIONS = [
  'id',
  'audience',
  'user_id',
  'account_id',
  'tool',
  'item_id',
  'name',
  'kind',
  'item_updated_at',
  'revision',
  'format_version',
  'last_reserved_revision',
  'pending_revision',
  'pending_format_version',
  'causal_manifest',
  'causal_sha256',
  'layout_revision',
  'pending_unit',
  'pending_binding',
  'pending_attestation',
  'backfill_ticket',
  'pending_inventory_reader',
  'pending_palette_write',
  'palette_write_receipt',
  'studio_seal_receipt',
  'pending_studio_seal',
  'studio_seal_proof_sha256',
  'pending_bytes',
  'pending_name',
  'pending_kind',
  'pending_item_updated_at',
  'pending_thumb',
  'bytes',
  'storage_ref',
  'thumb',
  'parts',
  'pending_parts',
  'content_fingerprint',
  'pending_content_fingerprint',
  'deleted_at',
  'created_at',
  'synced_at',
] as const
const V1_FLOORS = [
  'user_id',
  'account_id',
  'audience',
  'tool',
  'required_version',
  'graph_epoch',
  'requires_causal_read',
  'palette_generation',
] as const
const V1_HEADS = ['user_id', 'account_id', 'audience', 'item_id', 'generation'] as const
const V1_STUDIO_OBJECTS = [
  'id',
  'user_id',
  'account_id',
  'audience',
  'item_id',
  'object_key',
  'part_nonce',
  'part_hash',
  'not_before',
  'locked_at',
  'attempts',
] as const
const V1_UNITS = [
  'user_id',
  'account_id',
  'audience',
  'op_id',
  'intent_hash',
  'state',
  'pages',
  'intent',
  'result',
  'expires_at',
] as const
const V1_PINTA_OBJECTS = [
  'id',
  'user_id',
  'account_id',
  'audience',
  'item_id',
  'object_key',
  'requires_fence',
  'not_before',
  'locked_at',
  'attempts',
] as const

/** A tabela canônica espelho: o dono renomeado e as colunas próprias do canônico. */
const canonical = (columns: readonly string[]) => [
  ...columns.map((column) =>
    column === 'user_id'
      ? 'subject_id'
      : column === 'account_id'
        ? 'creator_account_snapshot_id'
        : column,
  ),
  'subject_kind',
  'storage_origin_key',
  'provenance',
  'import_admission_id',
]

export const CREATION_HISTORY_ROW_DIGEST_COLUMNS: Readonly<
  Record<number, Readonly<Record<string, readonly string[]>>>
> = {
  1: {
    creations: V1_CREATIONS,
    creation_inventory_floors: V1_FLOORS,
    studio_sealed_heads: V1_HEADS,
    studio_sealed_objects: V1_STUDIO_OBJECTS,
    pinta_causal_units: V1_UNITS,
    pinta_causal_objects: V1_PINTA_OBJECTS,
    learning_creations: canonical(V1_CREATIONS),
    learning_creation_inventory_floors: canonical(V1_FLOORS),
    learning_studio_sealed_heads: canonical(V1_HEADS),
    learning_studio_sealed_objects: canonical(V1_STUDIO_OBJECTS),
    learning_pinta_causal_units: canonical(V1_UNITS),
    learning_pinta_causal_objects: canonical(V1_PINTA_OBJECTS),
  },
}

const NAME = /^[a-z_][a-z0-9_]*$/

function projection(alias: string, table: string, version: number): SQL {
  const columns = CREATION_HISTORY_ROW_DIGEST_COLUMNS[version]?.[table]
  if (!columns || !NAME.test(alias) || !columns.every((column) => NAME.test(column)))
    throw new Error(`Projeção do hash ausente: ${table} v${version}.`)
  // O jsonb normaliza a ordem das chaves: o texto sai igual para a mesma projeção.
  return sql.raw(`encode(sha256(convert_to((select coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb)
    from jsonb_each(to_jsonb(${alias})) e where e.key in (${columns.map((column) => `'${column}'`).join(',')}))::text,'UTF8')),'hex')`)
}

/**
 * O hash da linha `alias` da tabela `table`. Com a versão em SQL (a coluna do livro), escolhe a
 * projeção daquela linha; versão desconhecida dá nulo (nunca confere).
 */
export function creationHistoryRowDigest(
  alias: string,
  table: string,
  version: number | SQL = CREATION_HISTORY_ROW_DIGEST_VERSION,
): SQL {
  if (typeof version === 'number') return projection(alias, table, version)
  const versions = Object.keys(CREATION_HISTORY_ROW_DIGEST_COLUMNS).map(Number)
  return sql`(case ${version} ${sql.join(
    versions.map(
      (known) => sql`when ${sql.raw(String(known))} then ${projection(alias, table, known)}`,
    ),
    sql` `,
  )} end)`
}
