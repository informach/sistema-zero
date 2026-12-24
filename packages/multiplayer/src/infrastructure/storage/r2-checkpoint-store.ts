import { S3Client } from 'bun'
import {
  assertBlobKey,
  type CheckpointBlobLister,
  type CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'

export interface R2CheckpointStoreConfig {
  accountId: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  /**
   * Só a certificação de carga (MP-58): um servidor S3 local no lugar do R2 (nenhum custo no R2 de
   * verdade). Sem isto, o endereço é sempre o da conta no R2.
   */
  endpoint?: string
  /** Só com `endpoint`: a região que o servidor S3 local confere (o R2 usa `auto`). */
  region?: string
}

/**
 * Bucket PRIVADO do R2 para os objetos da retomada (6.5), separado dos artefatos públicos. Fala a
 * API S3 do R2 pelo cliente do Bun; não depende de cabeçalhos S3 que o R2 não suporta (a
 * integridade é o SHA-256 que a aplicação calcula e confere). Credencial só do serviço.
 */
export class R2CheckpointStore implements CheckpointBlobStore, CheckpointBlobLister {
  readonly #client: S3Client

  constructor(config: R2CheckpointStoreConfig) {
    this.#client = new S3Client({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      bucket: config.bucket,
      endpoint: config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`,
      region: config.endpoint ? (config.region ?? 'auto') : 'auto',
    })
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    await this.#client.write(assertBlobKey(key), bytes, { type: 'application/octet-stream' })
  }

  async get(key: string): Promise<Uint8Array | null> {
    const file = this.#client.file(assertBlobKey(key))
    if (!(await file.exists())) return null
    return new Uint8Array(await file.arrayBuffer())
  }

  async delete(key: string): Promise<void> {
    await this.#client.delete(assertBlobKey(key))
  }

  list(prefix: string, limit: number): Promise<string[]> {
    return listCheckpointKeys(this.#client, prefix, limit)
  }
}

/** Uma página incompleta não pode ser interpretada como o fim da limpeza da sala. */
export async function listCheckpointKeys(
  client: Pick<S3Client, 'list'>,
  prefix: string,
  limit: number,
): Promise<string[]> {
  assertBlobKey(prefix)
  const keys: string[] = []
  const seen = new Set<string>()
  let continuationToken: string | undefined
  while (keys.length < limit) {
    const page = await client.list({
      prefix,
      maxKeys: Math.min(1000, limit - keys.length),
      ...(continuationToken ? { continuationToken } : {}),
    })
    for (const item of page.contents ?? []) {
      if (!item.key?.startsWith(prefix)) throw new Error('Objeto fora do prefixo solicitado.')
      keys.push(assertBlobKey(item.key))
      if (keys.length >= limit) return keys
    }
    if (!page.isTruncated) break
    continuationToken = page.nextContinuationToken
    if (!continuationToken || seen.has(continuationToken)) {
      throw new Error('Paginação incompleta do diário da sala.')
    }
    seen.add(continuationToken)
  }
  return keys
}
