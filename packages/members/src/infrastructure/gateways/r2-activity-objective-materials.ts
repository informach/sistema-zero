import { awaitWithSignal } from '@sistemazero/core/http'
import type { ActivityObjectiveMaterials } from '../../domain/ports/activity-objective-materials.port'

/** Private content-addressed reader. Does not issue URLs or accept arbitrary keys. */
export class R2ActivityObjectiveMaterials implements ActivityObjectiveMaterials {
  private readonly client: Bun.S3Client
  constructor(config: {
    accountId: string
    accessKeyId: string
    secretAccessKey: string
    bucket: string
  }) {
    this.client = new Bun.S3Client({
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      region: 'auto',
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      bucket: config.bucket,
    })
  }
  async read(input: { sha256: string; bytes: number }, parent: AbortSignal) {
    const { sha256, bytes } = input
    if (
      !/^[a-f0-9]{64}$/.test(sha256) ||
      !Number.isInteger(bytes) ||
      bytes < 1 ||
      bytes > 20 * 1024 * 1024
    )
      throw new Error('Invalid objective material budget')
    const signal = AbortSignal.any([parent, AbortSignal.timeout(30_000)])
    signal.throwIfAborted()
    const reader = this.client.file(`activity-materials/${sha256}`).stream().getReader()
    const chunks: Uint8Array[] = []
    let length = 0,
      completed = false
    try {
      while (true) {
        const part = await awaitWithSignal(() => reader.read(), signal)
        if (part.done) {
          completed = true
          break
        }
        length += part.value.byteLength
        if (length > bytes) throw new Error('Objective material exceeds pinned size')
        chunks.push(part.value)
      }
      if (length !== bytes) throw new Error('Objective material size mismatch')
      const output = new Uint8Array(length)
      let offset = 0
      for (const chunk of chunks) {
        output.set(chunk, offset)
        offset += chunk.byteLength
      }
      return output
    } finally {
      if (!completed) await reader.cancel()
      reader.releaseLock()
    }
  }
}
