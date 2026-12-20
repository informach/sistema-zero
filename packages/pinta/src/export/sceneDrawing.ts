import { unpackPintaHexCell } from '@sistemazero/core/creations/pinta-hex-cell'
import type { PintaMapProjection } from '@sistemazero/core/creations/pinta-map-projection'
import { createPintaProjectionGeometry } from '@sistemazero/core/creations/pinta-projection-geometry'
import {
  createHexRegionCellReader,
  createRegionCellReader,
} from '@sistemazero/core/creations/pinta-region-reader'
import type {
  PintaHexRegionCells,
  PintaRegionCells,
} from '@sistemazero/core/creations/pinta-regions'
import type { PintaProjectedScene } from '@sistemazero/core/studio/pinta-projected-scene'
import type { PintaRegionScene } from '@sistemazero/core/studio/pinta-region-scene'
import type { PintaScene, PintaSceneCellsLayer } from '@sistemazero/core/studio/pinta-scene'
import type { PintaProjectedCollisionView } from '@sistemazero/core/studio/pinta-scene-geometry'
import type { PintaRegionSceneQuery } from '@sistemazero/core/studio/pinta-scene-query'
import { sceneArtFrame, sceneLayerState } from '@sistemazero/core/studio/pinta-scene-runtime'
import { cellFlags, cellMatrix, cellTile } from '../tiles/cell'
import { createTileCellReader, mapCellBounds } from '../tiles/mapCellReader'
import {
  MAP_IMAGE_LIMITS,
  MapImageBudgetError,
  mapImageSize,
  mapPixelImageSize,
} from '../tiles/mapImageBudget'

type DrawableScene = PintaScene | PintaRegionScene | PintaProjectedScene
type DrawableLayer = PintaSceneCellsLayer<number[] | PintaRegionCells | PintaHexRegionCells>
type DrawableBounds = {
  cols: number
  rows: number
  origin?: { col: number; row: number }
  projection?: PintaMapProjection
}
type ViewBox = { x: number; y: number; width: number; height: number }
type SceneViewport = ViewBox & {
  regionCells?: PintaRegionSceneQuery['regionCells']
  projectedCells?: PintaProjectedCollisionView['regionCells']
}

/** Compositor estático/animado compartilhado pela imagem de exportação e pelo teste no Pinta. */
export async function loadSceneImages(
  scene: Pick<PintaScene, 'tilesets' | 'art'>,
): Promise<Map<string, HTMLImageElement>> {
  const result = new Map<string, HTMLImageElement>()
  await Promise.all(
    [...scene.tilesets, ...(scene.art ?? [])].map(async (a) => {
      const image = new Image()
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('Não foi possível abrir uma imagem do cenário.'))
        image.src = a.image
      })
      result.set(a.id, image)
    }),
  )
  return result
}

// O player e o canvas visível precisam do quadro inteiro antes de retornar.
export function drawScene(...args: Parameters<typeof sceneBatches>): void {
  const batches = sceneBatches(...args)
  while (!batches.next().done) {
    // Consome o mesmo desenho de forma síncrona.
  }
}

function* sceneBatches(
  ctx: CanvasRenderingContext2D,
  scene: DrawableScene,
  images: ReadonlyMap<string, CanvasImageSource>,
  pass: 'back' | 'front',
  time = 0,
  camera = { x: 0, y: 0 },
  viewport?: SceneViewport,
): Generator<void> {
  let remaining = 1024
  const size = scene.tileSize
  let projections:
    | Map<PintaMapProjection, ReturnType<typeof createPintaProjectionGeometry>>
    | undefined
  function geometryOf(projection: PintaMapProjection) {
    projections ??= new Map()
    const current = projections.get(projection)
    if (current) return current
    const geometry = createPintaProjectionGeometry(projection)
    projections.set(projection, geometry)
    return geometry
  }
  function paintProjected(
    bounds: DrawableBounds & { projection: PintaMapProjection },
    grid: PintaRegionCells | PintaHexRegionCells,
    sheet: PintaScene['tilesets'][number],
    image: CanvasImageSource,
    view?: ViewBox,
  ): void {
    const geometry = geometryOf(bounds.projection)
    const area = mapCellBounds(bounds)
    // An atlas frame can extend beyond its footprint, including on hex turns.
    // Admit conservatively before visiting occupied cells, then sort by feet.
    const padding = size * Math.SQRT2
    const visible = view
      ? geometry.visibleCells(area, {
          x: view.x - padding,
          y: view.y - padding,
          width: view.width + 2 * padding,
          height: view.height + 2 * padding,
        })
      : area
    if (!visible) return
    const hex = grid.kind === 'hex-regions'
    const reader =
      viewport?.projectedCells?.(grid) ??
      (hex ? createHexRegionCellReader(grid) : createRegionCellReader(grid))
    const painted: Array<{ value: number; x: number; y: number }> = []
    reader.visitOccupied(visible, (value, col, row) => {
      const { x, y } = geometry.center(col, row)
      painted.push({ value, x, y })
    })
    painted.sort((a, b) => a.y - b.y || a.x - b.x)
    for (const { value, x, y } of painted) {
      const transform = hex ? unpackPintaHexCell(value) : null
      if (hex && !transform) continue
      const tile = animatedTile(transform?.tile ?? cellTile(value), sheet.animations)
      ctx.save()
      ctx.translate(x + (size - geometry.cellWidth) / 2, y + (geometry.cellHeight - size) / 2)
      if (transform) {
        ctx.rotate((transform.rotation * Math.PI) / 180)
        ctx.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1)
      } else ctx.transform(...cellMatrix(value), 0, 0)
      ctx.drawImage(
        image,
        (tile % sheet.columns) * size,
        Math.floor(tile / sheet.columns) * size,
        size,
        size,
        -size / 2,
        -size / 2,
        size,
        size,
      )
      ctx.restore()
    }
  }
  function animatedTile(
    tile: number,
    animations: PintaScene['tilesets'][number]['animations'],
  ): number {
    const frames = animations?.[tile]
    if (frames?.length) {
      let at = time % frames.reduce((n, frame) => n + frame.duration, 0)
      for (const frame of frames) {
        at -= frame.duration
        if (at < 0) return frame.tile
      }
    }
    return tile
  }
  function* paint(
    layers: DrawableLayer[],
    bounds: DrawableBounds,
    view = camera,
    visible: ViewBox | undefined = viewport,
  ): Generator<void> {
    for (const l of layers) {
      const e = sceneLayerState(layers, l)
      if (!e.visible || !e.opacity) continue
      ctx.save()
      ctx.globalAlpha *= e.opacity
      const dx = e.offsetX + view.x * (1 - e.parallaxX),
        dy = e.offsetY + view.y * (1 - e.parallaxY)
      ctx.translate(dx, dy)
      const local = visible && { ...visible, x: visible.x - dx, y: visible.y - dy }
      if (l.kind === 'tiles' && !l.collision && !!l.front === (pass === 'front')) {
        const ts = scene.tilesets.find((t) => t.id === l.tilesetId),
          image = images.get(l.tilesetId)
        if (ts && image) {
          const cell = (value: number, col: number, row: number) => {
            if (value < 0) return
            const tile = animatedTile(cellTile(value), ts.animations)
            const sx = (tile % ts.columns) * size
            const sy = Math.floor(tile / ts.columns) * size
            // Uma miniatura pode conter milhões de peças. A transformação da camada já
            // posiciona a grade. Só uma peça virada precisa mudar a matriz do contexto.
            if (!cellFlags(value)) {
              ctx.drawImage(image, sx, sy, size, size, col * size, row * size, size, size)
              return
            }
            ctx.save()
            ctx.translate((col + 0.5) * size, (row + 0.5) * size)
            ctx.transform(...cellMatrix(value), 0, 0)
            ctx.drawImage(image, sx, sy, size, size, -size / 2, -size / 2, size, size)
            ctx.restore()
          }
          if (!Array.isArray(l.cells) && bounds.projection)
            paintProjected({ ...bounds, projection: bounds.projection }, l.cells, ts, image, local)
          else if (Array.isArray(l.cells)) {
            for (let i = 0; i < l.cells.length; i++) {
              cell(l.cells[i]!, i % bounds.cols, Math.floor(i / bounds.cols))
              if (--remaining === 0) {
                remaining = 1024
                yield
              }
            }
          } else if (l.cells.kind === 'regions' && local && viewport?.regionCells) {
            const col = Math.floor(local.x / size),
              row = Math.floor(local.y / size)
            viewport.regionCells(l.cells).visitOccupied(
              {
                col,
                row,
                cols: Math.ceil((local.x + local.width) / size) - col,
                rows: Math.ceil((local.y + local.height) / size) - row,
              },
              cell,
              'row-major',
            )
          } else if (l.cells.kind === 'regions') {
            const rect = mapCellBounds(bounds)
            createTileCellReader(l.cells, rect).visitOccupied(rect, cell, 'row-major')
          }
        }
      }
      if (l.kind === 'objects')
        for (const o of l.objects) {
          const objectView = local && inverseObjectView(local, o)
          if (
            !o.setId &&
            objectView &&
            (objectView.x >= o.width ||
              objectView.x + objectView.width <= 0 ||
              objectView.y >= o.height ||
              objectView.y + objectView.height <= 0)
          )
            continue
          ctx.save()
          ctx.translate(o.x, o.y)
          ctx.rotate(((o.rotation ?? 0) * Math.PI) / 180)
          ctx.translate(o.flipX ? o.width : 0, o.flipY ? o.height : 0)
          ctx.scale(o.flipX ? -1 : 1, o.flipY ? -1 : 1)
          if (o.setId) {
            const set = scene.sets?.find((s) => s.id === o.setId)
            if (set && (!objectView || (o.width > 0 && o.height > 0))) {
              const projected =
                'projection' in set
                  ? geometryOf(set.projection).worldBounds(mapCellBounds(set))
                  : null
              const sx = o.width / (projected?.width ?? set.cols * size),
                sy = o.height / (projected?.height ?? set.rows * size),
                ox = projected?.x ?? ('origin' in set ? set.origin.col * size : 0),
                oy = projected?.y ?? ('origin' in set ? set.origin.row * size : 0)
              ctx.scale(sx, sy)
              if ('origin' in set) ctx.translate(-ox, -oy)
              const setView = objectView && {
                x: objectView.x / sx + ox,
                y: objectView.y / sy + oy,
                width: objectView.width / sx,
                height: objectView.height / sy,
              }
              yield* paint(set.layers, set, { x: 0, y: 0 }, setView)
            }
          } else if (o.art && pass === 'back') {
            const image = images.get(o.art.assetId),
              ts = scene.tilesets.find((t) => t.id === o.art?.assetId)
            if (image) {
              if (ts) {
                const tile = animatedTile(o.art.tile ?? 0, ts.animations)
                ctx.drawImage(
                  image,
                  (tile % ts.columns) * size,
                  Math.floor(tile / ts.columns) * size,
                  size,
                  size,
                  0,
                  0,
                  o.width,
                  o.height,
                )
              } else {
                const art = scene.art?.find((a) => a.id === o.art?.assetId)
                if (art) {
                  const frame = sceneArtFrame(art, o.art.animationId, time)
                  ctx.drawImage(
                    image,
                    frame.x,
                    frame.y,
                    frame.width,
                    frame.height,
                    0,
                    0,
                    o.width,
                    o.height,
                  )
                }
              }
            }
          }
          ctx.restore()
        }
      ctx.restore()
    }
  }
  yield* paint(scene.layers, scene)
}

function inverseObjectView(
  view: ViewBox,
  object: {
    x: number
    y: number
    width: number
    height: number
    rotation?: number
    flipX?: boolean
    flipY?: boolean
  },
): ViewBox {
  const a = ((object.rotation ?? 0) * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    x = view.x - object.x,
    y = view.y - object.y
  const points = [
    { x, y },
    { x: x + view.width, y },
    { x, y: y + view.height },
    { x: x + view.width, y: y + view.height },
  ].map((p) => {
    const px = p.x * c + p.y * s,
      py = -p.x * s + p.y * c
    return { x: object.flipX ? object.width - px : px, y: object.flipY ? object.height - py : py }
  })
  const left = Math.min(...points.map((p) => p.x)),
    top = Math.min(...points.map((p) => p.y))
  return {
    x: left,
    y: top,
    width: Math.max(...points.map((p) => p.x)) - left,
    height: Math.max(...points.map((p) => p.y)) - top,
  }
}

export async function scenePng(
  scene: DrawableScene,
  scale = 1,
  maxPx = Infinity,
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const projected =
    scene.version === 5
      ? createPintaProjectionGeometry(scene.projection).worldBounds(mapCellBounds(scene))
      : null
  const budget = projected
    ? mapPixelImageSize(projected.width, projected.height, scale, maxPx)
    : null
  const actual =
    budget?.scale ?? Math.min(scale, maxPx / (Math.max(scene.cols, scene.rows) * scene.tileSize))
  if (projected ? !budget : 'origin' in scene && !mapImageSize(scene, scene.tileSize, scale, maxPx))
    throw new MapImageBudgetError()
  if (
    !projected &&
    scene.cols * scene.rows * (scene.tileSize * actual) ** 2 > MAP_IMAGE_LIMITS.pixels
  )
    throw new Error(
      'A imagem ficou grande demais. Use uma escala menor ou baixe o cenário como projeto.',
    )
  const canvas = document.createElement('canvas')
  canvas.width = budget?.width ?? Math.max(1, Math.round(scene.cols * scene.tileSize * actual))
  canvas.height = budget?.height ?? Math.max(1, Math.round(scene.rows * scene.tileSize * actual))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const images = await loadSceneImages(scene)
  ctx.imageSmoothingEnabled = false
  ctx.scale(actual, actual)
  if (projected) ctx.translate(-projected.x, -projected.y)
  else if ('origin' in scene)
    ctx.translate(-scene.origin.col * scene.tileSize, -scene.origin.row * scene.tileSize)
  // A miniatura de sincronização tem canvas privado. Em mapas densos, devolve
  // tempo ao editor sem perder a ordem, as transformações ou o estado da camada.
  let start = performance.now()
  for (const pass of ['back', 'front'] as const) {
    const batches = sceneBatches(ctx, scene, images, pass)
    while (!batches.next().done) {
      if (performance.now() - start < 12 || document.hidden) continue
      await new Promise((resolve) => setTimeout(resolve, 0))
      start = performance.now()
    }
  }
  return { dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height }
}
