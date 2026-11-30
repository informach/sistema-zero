import { afterAll, beforeAll, expect, test } from 'bun:test'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { vilaEFloresta } from '../../pinta/scripts/homologacao/fixture'
import type { PintaWorkshopAsset } from '../../pinta/src/core/assetMemory'
import { isWorkshopProjectedMap } from '../../pinta/src/core/assetMemory'
import { inheritPintaLocalOrigin } from '../../pinta/src/core/localAssetOrigin'
import {
  createTilemapAsset,
  createTilesetAsset,
  isObjectLayer,
  isTileLayerGraph,
  isTilesetKind,
} from '../../pinta/src/core/project'
import { collectAssetBundle } from '../../pinta/src/export/assetJson'
import { importDrawingsForStudio, listGalleryForStudio } from '../../pinta/src/export/studioLibrary'
import { studioMapSource } from '../../pinta/src/export/studioMapBundle'
import {
  pintaWorkshopBackup,
  readPintaWorkshopBackup,
  workshopAssetBundleToJson,
} from '../../pinta/src/export/workshopDocument'
import { createWorkshopPintaPersistence } from '../../pinta/src/state/workshopPersistence'
import { nativeNineGallery } from '../../pinta/src/testing/nativeNineFixtures'
import { automapSheetIdentity } from '../../pinta/src/tiles/automapping/book'
import { checkAutomapLayers } from '../../pinta/src/tiles/automapping/engine'
import { prepareMapRegions } from '../../pinta/src/tiles/regionMap'

const prior = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  for (const [name, descriptor] of prior) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
})
async function fixture(kind: 'set' | 'book' | 'hex' | 'iso') {
  if (kind === 'set') {
    const sheet = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const map = createTilemapAsset({ name: 'interior', tilesetId: sheet.id, cols: 3, rows: 2 })
    const region = prepareMapRegions(map)
    if (!region.ok) throw Error(region.reason)
    const root = {
      id: 'conjunto-origem',
      name: 'casa',
      kind: 'map-set' as const,
      schema: 8 as const,
      createdAt: 1,
      updatedAt: 2,
      map: region.map,
    }
    return { sheet, root, assets: [sheet, root] as PintaWorkshopAsset[] }
  }
  const f = await nativeNineGallery()
  const root = kind === 'book' ? f.authored : kind === 'hex' ? f.hex : f.iso
  return { sheet: f.sheet, root, assets: [f.sheet, root] as PintaWorkshopAsset[] }
}
for (const kind of ['set', 'book', 'hex', 'iso'] as const) {
  test(
    'cópia editável nativa: ' + kind + ' conserva formato, regras, perfil e edição sem duplicar',
    async () => {
      const f = await fixture(kind)
      const document = await workshopAssetBundleToJson(f.root, f.assets)
      if (!document.ok) throw Error(document.reason)
      expect(JSON.parse(document.json).version).toBeGreaterThanOrEqual(8)
      const namespace = 'native-import-' + crypto.randomUUID()
      const persistence = createWorkshopPintaPersistence({ namespace })
      const result = await importDrawingsForStudio(document.json, [f.root.id], {
        namespace,
        origin: 'example-pygame:native',
      })
      if (!result.ok) throw Error(result.message)
      expect(result.drawings[0]).toMatchObject({
        sourceId: f.root.id,
        reused: false,
        regionalWorld: true,
      })
      const all = await persistence.listAllAssets()
      const copy = all.find((asset) => asset.id === result.drawings[0]!.id)
      if (!copy) throw Error('Missing copied map')
      expect(copy.id).not.toBe(f.root.id)
      expect(copy.sourceRef).toBe('example-pygame:native/' + f.root.id)
      const byId = new Map(all.map((asset) => [asset.id, asset]))
      const closure = collectAssetBundle(copy, byId, new Map())
      expect(closure?.length).toBe(2)
      expect(closure?.some((asset) => f.assets.some((source) => source.id === asset.id))).toBe(
        false,
      )
      const sourceMap = studioMapSource(f.root),
        copyMap = studioMapSource(copy)
      if (sourceMap.kind !== 'tilemap' || copyMap.kind !== 'tilemap')
        throw Error('Missing map body')
      expect(copyMap.schema).toBe(sourceMap.schema)
      expect(copyMap.cols).toBe(sourceMap.cols)
      expect(copyMap.rows).toBe(sourceMap.rows)
      expect(copyMap.layers.filter(isTileLayerGraph).map((layer) => layer.cells)).toEqual(
        sourceMap.layers.filter(isTileLayerGraph).map((layer) => layer.cells),
      )
      if (isWorkshopProjectedMap(sourceMap)) {
        expect(isWorkshopProjectedMap(copyMap)).toBe(true)
        if (!isWorkshopProjectedMap(copyMap)) throw Error('Lost projection')
        expect(copyMap.projection).toEqual(sourceMap.projection)
        expect(copyMap.growth).toBe(sourceMap.growth)
      }
      if ('automapping' in sourceMap && sourceMap.automapping) {
        if (!('automapping' in copyMap) || !copyMap.automapping) throw Error('Lost rulebook')
        expect(checkAutomapLayers(copyMap, copyMap.automapping)).toBeUndefined()
        expect(copyMap.automapping.seed).toBe(sourceMap.automapping.seed)
        expect(
          copyMap.automapping.rules.map((rule) => [rule.id, rule.name, rule.width, rule.height]),
        ).toEqual(
          sourceMap.automapping.rules.map((rule) => [rule.id, rule.name, rule.width, rule.height]),
        )
        for (const rule of copyMap.automapping.rules)
          for (const planes of [rule.input, ...rule.outputs])
            for (const plane of planes) expect(byId.has(plane.sheet)).toBe(true)
      }
      const encoded = await pintaWorkshopBackup(closure!)
      if (!encoded) throw Error('Copied closure cannot be written')
      expect((await readPintaWorkshopBackup(encoded)).warnings).toEqual([])
      const renamed = inheritPintaLocalOrigin(
        { ...copy, name: 'meu-cenario', updatedAt: copy.updatedAt + 1 },
        copy,
      )
      await persistence.persistAssets([renamed])
      const again = await importDrawingsForStudio(document.json, [f.root.id], {
        namespace,
        origin: 'example-pygame:native',
      })
      if (!again.ok) throw Error(again.message)
      expect(again.drawings[0]).toMatchObject({
        id: copy.id,
        name: 'meu-cenario',
        reused: true,
        regionalWorld: true,
      })
      expect((await persistence.listAllAssets()).length).toBe(all.length)
      expect(
        (await listGalleryForStudio({ namespace, includeImageSelection: true })).find(
          (asset) => asset.id === copy.id,
        )?.regionalWorld,
      ).toBe(true)
      expect(
        await createWorkshopPintaPersistence({ namespace: namespace + '-outro' }).listAllAssets(),
      ).toEqual([])
    },
  )
}

test('livro copiado religa camadas e conserva o aviso de peça pessoal repintada', async () => {
  const f = await fixture('book')
  const document = await workshopAssetBundleToJson(f.root, f.assets)
  if (!document.ok) throw Error(document.reason)
  const namespace = 'native-book-reused-' + crypto.randomUUID(),
    persistence = createWorkshopPintaPersistence({ namespace })
  const first = await importDrawingsForStudio(document.json, [f.root.id], {
    namespace,
    origin: 'example-pygame:book',
  })
  if (!first.ok) throw Error(first.message)
  const current = await persistence.listAllAssets()
  const root = current.find((asset) => asset.id === first.drawings[0]!.id),
    sheet = current.find(isTilesetKind)
  if (!root || sheet?.kind !== 'tileset' || !sheet.tiles[0])
    throw Error('Missing copied book/sheet')
  const repainted = inheritPintaLocalOrigin(
    {
      ...sheet,
      updatedAt: sheet.updatedAt + 1,
      tiles: sheet.tiles.map((tile) => ({ ...tile, data: tile.data.slice() })),
    },
    sheet,
  )
  repainted.tiles[0]!.data[0] = repainted.tiles[0]!.data[0] === 1 ? 0 : 1
  await persistence.persistAssets([repainted])
  await persistence.deleteAsset(root.id, root)
  const again = await importDrawingsForStudio(document.json, [f.root.id], {
    namespace,
    origin: 'example-pygame:book',
  })
  if (!again.ok) throw Error(again.message)
  const restored = await persistence.listAllAssets(),
    map = restored.find((asset) => asset.id === again.drawings[0]!.id)
  if (map?.kind !== 'tilemap' || !('automapping' in map) || !map.automapping)
    throw Error('Missing copied rules')
  expect(restored.filter(isTilesetKind)).toHaveLength(1)
  expect(checkAutomapLayers(map, map.automapping)).toBeUndefined()
  const digest = await automapSheetIdentity(repainted)
  for (const rule of map.automapping.rules)
    for (const planes of [rule.input, ...rule.outputs])
      for (const plane of planes) {
        expect(plane.sheet).toBe(sheet.id)
        expect(plane.sha256).not.toBe(digest.sha256)
      }
})

test('arquivo futuro ou fechamento ausente não escreve cópias parciais', async () => {
  const f = await fixture('hex')
  const document = await workshopAssetBundleToJson(f.root, f.assets)
  if (!document.ok) throw Error(document.reason)
  const namespace = 'native-import-refused-' + crypto.randomUUID()
  const future = JSON.parse(document.json)
  future.version = 10
  expect(
    (await importDrawingsForStudio(JSON.stringify(future), [f.root.id], { namespace })).ok,
  ).toBe(false)
  const missing = JSON.parse(document.json)
  missing.assets = missing.assets.filter((asset: { id: string }) => asset.id !== f.sheet.id)
  expect(
    (await importDrawingsForStudio(JSON.stringify(missing), [f.root.id], { namespace })).ok,
  ).toBe(false)
  expect(await createWorkshopPintaPersistence({ namespace }).listAllAssets()).toEqual([])
})

for (const set of [false, true])
  test(
    'portas copiadas conservam ida, volta e chegada em mundo ' +
      (set ? 'com conjunto' : 'regional'),
    async () => {
      const f = vilaEFloresta()
      const objects = (asset: PintaWorkshopAsset) => {
        const map = studioMapSource(asset)
        return map.kind === 'tilemap'
          ? map.layers.flatMap((layer) => (isObjectLayer(layer) ? layer.objects : []))
          : []
      }
      objects(f.map).find((object) => object.role === 'door')!.properties.chegada = 'cabana-inicio'
      objects(f.cabana).find((object) => object.role === 'door')!.properties.chegada = 'start'
      const converted = prepareMapRegions(f.cabana)
      if (!converted.ok) throw Error(converted.reason)
      const child = set
        ? {
            id: f.cabana.id,
            name: f.cabana.name,
            kind: 'map-set' as const,
            schema: 8 as const,
            createdAt: 1,
            updatedAt: 2,
            map: { ...converted.map, id: 'interior-nativo' },
          }
        : converted.map
      const assets = f.assets.map((asset) => (asset.id === f.cabana.id ? child : asset))
      const document = await workshopAssetBundleToJson(f.map, assets)
      if (!document.ok) throw Error(document.reason)
      const { createGalleryStore } = await import('../../pinta/src/state/galleryStore')
      const restore = createWorkshopPintaPersistence({
        namespace: 'native-world-restore-' + crypto.randomUUID(),
      })
      const gallery = createGalleryStore(restore)
      await gallery.getState().load()
      const parsed = await readPintaWorkshopBackup(document.json)
      expect(await gallery.getState().importAssets(parsed.assets, { atomic: true })).toEqual({
        added: parsed.assets.length,
        skipped: 0,
      })
      const restored = await restore.listAllAssets()
      for (const source of restored)
        for (const door of objects(source).filter((object) => object.role === 'door')) {
          const destination = restored.find(
            (asset) =>
              asset.id === door.properties.destino || asset.name === door.properties.destino,
          )
          expect(destination).toBeDefined()
          expect(
            objects(destination!).some((object) => object.id === door.properties.chegada),
          ).toBe(true)
        }
      const namespace = 'native-world-' + crypto.randomUUID(),
        persistence = createWorkshopPintaPersistence({ namespace })
      const result = await importDrawingsForStudio(document.json, [f.map.id], {
        namespace,
        origin: 'example-javascript:portal',
      })
      if (!result.ok) throw Error(result.message)
      const copied = await persistence.listAllAssets()
      const root = copied.find((asset) => asset.id === result.drawings[0]!.id)!,
        target = copied.find(
          (asset) => asset.sourceRef === 'example-javascript:portal/' + f.cabana.id,
        )!
      for (const [source, destination] of [
        [root, target],
        [target, root],
      ]) {
        const door = objects(source!).find((object) => object.role === 'door')!
        const selector = door.properties.destino
        if (typeof selector !== 'string') throw Error('Missing copied destination')
        expect([destination!.id, destination!.name]).toContain(selector)
        expect(objects(destination!).some((object) => object.id === door.properties.chegada)).toBe(
          true,
        )
        expect(['start', 'cabana-inicio']).not.toContain(door.properties.chegada)
      }
      const closure = collectAssetBundle(
        root,
        new Map(copied.map((asset) => [asset.id, asset])),
        new Map(),
      )
      expect(closure?.length).toBe(
        collectAssetBundle(f.map, new Map(assets.map((asset) => [asset.id, asset])), new Map())
          ?.length,
      )
      const edited = inheritPintaLocalOrigin(structuredClone(target), target)
      edited.updatedAt += 1
      const editedMap = studioMapSource(edited)
      if (editedMap.kind !== 'tilemap') throw Error('Missing target map')
      for (const layer of editedMap.layers)
        if (isObjectLayer(layer)) {
          layer.objects.reverse()
          for (const object of layer.objects) object.x += 3
        }
      // A fresh import must find arrivals in the edited/reordered destination by copy identity.
      const { sourceRef: _origin, ...ownRoot } = root
      const independent = inheritPintaLocalOrigin(ownRoot, root)
      await persistence.persistAssets([edited, independent])
      const before = await persistence.listAllAssets()
      const recreated = await importDrawingsForStudio(document.json, [f.map.id], {
        namespace,
        origin: 'example-javascript:portal',
      })
      if (!recreated.ok) throw Error(recreated.message)
      const after = await persistence.listAllAssets()
      expect(after).toHaveLength(before.length + 1)
      const reusedTarget = after.find((asset) => asset.id === target.id)!
      expect(studioMapSource(reusedTarget).kind).toBe('tilemap')
      expect(studioMapSource(reusedTarget)).toMatchObject({ layers: editedMap.layers })
      const freshRoot = after.find((asset) => asset.id === recreated.drawings[0]!.id)!
      const freshDoor = objects(freshRoot).find((object) => object.role === 'door')!
      expect(
        objects(reusedTarget).some((object) => object.id === freshDoor.properties.chegada),
      ).toBe(true)
      // A genuinely absent arrival is refused before any partial copy is stored.
      objects(f.map).find((object) => object.role === 'door')!.properties.chegada =
        'arrival-removed'
      const invalid = await workshopAssetBundleToJson(f.map, assets)
      if (!invalid.ok) throw Error(invalid.reason)
      const unchanged = await persistence.listAllAssets()
      expect(
        (
          await importDrawingsForStudio(invalid.json, [f.map.id], {
            namespace,
            origin: 'example-javascript:invalid-portal',
          })
        ).ok,
      ).toBe(false)
      expect(await persistence.listAllAssets()).toEqual(unchanged)
    },
  )

test('cópia nativa recusa alteração da cena reaproveitada durante a preparação', async () => {
  const f = vilaEFloresta()
  const converted = prepareMapRegions(f.cabana)
  if (!converted.ok) throw Error(converted.reason)
  const assets = f.assets.map((asset) => (asset.id === f.cabana.id ? converted.map : asset))
  const document = await workshopAssetBundleToJson(f.map, assets)
  if (!document.ok) throw Error(document.reason)
  const namespace = 'native-copy-race-' + crypto.randomUUID(),
    origin = 'example-javascript:concurrent'
  const persistence = createWorkshopPintaPersistence({ namespace })
  const first = await importDrawingsForStudio(document.json, [f.map.id], { namespace, origin })
  if (!first.ok) throw Error(first.message)
  const all = await persistence.listAllAssets()
  const root = all.find((asset) => asset.id === first.drawings[0]!.id)!
  const target = all.find((asset) => asset.sourceRef === origin + '/' + f.cabana.id)!
  const { sourceRef: _origin, ...ownRoot } = root
  await persistence.persistAssets([inheritPintaLocalOrigin(ownRoot, root)])
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const previous = Object.getOwnPropertyDescriptor(crypto.subtle, 'digest'),
    digest = crypto.subtle.digest.bind(crypto.subtle)
  let held = false
  Object.defineProperty(crypto.subtle, 'digest', {
    configurable: true,
    value: async (...args: Parameters<SubtleCrypto['digest']>) => {
      const data = args[1]
      const bytes =
        data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      if (!held && new TextDecoder().decode(bytes).includes('pinta-studio-object-v1')) {
        held = true
        entered.resolve()
        await release.promise
      }
      return digest(...args)
    },
  })
  try {
    const importing = importDrawingsForStudio(document.json, [f.map.id], { namespace, origin })
    await entered.promise
    const otherTab = createWorkshopPintaPersistence({ namespace })
    const current = await otherTab.loadAssetById(target.id)
    if (!current) throw Error('Missing target in other tab')
    const edited = inheritPintaLocalOrigin(structuredClone(current), current)
    edited.updatedAt += 1
    const map = studioMapSource(edited)
    if (map.kind !== 'tilemap') throw Error('Missing map')
    const layer = map.layers.find(isObjectLayer)
    if (!layer?.objects[0]) throw Error('Missing editable object')
    layer.objects[0].x += 7
    await otherTab.persistAssets([edited])
    const before = await otherTab.listAllAssets()
    release.resolve()
    expect(await importing).toMatchObject({ ok: false, reason: 'storage' })
    expect(await otherTab.listAllAssets()).toEqual(before)
  } finally {
    release.resolve()
    if (previous) Object.defineProperty(crypto.subtle, 'digest', previous)
    else Reflect.deleteProperty(crypto.subtle, 'digest')
  }
})
