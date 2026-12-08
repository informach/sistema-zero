import { createHash } from 'node:crypto'
import type { ProfileMergeObjectCopier } from '../../domain/ports/profile-merge-objects.port'

const CANONICAL = /^subject-(?:lesson-)?creations\/v1\/learner_profile\//
const MAX_BYTES = 41_943_040

function sha(bytes: Uint8Array) {
  return createHash('sha256').update(bytes).digest('hex')
}

/**
 * Lote M: copia um objeto canônico de S para a chave canônica de F no bucket das criações (a mesma
 * credencial do projeto de casa da oficina, item 10). Lê a origem, confere o destino e só grava
 * quando ele não existe; depois relê o destino e exige os mesmos bytes. Um destino com outros bytes
 * é conflito, nunca sobrescrito.
 */
export class R2ProfileMergeObjectCopier implements ProfileMergeObjectCopier {
  private readonly client: Bun.S3Client

  constructor(config: {
    accountId: string
    accessKeyId: string
    secretAccessKey: string
    creationsBucket: string
  }) {
    this.client = new Bun.S3Client({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      region: 'auto',
      bucket: config.creationsBucket,
    })
  }

  private async read(key: string) {
    const file = this.client.file(key)
    if (!(await file.exists())) return null
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (bytes.byteLength > MAX_BYTES) throw new Error('Objeto acima do teto.')
    return bytes
  }

  async copy(input: { sourceKey: string; targetKey: string }) {
    if (!CANONICAL.test(input.sourceKey) || !CANONICAL.test(input.targetKey))
      throw new Error('Chave fora do armazenamento canônico do perfil.')
    const source = await this.read(input.sourceKey)
    if (!source) return { state: 'missing' as const, bytes: 0, sha256: null }
    const digest = sha(source)
    const existing = await this.read(input.targetKey)
    if (existing)
      return sha(existing) === digest
        ? { state: 'existing' as const, bytes: source.byteLength, sha256: digest }
        : { state: 'conflict' as const, bytes: existing.byteLength, sha256: sha(existing) }
    await this.client.write(input.targetKey, source, { type: 'application/gzip' })
    const written = await this.read(input.targetKey)
    if (!written || sha(written) !== digest)
      return {
        state: 'conflict' as const,
        bytes: written?.byteLength ?? 0,
        sha256: written ? sha(written) : null,
      }
    return { state: 'copied' as const, bytes: source.byteLength, sha256: digest }
  }
}
