import { createHash } from 'node:crypto'

export type ObjectDigest = Readonly<{ sha256: string; bytes: number }>

export class ObjectTooLargeError extends Error {
  constructor() {
    super('O arquivo passou do tamanho máximo.')
    this.name = 'ObjectTooLargeError'
  }
}

/**
 * SHA-256 e tamanho de um objeto lido em pedaços, sem guardar o arquivo inteiro na memória.
 * Passou do teto, para de ler e recusa: o arquivo nunca é confirmado por um prefixo.
 */
export async function digestStream(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<ObjectDigest> {
  const hash = createHash('sha256')
  const reader = stream.getReader()
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) throw new ObjectTooLargeError()
      hash.update(value)
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined)
    throw error
  } finally {
    reader.releaseLock()
  }
  return { sha256: hash.digest('hex'), bytes }
}
