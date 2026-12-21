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

test('se o IndexedDB recusar Blob na chamada de add, prepara os bytes sem gravar a sonda', async () => {
  const open: UseStore = async (_mode, fn) =>
    fn({
      transaction: {},
      add() {
        throw new DOMException('Blob', 'DataCloneError')
      },
    } as unknown as IDBObjectStore)
  const blob = new Blob(['desenho'])
  const bytes = await blob.arrayBuffer()
  await prepareCausalBlob(open, blob, bytes)
  const value = new Map([['id', blob]])
  expect(encodeCausalBlobs(localPreparedKey('op'), value)).toEqual(
    new Map([['id', { pintaGzipV1: bytes }]]),
  )
})

test('depois de uma falha transitória, a próxima gravação repete a sonda uma só vez', async () => {
  const db = probe(false)
  let closed = true
  const open: UseStore = async (mode, fn) => {
    if (closed) throw new DOMException('Conexão fechada', 'InvalidStateError')
    return db.open(mode, fn)
  }
  const blob = new Blob(['desenho'])
  const bytes = await blob.arrayBuffer()
  await expect(prepareCausalBlob(open, blob, bytes)).rejects.toThrow('Conexão fechada')
  closed = false
  await Promise.all([prepareCausalBlob(open, blob, bytes), prepareCausalBlob(open, blob, bytes)])
  expect(db.count()).toBe(1)
  const value = new Map([['id', blob]])
  expect(encodeCausalBlobs(localPreparedKey('op'), value)).toBe(value)
})

test('aborto por cota continua sendo erro e permite consultar o suporte novamente', async () => {
  const error = new DOMException('Sem espaço', 'QuotaExceededError')
  const db = probe(true)
  let full = true
  const open: UseStore = async (mode, fn) => {
    if (!full) return db.open(mode, fn)
    const tx = { error, onabort: () => {} }
    queueMicrotask(() => tx.onabort())
    return fn({ transaction: tx, add() {}, delete() {} } as unknown as IDBObjectStore)
  }
  const blob = new Blob(['desenho'])
  const bytes = await blob.arrayBuffer()
  await expect(prepareCausalBlob(open, blob, bytes)).rejects.toBe(error)
  full = false
  await prepareCausalBlob(open, blob, bytes)
  expect(db.count()).toBe(1)
  const value = new Map([['id', blob]])
  expect(encodeCausalBlobs(localPreparedKey('op'), value)).not.toBe(value)
})
