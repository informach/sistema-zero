import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createRequire } from 'node:module'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorStorageNamespace } from '@sistemazero/core/creations/storage-namespace'
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb'
import { scene4Fixture } from '../../../core/tests/fixtures/pinta-region-scene'
import {
  cenaVivaEditorSetup,
  cenaVivaModeForBand,
} from '../../../member-shell/src/lib/cena-viva-band'
import { embedPintaRegionImage } from '../../../pinta/src/export/regionImage'
import { encodeAssetBase64 } from '../core/assetBinary'
import { admitPintaRegionalMaterial } from '../core/pintaRegionalMaterial'
import { createEmptyProject } from '../core/project'
import { cenaVivaStarterAssets, cenaVivaStarterIR } from '../official-extensions/cena-viva/starter'
import { loadProjectSnapshotForCloud } from '../projects/importSnapshot'
import { buildProjectFromIR } from '../projects/projectFromIR'
import { createGameStorageSession } from '../state/gameStorage'
import { readAllKeys, readValues } from '../state/idbTransaction'
import { getProjectStorageScope } from '../state/projectStorageRuntime'
import { retainedProjectKey } from '../state/retainedProjectStore'
import {
  createLocalPersistenceAdapter,
  readLocalProjectForReplacement,
  replaceLocalProject,
} from './local'
import { replaceLocalProjects } from './localReplacement'

const { createCanvas } = createRequire(new URL('../../../pinta/package.json', import.meta.url))(
  '@napi-rs/canvas',
) as typeof import('../../../pinta/node_modules/@napi-rs/canvas')
const priorDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
const priorRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  if (priorDb) Object.defineProperty(globalThis, 'indexedDB', priorDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (priorRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
function png(width: number, height: number) {
  const canvas = createCanvas(width, height),
    context = canvas.getContext('2d')
  context.fillStyle = '#1467b2'
  context.fillRect(0, 0, width, height)
  return new Uint8Array(canvas.toBuffer('image/png'))
}
const dataUrl = (bytes: Uint8Array) => 'data:image/png;base64,' + encodeAssetBase64(bytes)
async function fixture(mixed = false) {
  const fixture = scene4Fixture()
  const scene = JSON.stringify({
    ...fixture,
    physics: 'precise',
    tilesets: fixture.tilesets.map((sheet) => ({ ...sheet, image: dataUrl(png(64, 16)) })),
    art: fixture.art.map((art) => ({ ...art, image: dataUrl(png(art.width, art.height)) })),
  })
  const encoded = await embedPintaRegionImage(png(64, 32), scene)
  const admitted = await admitPintaRegionalMaterial({
    dataUrl: dataUrl(encoded.png),
    sourceId: 'world',
    width: 64,
    height: 32,
  })
  const asset = {
    id: 'mapa',
    name: 'mapa',
    kind: 'image' as const,
    source: 'upload' as const,
    width: 64,
    height: 32,
    dataUrl: admitted.dataUrl,
    regional: admitted.regional,
  }
  const storage = { namespace: 'lesson-' + crypto.randomUUID() },
    scope = getProjectStorageScope(storage.namespace)
  const leftBase = createEmptyProject('principal', 'Projeto A'),
    rightBase = createEmptyProject('outra', 'Projeto B')
  const left = {
    ...leftBase,
    files: { ...leftBase.files, 'script.js': 'console.log("A")' },
    assets: mixed ? [] : [asset],
  }
  const right = {
    ...rightBase,
    files: { ...rightBase.files, 'script.js': 'console.log("B")' },
    assets: [asset],
  }
  await replaceLocalProject(left, storage)
  await replaceLocalProject(right, storage)
  await createGameStorageSession(left.id, scope).write({ moedas: '42' })
  const a = await readLocalProjectForReplacement(left.id, storage),
    b = await readLocalProjectForReplacement(right.id, storage)
  if (!a.project || !b.project) throw Error('Missing complete projects')
  const rows = [
    { project: { ...b.project, id: left.id }, expected: a.baseline },
    { project: { ...a.project, id: right.id }, expected: b.baseline },
  ]
  return { storage, scope, left, right, rows, asset }
}
async function physical(f: Awaited<ReturnType<typeof fixture>>) {
  const keys = await readAllKeys(f.scope.store)
  return { keys, values: await readValues(f.scope.store, keys) }
}
for (const mixed of [false, true]) {
  test(
    'troca integral regional conserva PNG, arquivos, placar e o ledger compartilhado: ' + mixed,
    async () => {
      const f = await fixture(mixed)
      await replaceLocalProjects(f.rows, f.storage)
      const a = await loadProjectSnapshotForCloud(f.left.id, f.storage),
        b = await loadProjectSnapshotForCloud(f.right.id, f.storage)
      expect(a?.name).toBe(f.right.name)
      expect(a?.files).toEqual(f.right.files)
      expect(a?.assets).toEqual([f.asset])
      expect(b?.name).toBe(f.left.name)
      expect(b?.files).toEqual(f.left.files)
      expect(b?.assets).toEqual(f.left.assets)
      expect(await createGameStorageSession(f.left.id, f.scope).load()).toEqual({ moedas: '42' })
      expect(
        (await physical(f)).keys.filter(
          (key) => typeof key === 'string' && key.startsWith('sz:v5:body:'),
        ).length,
      ).toBeGreaterThan(0)
      // Repeating admission reads the same complete canonical heads without creating recovery forks.
      expect((await readLocalProjectForReplacement(f.left.id, f.storage)).project?.assets).toEqual([
        f.asset,
      ])
      expect((await readLocalProjectForReplacement(f.right.id, f.storage)).project?.files).toEqual(
        f.left.files,
      )
    },
  )
}

test('quota na segunda cabeça regional aborta corpos, referências, ledger e as duas versões', async () => {
  const f = await fixture(),
    before = await physical(f)
  const originalPut = IDBObjectStore.prototype.put
  let injected = false
  IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
    if (this.transaction.db.name === f.scope.identity && key === retainedProjectKey(f.right.id)) {
      injected = true
      throw new DOMException('Quota na segunda cabeça', 'QuotaExceededError')
    }
    return originalPut.call(this, value, key)
  }
  try {
    await expect(replaceLocalProjects(f.rows, f.storage)).rejects.toMatchObject({
      name: 'QuotaExceededError',
    })
  } finally {
    IDBObjectStore.prototype.put = originalPut
  }
  expect(injected).toBe(true)
  expect(await physical(f)).toEqual(before)
  expect((await loadProjectSnapshotForCloud(f.left.id, f.storage))?.name).toBe(f.left.name)
  expect((await loadProjectSnapshotForCloud(f.right.id, f.storage))?.name).toBe(f.right.name)
})

test('um PNG regional adulterado impede a troca inteira antes de criar registros novos', async () => {
  const f = await fixture(),
    before = await physical(f)
  const second = f.rows[1]!
  second.project = {
    ...second.project,
    assets: [{ ...f.asset, regional: { ...f.asset.regional, sha256: 'f'.repeat(64) } }],
  }
  await expect(replaceLocalProjects(f.rows, f.storage)).rejects.toThrow()
  expect(await physical(f)).toEqual(before)
})

for (const palco of ['2d', '3d'] as const) {
  test(`a Cena Viva ${palco} mantém o palco, os blocos e os materiais no perfil em todas as faixas`, async () => {
    const profile = `perfil-cena-${palco}`
    const open = () =>
      createLocalPersistenceAdapter({ namespace: creatorStorageNamespace(profile, 'kids') })
    const project = buildProjectFromIR('Primeira criação', cenaVivaStarterIR(palco), {
      assets: cenaVivaStarterAssets(palco),
    })
    await open().save(project)
    for (const band of AGE_BANDS) {
      const store = open()
      const shell = await store.load(project.id)
      if (!shell || shell.programmingLanguage === 'python' || !store.loadBlocksState)
        throw Error('Não foi possível reabrir a cena')
      const setup = cenaVivaEditorSetup(cenaVivaModeForBand(band), shell)
      expect(setup.blocksOnly).toBe(band === 'faisca')
      expect(setup.explorador).toBe(band === 'explorador')
      const blocksState = await store.loadBlocksState(shell)
      expect(blocksState).toEqual(project.blocksState)
      expect(shell.installedExtensions).toEqual(project.installedExtensions)
      expect(shell.assets).toEqual(project.assets)
      expect(shell.files).toEqual(project.files)
      await store.save({ ...shell, blocksState, name: `Projeto ${band}` })
    }
    const adult = createLocalPersistenceAdapter({
      namespace: creatorStorageNamespace(profile, 'adult'),
    })
    expect(await adult.load(project.id)).toBeNull()
  })
}
