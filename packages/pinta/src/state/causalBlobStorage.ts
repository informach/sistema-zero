import type { UseStore } from 'idb-keyval'
import {
  localPreparedKey,
  PINTA_CAUSAL_BLOBS_KEY,
  PINTA_CAUSAL_PIN_BLOBS_KEY,
} from './assetAuthorityKeys'

// WebKit privado aceita IndexedDB, mas pode rejeitar até um Blob de um byte.
// A sonda não toca em desenhos e a chave nunca fica gravada (mesma transação).
const probes = new WeakMap<UseStore, Promise<boolean>>()
const buffers = new WeakMap<Blob, ArrayBuffer>()

function blobRefused(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === 'DataCloneError' || error.name === 'UnknownError')
  )
}

function needsBuffers(open: UseStore) {
  let probe = probes.get(open)
  if (!probe) {
    probe = open(
      'readwrite',
      (store) =>
        new Promise<boolean>((resolve, reject) => {
          const tx = store.transaction
          const key = 'pinta:probe:blob'
          tx.oncomplete = () => resolve(false)
          tx.onabort = () => {
            if (blobRefused(tx.error)) resolve(true)
            else reject(tx.error ?? new Error('A verificação do armazenamento foi interrompida.'))
          }
          try {
            store.add(new Blob(['x']), key)
          } catch (error) {
            // Alguns navegadores recusam a cópia antes de criar a requisição.
            if (!blobRefused(error)) throw error
            resolve(true)
            return
          }
          store.delete(key)
        }),
    )
    // Uma conexão fechada ou uma falha de cota não define o suporte do navegador.
    void probe.catch(() => probes.delete(open))
    probes.set(open, probe)
  }
  return probe
}

/** Reutiliza os bytes já lidos para SHA-256. A transação de gravação é síncrona. */
export async function prepareCausalBlob(open: UseStore, blob: Blob, bytes: ArrayBuffer) {
  if (await needsBuffers(open)) buffers.set(blob, bytes)
}

function binaryKey(key: string) {
  return (
    key.startsWith(localPreparedKey('')) ||
    key === PINTA_CAUSAL_BLOBS_KEY ||
    key === PINTA_CAUSAL_PIN_BLOBS_KEY
  )
}

export function encodeCausalBlobs(key: string, value: unknown): unknown {
  if (!(value instanceof Map) || !binaryKey(key)) return value
  let encoded: Map<unknown, unknown> | undefined
  for (const [id, blob] of value) {
    const bytes = buffers.get(blob)
    if (!bytes) continue
    encoded ??= new Map(value)
    encoded.set(id, { pintaGzipV1: bytes })
  }
  return encoded ?? value
}

export function decodeCausalBlobs(key: string, value: unknown): unknown {
  if (!(value instanceof Map) || !binaryKey(key)) return value
  for (const [id, entry] of value) {
    if (!(entry?.pintaGzipV1 instanceof ArrayBuffer)) continue
    const blob = new Blob([entry.pintaGzipV1])
    buffers.set(blob, entry.pintaGzipV1)
    value.set(id, blob)
  }
  return value
}
