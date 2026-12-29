import { afterEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { canListBlobs } from '../../src/domain/ports/checkpoint-blob-store.port'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'

const dirs: string[] = []
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true })
})

test('6.5: o diretório local lista os objetos por prefixo, com teto, e só os da sala pedida', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mp-lista-'))
  dirs.push(dir)
  const store = new FileCheckpointStore(dir)
  expect(canListBlobs(store)).toBe(true)
  const room = 'rooms/0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
  const keys = [`${room}/g1/checkpoint/1-aa`, `${room}/g1/journal/1-2-bb`, `${room}/artifact/cc`]
  for (const key of keys) await store.put(key, new Uint8Array([1]))
  await store.put('rooms/outra/g1/checkpoint/1', new Uint8Array([1]))
  store.get = async () => {
    throw new Error('A listagem não deve ler o conteúdo dos objetos.')
  }
  expect(await store.list(`${room}/`, 0)).toEqual([])
  expect((await store.list(`${room}/`, 100)).sort()).toEqual([...keys].sort())
  expect(await store.list(`${room}/`, 2)).toHaveLength(2)
  expect(await store.list('rooms/nenhuma/', 10)).toEqual([])
  // Os falsos dos testes, sem listagem, não entram na retenção.
  expect(canListBlobs({ put: async () => {}, get: async () => null, delete: async () => {} })).toBe(
    false,
  )
})
