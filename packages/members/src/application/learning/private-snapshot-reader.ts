/** One bounded HTTP/gzip reader for authorized private lesson snapshots. */
import { gunzip } from 'node:zlib'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import { GallerySourceUnavailableError } from '../../domain/learning/gallery-source.errors'

export function privateSnapshotURL(base: URL, location: { storageKey: string; url: string }): string {
      const expected = new URL(
        location.storageKey.split('/').map(encodeURIComponent).join('/'),
        base,
      )
      let url: URL
      try {
        url = new URL(location.url)
      } catch {
        throw new ValidationError('O endereço da cópia privada é inválido.')
      }
      if (
        url.username ||
        url.password ||
        url.hash ||
        url.origin !== base.origin ||
        url.pathname !== expected.pathname
      )
        throw new ValidationError('O endereço não corresponde à cópia privada do projeto.')
      return url.href
    }

export function createBoundedPrivateSnapshotReader(
  request: typeof fetch,
  limits: { compressedBytes: number; jsonBytes: number },
): (url: string, signal: AbortSignal) => Promise<Uint8Array> {
    let compressedBytes = 0,
      jsonBytes = 0
    let decompressQueue = Promise.resolve()
    const read = async (url: string, readingSignal: AbortSignal): Promise<Uint8Array> => {
      const response = await awaitWithSignal(
        () => request(url, { signal: readingSignal, redirect: 'error' }),
        readingSignal,
        (late) => {
          void late.body?.cancel().catch(() => {})
        },
      )
      if (!response.ok || !response.body) {
        void response.body?.cancel().catch(() => {})
        throw new GallerySourceUnavailableError()
      }
      if (response.url && response.url !== url) {
        void response.body.cancel().catch(() => {})
        throw new ValidationError('O armazenamento redirecionou a cópia do projeto.')
      }
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let size = 0
      try {
        for (;;) {
          const chunk = await awaitWithSignal(() => reader.read(), readingSignal)
          if (chunk.done) break
          compressedBytes += chunk.value.byteLength
          if (compressedBytes > limits.compressedBytes)
            throw new ValidationError('A cópia comprimida excede o limite de leitura.')
          chunks.push(chunk.value)
          size += chunk.value.byteLength
        }
      } finally {
        void reader.cancel().catch(() => {})
      }
      // Download at most three parts concurrently, but inflate one at a time against the
      // aggregate remaining budget. Native asynchronous zlib does not block the event loop.
      const previous = decompressQueue
      const released = Promise.withResolvers<void>()
      decompressQueue = released.promise
      try {
        await awaitWithSignal(() => previous, readingSignal)
        const remaining = limits.jsonBytes - jsonBytes
        if (remaining <= 0) throw new ValidationError('A cópia excede o limite de leitura.')
        const decoded = await awaitWithSignal(
          () =>
            new Promise<Buffer>((resolve, reject) => {
              gunzip(
                Buffer.concat(chunks, size),
                { maxOutputLength: remaining },
                (error, result) => {
                  if (error)
                    reject(
                      new ValidationError(
                        'A cópia comprimida está inválida ou excede o limite de leitura.',
                      ),
                    )
                  else resolve(result)
                },
              )
            }),
          readingSignal,
        )
        jsonBytes += decoded.byteLength
        return decoded
      } finally {
        released.resolve()
      }
    }
  return read
}
