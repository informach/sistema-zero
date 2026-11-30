import { expect, test } from 'bun:test'
import { automapFixture } from '../testing/automapFixture'
import { idbMockDb, setIdbMockCodec, setIdbWriteGuard } from '../testing/idbMock'
import { prepareMapRegions } from '../tiles/regionMap'
import { PINTA_LESSON_ROOT_KEY, PintaLessonDocumentConflictError } from './lessonDocumentPersistence'
import { createPintaPersistence } from './persistence'
import { createWorkshopPintaPersistence } from './workshopPersistence'

async function document() {
  const { map, sheet, book } = await automapFixture()
  const region = prepareMapRegions(map)
  if (!region.ok) throw Error(region.reason)
  const root = { ...region.map, schema: 9 as const, automapping: book, updatedAt: 100 }
  const dependency = { ...sheet, updatedAt: 200 }
  return { root, dependency, rootId: root.id, assets: [dependency, root] }
}
function storage(namespace: string) {
  const store = createWorkshopPintaPersistence({ namespace, lessonDocument: true })
  if (!store.lessonDocument) throw Error('Porta da aula ausente')
  return { store, port: store.lessonDocument }
}

test('duas sementes concorrentes escolhem uma raiz completa e outro contexto reabre essa raiz', async () => {
  const [a, b] = await Promise.all([document(), document()])
  const first = storage('lesson-root-seed'), second = storage('lesson-root-seed')
  const opened = await Promise.all([first.port.seed(a), second.port.seed(b)])
  expect(opened.map((item) => item.rootId)).toEqual([a.rootId, a.rootId])
  const reopened = await storage('lesson-root-seed').port.capture()
  expect(reopened?.root).toEqual(a.root)
  expect(reopened?.assets.find((asset) => asset.id === a.dependency.id)).toEqual(a.dependency)
  expect(await first.store.loadAssetById(b.rootId)).toBeNull()
})

test('editar só a folha em outra instância invalida a substituição observada antes', async () => {
  const a = await document(), b = await document()
  const first = storage('lesson-root-stale'), second = storage('lesson-root-stale')
  const before = await first.port.seed(a)
  const dependency = await second.store.loadAssetById(a.dependency.id)
  if (!dependency) throw Error('Folha ausente')
  await second.store.persistAsset({ ...dependency, name: 'Peças editadas na outra janela', updatedAt: 300 })
  await expect(first.port.replace(b, before.basis)).rejects.toBeInstanceOf(PintaLessonDocumentConflictError)
  const after = await first.port.capture()
  expect(after?.rootId).toBe(a.rootId)
  expect(after?.assets.find((asset) => asset.id === dependency.id)?.name).toBe('Peças editadas na outra janela')
  expect(await first.store.loadAssetById(b.rootId)).toBeNull()
})

test('a substituição confirma raiz e peças juntas, retira o documento anterior e mantém dados sem vínculo', async () => {
  const a = await document(), b = await document(), spare = await automapFixture()
  const { store, port } = storage('lesson-root-replace')
  const before = await port.seed(a)
  const retained = { ...spare.sheet, name: 'Peças guardadas sem vínculo' }
  await store.persistAsset(retained)
  const replaced = await port.replace(b, before.basis)
  expect(replaced.rootId).toBe(b.rootId)
  expect(replaced.assets).toHaveLength(2)
  expect(await store.loadAssetById(a.rootId)).toBeNull()
  expect(await store.loadAssetById(a.dependency.id)).toBeNull()
  expect(await store.loadAssetById(retained.id)).toEqual(retained)
  expect((await storage('lesson-root-replace').port.capture())?.root).toEqual(b.root)
})

test('uma cópia de recuperação que usa peças antigas impede apagar suas referências', async () => {
  const a = await document(), b = await document()
  const { store, port } = storage('lesson-root-retained')
  const before = await port.seed(a)
  const recovery = { ...a.root, id: crypto.randomUUID(), name: 'Cópia de recuperação' }
  await store.persistAsset(recovery)
  await expect(port.replace(b, before.basis)).rejects.toThrow('cópia guardada')
  expect((await port.capture())?.rootId).toBe(a.rootId)
  expect(await store.loadAssetById(recovery.id)).toEqual(recovery)
  expect(await store.loadAssetById(a.dependency.id)).toEqual(a.dependency)
})

test('falha ao gravar a raiz deixa os chunks e todos os membros anteriores intactos', async () => {
  setIdbMockCodec(true)
  try {
    const a = await document(), b = await document()
    const { store, port } = storage('lesson-root-failure')
    const before = await port.seed(a)
    const rootMark = structuredClone(idbMockDb('sistema-zero-pinta-lesson-root-failure').get(PINTA_LESSON_ROOT_KEY))
    setIdbWriteGuard((key) => { if (key === PINTA_LESSON_ROOT_KEY) throw Error('quota da raiz') })
    await expect(port.replace(b, before.basis)).rejects.toThrow('quota da raiz')
    setIdbWriteGuard(null)
    expect(idbMockDb('sistema-zero-pinta-lesson-root-failure').get(PINTA_LESSON_ROOT_KEY)).toEqual(rootMark)
    expect((await port.capture())?.root).toEqual(a.root)
    expect(await store.loadAssetById(a.dependency.id)).toEqual(a.dependency)
    expect(await store.loadAssetById(b.rootId)).toBeNull()
    expect(await store.loadAssetById(b.dependency.id)).toBeNull()
  } finally { setIdbWriteGuard(null); setIdbMockCodec(false) }
})

test('a migração adota explicitamente o legado e a semente não o substitui', async () => {
  const a = await document(), old = await automapFixture()
  const legacy = createPintaPersistence({ namespace: 'lesson-root-migration' })
  await legacy.persistAsset(old.sheet)
  const original = await legacy.loadAssetById(old.sheet.id)
  const { port } = storage('lesson-root-migration')
  expect(await port.capture()).toBeNull()
  await expect(port.seed(a)).rejects.toThrow('já guardado')
  const adopted = await port.adopt(old.sheet.id)
  expect(adopted.root).toEqual(original)
  expect((await port.seed(a)).rootId).toBe(old.sheet.id)
  expect((await storage('lesson-root-migration').port.capture())?.root).toEqual(original)
})

test('escopos ficam separados e uma raiz futura nunca é sobrescrita', async () => {
  const a = await document()
  const first = storage('lesson-root-scope-a'), second = storage('lesson-root-scope-b')
  await first.port.seed(a)
  expect(await second.port.capture()).toBeNull()
  const database = idbMockDb('sistema-zero-pinta-lesson-root-scope-a')
  const future = { version: 2, rootId: a.rootId, revision: 'futuro' }
  database.set(PINTA_LESSON_ROOT_KEY, future)
  await expect(first.port.seed(a)).rejects.toThrow('Atualize')
  expect(database.get(PINTA_LESSON_ROOT_KEY)).toEqual(future)
  expect(await first.store.loadAssetById(a.rootId)).toEqual(a.root)
  expect(() => createWorkshopPintaPersistence({ lessonDocument: true })).toThrow('armazenamento próprio')
  expect(createWorkshopPintaPersistence().lessonDocument).toBeUndefined()
})
