import { expect, test } from 'bun:test'
import { MAX_PINTA_LESSON_DOCUMENT_BYTES, writePintaLessonDocument } from '../assets/lesson'
import { automapFixture } from '../testing/automapFixture'
import { idbMockDb, setIdbMockCodec, setIdbWriteGuard } from '../testing/idbMock'
import { prepareMapRegions } from '../tiles/regionMap'
import { PINTA_LESSON_RECOVERY_KEY, PINTA_LESSON_ROOT_KEY } from './lessonDocumentPersistence'
import { createWorkshopPintaPersistence } from './workshopPersistence'

async function document() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book }
  const file = await writePintaLessonDocument(root, [sheet])
  if (!file.ok) throw Error(file.reason)
  return { root, sheet, json: file.json, rootId: root.id, assets: [sheet, root] }
}
function storage(namespace = 'lesson-recovery-' + crypto.randomUUID(), nativeCeiling: 8 | 9 = 9) {
  const store = createWorkshopPintaPersistence({ namespace, nativeCeiling, lessonDocument: true })
  if (!store.lessonDocument) throw Error('Missing lesson authority')
  return { store, port: store.lessonDocument, namespace }
}
async function activeJson(port: ReturnType<typeof storage>['port']) {
  const current = await port.capture()
  if (!current) throw Error('Missing active root')
  const file = await writePintaLessonDocument(current.root, current.assets)
  if (!file.ok) throw Error(file.reason)
  return file.json
}
// Native admission can reorder object keys; all encoded fields and array order remain exact.
function documentValue(json: string | null): unknown {
  return json === null ? null : JSON.parse(json)
}
async function pair(port: ReturnType<typeof storage>['port']) {
  return [await activeJson(port), (await port.captureRecovery())?.json ?? null]
}

test('troca raiz e recuperação juntas; outra instância reabre as duas com peças, regiões e regras', async () => {
  const a = await document(),
    b = await document(),
    f = storage()
  const active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([a.json, b.json].map(documentValue))
  const other = await f.port.captureRecovery()
  if (!other) throw Error('Missing recovery')
  await f.port.swapRecovery(active.basis, other.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([b.json, a.json].map(documentValue))
  expect(await f.store.loadAssetById(a.rootId)).toBeNull()
  expect(await f.store.loadAssetById(a.sheet.id)).toBeNull()
  const reopened = storage(f.namespace)
  expect((await pair(reopened.port)).map(documentValue)).toEqual(
    [b.json, a.json].map(documentValue),
  )
  const current = await reopened.port.capture(),
    previous = await reopened.port.captureRecovery()
  if (!current || !previous) throw Error('Missing pair')
  await reopened.port.swapRecovery(current.basis, previous.basis)
  expect((await pair(reopened.port)).map(documentValue)).toEqual(
    [a.json, b.json].map(documentValue),
  )
})

test('documentos com os mesmos IDs conservam os conteúdos diferentes nas duas posições', async () => {
  const a = await document(),
    f = storage(),
    active = await f.port.seed(a)
  const root = { ...a.root, automapping: { ...a.root.automapping, seed: 99 } },
    sheet = structuredClone(a.sheet)
  sheet.tiles[0]!.data[0] = 42
  const file = await writePintaLessonDocument(root, [sheet])
  if (!file.ok) throw Error(file.reason)
  await f.port.replaceRemembering(file.json, active.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([file.json, a.json].map(documentValue))
  const current = await f.port.capture(),
    other = await f.port.captureRecovery()
  if (!current || !other) throw Error('Missing pair')
  await f.port.swapRecovery(current.basis, other.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([a.json, file.json].map(documentValue))
})

test('reconhecer um documento igual conserva a outra versão e suas bases observadas', async () => {
  const a = await document(),
    b = await document(),
    f = storage(),
    active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  const recovery = await f.port.captureRecovery()
  if (!recovery) throw Error('Missing recovery')
  await f.port.rememberRecovery(b.json, active.basis)
  await f.port.replaceRemembering(a.json, active.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([a.json, b.json].map(documentValue))
  await f.port.swapRecovery(active.basis, recovery.basis)
  expect((await pair(f.port)).map(documentValue)).toEqual([b.json, a.json].map(documentValue))
})

test.each([
  'asset',
  'root',
  'recovery',
])('falha na escrita de %s conserva as duas posições anteriores', async (target) => {
  setIdbMockCodec(true)
  try {
    const a = await document(),
      b = await document(),
      c = await document(),
      f = storage()
    const active = await f.port.seed(a)
    await f.port.rememberRecovery(b.json, active.basis)
    setIdbWriteGuard((key) => {
      const match =
        target === 'asset'
          ? String(key).includes(c.rootId)
          : key === (target === 'root' ? PINTA_LESSON_ROOT_KEY : PINTA_LESSON_RECOVERY_KEY)
      if (match) throw Error('disk full ' + target)
    })
    await expect(f.port.replaceRemembering(c.json, active.basis)).rejects.toThrow('disk full')
    setIdbWriteGuard(null)
    expect((await pair(f.port)).map(documentValue)).toEqual([a.json, b.json].map(documentValue))
    expect(await f.store.loadAssetById(c.rootId)).toBeNull()
    expect(await f.store.loadAssetById(c.sheet.id)).toBeNull()
  } finally {
    setIdbWriteGuard(null)
    setIdbMockCodec(false)
  }
})

test('dependência alterada por outra instância invalida a troca e preserva a recuperação', async () => {
  const a = await document(),
    b = await document(),
    c = await document(),
    f = storage()
  const active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  const second = storage(f.namespace),
    sheet = await second.store.loadAssetById(a.sheet.id)
  if (!sheet || sheet.kind !== 'tileset') throw Error('Missing sheet')
  const edited = structuredClone(sheet)
  edited.tiles[0]!.data[0] = 43
  await second.store.persistAsset(edited)
  await expect(f.port.replaceRemembering(c.json, active.basis)).rejects.toThrow('outra janela')
  expect((await f.port.captureRecovery())?.json).toBe(b.json)
  const live = await f.store.loadAssetById(a.sheet.id)
  if (!live || live.kind !== 'tileset') throw Error('Missing edited sheet')
  expect(live.tiles[0]!.data[0]).toBe(43)
})

test('recuperação alterada sem trocar a raiz invalida a seleção antiga', async () => {
  const a = await document(),
    b = await document(),
    c = await document(),
    f = storage()
  const active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  const selected = await f.port.captureRecovery()
  if (!selected) throw Error('Missing recovery')
  const second = storage(f.namespace),
    secondActive = await second.port.capture()
  if (!secondActive) throw Error('Missing active')
  await second.port.rememberRecovery(c.json, secondActive.basis)
  await expect(f.port.swapRecovery(active.basis, selected.basis)).rejects.toThrow('outra janela')
  expect((await pair(f.port)).map(documentValue)).toEqual([a.json, c.json].map(documentValue))
})

test.each([
  'active',
  'recovery',
])('CAS revalida %s depois do codec assíncrono, sem compensação', async (target) => {
  const a = await document(),
    b = await document(),
    c = await document(),
    d = await document(),
    f = storage()
  const active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  let entered!: () => void,
    release!: () => void,
    first = true
  const reading = new Promise<void>((resolve) => {
    entered = resolve
  })
  const barrier = new Promise<void>((resolve) => {
    release = resolve
  })
  const original = Blob.prototype.text
  Blob.prototype.text = async function () {
    if (first) {
      first = false
      entered()
      await barrier
    }
    return original.call(this)
  }
  const pending = f.port.replaceRemembering(c.json, active.basis)
  try {
    await reading
    const second = storage(f.namespace),
      current = await second.port.capture()
    if (!current) throw Error('Missing active')
    if (target === 'active') await second.port.replaceRemembering(d.json, current.basis)
    else await second.port.rememberRecovery(d.json, current.basis)
    release()
    await expect(pending).rejects.toThrow('outra janela')
    expect((await pair(f.port)).map(documentValue)).toEqual(
      (target === 'active' ? [d.json, a.json] : [a.json, d.json]).map(documentValue),
    )
  } finally {
    release()
    Blob.prototype.text = original
    await pending.catch(() => {})
  }
})

test('referência futura ou arquivo inválido na recuperação não são sobrescritos', async () => {
  const a = await document(),
    b = await document(),
    f = storage(),
    active = await f.port.seed(a)
  const database = idbMockDb('sistema-zero-pinta-' + f.namespace)
  for (const future of [
    { version: 2, revision: 'future', file: new Blob([b.json]) },
    { version: 1, revision: 'cut', file: new Blob(['{"format":"pinta-lesson"']) },
    {
      version: 1,
      revision: 'oversize',
      file: new Blob([new Uint8Array(MAX_PINTA_LESSON_DOCUMENT_BYTES + 1)]),
    },
  ]) {
    database.set(PINTA_LESSON_RECOVERY_KEY, future)
    await expect(f.port.captureRecovery()).rejects.toThrow()
    await expect(f.port.replaceRemembering(b.json, active.basis)).rejects.toThrow()
    expect(database.get(PINTA_LESSON_RECOVERY_KEY)).toBe(future)
    expect(documentValue(await activeJson(f.port))).toEqual(documentValue(a.json))
  }
})

test('entrada cortada, futura ou sem peças conserva o par e bases de outra instância são recusadas', async () => {
  const a = await document(),
    b = await document(),
    f = storage(),
    active = await f.port.seed(a)
  await f.port.rememberRecovery(b.json, active.basis)
  const future = JSON.parse(b.json)
  future.version = 2
  const missing = JSON.parse(b.json)
  missing.gallery.assets = missing.gallery.assets.filter(
    (asset: { id: string }) => asset.id === b.rootId,
  )
  for (const json of ['{', JSON.stringify(future), JSON.stringify(missing)]) {
    await expect(f.port.replaceRemembering(json, active.basis)).rejects.toThrow()
    expect((await pair(f.port)).map(documentValue)).toEqual([a.json, b.json].map(documentValue))
  }
  const other = await f.port.captureRecovery(),
    second = storage(f.namespace)
  if (!other) throw Error('Missing recovery')
  await expect(second.port.swapRecovery(active.basis, other.basis)).rejects.toThrow('outra janela')
  expect((await pair(f.port)).map(documentValue)).toEqual([a.json, b.json].map(documentValue))
})

test('autoridade com escritor 8 não promove documento 9 pela porta de recuperação', async () => {
  const a = await document(),
    f = storage(undefined, 8)
  const active = await f.port.seed({ rootId: a.sheet.id, assets: [a.sheet] })
  const before = await activeJson(f.port)
  await expect(f.port.replaceRemembering(a.json, active.basis)).rejects.toThrow()
  expect(await activeJson(f.port)).toBe(before)
  expect(await f.port.captureRecovery()).toBeNull()
})
