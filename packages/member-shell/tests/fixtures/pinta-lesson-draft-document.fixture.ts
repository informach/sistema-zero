import { expect, test } from 'bun:test'
import { readPintaLessonDocument } from '@sistemazero/pinta/assets/lesson'
import { createWorkshopPintaPersistence } from '../../../pinta/src/state/workshopPersistence'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { setIdbWriteGuard } from '../../../pinta/src/testing/idbMock'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { pintaDraftProducer } from '../../src/components/pinta/lesson-pinta-draft'

async function fixture() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book, updatedAt: 100 }
  const dependency = { ...sheet, updatedAt: 200 }
  const store = createWorkshopPintaPersistence({
    namespace: 'producer-' + crypto.randomUUID(),
    lessonDocument: true,
  })
  if (!store.lessonDocument) throw Error('Missing lesson authority')
  await store.lessonDocument.seed({ rootId: root.id, assets: [dependency, root] })
  return { store, port: store.lessonDocument, root, dependency }
}

test('produtor da aula usa a raiz explícita e conserva regiões, regras e peças mais recentes no JSON canônico', async () => {
  const f = await fixture(),
    produce = pintaDraftProducer({ store: f.store, rootId: f.root.id })
  const value = await produce()
  expect(value.formatVersion).toBe(8)
  expect(value.updatedAt).toBe(200)
  expect(value.document).toBeUndefined()
  if (!value.documentJson) throw Error('Missing canonical file')
  const decoded = await readPintaLessonDocument(value.documentJson)
  if (!decoded.ok) throw Error(decoded.reason)
  expect(decoded.root.id).toBe(f.root.id)
  expect(decoded.root).toEqual(f.root)
  expect(decoded.assets.find((asset) => asset.id === f.dependency.id)).toEqual(f.dependency)
  expect(value.fingerprint).toMatch(/^v2:[a-f0-9]{64}$/)
  const piece = await f.store.loadAssetById(f.dependency.id)
  if (!piece || piece.kind !== 'tileset') throw Error('Missing tile sheet')
  const edited = structuredClone(piece)
  edited.tiles[0]!.data[0] = edited.tiles[0]!.data[0] === 0 ? 1 : 0
  await f.store.persistAsset(edited)
  const changed = await produce()
  expect(changed.updatedAt).toBe(value.updatedAt)
  expect(changed.fingerprint).not.toBe(value.fingerprint)
  expect(changed.documentJson).not.toBe(value.documentJson)
})

test('autoridade nativa sem raiz observada ou com outra raiz aberta nunca escolhe o item mais novo', async () => {
  const f = await fixture()
  await expect(pintaDraftProducer({ store: f.store })()).rejects.toThrow('mudou')
  await expect(pintaDraftProducer({ store: f.store, rootId: f.dependency.id })()).rejects.toThrow(
    'mudou',
  )
  const captured = await f.port.capture()
  if (!captured) throw Error('Missing root')
  await f.port.replace({ rootId: f.dependency.id, assets: [f.dependency] }, captured.basis)
  await expect(pintaDraftProducer({ store: f.store, rootId: f.root.id })()).rejects.toThrow('mudou')
  expect((await f.port.capture())?.rootId).toBe(f.dependency.id)
})

test('gravação local falha não anuncia conteúdo da edição não confirmada na conta', async () => {
  const f = await fixture(),
    before = await pintaDraftProducer({ store: f.store, rootId: f.root.id })()
  const root = await f.store.loadAssetById(f.root.id)
  if (!root) throw Error('Missing root')
  try {
    setIdbWriteGuard(() => {
      throw Error('disk full')
    })
    await expect(
      f.store.persistAsset({ ...root, name: 'não confirmado', updatedAt: 300 }),
    ).rejects.toThrow()
  } finally {
    setIdbWriteGuard(null)
  }
  const after = await pintaDraftProducer({ store: f.store, rootId: f.root.id })()
  expect(after.documentJson).toBe(before.documentJson)
  expect(after.fingerprint).toBe(before.fingerprint)
})

test('raiz trocada por outra instância durante a captura não produz upload do editor antigo', async () => {
  const f = await fixture()
  let first = true
  const lessonDocument = {
    ...f.port,
    capture: async () => {
      const captured = await f.port.capture()
      if (first && captured) {
        first = false
        await f.port.replace({ rootId: f.dependency.id, assets: [f.dependency] }, captured.basis)
      }
      return captured
    },
  }
  const produce = pintaDraftProducer({
    store: { ...f.store, lessonDocument },
    rootId: f.root.id,
  })
  await expect(produce()).rejects.toThrow('mudou durante')
  expect((await f.port.capture())?.rootId).toBe(f.dependency.id)
})

test('peça alterada durante a captura não confirma JSON antigo mesmo com a mesma raiz', async () => {
  const f = await fixture()
  let first = true
  const fingerprints: Array<string | null> = []
  const store = {
    ...f.store,
    lessonDocument: {
      ...f.port,
      capture: async () => {
        const snapshot = await f.port.capture()
        if (first) {
          first = false
          const dependency = await f.store.loadAssetById(f.dependency.id)
          if (!dependency || dependency.kind !== 'tileset') throw Error('Peça esperada')
          const changed = structuredClone(dependency)
          changed.tiles[0]!.data[0] = changed.tiles[0]!.data[0] === 0 ? 1 : 0
          await f.store.persistAsset(changed)
        }
        return snapshot
      },
    },
  }
  await expect(
    pintaDraftProducer({ store, rootId: f.root.id }, (value) => fingerprints.push(value))(),
  ).rejects.toThrow('mudou durante')
  expect(fingerprints).toEqual([])
  expect((await f.port.capture())?.rootId).toBe(f.root.id)
})
