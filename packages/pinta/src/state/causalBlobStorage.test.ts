import { expect, test } from 'bun:test'
import type { UseStore } from 'idb-keyval'
import {
  localPreparedKey,
  PINTA_CAUSAL_BLOBS_KEY,
  PINTA_CAUSAL_PIN_BLOBS_KEY,
} from './assetAuthorityKeys'
import { decodeCausalBlobs, encodeCausalBlobs, prepareCausalBlob } from './causalBlobStorage'

function probe(rejectBlobs: boolean) {
  let calls = 0
  const open: UseStore = async (_mode, fn) => {
    calls++
    const tx = {
      error: rejectBlobs ? new DOMException('Blob', 'UnknownError') : null,
      onabort: () => {},
      oncomplete: () => {},
    }
    const store = { transaction: tx, add: () => {}, delete: () => {} }
    queueMicrotask(() => (rejectBlobs ? tx.onabort() : tx.oncomplete()))
    return fn(store as unknown as IDBObjectStore)
  }
  return { open, count: () => calls }
}

test('WebKit privado mantém os bytes depois de recarregar, selar e reutilizar uma referência', async () => {
  const { open, count } = probe(true)
  const bytes = new Uint8Array([31, 139, 8, 0, 255]).buffer
  const blob = new Blob([bytes])
  await Promise.all([prepareCausalBlob(open, blob, bytes), prepareCausalBlob(open, blob, bytes)])
  expect(count()).toBe(1)
  let value: unknown = new Map([['id', blob]])
  for (const key of [localPreparedKey('op'), PINTA_CAUSAL_BLOBS_KEY, PINTA_CAUSAL_PIN_BLOBS_KEY]) {
    const raw = structuredClone(encodeCausalBlobs(key, value)) as Map<string, unknown>
    expect(raw.get('id')).toEqual({ pintaGzipV1: bytes })
    value = decodeCausalBlobs(key, raw)
    const restored = (value as Map<string, Blob>).get('id')
    expect(restored).toBeInstanceOf(Blob)
    expect(await restored?.arrayBuffer()).toEqual(bytes)
  }
  expect(encodeCausalBlobs('pinta:asset:outro', value)).toBe(value)
})

test('preserva a representação nativa e a leitura de registros anteriores', async () => {
  const { open } = probe(false)
  const blob = new Blob(['imagem'])
  await prepareCausalBlob(open, blob, await blob.arrayBuffer())
  const original = new Map([['a', blob]])
  const key = localPreparedKey('op')
  expect(encodeCausalBlobs(key, original)).toBe(original)
  expect(decodeCausalBlobs(key, original)).toBe(original)
  expect(original.get('a')).toBe(blob)
})
