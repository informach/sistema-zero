import { createHash } from 'node:crypto'
import { gunzip } from 'node:zlib'

/**
 * Leitura limitada da cópia selada atrás dos endereços assinados pelo BFF (o mesmo molde do
 * leitor da galeria no Members). O endereço só vale na base configurada e no caminho exato da
 * chave conferida; sem redirecionamento, com teto agregado de bytes comprimidos e descomprimidos.
 */
export class SealedCopyUnavailable extends Error {
  constructor(reason: string) {
    super(reason)
    this.name = 'SealedCopyUnavailable'
  }
}

export const SEALED_COPY_LIMITS = {
  compressedBytes: 40 * 1024 * 1024,
  jsonBytes: 128 * 1024 * 1024,
} as const

export const sha256Hex = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** A base do armazenamento: https (http só em loopback de teste), sem credencial nem query. */
export function sealedStorageBase(value: string, allowLoopbackHttp = false): URL {
  const base = new URL(value)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    (base.protocol !== 'https:' && !(allowLoopbackHttp && base.protocol === 'http:' && loopback))
  )
    throw new Error('Configure uma base HTTPS válida para as cópias dos projetos salvos.')
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  return base
}

/** O endereço assinado da chave, conferido contra a base antes de qualquer rede. */
export function signedLocation(base: URL, location: { storageKey: string; url: string }): string {
  const expected = new URL(location.storageKey.split('/').map(encodeURIComponent).join('/'), base)
  let url: URL
  try {
    url = new URL(location.url)
  } catch {
    throw new SealedCopyUnavailable('endereço inválido')
  }
  if (
    url.username ||
    url.password ||
    url.hash ||
    url.origin !== base.origin ||
    url.pathname !== expected.pathname
  )
    throw new SealedCopyUnavailable('endereço fora do armazenamento')
  return url.href
}

export interface SealedRead {
  readonly compressed: Uint8Array
  readonly json: Uint8Array
}

export function createSealedCopyReader(request: typeof fetch) {
  let compressedTotal = 0
  let jsonTotal = 0
  return async function read(url: string, signal: AbortSignal): Promise<SealedRead> {
    const response = await request(url, { signal, redirect: 'error' })
    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => undefined)
      throw new SealedCopyUnavailable(`armazenamento respondeu ${response.status}`)
    }
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let size = 0
    try {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        compressedTotal += chunk.value.byteLength
        if (compressedTotal > SEALED_COPY_LIMITS.compressedBytes)
          throw new SealedCopyUnavailable('cópia comprimida acima do teto')
        chunks.push(chunk.value)
        size += chunk.value.byteLength
      }
    } finally {
      await reader.cancel().catch(() => undefined)
    }
    const compressed = new Uint8Array(Buffer.concat(chunks, size))
    const remaining = SEALED_COPY_LIMITS.jsonBytes - jsonTotal
    if (remaining <= 0) throw new SealedCopyUnavailable('cópia acima do teto')
    const json = await new Promise<Buffer>((resolve, reject) => {
      gunzip(compressed, { maxOutputLength: remaining }, (error, result) =>
        error ? reject(new SealedCopyUnavailable('gzip inválido')) : resolve(result),
      )
    })
    jsonTotal += json.byteLength
    return { compressed, json: new Uint8Array(json) }
  }
}
