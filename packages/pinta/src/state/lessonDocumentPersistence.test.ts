import { expect, test } from 'bun:test'
import type { PintaWorkshopAsset } from '../core/assetMemory'
import { inheritPintaLocalOrigin, pintaLocalRevisionOf } from '../core/localAssetOrigin'
import { pintaWorkshopAssetToJson } from '../export/workshopDocument'
import { automapFixture } from '../testing/automapFixture'
import { idbMockDb, setIdbMockCodec, setIdbWriteGuard } from '../testing/idbMock'
import { prepareMapRegions } from '../tiles/regionMap'
import {
  PINTA_LESSON_ROOT_KEY,
  PintaLessonDocumentConflictError,
} from './lessonDocumentPersistence'
import {
  createPintaPersistence,
  getPintaStorageNamespace,
  setPintaStorageNamespace,
} from './persistence'
import { createWorkshopPintaPersistence } from './workshopPersistence'

// Compare every authorial field through the native file, excluding local CAS origin metadata.
function expectAsset(actual: PintaWorkshopAsset | null | undefined, expected: PintaWorkshopAsset) {
  if (!actual) throw Error('Desenho esperado ausente')
  const file = pintaWorkshopAssetToJson(actual)
  const original = pintaWorkshopAssetToJson(expected)
  if (!file || !original) throw Error('Documento nativo recusado')
  expect(JSON.parse(file)).toEqual(JSON.parse(original))
}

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
  const first = storage('lesson-root-seed'),
    second = storage('lesson-root-seed')
  const opened = await Promise.all([first.port.seed(a), second.port.seed(b)])
  expect(opened.map((item) => item.rootId)).toEqual([a.rootId, a.rootId])
  const reopened = await storage('lesson-root-seed').port.capture()
  expectAsset(reopened?.root, a.root)
  expectAsset(
    reopened?.assets.find((asset) => asset.id === a.dependency.id),
    a.dependency,
  )
  expect(await first.store.loadAssetById(b.rootId)).toBeNull()
})

test('editar só a folha em outra instância invalida a substituição observada antes', async () => {
  const a = await document(),
    b = await document()
  const first = storage('lesson-root-stale'),
    second = storage('lesson-root-stale')
  const before = await first.port.seed(a)
  const dependency = await second.store.loadAssetById(a.dependency.id)
  if (!dependency) throw Error('Folha ausente')
  await second.store.persistAsset({
    ...dependency,
    name: 'pecas-editadas-na-outra-janela',
    updatedAt: 300,
  })
  await expect(first.port.replace(b, before.basis)).rejects.toBeInstanceOf(
    PintaLessonDocumentConflictError,
  )
  const after = await first.port.capture()
  expect(after?.rootId).toBe(a.rootId)
  expect(after?.assets.find((asset) => asset.id === dependency.id)?.name).toBe(
    'pecas-editadas-na-outra-janela',
  )
  expect(await first.store.loadAssetById(b.rootId)).toBeNull()
})

test('a substituição confirma raiz e peças juntas, retira o documento anterior e mantém dados sem vínculo', async () => {
  const a = await document(),
    b = await document(),
    spare = await automapFixture()
  const { store, port } = storage('lesson-root-replace')
  const before = await port.seed(a)
  const retained = { ...spare.sheet, name: 'pecas-guardadas-sem-vinculo' }
  await store.persistAsset(retained)
  const replaced = await port.replace(b, before.basis)
  expect(replaced.rootId).toBe(b.rootId)
  expect(replaced.assets).toHaveLength(2)
  expect(await store.loadAssetById(a.rootId)).toBeNull()
  expect(await store.loadAssetById(a.dependency.id)).toBeNull()
  expectAsset(await store.loadAssetById(retained.id), retained)
  expectAsset((await storage('lesson-root-replace').port.capture())?.root, b.root)
})

test('uma cópia de recuperação que usa peças antigas impede apagar suas referências', async () => {
  const a = await document(),
    b = await document()
  const { store, port } = storage('lesson-root-retained')
  const before = await port.seed(a)
  const recovery = { ...a.root, id: crypto.randomUUID(), name: 'copia-de-recuperacao' }
  await store.persistAsset(recovery)
  await expect(port.replace(b, before.basis)).rejects.toThrow('cópia guardada')
  expect((await port.capture())?.rootId).toBe(a.rootId)
  expectAsset(await store.loadAssetById(recovery.id), recovery)
  expectAsset(await store.loadAssetById(a.dependency.id), a.dependency)
})

test('falha ao gravar a raiz deixa os chunks e todos os membros anteriores intactos', async () => {
  setIdbMockCodec(true)
  try {
    const a = await document(),
      b = await document()
    const { store, port } = storage('lesson-root-failure')
    const before = await port.seed(a)
    const rootMark = structuredClone(
      idbMockDb('sistema-zero-pinta-lesson-root-failure').get(PINTA_LESSON_ROOT_KEY),
    )
    setIdbWriteGuard((key) => {
      if (key === PINTA_LESSON_ROOT_KEY) throw Error('quota da raiz')
    })
    await expect(port.replace(b, before.basis)).rejects.toThrow('quota da raiz')
    setIdbWriteGuard(null)
    expect(idbMockDb('sistema-zero-pinta-lesson-root-failure').get(PINTA_LESSON_ROOT_KEY)).toEqual(
      rootMark,
    )
    expectAsset((await port.capture())?.root, a.root)
    expectAsset(await store.loadAssetById(a.dependency.id), a.dependency)
    expect(await store.loadAssetById(b.rootId)).toBeNull()
    expect(await store.loadAssetById(b.dependency.id)).toBeNull()
  } finally {
    setIdbWriteGuard(null)
    setIdbMockCodec(false)
  }
})

test('a migração adota explicitamente o legado e a semente não o substitui', async () => {
  const a = await document(),
    old = await automapFixture()
  const legacy = createPintaPersistence({ namespace: 'lesson-root-migration' })
  await legacy.persistAsset(old.sheet)
  const original = await legacy.loadAssetById(old.sheet.id)
  if (!original) throw Error('Desenho legado ausente')
  const { port } = storage('lesson-root-migration')
  expect(await port.capture()).toBeNull()
  await expect(port.seed(a)).rejects.toThrow('já guardado')
  const adopted = await port.adopt(old.sheet.id)
  expectAsset(adopted.root, original)
  expect((await port.seed(a)).rootId).toBe(old.sheet.id)
  expectAsset((await storage('lesson-root-migration').port.capture())?.root, original)
})

test('porta da aula exige namespace explícito mesmo com perfil global ativo', () => {
  const previous = getPintaStorageNamespace()
  setPintaStorageNamespace('lesson-root-global-profile')
  try {
    expect(
      () => createWorkshopPintaPersistence({ lessonDocument: true }),
      'A porta da aula não pode assumir o namespace global do perfil',
    ).toThrow('armazenamento próprio')
    expect(createWorkshopPintaPersistence().lessonDocument).toBeUndefined()
  } finally {
    setPintaStorageNamespace(previous)
  }
})

test('escopos ficam separados e uma raiz futura nunca é sobrescrita', async () => {
  const a = await document()
  const first = storage('lesson-root-scope-a'),
    second = storage('lesson-root-scope-b')
  await first.port.seed(a)
  expect(await second.port.capture()).toBeNull()
  const database = idbMockDb('sistema-zero-pinta-lesson-root-scope-a')
  const future = { version: 2, rootId: a.rootId, revision: 'futuro' }
  database.set(PINTA_LESSON_ROOT_KEY, future)
  await expect(first.port.seed(a)).rejects.toThrow('Atualize')
  expect(database.get(PINTA_LESSON_ROOT_KEY)).toEqual(future)
  expectAsset(await first.store.loadAssetById(a.rootId), a.root)
  expect(() => createWorkshopPintaPersistence({ lessonDocument: true })).toThrow(
    'armazenamento próprio',
  )
  expect(createWorkshopPintaPersistence().lessonDocument).toBeUndefined()
})

test('reconhecer o mesmo documento mantém a base do editor para a próxima gravação', async () => {
  const a = await document()
  const { store, port } = storage('lesson-root-unchanged')
  const before = await port.seed(a)
  const held = await store.loadAssetById(a.rootId)
  if (!held) throw Error('Desenho aberto ausente')
  const revision = pintaLocalRevisionOf(held)
  expect(revision).toBeDefined()
  await port.replace(a, before.basis)
  const reopened = await store.loadAssetById(a.rootId)
  if (!reopened) throw Error('Desenho reconhecido ausente')
  expect(pintaLocalRevisionOf(reopened)).toBe(revision)
  const edited = inheritPintaLocalOrigin({ ...held, name: 'mapa-editado' }, held)
  await store.persistAsset(edited)
  expect((await port.capture())?.root.name).toBe('mapa-editado')
})
