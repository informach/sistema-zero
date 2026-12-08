import { createHash, randomUUID } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'

/**
 * Virada, lote V4: o conjunto V1 descartável e rotulado da importação (linhas SQL, não autoridade
 * do Auth nem de bytes) e um R2 falso em memória com o trabalhador de bytes, na mesma forma do
 * `creation-history-import-files.ts` do member-shell (copiar, ler os dois lados, medir).
 */
export const IMPORT_AT = '2026-12-06T12:00:00.123456Z'

export function fakeUgcStorage() {
  const objects = new Map<string, Uint8Array>()
  return {
    objects,
    /** Grava o gzip do JSON e devolve o tamanho e o sha256 (os fatos que a linha V1 guarda). */
    put(key: string, value: unknown) {
      const bytes = new Uint8Array(gzipSync(Buffer.from(JSON.stringify(value))))
      objects.set(key, bytes)
      return { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') }
    },
    sha(key: string) {
      const bytes = objects.get(key)
      return bytes ? createHash('sha256').update(bytes).digest('hex') : null
    },
  }
}
export type FakeUgcStorage = ReturnType<typeof fakeUgcStorage>

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** Uma passada do trabalhador: copia cada objeto planejado, mede os dois lados e registra. */
export async function drainCreationPrecopies(
  imports: CreationHistoryImportRepository,
  storage: FakeUgcStorage,
) {
  let after: string | null = null,
    measured = 0,
    missing = 0,
    conflicts = 0
  while (true) {
    const page = await imports.claimPrecopies({ after, limit: 100 })
    if (!page.length) break
    for (const entry of page) {
      const source = storage.objects.get(entry.sourceKey)
      if (!source) {
        missing++
        continue
      }
      // Como o trabalhador do member-shell: grava só se o destino não existe (o
      // `If-None-Match: *` do R2) e confere os bytes do destino antes de medir.
      if (!storage.objects.has(entry.targetKey))
        storage.objects.set(entry.targetKey, new Uint8Array(source))
      const target = storage.objects.get(entry.targetKey) ?? new Uint8Array()
      if (Buffer.compare(Buffer.from(target), Buffer.from(source)) !== 0) {
        conflicts++
        continue
      }
      const sourceJson = gunzipSync(source),
        targetJson = gunzipSync(target)
      JSON.parse(targetJson.toString('utf8'))
      await imports.measurePrecopy({
        sourceKeyHash: entry.sourceKeyHash,
        targetKeyHash: entry.targetKeyHash,
        planHash: entry.planHash,
        measurement: {
          sourceGzipSha256: sha256(source),
          targetGzipSha256: sha256(target),
          sourceJsonSha256: sha256(sourceJson),
          targetJsonSha256: sha256(targetJson),
          sourceBytes: source.byteLength,
          targetBytes: target.byteLength,
        },
      })
      measured++
    }
    const last = page.at(-1)
    after = last ? `${last.sourceKeyHash}:${last.targetKeyHash}:${last.planHash}` : null
  }
  return { measured, missing, conflicts }
}

export interface V1CreationSeed {
  id?: string
  audience: 'kids' | 'adult'
  user: string
  account: string
  tool: string
  item: string
  kind?: string
  revision?: number
  lastReserved?: number
  storageRef: string | null
  bytes: number
  parts?: unknown[]
  deleted?: boolean
  pendingRevision?: number
  causalManifest?: unknown
  paletteReceipt?: unknown
  studioReceipt?: unknown
}

/** Uma linha `creations` V1 com os marcadores de gravador verificado que as cercas da 0220 pedem. */
export async function seedV1Creation(connection: DbConnection, seed: V1CreationSeed) {
  const id = seed.id ?? randomUUID()
  await connection.sql.begin(async (tx) => {
    if (seed.tool === 'studio')
      await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
    else if (seed.tool === 'pinta' && seed.item === 'sz-pinta-palettes')
      await tx`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`
    else if (seed.tool === 'pinta')
      await tx`select set_config('members.pinta_graph_writer','unit-v1',true)`
    await tx`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,
      revision,last_reserved_revision,storage_ref,format_version,bytes,parts,deleted_at,pending_revision,pending_bytes,pending_name,
      causal_manifest,causal_sha256,palette_write_receipt,studio_seal_receipt,content_fingerprint,thumb)
    values (${id},${seed.audience},${seed.user},${seed.account},${seed.tool},${seed.item},'Obra',${seed.kind ?? 'pro'},
      ${IMPORT_AT},${IMPORT_AT},${IMPORT_AT},${seed.revision ?? 1},${seed.lastReserved ?? seed.revision ?? 1},${seed.storageRef},1,${seed.bytes},
      ${JSON.stringify(seed.parts ?? [])}::jsonb,${seed.deleted ? IMPORT_AT : null},${seed.pendingRevision ?? null},
      ${seed.pendingRevision ? 33 : null},${seed.pendingRevision ? 'Obra nova' : null},
      ${seed.causalManifest ? JSON.stringify(seed.causalManifest) : null}::jsonb,${seed.causalManifest ? 'e'.repeat(64) : null},
      ${seed.paletteReceipt ? JSON.stringify(seed.paletteReceipt) : null}::jsonb,
      ${seed.studioReceipt ? JSON.stringify(seed.studioReceipt) : null}::jsonb,${`v1:${'d'.repeat(64)}`},'data:image/png;base64,AAAA')`
  })
  return id
}

export async function seedV1Floor(
  connection: DbConnection,
  input: {
    user: string
    account: string
    audience: 'kids' | 'adult'
    tool: string
    requiredVersion: number
    graphEpoch: number
    requiresCausalRead: boolean
    paletteGeneration: string | null
  },
) {
  await connection.sql.begin(async (tx) => {
    if (input.paletteGeneration)
      await tx`select set_config('members.pinta_palette_writer','palette-cas-v1',true)`
    await tx`insert into members.creation_inventory_floors (user_id,account_id,audience,tool,required_version,graph_epoch,requires_causal_read,palette_generation)
      values (${input.user},${input.account},${input.audience},${input.tool},${input.requiredVersion},${input.graphEpoch},${input.requiresCausalRead},${input.paletteGeneration})`
  })
}

export async function seedV1StudioHead(
  connection: DbConnection,
  input: {
    user: string
    account: string
    audience: 'kids' | 'adult'
    item: string
    generation: string
  },
) {
  await connection.sql.begin(async (tx) => {
    await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
    await tx`insert into members.studio_sealed_heads (user_id,account_id,audience,item_id,generation)
      values (${input.user},${input.account},${input.audience},${input.item},${input.generation})`
  })
}

/** O texto exato de todas as linhas V1 (para provar que nada mudou). */
export async function dumpV1(connection: DbConnection) {
  const parts: string[] = []
  for (const table of [
    'creations',
    'creation_inventory_floors',
    'studio_sealed_heads',
    'studio_sealed_objects',
    'pinta_causal_units',
    'pinta_causal_objects',
  ]) {
    const rows = await connection.sql.unsafe(
      `select to_jsonb(t)::text as row from members.${table} t order by 1`,
    )
    parts.push(`${table}:${rows.map((row) => String(row.row)).join('\n')}`)
  }
  return parts.join('\n--\n')
}
