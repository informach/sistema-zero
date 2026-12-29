import type { CreationStoragePartRef } from '@sistemazero/core/creations/studio-sealed-storage'
import { resolveCreationPartKey } from '@sistemazero/core/creations/studio-sealed-storage'
import type { LiveHomeCandidate } from '@sistemazero/core/live'
import { and, desc, eq, isNotNull, isNull } from 'drizzle-orm'
import type {
  LiveHomeCreation,
  LiveHomeCreationIndex,
  LiveHomeProjectStorage,
} from '../../domain/ports/live-home-projects.port'
import { canonicalRowIsLive } from '../persistence/drizzle/canonical-provenance'
import { readCreationSourceMode } from '../persistence/drizzle/creation-source-control'
import type { Database } from '../persistence/drizzle/db'
import { creations, learningCreations } from '../persistence/drizzle/schema'

const CANONICAL = /^subject-creations\/v1\/[a-z_]+\//

type Row = {
  itemId: string
  name: string
  kind: string
  revision: number
  storageRef: string | null
  parts: CreationStoragePartRef[]
  sealed: unknown
  itemUpdatedAt: Date
}

function toCreation(learnerId: string, row: Row): LiveHomeCreation | null {
  if (!row.storageRef || row.revision < 1) return null
  const prefix = row.storageRef.match(CANONICAL)?.[0] ?? ''
  const partKeys = new Map<string, string>()
  for (const part of row.parts ?? [])
    partKeys.set(
      part.hash,
      prefix +
        resolveCreationPartKey(
          { userId: learnerId, tool: 'studio', itemId: row.itemId, audience: 'kids' },
          part,
        ),
    )
  return {
    itemId: row.itemId,
    name: row.name,
    kind: row.kind,
    revision: row.revision,
    storageRef: row.storageRef,
    partKeys,
    sealed: row.sealed != null || (row.parts ?? []).some((part) => !('rev' in part)),
  }
}

/**
 * Índice das criações do Estúdio do perfil: o canônico (`learning_creations`) manda; o antigo
 * (`creations`) só vale para o item que ainda não passou para o canônico. Só itens vivos e já
 * confirmados (com arquivo guardado).
 *
 * Virada, lote V5, pela fonte global:
 * - `legacy` e `frozen`: o canônico só do perfil da escola (sem conta criadora) e o V1, como hoje. A
 *   linha canônica da família (uma cópia importada no escuro, um corte abortado) não aparece.
 * - `canonical`: só o canônico, sem o V1. Uma obra apagada no canônico não volta pelo V1, e o que
 *   ficou fora da importação (em revisão) não é oferecido; a mesma régua da posse.
 */
export class DrizzleLiveHomeCreationIndex implements LiveHomeCreationIndex {
  constructor(private readonly db: Database) {}

  /** O modo da fonte global, numa leitura curta; sem a linha (ou com falha), o de hoje. */
  private async sourceIsCanonical() {
    return (await readCreationSourceMode(this.db)) === 'canonical'
  }

  private canonical(learnerId: string, canonicalSource: boolean, itemId?: string) {
    return this.db
      .select({
        itemId: learningCreations.itemId,
        name: learningCreations.name,
        kind: learningCreations.kind,
        revision: learningCreations.revision,
        storageRef: learningCreations.storageRef,
        parts: learningCreations.parts,
        sealed: learningCreations.studioSealReceipt,
        itemUpdatedAt: learningCreations.itemUpdatedAt,
      })
      .from(learningCreations)
      .where(
        and(
          eq(learningCreations.subjectKind, 'learner_profile'),
          eq(learningCreations.userId, learnerId),
          eq(learningCreations.tool, 'studio'),
          // Virada, lote V5: fora de `canonical`, só a linha do perfil da escola (sem conta
          // criadora), como hoje.
          ...(canonicalSource ? [] : [isNull(learningCreations.accountId)]),
          isNull(learningCreations.deletedAt),
          isNotNull(learningCreations.storageRef),
          // Virada, lote V4: a cópia importada só manda depois da ativação.
          canonicalRowIsLive(learningCreations.provenance),
          ...(itemId ? [eq(learningCreations.itemId, itemId)] : []),
        ),
      )
      .orderBy(desc(learningCreations.itemUpdatedAt))
      .limit(itemId ? 1 : 200)
  }

  private legacy(learnerId: string, itemId?: string) {
    return this.db
      .select({
        itemId: creations.itemId,
        name: creations.name,
        kind: creations.kind,
        revision: creations.revision,
        storageRef: creations.storageRef,
        parts: creations.parts,
        sealed: creations.studioSealReceipt,
        itemUpdatedAt: creations.itemUpdatedAt,
      })
      .from(creations)
      .where(
        and(
          eq(creations.userId, learnerId),
          eq(creations.audience, 'kids'),
          eq(creations.tool, 'studio'),
          isNull(creations.deletedAt),
          isNotNull(creations.storageRef),
          ...(itemId ? [eq(creations.itemId, itemId)] : []),
        ),
      )
      .orderBy(desc(creations.itemUpdatedAt))
      .limit(itemId ? 1 : 200)
  }

  async candidates(learnerId: string, limit: number): Promise<LiveHomeCandidate[]> {
    const canonicalSource = await this.sourceIsCanonical()
    const canonical: Row[] = await this.canonical(learnerId, canonicalSource)
    const legacy: Row[] = canonicalSource ? [] : await this.legacy(learnerId)
    const seen = new Set(canonical.map((row) => row.itemId))
    const rows: Row[] = [...canonical, ...legacy.filter((row) => !seen.has(row.itemId))]
    // O selado (cenário regional) ainda não vai para a oficina: nem aparece na escolha.
    return rows
      .filter((row) => {
        const creation = toCreation(learnerId, row)
        return creation !== null && !creation.sealed
      })
      .sort((a, b) => b.itemUpdatedAt.getTime() - a.itemUpdatedAt.getTime())
      .slice(0, limit)
      .map((row) => ({
        itemId: row.itemId,
        name: row.name,
        kind: row.kind,
        revision: row.revision,
        updatedAt: row.itemUpdatedAt.toISOString(),
      }))
  }

  async current(learnerId: string, itemId: string): Promise<LiveHomeCreation | null> {
    const canonicalSource = await this.sourceIsCanonical()
    const [canonical] = await this.canonical(learnerId, canonicalSource, itemId)
    if (canonical) return toCreation(learnerId, canonical)
    if (canonicalSource) return null
    const [legacy] = await this.legacy(learnerId, itemId)
    return legacy ? toCreation(learnerId, legacy) : null
  }
}

export interface LiveHomeR2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  /** As criações (bucket UGC). */
  creationsBucket: string
  /** As cópias da oficina (bucket privado). */
  copiesBucket: string
}

/** Lê a criação e grava a cópia pelo cliente S3 do próprio Bun (R2). */
export class R2LiveHomeProjectStorage implements LiveHomeProjectStorage {
  private readonly creationsClient: Bun.S3Client
  private readonly copiesClient: Bun.S3Client

  constructor(config: LiveHomeR2Config) {
    const base = {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      region: 'auto',
    }
    this.creationsClient = new Bun.S3Client({ ...base, bucket: config.creationsBucket })
    this.copiesClient = new Bun.S3Client({ ...base, bucket: config.copiesBucket })
  }

  private async read(client: Bun.S3Client, key: string, maxBytes: number) {
    const file = client.file(key)
    if (!(await file.exists())) return null
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (bytes.byteLength > maxBytes) throw new Error('Objeto acima do teto.')
    return bytes
  }

  async readCreationText(key: string, maxBytes: number): Promise<string | null> {
    const bytes = await this.read(this.creationsClient, key, maxBytes)
    if (!bytes) return null
    const text = Bun.gunzipSync(bytes)
    if (text.byteLength > maxBytes) throw new Error('Objeto acima do teto.')
    return new TextDecoder().decode(text)
  }

  async writeCopy(key: string, text: string): Promise<void> {
    await this.copiesClient.write(key, text, { type: 'application/json' })
  }

  /** Apaga tudo sob o prefixo das cópias (a retirada da vaga). Repete até a listagem vir vazia. */
  async deletePrefix(prefix: string): Promise<void> {
    if (!prefix.startsWith('live-home-copies/v1/')) throw new Error('Prefixo fora das cópias.')
    for (let page = 0; page < 100; page++) {
      const listed = await this.copiesClient.list({ prefix, maxKeys: 1000 })
      const keys = (listed.contents ?? []).map((item) => item.key)
      if (!keys.length) return
      for (const key of keys) await this.copiesClient.delete(key)
    }
    throw new Error('A retirada das cópias não terminou.')
  }

  async readCopy(key: string, maxBytes: number): Promise<string | null> {
    const bytes = await this.read(this.copiesClient, key, maxBytes)
    return bytes ? new TextDecoder().decode(bytes) : null
  }
}
