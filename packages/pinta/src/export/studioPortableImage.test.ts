import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  createCanvas,
  loadImage,
  Image as NativeImage,
  ImageData as NativeImageData,
} from '@napi-rs/canvas'
import { sha256Hex } from '@sistemazero/core/creations'
import type { PintaImageRecipe, PintaImageTargetLimits } from '@sistemazero/core/studio/pinta-image'
import { vilaEFloresta } from '../../scripts/homologacao/fixture'
import {
  createBitmap,
  createTilemapAsset,
  createTilesetAsset,
  createVectorSpriteAsset,
  type PintaAsset,
  sanitizePintaAsset,
} from '../core/project'
import { tileLayerAt } from '../testing/fixtures'
import { clearIdbMock, idbMockDb, idbMockStats, setIdbReadGuard } from '../testing/idbMock'
import { makeRect } from '../vector/shapes'
import { assetToJson } from './assetJson'

const { exportAssetForStudio, exportImageAndSourceForStudio, exportLessonDocumentForStudio } =
  await import('./studioLibrary')
const { browserPintaImageRaster } = await import('./portableImageRender')

const limits: PintaImageTargetLimits = {
  dimension: 4096,
  imagePixels: 4194304,
  totalImagePixels: 16777216,
  imageBytes: 16777216,
  dataUrlChars: 800000,
}
const originalDocument = globalThis.document,
  originalImageData = globalThis.ImageData,
  originalImage = globalThis.Image
const originalRaster = { ...browserPintaImageRaster }
const canvases: HTMLCanvasElement[] = []
function seed(...assets: PintaAsset[]) {
  for (const asset of assets)
    idbMockDb('sistema-zero-pinta-a').set(`pinta:asset:${asset.id}`, structuredClone(asset))
}
function rect(color: string) {
  return makeRect({ x: 0, y: 0 }, { x: 16, y: 16 }, { fill: color, stroke: null, opacity: 1 })
}
async function pixel(url: string) {
  const image = await loadImage(Buffer.from(url.split(',')[1]!, 'base64'))
  const canvas = createCanvas(image.width, image.height)
  canvas.getContext('2d').drawImage(image, 0, 0)
  const rgba = [...canvas.getContext('2d').getImageData(1, 1, 1, 1).data]
  canvas.width = canvas.height = 1
  return rgba
}
beforeEach(() => {
  clearIdbMock()
  globalThis.document = {
    createElement(tag: string) {
      if (tag !== 'canvas') throw new Error('Only owned canvas allocation is allowed')
      const canvas = createCanvas(1, 1) as unknown as HTMLCanvasElement
      canvases.push(canvas)
      return canvas
    },
  } as unknown as Document
  globalThis.ImageData = NativeImageData as unknown as typeof ImageData
  globalThis.Image = NativeImage as unknown as typeof Image
  browserPintaImageRaster.releaseCanvas = (canvas) => {
    canvas.width = canvas.height = 1
  }
  browserPintaImageRaster.drawSvg = async (svg, canvas) => {
    const image = await loadImage(Buffer.from(svg))
    canvas
      .getContext('2d')!
      .drawImage(image as unknown as CanvasImageSource, 0, 0, canvas.width, canvas.height)
  }
})
afterEach(() => {
  globalThis.document = originalDocument
  globalThis.ImageData = originalImageData
  globalThis.Image = originalImage
  Object.assign(browserPintaImageRaster, originalRaster)
  for (const canvas of canvases.splice(0)) canvas.width = canvas.height = 1
})

describe('one captured drawing produces canonical personal bytes and a selected PNG', () => {
  test('exporta os destinos das portas com suas próprias cenas e recusa destino perdido', async () => {
    const { map, cabana, assets } = vilaEFloresta()
    seed(...assets)
    const result = await exportAssetForStudio(map.id, { namespace: 'a' })
    if (!result.ok) throw new Error(result.reason)
    expect(result.ok).toBe(true)
    expect(result.asset.maps?.map((a) => a.id)).toEqual([cabana.id])
    expect(result.asset.maps?.[0]?.scene?.id).toBe(cabana.id)
    expect(result.asset.scene?.layers).toHaveLength(18)
    const layer = map.layers.find((l) => l.kind === 'objects')!
    if (layer.kind !== 'objects') throw new Error('objetos necessários')
    layer.objects.find((o) => o.role === 'door')!.properties.destino = 'mapa-perdido'
    // A fresh inventory: mutating only the legacy mirror must not override its protected head.
    clearIdbMock()
    seed(...assets)
    const missing = await exportAssetForStudio(map.id, { namespace: 'a' })
    expect(missing.ok).toBe(false)
    if (missing.ok) throw new Error('destino ausente não pode ser omitido')
    expect(missing.reason).toBe('map-links-invalid')
  })
  test('vector source keeps its full SVG spritesheet while the requested second frame is a blue PNG', async () => {
    const source = createVectorSpriteAsset({ name: 'heroi', frameSize: 16 })
    source.animations[0]!.frames = [[rect('#ff0000')], [rect('#0000ff')]]
    seed(source)
    const recipe: PintaImageRecipe = {
      version: 1,
      algorithm: 'pinta-image-1',
      drawingId: source.id,
      selection: { kind: 'frame', animationId: source.animations[0]!.id, frameIndex: 1 },
      scale: 1,
    }
    const result = await exportImageAndSourceForStudio(recipe, limits, { namespace: 'a' })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('composition required')
    expect(result.asset.dataUrl).toStartWith('data:image/svg+xml;')
    expect(result.asset.sprite?.animations[0]?.to).toBe(1)
    // Persisted drawings are normalized on read; fingerprint the canonical source,
    // not a factory object with optional style defaults still absent.
    const captured = sanitizePintaAsset(source)
    if (!captured) throw new Error('source fixture must be readable')
    expect(result.image.derivation.provenance.sourceSha256).toBe(
      await sha256Hex(assetToJson(captured)),
    )
    expect(result.image.derivation.output.width).toBe(16)
    expect(await pixel(result.image.dataUrl)).toEqual([0, 0, 255, 255])
    expect('sprite' in result.image).toBe(false)
    expect(idbMockStats()).toMatchObject({
      atomic: 1,
      atomicKeys: 2,
      get: 0,
      getMany: 0,
      set: 0,
      setMany: 0,
    })
    const canonical = await exportAssetForStudio(source.id, { namespace: 'a' })
    expect(canonical).toEqual({ ok: true, asset: result.asset })
  })

  test('map and tileset revision captured atomically feed both representations, without a second read', async () => {
    const tileset = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    tileset.paletteId = 'custom'
    tileset.customPalette = {
      name: 'cores',
      colors: ['', '#ff0000', '#0000ff', ...Array<string>(13).fill('')],
    }
    tileset.tiles = [createBitmap(16, 16)]
    tileset.tiles[0]!.data.fill(1)
    const source = createTilemapAsset({ name: 'mapa', tilesetId: tileset.id, cols: 2, rows: 1 })
    tileLayerAt(source).cells.fill(0)
    seed(source, tileset)
    const initialTileset = structuredClone(tileset)
    setIdbReadGuard(() => {
      tileset.tiles[0]!.data.fill(2)
      seed(source, tileset)
    })
    const recipe: PintaImageRecipe = {
      version: 1,
      algorithm: 'pinta-image-1',
      drawingId: source.id,
      selection: { kind: 'tilemap' },
      scale: 1,
    }
    const result = await exportImageAndSourceForStudio(recipe, limits, { namespace: 'a' })
    if (!result.ok) throw new Error(`composition failed: ${result.reason}`)
    const capturedTileset = sanitizePintaAsset(initialTileset)
    if (!capturedTileset) throw new Error('tileset fixture must be readable')
    expect(result.image.derivation.provenance.dependencies).toEqual([
      { drawingId: tileset.id, sha256: await sha256Hex(assetToJson(capturedTileset)) },
    ])
    expect(await pixel(result.asset.dataUrl)).toEqual([255, 0, 0, 255])
    expect(await pixel(result.asset.tilemap!.tileset.dataUrl)).toEqual([255, 0, 0, 255])
    expect(await pixel(result.image.dataUrl)).toEqual([255, 0, 0, 255])
    expect(idbMockStats()).toMatchObject({
      atomic: 1,
      atomicKeys: 4,
      get: 0,
      getMany: 0,
      set: 0,
      setMany: 0,
    })
  })

  test('uma seleção PNG Python não exige os outros mapas configurados nas portas', async () => {
    const tileset = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const source = createTilemapAsset({ name: 'mapa', tilesetId: tileset.id, cols: 2, rows: 1 })
    source.layers.push({
      id: 'objects',
      kind: 'objects',
      name: 'Portas',
      visible: true,
      objects: [
        {
          id: 'door',
          name: 'Cabana',
          type: '',
          role: 'door',
          shape: 'rect',
          x: 0,
          y: 0,
          width: 16,
          height: 16,
          properties: { destino: 'outro-mapa' },
        },
      ],
    })
    seed(source, tileset)
    const result = await exportImageAndSourceForStudio(
      {
        version: 1,
        algorithm: 'pinta-image-1',
        drawingId: source.id,
        selection: { kind: 'tilemap' },
        scale: 1,
      },
      limits,
      { namespace: 'a' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error(result.reason)
    expect(result.asset.maps).toBeUndefined()
    expect(result.asset.scene?.id).toBe(source.id)
    expect(result.image.derivation.recipe.selection.kind).toBe('tilemap')
  })

  test('cancelled raster cannot return a canonical/derived pair for the host to save', async () => {
    const source = createVectorSpriteAsset({ name: 'heroi', frameSize: 16 })
    source.animations[0]!.frames = [[rect('#ff0000')]]
    seed(source)
    const controller = new AbortController(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const draw = browserPintaImageRaster.drawSvg
    browserPintaImageRaster.drawSvg = async (...args) => {
      entered.resolve()
      await release.promise
      await draw(...args)
    }
    const pending = exportImageAndSourceForStudio(
      {
        version: 1,
        algorithm: 'pinta-image-1',
        drawingId: source.id,
        selection: { kind: 'frame', animationId: source.animations[0]!.id, frameIndex: 0 },
        scale: 1,
      },
      limits,
      { namespace: 'a', signal: controller.signal },
    ).then(
      () => null,
      (error: unknown) => error,
    )
    await entered.promise
    controller.abort()
    release.resolve()
    expect(await pending).toBeInstanceOf(DOMException)
    expect(idbMockStats()).toMatchObject({ set: 0, setMany: 0 })
  })
})

describe('documento completo da aula no PNG portátil', () => {
  test('spritesheet nativa conserva os mesmos pixels e metadados de animação sem ler a galeria', async () => {
    const { writePintaLessonDocument } = await import('../assets/lesson')
    const { assertPintaPngReaderContract } = await import('../../../studio/src/core/pintaPngData')
    const source = createVectorSpriteAsset({ name: 'heroi-da-aula', frameSize: 16 })
    source.animations[0]!.name = 'andar'
    source.animations[0]!.frames = [[rect('#ff0000')], [rect('#0000ff')]]
    seed(source)
    const recipe: PintaImageRecipe = {
      version: 1,
      algorithm: 'pinta-image-1',
      drawingId: source.id,
      selection: { kind: 'spritesheet' },
      scale: 1,
    }
    const personal = await exportImageAndSourceForStudio(recipe, limits, { namespace: 'a' })
    if (!personal.ok) throw Error(personal.reason)
    const file = await writePintaLessonDocument(source, [source])
    if (!file.ok) throw Error(file.reason)
    const { resetIdbMockStats } = await import('../testing/idbMock')
    resetIdbMockStats()
    const result = await exportLessonDocumentForStudio(file.json, { raster: 'png', limits })
    if (!result.ok) throw Error(result.reason)
    expect(result.asset.dataUrl).toBe(personal.image.dataUrl)
    expect(result.asset.sprite?.animations[0]?.name).toBe('andar')
    await assertPintaPngReaderContract(
      Uint8Array.from(Buffer.from(result.asset.dataUrl.split(',')[1]!, 'base64')),
      personal.image.derivation,
    )
    expect(Object.values(idbMockStats()).every((count) => count === 0)).toBe(true)
  })
  test('destinos de portas ficam dentro do PNG pelo mesmo contrato lido pelo Python', async () => {
    const { writePintaLessonDocument } = await import('../assets/lesson')
    const { assertPintaPngReaderContract } = await import('../../../studio/src/core/pintaPngData')
    const { map, assets } = vilaEFloresta()
    seed(...assets)
    const recipe: PintaImageRecipe = {
      version: 2,
      algorithm: 'pinta-image-1',
      drawingId: map.id,
      selection: { kind: 'map-world' },
      scale: 1,
    }
    const personal = await exportImageAndSourceForStudio(recipe, limits, { namespace: 'a' })
    if (!personal.ok) throw Error(personal.reason)
    const file = await writePintaLessonDocument(map, assets)
    if (!file.ok) throw Error(file.reason)
    const { resetIdbMockStats } = await import('../testing/idbMock')
    resetIdbMockStats()
    const result = await exportLessonDocumentForStudio(file.json, { raster: 'png', limits })
    if (!result.ok) throw Error(result.reason)
    expect(result.asset.dataUrl).toBe(personal.image.dataUrl)
    expect(result.asset.maps).toBeUndefined()
    await assertPintaPngReaderContract(
      Uint8Array.from(Buffer.from(result.asset.dataUrl.split(',')[1]!, 'base64')),
      personal.image.derivation,
    )
    expect(Object.values(idbMockStats()).every((count) => count === 0)).toBe(true)
  })
})

test('mundo completo da aula: JavaScript leva portas e destinos no mesmo PNG sem vínculo pessoal', async () => {
  const { writePintaLessonDocument } = await import('../assets/lesson')
  const { admitPintaRegionalMaterial } = await import(
    '../../../studio/src/core/pintaRegionalMaterial'
  )
  const { resetIdbMockStats } = await import('../testing/idbMock')
  const { map, cabana, assets } = vilaEFloresta()
  const file = await writePintaLessonDocument(map, assets)
  if (!file.ok) throw Error(file.reason)
  resetIdbMockStats()
  const result = await exportLessonDocumentForStudio(file.json)
  expect(result.ok).toBe(true)
  if (!result.ok) throw Error(result.reason)
  expect(result.asset.regional).toBeDefined()
  expect(result.asset.maps).toBeUndefined()
  const world = await admitPintaRegionalMaterial({ ...result.asset, sourceId: map.id })
  expect(world.world.rootId).toBe(map.id)
  expect([...world.world.maps.keys()].sort()).toEqual([map.id, cabana.id].sort())
  expect(Object.values(idbMockStats()).every((count) => count === 0)).toBe(true)
})

for (const regional of [false, true])
  for (const raster of [undefined, 'png'] as const) {
    test(
      'mundo completo da aula: conjunto ' +
        (regional ? 'regional' : 'clássico') +
        ' destino ' +
        (raster ?? 'JavaScript'),
      async () => {
        const { writePintaLessonDocument } = await import('../assets/lesson')
        const { prepareMapRegions } = await import('../tiles/regionMap')
        const { readPintaPngText } = await import('@sistemazero/core/studio/pinta-region-png-text')
        const { admitPintaRegionalMaterial } = await import(
          '../../../studio/src/core/pintaRegionalMaterial'
        )
        const { resetIdbMockStats } = await import('../testing/idbMock')
        const sheet = createTilesetAsset({ name: 'pecas-do-conjunto', tileSize: 16 })
        const map = createTilemapAsset({ name: 'interior', tilesetId: sheet.id, cols: 3, rows: 2 })
        const converted = prepareMapRegions(map)
        if (!converted.ok) throw Error(converted.reason)
        const base = {
          id: 'conjunto-da-aula',
          name: 'casa-da-aula',
          createdAt: 1,
          updatedAt: 2,
          kind: 'map-set' as const,
        }
        const group = regional
          ? { ...base, schema: 8 as const, map: converted.map }
          : { ...base, schema: 4, map }
        const before = structuredClone(group)
        const file = await writePintaLessonDocument(group, [sheet])
        if (!file.ok) throw Error(file.reason)
        resetIdbMockStats()
        const result = await exportLessonDocumentForStudio(file.json, { raster, limits })
        expect(result.ok).toBe(true)
        if (!result.ok) throw Error(result.reason)
        expect(result.asset.id).toBe(group.id)
        if (regional) {
          expect(result.asset.regional).toBeDefined()
          const world = await admitPintaRegionalMaterial({ ...result.asset, sourceId: group.id })
          expect(world.world.rootId).toBe(group.id)
          expect(world.world.maps.get(group.id)?.data).toMatchObject({
            scene: { cols: map.cols, rows: map.rows },
          })
        } else {
          expect(result.asset.scene?.id).toBe(group.id)
          if (raster) {
            const bytes = Uint8Array.from(
              Buffer.from(result.asset.dataUrl.split(',')[1]!, 'base64'),
            )
            const metadata = JSON.parse(readPintaPngText(bytes, 8 * 1024 * 1024).text)
            expect(metadata.world.rootId).toBe(group.id)
          }
        }
        expect(group).toEqual(before)
        expect(Object.values(idbMockStats()).every((count) => count === 0)).toBe(true)
      },
    )
  }

test('galeria pessoal identifica o conjunto regional e exporta sua raiz externa completa', async () => {
  const { createWorkshopPintaPersistence } = await import('../state/workshopPersistence')
  const { listGalleryForStudio } = await import('./studioLibrary')
  const { prepareMapRegions } = await import('../tiles/regionMap')
  const { admitPintaRegionalMaterial } = await import(
    '../../../studio/src/core/pintaRegionalMaterial'
  )
  const namespace = 'regional-summary-' + crypto.randomUUID()
  const sheet = createTilesetAsset({ name: 'pecas', tileSize: 16 })
  const map = createTilemapAsset({ name: 'interior', tilesetId: sheet.id, cols: 3, rows: 2 })
  const region = prepareMapRegions(map)
  if (!region.ok) throw Error(region.reason)
  const group = {
    id: 'conjunto-pessoal',
    kind: 'map-set' as const,
    name: 'casa-pessoal',
    createdAt: 1,
    updatedAt: 2,
    schema: 8 as const,
    map: region.map,
  }
  await createWorkshopPintaPersistence({ namespace }).persistAssets([sheet, group])
  const summaries = await listGalleryForStudio({ namespace, includeImageSelection: true })
  expect(summaries.find((summary) => summary.id === group.id)).toMatchObject({
    regionalWorld: true,
    imageSelection: { kind: 'unavailable', reason: 'regional-runtime-required' },
  })
  const result = await exportAssetForStudio(group.id, { namespace })
  expect(result.ok).toBe(true)
  if (!result.ok) throw Error(result.reason)
  const admitted = await admitPintaRegionalMaterial({ ...result.asset, sourceId: group.id })
  expect(admitted.world.rootId).toBe(group.id)
  expect(admitted.world.maps.get(group.id)?.data).toMatchObject({
    scene: { id: group.id, cols: 3, rows: 2 },
  })
})

for (const set of [false, true])
  test(
    'mundo misto pessoal identifica raiz antiga e destino nativo ' + (set ? 'conjunto' : 'mapa'),
    async () => {
      const { createWorkshopPintaPersistence } = await import('../state/workshopPersistence')
      const { listGalleryForStudio } = await import('./studioLibrary')
      const { prepareMapRegions } = await import('../tiles/regionMap')
      const { admitPintaRegionalMaterial } = await import(
        '../../../studio/src/core/pintaRegionalMaterial'
      )
      const { map, cabana, assets } = vilaEFloresta()
      const converted = prepareMapRegions(cabana)
      if (!converted.ok) throw Error(converted.reason)
      const child = set
        ? {
            id: cabana.id,
            name: cabana.name,
            kind: 'map-set' as const,
            schema: 8 as const,
            createdAt: 1,
            updatedAt: 2,
            map: { ...converted.map, id: 'interior-do-conjunto' },
          }
        : converted.map
      const complete = assets.map((asset) => (asset.id === cabana.id ? child : asset))
      const namespace = 'mixed-world-' + crypto.randomUUID()
      await createWorkshopPintaPersistence({ namespace }).persistAssets(complete)
      expect(
        (await listGalleryForStudio({ namespace, includeImageSelection: true })).find(
          (item) => item.id === map.id,
        )?.regionalWorld,
      ).toBe(true)
      const result = await exportAssetForStudio(map.id, { namespace })
      if (!result.ok) throw Error(result.reason)
      const admitted = await admitPintaRegionalMaterial({ ...result.asset, sourceId: map.id })
      expect([...admitted.world.maps.keys()].sort()).toEqual([map.id, cabana.id].sort())
      expect(admitted.world.maps.get(cabana.id)?.data.scene).toMatchObject({
        id: cabana.id,
        name: cabana.name,
        cols: cabana.cols,
        rows: cabana.rows,
      })
    },
  )
