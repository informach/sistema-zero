import { S3Client } from 'bun'
import {
  assertBlobKey,
  type CheckpointBlobStore,
} from '../../domain/ports/checkpoint-blob-store.port'

export interface R2CheckpointStoreConfig {
  accountId: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
}

/**
 * Bucket PRIVADO do R2 para os objetos da retomada (6.5), separado dos artefatos públicos. Fala a
 * API S3 do R2 pelo cliente do Bun; não depende de cabeçalhos S3 que o R2 não suporta (a
 * integridade é o SHA-256 que a aplicação calcula e confere). Credencial só do serviço.
 */
export class R2CheckpointStore implements CheckpointBlobStore {
  readonly #client: S3Client

  constructor(config: R2CheckpointStoreConfig) {
    this.#client = new S3Client({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      bucket: config.bucket,
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      region: 'auto',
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
}
