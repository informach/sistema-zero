import { afterAll, beforeAll, expect, test } from 'bun:test'
import { createRequire } from 'node:module'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { scene4Fixture } from '../../core/tests/fixtures/pinta-region-scene'
import { embedPintaRegionImage } from '../../pinta/src/export/regionImage'
import { admitPintaRegionalMaterial } from '../../studio/src/core/pintaRegionalMaterial'
import { savePintaStudioBundle } from '../src/components/creator/save-pinta-studio-bundle'

// The public host bridge admits complete regional PNGs with their exact authored identity.
// A mismatched root or a mixed invalid bundle must preserve all existing records atomically.

const { createCanvas } = createRequire(new URL('../../pinta/package.json', import.meta.url))(
  '@napi-rs/canvas',
)
const png = (width: number, height: number) =>
  new Uint8Array(createCanvas(width, height).toBuffer('image/png'))
const dataUrl = (bytes: Uint8Array) =>
  `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`
const prior = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
let sourceId = ''
let regional: Parameters<typeof savePintaStudioBundle>[0] = {
  id: 'mundo',
  name: 'mundo',
  dataUrl: '',
  width: 64,
  height: 32,
}

beforeAll(async () => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
  const root = scene4Fixture()
  sourceId = root.id
  const embedded = await embedPintaRegionImage(
    png(64, 32),
    JSON.stringify({
      ...root,
      physics: 'precise',
      tilesets: root.tilesets.map((t) => ({ ...t, image: dataUrl(png(64, 16)) })),
      art: root.art.map((a) => ({ ...a, image: dataUrl(png(a.width, a.height)) })),
    }),
  )
  const captured = await admitPintaRegionalMaterial({
    sourceId,
    png: embedded.png,
    width: regional.width,
    height: regional.height,
  })
  regional = { ...regional, dataUrl: captured.dataUrl, regional: captured.regional }
})

afterAll(async () => {
  const library = await import('@sistemazero/studio/personal-assets')
  library.setPersonalAssetsNamespace('')
  for (const [name, descriptor] of prior) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
})

test('a ponte admite a identidade regional exata e recusa outro ID ou pacote misto sem perder a biblioteca', async () => {
  const library = await import('@sistemazero/studio/personal-assets')
  const namespace = `regioes-biblioteca-${crypto.randomUUID()}`
  const heroi = { id: 'heroi', name: 'heroi', dataUrl: dataUrl(png(32, 16)), width: 32, height: 16 }
  const saved = await savePintaStudioBundle(heroi, namespace)
  expect(saved.ok).toBe(true)
  const admitted = await savePintaStudioBundle({ ...regional, id: sourceId }, namespace)
  expect(admitted.ok, admitted.ok ? '' : admitted.error).toBe(true)
  expect(await library.getPersonalAsset(sourceId, { namespace })).toMatchObject({
    dataUrl: regional.dataUrl,
    regional: { sourceId, dataVersion: 5 },
  })
  const before = await library.listPersonalAssets({ namespace })

  const refused = await savePintaStudioBundle(regional, namespace)
  expect(refused.ok).toBe(false)
  expect(refused.ok ? '' : refused.error).toBeTruthy()
  expect(await library.getPersonalAsset('mundo', { namespace })).toBeNull()
  expect(await library.listPersonalAssets({ namespace })).toEqual(before)
  expect(await library.getPersonalAsset('heroi', { namespace })).toMatchObject({
    dataUrl: heroi.dataUrl,
    width: 32,
    height: 16,
  })

  // A mismatched regional member cannot cause a partial write of its ordinary sibling.
  const bundle = await savePintaStudioBundle(
    { ...heroi, id: 'heroi-2', name: 'heroi-2', maps: [regional] },
    namespace,
  )
  expect(bundle.ok).toBe(false)
  expect(await library.getPersonalAsset('heroi-2', { namespace })).toBeNull()
  expect(await library.listPersonalAssets({ namespace })).toEqual(before)
})
