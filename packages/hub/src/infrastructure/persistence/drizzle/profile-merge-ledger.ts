/**
 * Lote M do Sistema Zero Escola: o livro da junção no Hub, puro (sem banco). Cada linha movida
 * guarda a entidade a que pertence, a chave, a linha de antes e a de depois. A volta anda entidade
 * por entidade, do fim para o começo: uma entidade volta inteira (só as colunas de dono) quando
 * todas as linhas dela ainda têm o dono que a junção deixou; senão fica inteira em F (`preserved`).
 */

type Json = Record<string, unknown>

export const PROFILE_MERGE_HUB_TABLES = [
  'school_wall_posts',
  'threads',
  'comments',
  'general_content_subjects',
  'learning_publication_subjects',
] as const
export type ProfileMergeHubTable = (typeof PROFILE_MERGE_HUB_TABLES)[number]

/** As colunas de dono de cada tabela: as únicas que a junção muda e as únicas que a volta devolve. */
export const PROFILE_MERGE_OWNERSHIP: Readonly<Record<ProfileMergeHubTable, readonly string[]>> = {
  school_wall_posts: ['profile_id'],
  threads: ['author_id'],
  comments: ['author_id'],
  general_content_subjects: [
    'subject_id',
    'creator_account_snapshot_id',
    'subject_provenance',
    'subject_created_at',
    'subject_hash',
  ],
  learning_publication_subjects: [
    'subject_id',
    'creator_account_snapshot_id',
    'subject_provenance',
    'learner_profile_created_at',
  ],
}

export type ProfileMergeHubLedgerRow = {
  /** A entidade: `wall:<id>`, `wall_swap:<escola>.<bloco>`, `thread:<id>` ou `comment:<id>`. */
  entity: string
  table: ProfileMergeHubTable
  /** `{ id }` ou, nas tabelas de sujeito, `{ target_kind, target_id }`. */
  key: Json
  original: Json
  after: Json
}

/** A entidade e a chave de uma linha da autoria (o tópico ou o comentário com os sujeitos dele). */
export function authorshipEntry(
  table: Exclude<ProfileMergeHubTable, 'school_wall_posts'>,
  after: Json,
): { entity: string; key: Json } {
  if (table === 'threads') return { entity: `thread:${String(after.id)}`, key: { id: after.id } }
  if (table === 'comments') return { entity: `comment:${String(after.id)}`, key: { id: after.id } }
  return {
    entity: `${String(after.target_kind)}:${String(after.target_id)}`,
    key: { target_kind: after.target_kind, target_id: after.target_id },
  }
}

/** JSON com as chaves em ordem (o `jsonb` não garante a ordem que o JavaScript vê). */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.keys(value as Json)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical((value as Json)[key])}`)
      .join(',')}}`
  return JSON.stringify(value ?? null)
}

/** A linha de agora ainda tem o dono que a junção deixou (só as colunas de dono)? */
export function ownershipUnchanged(
  table: ProfileMergeHubTable,
  current: Json | null | undefined,
  after: Json,
): boolean {
  if (!current) return false
  return PROFILE_MERGE_OWNERSHIP[table].every(
    (column) => canonical(current[column]) === canonical(after[column]),
  )
}

/** As entidades do livro, na ordem inversa da aplicação (a última movida volta primeiro). */
export function ledgerEntities(
  rows: readonly ProfileMergeHubLedgerRow[],
): { entity: string; rows: ProfileMergeHubLedgerRow[] }[] {
  const order: string[] = []
  const groups = new Map<string, ProfileMergeHubLedgerRow[]>()
  for (const row of rows) {
    const group = groups.get(row.entity)
    if (group) group.push(row)
    else {
      groups.set(row.entity, [row])
      order.push(row.entity)
    }
  }
  return order.reverse().map((entity) => ({ entity, rows: groups.get(entity) ?? [] }))
}

/** Soma uma linha por tabela no balde. */
export function countRows(
  bucket: Record<string, number>,
  rows: readonly Pick<ProfileMergeHubLedgerRow, 'table'>[],
) {
  for (const row of rows) bucket[row.table] = (bucket[row.table] ?? 0) + 1
}
