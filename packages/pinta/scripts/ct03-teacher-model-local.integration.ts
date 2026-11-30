import '../src/testing/idbMock'
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { preparePintaModelLocal } from '../../admin/src/lib/pinta-lesson-model-local'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '../src/assets/lesson'
import { createWorkshopPintaPersistence } from '../src/state/workshopPersistence'
import { automapFixture } from '../src/testing/automapFixture'
import { prepareMapRegions } from '../src/tiles/regionMap'

async function files() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book },
    changed = structuredClone(sheet),
    tile = changed.tiles[0]
  if (!tile) throw Error('Missing tile')
  tile.data[0] = 42
  const first = await writePintaLessonDocument(root, [sheet]),
    second = await writePintaLessonDocument(root, [changed])
  if (!first.ok || !second.ok) throw Error('Missing whole file')
  const fingerprint = await pintaLessonDocumentFingerprint(first.document)
  if (!fingerprint) throw Error('Missing fingerprint')
  const expected = {
    root: {
      id: first.document.root.id,
      name: first.document.root.name,
      kind: first.document.root.kind,
    },
    contentFingerprint: fingerprint,
  }
  const named = await writePintaLessonDocument(root, [
    { ...sheet, name: sheet.name + '-renomeada' },
  ])
  if (!named.ok) throw Error('Missing named dependency')
  return {
    first,
    second,
    named,
    expected,
    document: (file: typeof first) => ({
      json: file.json,
      root: file.document.root,
      assets: file.document.assets,
    }),
  }
}
const storage = (namespace: string) => {
  const store = createWorkshopPintaPersistence({ namespace, lessonDocument: true })
  if (!store.lessonDocument) throw Error('Missing authority')
  return { store, port: store.lessonDocument }
}

test('retoma documento local integral após sair com upload pendente e permite recuperá-lo sem modelo disponível', async () => {
  const f = await files(),
    namespace = 'teacher-pending-' + randomUUID(),
    a = storage(namespace),
    signal = AbortSignal.timeout(5000)
  const seeded = await preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    loadModel: async () => f.document(f.first),
    signal,
    assertCurrent: () => {},
  })
  expect(seeded.kind).toBe('ready')
  const old = await a.port.capture()
  if (!old) throw Error('Missing seeded document')
  await a.port.replace(
    { rootId: f.second.document.root.id, assets: f.second.document.assets },
    old.basis,
  )
  const b = storage(namespace)
  const reopened = await preparePintaModelLocal({
    store: b.store,
    expected: f.expected,
    loadModel: async () => {
      throw Error('offline')
    },
    signal,
    assertCurrent: () => {},
  })
  expect(reopened.kind).toBe('conflict')
  if (reopened.kind !== 'conflict') throw Error('Missing explicit recovery choice')
  expect(reopened.reason).toBe('unavailable')
  const continued = await reopened.continueLocal(),
    document = await readPintaLessonDocument(continued.json)
  if (!document.ok) throw Error(document.reason)
  expect(await pintaLessonDocumentFingerprint(document)).toBe(
    await pintaLessonDocumentFingerprint(f.second.document),
  )
  expect(document.root).toEqual(f.second.document.root)
})

test('escolher modelo preserva o desenho local completo no mesmo backup transacional', async () => {
  const f = await files(),
    a = storage('teacher-choice-' + randomUUID()),
    signal = AbortSignal.timeout(5000)
  await a.port.seed({ rootId: f.second.document.root.id, assets: f.second.document.assets })
  const open = await preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    loadModel: async () => f.document(f.first),
    signal,
    assertCurrent: () => {},
  })
  if (open.kind !== 'conflict') throw Error('Missing conflict')
  expect(await a.port.captureRecovery()).toBeNull()
  const model = await open.selectModel(),
    backup = await a.port.captureRecovery()
  expect(model.hasRecovery).toBe(true)
  expect(backup).not.toBeNull()
  if (!backup) throw Error('Missing preserved whole document')
  expect(await pintaLessonDocumentFingerprint(backup)).toBe(
    await pintaLessonDocumentFingerprint(f.second.document),
  )
  const current = await a.port.capture()
  if (!current) throw Error('Missing model')
  expect(await pintaLessonDocumentFingerprint(current)).toBe(f.expected.contentFingerprint)
})

test('outra aba que altera o documento impede a troca de um conflito antigo', async () => {
  const f = await files(),
    namespace = 'teacher-stale-' + randomUUID(),
    a = storage(namespace),
    b = storage(namespace),
    signal = AbortSignal.timeout(5000)
  await a.port.seed({ rootId: f.second.document.root.id, assets: f.second.document.assets })
  const open = await preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    loadModel: async () => f.document(f.first),
    signal,
    assertCurrent: () => {},
  })
  if (open.kind !== 'conflict') throw Error('Missing conflict')
  const current = await b.port.capture()
  if (!current) throw Error('Missing peer document')
  await b.port.replace(
    { rootId: f.first.document.root.id, assets: f.first.document.assets },
    current.basis,
  )
  await expect(open.selectModel()).rejects.toThrow()
  expect(await a.port.captureRecovery()).toBeNull()
  const kept = await a.port.capture()
  if (!kept) throw Error('Missing preserved peer winner')
  expect(await pintaLessonDocumentFingerprint(kept)).toBe(f.expected.contentFingerprint)
})

test('mesmo progresso com nome de peça diferente continua sendo conflito de documentos completos', async () => {
  const f = await files(),
    a = storage('teacher-name-' + randomUUID()),
    signal = AbortSignal.timeout(5000)
  expect(await pintaLessonDocumentFingerprint(f.named.document)).toBe(f.expected.contentFingerprint)
  await a.port.seed({ rootId: f.named.document.root.id, assets: f.named.document.assets })
  const open = await preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    loadModel: async () => f.document(f.first),
    signal,
    assertCurrent: () => {},
  })
  expect(open.kind).toBe('conflict')
  if (open.kind !== 'conflict') throw Error('Missing full-document conflict')
  expect(open.reason).toBe('different')
  const local = await open.continueLocal(),
    decoded = await readPintaLessonDocument(local.json)
  if (!decoded.ok) throw Error(decoded.reason)
  expect(decoded.assets.map((asset) => asset.name)).toEqual(
    f.named.document.assets.map((asset) => asset.name),
  )
})

test('semente concorrente de outra aba fica intacta e exige nova escolha', async () => {
  const f = await files(),
    namespace = 'teacher-seed-' + randomUUID(),
    a = storage(namespace),
    b = storage(namespace),
    signal = AbortSignal.timeout(5000)
  let entered: () => void = () => {},
    release: () => void = () => {}
  const started = new Promise<void>((resolve) => {
      entered = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  const pending = preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    loadModel: async () => {
      entered()
      await gate
      return f.document(f.first)
    },
    signal,
    assertCurrent: () => {},
  })
  try {
    await started
    await b.port.seed({ rootId: f.second.document.root.id, assets: f.second.document.assets })
    release()
    await expect(pending).rejects.toThrow('Outro desenho')
    const kept = await b.port.capture()
    if (!kept) throw Error('Missing winning whole document')
    expect(await pintaLessonDocumentFingerprint(kept)).toBe(
      await pintaLessonDocumentFingerprint(f.second.document),
    )
  } finally {
    release()
  }
})

test('troca deliberada de tela usa a base completa confirmada e preserva o desenho anterior', async () => {
  const f = await files(),
    a = storage('teacher-resize-' + randomUUID()),
    signal = AbortSignal.timeout(5000)
  await a.port.seed({ rootId: f.second.document.root.id, assets: f.second.document.assets })
  const open = await preparePintaModelLocal({
    store: a.store,
    expected: f.expected,
    replaceIfUnchangedFrom: f.second.json,
    loadModel: async () => f.document(f.first),
    signal,
    assertCurrent: () => {},
  })
  expect(open.kind).toBe('ready')
  const current = await a.port.capture(),
    backup = await a.port.captureRecovery()
  if (!current || !backup) throw Error('Missing current drawing or whole backup')
  expect(await pintaLessonDocumentFingerprint(current)).toBe(f.expected.contentFingerprint)
  expect(await pintaLessonDocumentFingerprint(backup)).toBe(
    await pintaLessonDocumentFingerprint(f.second.document),
  )
})
