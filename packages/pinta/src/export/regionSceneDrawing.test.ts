import { expect, test } from 'bun:test'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import type { PintaRegionScene } from '@sistemazero/core/studio/pinta-region-scene'
import { readPintaRegionScene } from '@sistemazero/core/studio/pinta-region-scene'
import type { PintaScene } from '@sistemazero/core/studio/pinta-scene'
import {
  createRegionSceneQueries,
  type PintaRegionSceneQuery,
} from '@sistemazero/core/studio/pinta-scene-query'
import { scene4Fixture } from '../../../core/tests/fixtures/pinta-region-scene'
import { vilaEFloresta } from '../../scripts/homologacao/fixture'
import type { PintaMemoryAsset } from '../core/assetMemory'
import {
  isObjectLayer,
  isTileLayer,
  type RegionTilemapAsset,
  type TilemapAsset,
} from '../core/project'
import { prepareMapRegions } from '../tiles/regionMap'
import { exportPintaRegionScene } from './regionScene'
import { exportPintaScene } from './scene'
import { drawScene, scenePng } from './sceneDrawing'

function signed(map: TilemapAsset, offset: number): RegionTilemapAsset {
  const result = prepareMapRegions(map)
  if (!result.ok) throw Error(result.reason)
  return {
    ...result.map,
    origin: { col: offset, row: offset },
    layers: result.map.layers.map((layer) =>
      isTileLayer(layer)
        ? {
            ...layer,
            cells: {
              ...layer.cells,
              chunks: layer.cells.chunks.map((chunk) => ({
                ...chunk,
                col: chunk.col + offset / 32,
                row: chunk.row + offset / 32,
              })),
            },
          }
        : isObjectLayer(layer)
          ? {
              ...layer,
              objects: layer.objects.map((object) => ({
                ...object,
                x: object.x + offset * 16,
                y: object.y + offset * 16,
              })),
            }
          : layer,
    ),
  }
}

async function images(scene: PintaScene) {
  const result = new Map<string, CanvasImageSource>()
  for (const art of [
    ...scene.tilesets.map((sheet) => ({
      id: sheet.id,
      width: sheet.columns * scene.tileSize,
      height: Math.ceil(sheet.count / sheet.columns) * scene.tileSize,
    })),
    ...(scene.art ?? []),
  ]) {
    const canvas = createCanvas(art.width, art.height),
      ctx = canvas.getContext('2d')
    for (let y = 0; y < art.height; y += 3)
      for (let x = 0; x < art.width; x += 3) {
        ctx.fillStyle = `rgba(${(x * 13 + y * 7) % 256},${(x * 3 + y * 17) % 256},${(x * 7 + y * 11) % 256},${(((x + y) % 4) + 1) / 4})`
        ctx.fillRect(x, y, 3, 3)
      }
    // Como no player, cada origem é uma imagem pronta. Usar o próprio canvas em
    // drawImage recriava uma cópia nativa a cada ladrilho da matriz de testes.
    result.set(
      art.id,
      (await loadImage(canvas.toBuffer('image/png'))) as unknown as CanvasImageSource,
    )
  }
  return result
}
function pixels(
  scene: PintaScene | PintaRegionScene,
  art: ReadonlyMap<string, CanvasImageSource>,
  pass: 'back' | 'front',
  time: number,
  context?: PintaRegionSceneQuery,
) {
  const canvas = createCanvas(128, 96),
    ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.scale(0.25, 0.25)
  if ('origin' in scene)
    ctx.translate(-scene.origin.col * scene.tileSize, -scene.origin.row * scene.tileSize)
  const camera = {
    x: 7.25,
    y: -2.5,
  }
  const view =
    scene.version === 4 && context
      ? {
          x: scene.origin.col * scene.tileSize,
          y: scene.origin.row * scene.tileSize,
          width: canvas.width * 4,
          height: canvas.height * 4,
          regionCells: context.regionCells,
        }
      : undefined
  drawScene(
    ctx as unknown as CanvasRenderingContext2D,
    context ?? scene,
    art,
    pass,
    time,
    camera,
    view,
  )
  return Buffer.from(ctx.getImageData(0, 0, 128, 96).data)
}

// Each authored transform is an independent correctness case, with the same
// timeout. Keep all 192 dense/regional + 192 viewport comparisons, without
// forcing the entire expanded matrix into one aggregate deadline.
for (const rotation of [0, 90, 180, 270])
  for (const flipX of [false, true])
    for (const flipY of [false, true])
      test(`scene 4 composition preserves dense pixels: rotation=${rotation}, flipX=${flipX}, flipY=${flipY}`, async () => {
        let comparisons = 0,
          visible = 0
        const { map, assets } = vilaEFloresta()
        const floor = map.layers.find(isTileLayer)
        if (!floor) throw Error('Chão ausente')
        for (let flags = 0; flags < 8; flags++) floor.cells[flags] = flags * 4096 + 2
        const group = map.layers.find((layer) => layer.kind === 'group')
        if (group) {
          group.opacity = 0.5
          group.offsetX = 0.25
          group.parallaxY = 0.5
        }
        const instance = map.layers
          .flatMap((layer) => (isObjectLayer(layer) ? layer.objects : []))
          .find((object) => object.setId)
        if (!instance) throw Error('Conjunto ausente')
        instance.rotation = rotation
        instance.flipX = flipX ? true : undefined
        instance.flipY = flipY ? true : undefined
        const dense = await exportPintaScene(
          map,
          (id) => assets.find((asset) => asset.id === id) ?? null,
          async () => 'png',
        )
        const art = await images(dense)
        // Signed conversion does not change this dense scene. Render each
        // reference once, then compare both origins against those same bytes.
        const expected = new Map<string, ReturnType<typeof pixels>>()
        for (const time of [0, 125, 450])
          for (const pass of ['back', 'front'] as const)
            expected.set(`${time}/${pass}`, pixels(dense, art, pass, time))
        for (const offset of [0, -32]) {
          const regionalAssets: PintaMemoryAsset[] = assets.map((asset) =>
            asset.kind === 'tilemap'
              ? signed(asset, offset)
              : asset.kind === 'map-set'
                ? { ...asset, schema: 8, map: signed(asset.map, offset) }
                : asset,
          )
          const root = regionalAssets.find((asset) => asset.id === map.id)
          if (root?.kind !== 'tilemap' || !('origin' in root)) throw Error('Mapa regional ausente')
          const { scene } = await exportPintaRegionScene(
            root,
            (id) => regionalAssets.find((asset) => asset.id === id) ?? null,
            async () => 'png',
          )
          // Players keep one query context for an admitted scene across frames.
          const context = createRegionSceneQueries(scene).context
          for (const time of [0, 125, 450])
            for (const pass of ['back', 'front'] as const) {
              const actual = pixels(scene, art, pass, time)
              const reference = expected.get(`${time}/${pass}`)
              if (!reference) throw Error('Referência visual ausente')
              expect(actual, `${rotation}/${flipX}/${flipY}/${offset}/${time}/${pass}`).toEqual(
                reference,
              )
              const culled = pixels(scene, art, pass, time, context)
              expect(culled, `${rotation}/${flipX}/${flipY}/${offset}/${time}/${pass}`).toEqual(
                actual,
              )
              if (actual.some((value) => value !== 0)) visible++
              comparisons++
            }
        }
        expect(comparisons).toBe(12)
        expect(visible).toBe(12)
      }, 20000)

test('sparse composition draws signed cells without materializing the 100-million-cell rectangle', () => {
  const scene = readPintaRegionScene(JSON.stringify(scene4Fixture()))
  if (!scene) throw Error('Cena ausente')
  const sheet = createCanvas(64, 16),
    brush = sheet.getContext('2d')
  brush.fillStyle = 'red'
  brush.fillRect(0, 0, 64, 16)
  const canvas = createCanvas(128, 16),
    ctx = canvas.getContext('2d')
  ctx.translate(1024, 1024)
  drawScene(
    ctx as unknown as CanvasRenderingContext2D,
    scene,
    new Map([['ground', sheet as unknown as CanvasImageSource]]),
    'back',
  )
  expect(ctx.getImageData(0, 0, 128, 16).data.some((value) => value !== 0)).toBe(true)
  expect(scene.cols * scene.rows).toBe(100000000)
  expect(
    scene.layers
      .filter((layer) => layer.kind === 'tiles')
      .every((layer) => layer.cells.chunks.length === 1),
  ).toBe(true)
})

test('regional scene PNG refuses unbounded or invalid resolution before requesting DOM or art images', async () => {
  const scene = readPintaRegionScene(JSON.stringify(scene4Fixture()))
  if (!scene) throw Error('Cena ausente')
  for (const scale of [1, 0, -1, NaN, Infinity])
    await expect(scenePng(scene, scale)).rejects.toThrow('imagem ficou grande')
  await expect(scenePng(scene, 1, 0)).rejects.toThrow('imagem ficou grande')
})
