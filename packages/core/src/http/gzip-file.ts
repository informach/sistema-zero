/** Server-only bounded, single-member gzip JSON reader. No application, SDK or codec imports. */
import { createHash } from 'node:crypto'
import { crc32, createInflateRaw } from 'node:zlib'

export interface VerifiedGzipBlob {
  body: ReadableStream<Uint8Array>
  contentType: string | null
  contentLength: number | null
}
export class UnverifiedGzipContent extends Error {}

async function readGzip(
  blob: VerifiedGzipBlob,
  expected: { bytes: number; sha256?: string },
  maxCompressedBytes: number,
  signal?: AbortSignal,
): Promise<{ gzip: Buffer; sha256: string }> {
  const reader = blob.body.getReader()
  let complete = false
  const cancel = () => {
    void reader.cancel(signal?.reason).catch(() => undefined)
  }
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    signal?.throwIfAborted()
    if (
      !Number.isSafeInteger(expected.bytes) ||
      expected.bytes < 1 ||
      expected.bytes > maxCompressedBytes ||
      blob.contentLength !== expected.bytes ||
      blob.contentType !== 'application/gzip'
    )
      throw new UnverifiedGzipContent('O tamanho e o tipo do arquivo não conferem.')

    const gzip = Buffer.allocUnsafe(expected.bytes)
    const digest = createHash('sha256')
    let received = 0
    while (true) {
      signal?.throwIfAborted()
      const { done, value } = await reader.read()
      signal?.throwIfAborted()
      if (done) break
      if (value.byteLength > gzip.byteLength - received)
        throw new UnverifiedGzipContent('O arquivo excede o tamanho reservado.')
      gzip.set(value, received)
      received += value.byteLength
      digest.update(value)
    }
    complete = true
    const sha256 = digest.digest('hex')
    if (
      received !== gzip.byteLength ||
      (expected.sha256 !== undefined && expected.sha256 !== sha256)
    )
      throw new UnverifiedGzipContent('O conteúdo recebido difere do arquivo reservado.')
    return { gzip, sha256 }
  } finally {
    signal?.removeEventListener('abort', cancel)
    if (!complete) await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

/** A portable gzip has exactly one member. Node gunzip also concatenates multiple members. */
function deflatePayload(gzip: Buffer): Buffer {
  const trailer = gzip.length - 8
  if (
    trailer <= 10 ||
    gzip[0] !== 0x1f ||
    gzip[1] !== 0x8b ||
    gzip[2] !== 8 ||
    (gzip[3]! & 0xe0) !== 0
  )
    throw new Error('Cabeçalho gzip inválido')

  const flags = gzip[3]!
  let start = 10
  if ((flags & 4) !== 0) {
    if (start + 2 > trailer) throw new Error('Cabeçalho gzip incompleto')
    start += 2 + gzip.readUInt16LE(start)
  }
  for (const flag of [8, 16]) {
    if ((flags & flag) === 0) continue
    const end = gzip.indexOf(0, start)
    if (end < 0 || end >= trailer) throw new Error('Cabeçalho gzip incompleto')
    start = end + 1
  }
  if ((flags & 2) !== 0) {
    if (
      start + 2 > trailer ||
      (crc32(gzip.subarray(0, start)) & 0xffff) !== gzip.readUInt16LE(start)
    )
      throw new Error('Checksum de cabeçalho gzip inválido')
    start += 2
  }
  if (start >= trailer) throw new Error('Arquivo gzip incompleto')
  return gzip.subarray(start, trailer)
}

async function decompressText(
  gzip: Buffer,
  maxJsonBytes: number,
  signal?: AbortSignal,
): Promise<{ text: string; jsonBytes: number }> {
  const deflate = deflatePayload(gzip)
  const inflate = createInflateRaw()
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const parts: string[] = []
  let length = 0
  let crc = 0
  inflate.end(deflate)
  try {
    for await (const chunk of inflate as AsyncIterable<Buffer>) {
      signal?.throwIfAborted()
      length += chunk.byteLength
      if (length > maxJsonBytes) throw new Error('Arquivo descomprimido grande demais')
      crc = crc32(chunk, crc)
      parts.push(decoder.decode(chunk, { stream: true }))
    }
    if (
      inflate.bytesWritten !== deflate.byteLength ||
      crc !== gzip.readUInt32LE(gzip.length - 8) ||
      length !== gzip.readUInt32LE(gzip.length - 4)
    )
      throw new Error('O arquivo gzip tem dados extras ou checksum incorreto')
    parts.push(decoder.decode())
    return { text: parts.join(''), jsonBytes: length }
  } finally {
    inflate.destroy()
  }
}

/** Capture exact gzip bytes, validate a single stream and account for every expanded byte. */
export async function readVerifiedCreationGzip(
  blob: VerifiedGzipBlob,
  expected: { bytes: number; sha256?: string },
  limits: { compressedBytes: number; jsonBytes: number },
  signal?: AbortSignal,
): Promise<{ gzip: Buffer; sha256: string; text: string; jsonBytes: number }> {
  const { gzip, sha256 } = await readGzip(blob, expected, limits.compressedBytes, signal)
  try {
    const text = await decompressText(gzip, limits.jsonBytes, signal)
    signal?.throwIfAborted()
    return { gzip, sha256, ...text }
  } catch (cause) {
    signal?.throwIfAborted()
    throw new UnverifiedGzipContent('O arquivo comprimido não pode ser conferido.', {
      cause,
    })
  }
}

