/**
 * Galeria PARA O ESTÚDIO (subpath `@sistemazero/pinta/studio-library`) — o lado
 * de dados do fluxo "Trazer do Pinta": o Estúdio lista TODOS os desenhos do
 * perfil (resumos com miniatura leve) e importa um por id, sem o foguete.
 *
 * Consumido SÓ pelo host (community-kids), nunca pelo <PintaApp>: zero React
 * aqui dentro, para o import dinâmico do host não puxar o app inteiro. O
 * Estúdio declara tipos-espelho do lado de lá e o host liga as pontas
 * (invariante "zero import pinta↔studio", a mesma da ponte do foguete).
 */
import type {
  PintaImageDerivation,
  PintaImageRecipe,
  PintaImageSelectionKind,
  PintaImageSelectionSummary,
  PintaImageTargetLimits,
} from '@sistemazero/core/studio/pinta-image'
import { assertPintaImageDimensions } from '@sistemazero/core/studio/pinta-image'
import { readPngDataUrl } from '@sistemazero/core/studio/pinta-png-binary'
import { PINTA_REGION_IMAGE_PNG_LIMITS } from '@sistemazero/core/studio/pinta-region-image-limits'
import {
  isPintaMemoryAsset,
  isWorkshopProjectedMap,
  type PintaWorkshopAsset,
} from '../core/assetMemory'
import { newId } from '../core/id'
import { pintaResourceObservation } from '../core/localAssetOrigin'
import { remapMapAssets } from '../core/mapClone'
import { embeddedTilesetOf } from '../core/mapResourceVersions'
import {
  assetRole,
  assetStyle,
  isTilesetKind,
  type PintaAsset,
  type PintaAssetRole,
  type PintaAssetStyle,
  pintaAssetDependencyIds,
  resolveAssetPalette,
  sanitizeSourceRef,
  tilemapTilesetIds,
  type VectorFrame,
} from '../core/project'
import { SceneMapClosureError } from '../core/sceneMapClosure'
import type { PintaExportedAsset } from '../core/types'
import { isLegacyWorkshopAsset, isWorkshopRegion, pintaWorkshopBody } from '../core/workshopAsset'
import { flattenCels } from '../pixel/layers'
import {
  type ImportCopyIdentity,
  importedMapObjectIds,
  planImport,
  rebindImportedWorkshopBooks,
  rebindImportedWorldDoors,
} from '../state/importPlan'
import {
  capturePintaAssetForImage,
  getPintaStorageNamespace,
  isPintaStorageBudgetError,
} from '../state/persistence'
import {
  captureWorkshopPintaAssetForImage,
  createWorkshopPintaPersistence,
} from '../state/workshopPersistence'
import { collectMapTilesets } from '../tiles/mapTilesets'
import { paintMinimap, tilemapOverview } from '../tiles/minimap'
import { tilemapThumbnail } from '../tiles/renderTilemap'
import { vectorTilemapPortableSvg } from '../tiles/renderVectorTilemap'
import { visibleShapes } from '../vector/model'
import { vectorToPortableSvg } from '../vector/portableSvg'
import { svgToPngDataUrl } from '../vector/rasterize'
import { collectAssetBundle } from './assetJson'
import { faceThumb } from './faceSheet'
import { bitmapToPngDataUrl } from './png'
import { mapAtlasSourceSize, spritesheetSourceSize, tilesetSourceSize } from './portableImageData'
import { validateStudioPayloadSize } from './studioBridge'
import {
  buildStudioMapBundle,
  isRegionalStudioMapSource,
  StudioMapBundleError,
  studioMapSource,
} from './studioMapBundle'
import { readPintaWorkshopBackup } from './workshopDocument'

export { holdPintaEditorLock, withClosedPintaEditors } from '../state/causalEditorLocks'
export {
  capturePintaAssetForImage,
  createPintaPersistence,
  isPintaAssetOpen,
  setPintaStorageNamespace,
} from '../state/persistence'
export type { PintaPortableImage } from './portableImage'
export type { PintaExportedAsset }
export { createWorkshopPintaPersistence }

/** Native fingerprints only. No canvas, export or imported artwork. Local authority may
 * migrate/recover existing records atomically. `selection` is the
 * kind being checked: a `map` depends on every tileset of the map, the flat `tilemap` only on
 * the default one (absent = the historical answer, the default tileset for a map). */
export async function inspectImageForStudio(
  drawingId: string,
  options: { namespace?: string; signal?: AbortSignal; selection?: PintaImageSelectionKind } = {},
): Promise<PintaImageDerivation['provenance']> {
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const signal = options.signal
  const selection = options.selection
  signal?.throwIfAborted()
  const { inspectPintaImageForStudio } = await import('./portableImage')
  signal?.throwIfAborted()
  return inspectPintaImageForStudio(drawingId, {
    namespace,
    signal,
    ...(selection ? { selection } : {}),
  })
}

/** Loaded only when a host explicitly requests a portable image (PNG, or SVG when the recipe
 * asks for it); legacy JS exports stay unchanged. */
export async function exportImageForStudio(
  recipe: PintaImageRecipe,
  limits: PintaImageTargetLimits,
  options: {
    namespace?: string
    signal?: AbortSignal
    expectedProvenance?: PintaImageDerivation['provenance']
  } = {},
) {
  const input = structuredClone({
    recipe,
    limits,
    expectedProvenance: options.expectedProvenance,
  })
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const signal = options.signal
  signal?.throwIfAborted()
  const { exportPintaImageForStudio } = await import('./portableImage')
  signal?.throwIfAborted()
  return exportPintaImageForStudio(input.recipe, input.limits, {
    namespace,
    signal,
    expectedProvenance: input.expectedProvenance,
  })
}

/** The personal library keeps the JS representation; the project receives its selected PNG.
 * Both are derived from the very same native source/dependency transaction. */
export async function exportImageAndSourceForStudio(
  recipeInput: PintaImageRecipe,
  limitsInput: PintaImageTargetLimits,
  options: { namespace?: string; signal?: AbortSignal } = {},
): Promise<
  | (Extract<ExportForStudioResult, { ok: true }> & {
      image: import('./portableImage').PintaPortableImage
    })
  | Extract<ExportForStudioResult, { ok: false }>
  | { ok: false; reason: 'source-changed' }
> {
  const { recipe, limits } = structuredClone({ recipe: recipeInput, limits: limitsInput })
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const signal = options.signal
  signal?.throwIfAborted()
  let captured: Awaited<ReturnType<typeof capturePintaAssetForImage>>
  try {
    captured = await capturePintaAssetForImage(recipe.drawingId, {
      namespace,
      signal,
      includeSceneMaps: recipe.selection.kind === 'map-world',
    })
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof SceneMapClosureError)
      return { ok: false, reason: 'map-links-invalid', message: error.message }
    throw error
  }
  signal?.throwIfAborted()
  if (!captured.ok)
    return captured.reason === 'needs-tileset'
      ? { ok: false, reason: 'needs-tileset', message: NEEDS_TILESET_MESSAGE }
      : { ok: false, reason: captured.reason }
  const { deriveLoadedPintaImage } = await import('./portableImage')
  signal?.throwIfAborted()
  const image = await deriveLoadedPintaImage(captured.source, recipe, limits, {
    tilesets: captured.tilesets,
    assets: captured.assets,
    signal,
  })
  signal?.throwIfAborted()
  // Todas as peças do mapa, como no caminho da galeria (`exportAssetForStudio`): o registro da
  // biblioteca pessoal é o mesmo, venha o desenho pela imagem ou pela ponte.
  const canonical = await exportResolvedForStudio(
    captured.source,
    captured.assets ?? captured.tilesets,
    { includeSceneMaps: recipe.selection.kind === 'map-world' },
  )
  signal?.throwIfAborted()
  return canonical.ok ? { ...canonical, image } : canonical
}

export interface StudioImportedDrawing {
  regionalWorld?: true
  /** O id do documento no JSON de origem (o do jogo de exemplo). */
  sourceId: string
  /** O id do desenho na galeria do perfil. */
  id: string
  /** O nome na galeria (pode ter ganhado sufixo, como no restauro). */
  name: string
  /** A cópia já existia na galeria (de uma edição anterior) e foi reaproveitada. */
  reused: boolean
  /** Os fatos para escolher a imagem do Estúdio (a mesma régua do `listGalleryForStudio`). */
  imageSelection: PintaImageSelectionSummary
}

export type ImportDrawingsForStudioResult =
  | { ok: true; drawings: StudioImportedDrawing[] }
  | { ok: false; reason: 'invalid' | 'not-found' | 'storage'; message: string }

/** A marca de origem de um documento do arquivo: `<origem>/<id do documento>`. */
function studioSourceRef(origin: string, sourceId: string): string | undefined {
  return sanitizeSourceRef(`${origin}/${sourceId}`)
}

/**
 * Uma importação por vez em cada banco. A importação lê a galeria, decide o que reaproveitar e
 * só depois grava: duas chamadas juntas ("Editar" no mapa e logo nas peças dele) liam a mesma
 * galeria, sem a cópia da outra, e nasciam DUAS cópias do mesmo documento (pintar uma não mudava
 * o mapa). A fila FIFO cobre esta aba (como a das gravações, `runSerializedWrite`); entre ABAS,
 * a trava nomeada do navegador (Web Locks), quando ele tem. Sem ela, a escolha da cópia
 * (`pickCopy`) converge para UMA na importação seguinte e não cria mais nenhuma.
 */
const importChains = new Map<string, Promise<void>>()

function crossTabLocked<T>(namespace: string, task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  if (!locks || typeof locks.request !== 'function') return task()
  return locks.request(`pinta:studio-import:${namespace}`, task) as Promise<T>
}

function serializeImport<T>(namespace: string, task: () => Promise<T>): Promise<T> {
  const run = () => crossTabLocked(namespace, task)
  const previous = importChains.get(namespace)
  const next = previous ? previous.then(run, run) : run()
  const settled: Promise<void> = next.then(
    () => undefined,
    () => undefined,
  )
  importChains.set(namespace, settled)
  void settled.then(() => {
    if (importChains.get(namespace) === settled) importChains.delete(namespace)
  })
  return next
}

/**
 * Entre as cópias de um documento (da mais nova à mais antiga), a que serve: a mais recente
 * COMPATÍVEL (uma incompatível mais nova não esconde uma compatível mais antiga, senão cada
 * "Editar" criava outra). Nas peças, vence antes a cópia que um mapa copiado já usa: com cópias
 * repetidas (duas abas ao mesmo tempo), o "Editar" das peças cai nas peças do mapa, e todo
 * pedido seguinte escolhe a mesma.
 */
function pickCopy(
  candidates: readonly PintaWorkshopAsset[] | undefined,
  source: PintaWorkshopAsset,
  gallery: Map<string, PintaWorkshopAsset>,
  usedByCopiedMaps: ReadonlySet<string>,
): PintaWorkshopAsset | undefined {
  const compatible = (candidates ?? []).filter((copy) => reusable(copy, source, gallery))
  return compatible.find((copy) => usedByCopiedMaps.has(copy.id)) ?? compatible[0]
}

/** A child's compatible copy keeps its edits. A map also needs its complete existing closure. */
function reusable(
  copy: PintaWorkshopAsset,
  source: PintaWorkshopAsset,
  gallery: Map<string, PintaWorkshopAsset>,
): boolean {
  if (copy.kind !== source.kind) return false
  if (isTilesetKind(copy) && isTilesetKind(source)) return copy.tileSize === source.tileSize
  if (copy.kind === 'tilemap' || copy.kind === 'map-set')
    return collectAssetBundle(copy, gallery, new Map()) !== null
  return true
}

function regionalWorldSource(
  asset: PintaWorkshopAsset,
  byId: ReadonlyMap<string, PintaWorkshopAsset>,
  cache: Map<string, readonly string[] | null> = new Map(),
): boolean {
  if (asset.kind !== 'tilemap' && asset.kind !== 'map-set') return false
  return collectAssetBundle(asset, byId, cache)?.some(isRegionalStudioMapSource) ?? false
}

/**
 * Copia desenhos de um `.pinta.json` (os documentos de um jogo de exemplo) para a galeria do
 * perfil, só os pedidos por id: um MAPA leva junto as peças que ele usa (padrão e camadas, as
 * que vieram no arquivo); o resto, só o próprio documento.
 *
 * ⭐ Uma cópia por documento: com `origin`, cada cópia guarda de onde veio (`sourceRef`) e um
 * documento que JÁ tem cópia compatível na galeria é REAPROVEITADO — dois mapas sobre as
 * mesmas peças usam o MESMO conjunto, e pintar uma peça muda os dois. A cópia apagada (ou
 * incompatível) dá lugar a uma nova. O que é novo ganha id novo e nome único contra a galeria
 * (o plano do restauro, `planImport`), numa gravação atômica; os mapas novos apontam para as
 * peças novas OU reaproveitadas. A escolha entre cópias repetidas é a de `pickCopy`, e duas
 * importações nunca correm juntas no mesmo banco (`serializeImport`).
 */
export async function importDrawingsForStudio(
  json: string,
  sourceIds: readonly string[],
  options: { namespace?: string; signal?: AbortSignal; origin?: string } = {},
): Promise<ImportDrawingsForStudioResult> {
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const requested = [...sourceIds]
  const capturedOptions = { signal: options.signal, origin: options.origin }
  capturedOptions.signal?.throwIfAborted()
  return serializeImport(namespace, () =>
    importDrawingsNow(json, requested, namespace, capturedOptions),
  )
}

async function importDrawingsNow(
  json: string,
  sourceIds: readonly string[],
  namespace: string,
  options: { signal?: AbortSignal; origin?: string },
): Promise<ImportDrawingsForStudioResult> {
  const { signal, origin } = options
  const wanted = [...new Set(sourceIds)]
  signal?.throwIfAborted()
  const parsed = await readPintaWorkshopBackup(json)
  signal?.throwIfAborted()
  if (!parsed.assets.length || parsed.warnings.length)
    return {
      ok: false,
      reason: 'invalid',
      message: 'Os desenhos deste jogo não puderam ser lidos.',
    }
  const byId = new Map(parsed.assets.map((asset) => [asset.id, asset]))
  if (!wanted.length || wanted.some((id) => !byId.has(id)))
    return { ok: false, reason: 'not-found', message: 'Este desenho não está entre os do jogo.' }
  const dependencies = new Map<string, readonly string[] | null>()
  const closures = new Map<string, PintaWorkshopAsset[]>()
  const chosen = new Map<string, PintaWorkshopAsset>()
  for (const id of wanted) {
    const closure = collectAssetBundle(byId.get(id)!, byId, dependencies)
    if (!closure)
      return {
        ok: false,
        reason: 'invalid',
        message: 'O desenho deste jogo veio sem todas as peças e destinos dele.',
      }
    closures.set(id, closure)
    for (const asset of closure) chosen.set(asset.id, asset)
  }
  const mapOrder = (asset: PintaWorkshopAsset) =>
    asset.kind === 'tilemap' || asset.kind === 'map-set' ? 1 : 0
  const ordered = [...chosen.values()].sort((a, b) => mapOrder(a) - mapOrder(b))
  const persistence = createWorkshopPintaPersistence({ namespace })
  const current = await persistence.listAllAssets()
  signal?.throwIfAborted()
  const gallery = new Map(current.map((asset) => [asset.id, asset]))
  const copies = new Map<string, PintaWorkshopAsset[]>()
  const usedByCopiedMaps = new Set<string>()
  for (const asset of current) {
    if (!asset.sourceRef) continue
    const list = copies.get(asset.sourceRef)
    if (list) list.push(asset)
    else copies.set(asset.sourceRef, [asset])
    const map = studioMapSource(asset)
    if (map.kind === 'tilemap') for (const id of tilemapTilesetIds(map)) usedByCopiedMaps.add(id)
  }
  const reused = new Map<string, PintaWorkshopAsset>()
  for (const source of ordered) {
    const ref = origin ? studioSourceRef(origin, source.id) : undefined
    const copy = ref ? pickCopy(copies.get(ref), source, gallery, usedByCopiedMaps) : undefined
    if (copy) reused.set(source.id, copy)
  }
  const needed = new Set(wanted)
  for (const id of wanted)
    if (!reused.has(id)) for (const asset of closures.get(id)!) needed.add(asset.id)
  const incoming = ordered.filter((asset) => needed.has(asset.id) && !reused.has(asset.id))
  const identities = new Map<string, ImportCopyIdentity>()
  for (const source of incoming) {
    if (source.kind !== 'tilemap' && source.kind !== 'map-set') continue
    const assetId = newId()
    identities.set(source.id, {
      assetId,
      objectIds: await importedMapObjectIds(source, assetId, signal),
    })
  }
  const reusedObjectIds = new Map<string, ReadonlyMap<string, string>>()
  for (const [id, copy] of reused) {
    const source = byId.get(id)!
    if (source.kind === 'tilemap' || source.kind === 'map-set')
      reusedObjectIds.set(id, await importedMapObjectIds(source, copy.id, signal))
  }
  const plan = planImport(
    incoming,
    new Set(incoming.filter(isTilesetKind).map((asset) => asset.id)),
    new Set(current.map((asset) => asset.name)),
    undefined,
    identities,
  )
  if (plan.pairs.length !== incoming.length)
    return {
      ok: false,
      reason: 'storage',
      message: plan.error ?? 'Não deu para copiar os desenhos para a sua galeria.',
    }
  const reusedIds = new Map([...reused].map(([id, copy]) => [id, copy.id]))
  const reusedNames = new Map(
    [...reused].flatMap(([id, copy]) =>
      copy.kind === 'tilemap' || copy.kind === 'map-set'
        ? [[byId.get(id)!.name, copy.name] as const]
        : [],
    ),
  )
  const reusedAnimations = new Map<string, ReadonlyMap<string, string>>()
  for (const [id, copy] of reused) {
    const source = byId.get(id)!
    if (
      (source.kind === 'pixel-sprite' || source.kind === 'vector-sprite') &&
      (copy.kind === 'pixel-sprite' || copy.kind === 'vector-sprite')
    )
      reusedAnimations.set(
        id,
        new Map(
          source.animations.flatMap((animation, index) =>
            copy.animations[index] ? [[animation.id, copy.animations[index]!.id] as const] : [],
          ),
        ),
      )
  }
  const sourceOfCopy = new Map([...plan.idMap].map(([source, copy]) => [copy, source]))
  // Remapping IDs never changes a set's correlated cell representation.
  const restored = plan.pairs.map(({ source, restored: asset }) => {
    const sourceId = sourceOfCopy.get(source.id)
    const ref = origin && sourceId ? studioSourceRef(origin, sourceId) : undefined
    const linked =
      asset.kind === 'tilemap'
        ? remapMapAssets(asset, reusedIds, reusedNames, reusedAnimations)
        : asset.kind === 'map-set'
          ? ({
              ...asset,
              map: remapMapAssets(asset.map, reusedIds, reusedNames, reusedAnimations),
            } as typeof asset)
          : asset
    return ref ? { ...linked, sourceRef: ref } : linked
  })
  const world = rebindImportedWorldDoors(
    ordered,
    restored,
    new Map([...plan.idMap, ...reusedIds]),
    current,
    reusedObjectIds,
  )
  if (!world)
    return {
      ok: false,
      reason: 'invalid',
      message:
        'Uma chegada deste cenário não pode ser ligada à cópia atual. O original foi mantido.',
    }
  const bound = await rebindImportedWorkshopBooks(incoming, world, plan.idMap, current, {
    sourceAssets: ordered,
    reusedSheets: new Set([...reused.values()].filter(isTilesetKind).map((asset) => asset.id)),
  })
  signal?.throwIfAborted()
  if (!bound)
    return {
      ok: false,
      reason: 'invalid',
      message: 'Não consegui conservar todas as regras do desenho. O original foi mantido.',
    }
  restored.splice(0, restored.length, ...bound)
  if (restored.length) {
    try {
      await persistence.persistAssets(restored, {
        resources: [...reused.values()].flatMap((copy) => {
          const observation = pintaResourceObservation(copy)
          return observation ? [observation] : []
        }),
      })
    } catch (error) {
      return {
        ok: false,
        reason: 'storage',
        message: isPintaStorageBudgetError(error)
          ? 'A sua galeria do Pinta está cheia. Apague alguns desenhos e tente de novo.'
          : 'Não deu para guardar os desenhos na sua galeria agora. Tente de novo.',
      }
    }
  }
  signal?.throwIfAborted()
  for (const asset of restored) gallery.set(asset.id, asset)
  const findAsset = (id: string) => gallery.get(id) ?? null
  return {
    ok: true,
    drawings: wanted.map((sourceId) => {
      const copy = reused.get(sourceId)
      const asset = copy ?? gallery.get(plan.idMap.get(sourceId)!)!
      return {
        sourceId,
        id: asset.id,
        name: asset.name,
        reused: copy !== undefined,
        imageSelection: imageSelectionSummary(asset, findAsset),
        ...(regionalWorldSource(asset, gallery) ? { regionalWorld: true as const } : {}),
      }
    }),
  }
}

/** Maior lado da MINIATURA raster (só prévia da lista — o import re-exporta). */
const THUMB_MAX_PX = 128

/**
 * Teto do dataUrl de miniatura SVG: um cenário vetorial com dezenas de shapes
 * pode crescer — acima disso rasteriza pequeno; falhou, a UI cai no emoji.
 */
const SVG_THUMB_MAX_CHARS = 100_000

export interface PintaGallerySummary {
  id: string
  name: string
  role: PintaAssetRole
  /** null = tilemap (papel dos dois estilos). */
  style: PintaAssetStyle | null
  updatedAt: number
  /** Nome do jogo do Pensa (asset.projectRef), quando o desenho é de um jogo. */
  projectName?: string
  /** PNG ou `data:image/svg+xml` pequeno; null = irrasterizável (UI usa emoji). */
  thumbDataUrl: string | null
  /** Native world is imported whole, independently of the flat-image selection UI. */
  regionalWorld?: true
  /** Requested only by hosts choosing a portable image; omitted for historical JS callers. */
  imageSelection?: PintaImageSelectionSummary
  /**
   * Os números que o cartão mostra ("Personagem · 4 quadros", "Cenário · 1180 × 600"), lidos do
   * registro sem desenhar nada (16/12/2026, janelas do Estúdio por faixa). Só os que se aplicam.
   */
  frames?: number
  width?: number
  height?: number
  tiles?: number
  cols?: number
  rows?: number
}

export type ExportForStudioResult =
  | { ok: true; asset: PintaExportedAsset }
  | { ok: false; reason: 'not-found' | 'raster-failed' | 'asset-too-big' | 'sheet-too-big' }
  /** Só do `exportLoadedAssetForStudio`: o mapa chegou SEM o conjunto de peças dele. */
  | { ok: false; reason: 'needs-tileset'; message: string }
  | { ok: false; reason: 'map-links-invalid'; message: string }

/**
 * A frase do mapa que chegou sozinho (o "Trazer da equipe" baixa UM desenho por vez, e o
 * mapa só se desenha com as peças que ele aponta). Pronta para a tela da criança.
 */
export const NEEDS_TILESET_MESSAGE =
  'Este mapa de peças precisa do conjunto de peças dele, e o conjunto não veio junto.'

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** SVG pequeno vai como texto (zero canvas); grande demais rasteriza capado. */
async function svgThumb(svg: string, width: number, height: number): Promise<string | null> {
  const asText = svgDataUrl(svg)
  if (asText.length <= SVG_THUMB_MAX_CHARS) return asText
  const scale = Math.min(1, THUMB_MAX_PX / Math.max(width, height, 1))
  return svgToPngDataUrl(svg, width, height, scale)
}

async function thumbFor(
  asset: PintaWorkshopAsset,
  findAsset: (id: string) => PintaWorkshopAsset | null,
): Promise<string | null> {
  if (isWorkshopProjectedMap(asset))
    return (await import('./projectedPreview')).projectedMapThumbnail(
      asset,
      findAsset,
      THUMB_MAX_PX,
    )
  if (isWorkshopRegion(asset)) {
    const body = pintaWorkshopBody(asset.kind === 'map-set' ? asset.map : asset)
    if (body.kind !== 'tilemap' || !('origin' in body)) return null
    const preview = tilemapOverview(
      body,
      collectMapTilesets(body, (id) => {
        const found = findAsset(id)
        return found && isPintaMemoryAsset(found) ? found : null
      }),
    )
    if (!preview || typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    return paintMinimap(canvas, preview.width, preview.height, preview.colors)
      ? canvas.toDataURL('image/png')
      : null
  }
  if (!isLegacyWorkshopAsset(asset)) return null
  switch (asset.kind) {
    case 'map-set':
      return thumbFor(asset.map, findAsset)
    case 'pixel-sprite': {
      const frame = asset.animations[0]?.frames[0]
      const flat = frame ? flattenCels(frame, asset.layers) : null
      return faceThumb(asset, flat ? bitmapToPngDataUrl(flat, resolveAssetPalette(asset)) : null)
    }
    case 'pixel-background': {
      const flat = flattenCels(asset.cels, asset.layers)
      return flat ? bitmapToPngDataUrl(flat, resolveAssetPalette(asset)) : null
    }
    case 'tileset': {
      const tile = asset.tiles[0]
      return tile ? bitmapToPngDataUrl(tile, resolveAssetPalette(asset)) : null
    }
    case 'vector-sprite': {
      const frame = asset.animations[0]?.frames[0] ?? []
      const svg = await vectorToPortableSvg({
        width: asset.frameWidth,
        height: asset.frameHeight,
        shapes: frame,
      })
      return faceThumb(asset, await svgThumb(svg, asset.frameWidth, asset.frameHeight))
    }
    case 'vector-background': {
      const svg = await vectorToPortableSvg({
        width: asset.width,
        height: asset.height,
        shapes: asset.shapes,
      })
      return svgThumb(svg, asset.width, asset.height)
    }
    case 'vector-tileset': {
      const svg = await vectorToPortableSvg({
        width: asset.tileSize,
        height: asset.tileSize,
        shapes: asset.tiles[0] ?? [],
      })
      return svgThumb(svg, asset.tileSize, asset.tileSize)
    }
    case 'tilemap': {
      // Todas as peças do mapa: a miniatura mostra cada camada com as dela.
      const tilesets = collectMapTilesets(asset, (id) => {
        const found = findAsset(id)
        return found && isPintaMemoryAsset(found) ? found : null
      })
      const tileset = tilesets[0]
      if (!tileset) return null
      if (tileset.kind === 'tileset') {
        return tilemapThumbnail(asset, tilesets, THUMB_MAX_PX)?.dataUrl ?? null
      }
      const svg = await vectorTilemapPortableSvg(asset, tilesets)
      return svgThumb(svg, asset.cols * tileset.tileSize, asset.rows * tileset.tileSize)
    }
  }
}

// Miniatura por asset, recomputada só quando o desenho muda (reabrir a modal
// fica ~zero). O carimbo do TILEMAP inclui o tileset — editar uma peça muda o
// mapa sem tocar o updatedAt dele.
const thumbCache = new Map<string, { stamp: string; thumb: string | null }>()
const THUMB_CACHE_MAX = 512

function thumbStamp(
  asset: PintaWorkshopAsset,
  findAsset: (id: string) => PintaWorkshopAsset | null,
): string {
  if (asset.kind !== 'tilemap') return String(asset.updatedAt)
  // Uma peça de QUALQUER tileset do mapa mudou → a miniatura muda (o padrão primeiro:
  // o carimbo de um mapa de peças únicas fica igual ao de antes).
  return [
    asset.updatedAt,
    ...tilemapTilesetIds(asset).map((id) => findAsset(id)?.updatedAt ?? 'sem-tileset'),
  ].join(':')
}

async function cachedThumb(
  namespace: string,
  asset: PintaWorkshopAsset,
  findAsset: (id: string) => PintaWorkshopAsset | null,
): Promise<string | null> {
  const stamp = thumbStamp(asset, findAsset)
  const cacheKey = JSON.stringify([namespace, asset.id])
  const hit = thumbCache.get(cacheKey)
  if (hit && hit.stamp === stamp) return hit.thumb
  const thumb = await thumbFor(asset, findAsset).catch(() => null)
  if (thumbCache.size >= THUMB_CACHE_MAX) thumbCache.clear()
  thumbCache.set(cacheKey, { stamp, thumb })
  return thumb
}

/**
 * Resumos de TODOS os desenhos do perfil (mais recente primeiro), prontos para
 * a lista do "Trazer do Pinta". O host pode fornecer o namespace explicitamente;
 * sem ele, o perfil global é capturado uma única vez ao iniciar a operação.
 */
export async function listGalleryForStudio(
  options: { namespace?: string; signal?: AbortSignal; includeImageSelection?: boolean } = {},
): Promise<PintaGallerySummary[]> {
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const signal = options.signal
  const includeImageSelection = options.includeImageSelection === true
  signal?.throwIfAborted()
  const persistence = createWorkshopPintaPersistence({ namespace })
  const assets = await persistence.listAllAssets()
  signal?.throwIfAborted()
  const byId = new Map(assets.map((asset) => [asset.id, asset]))
  const findAsset = (id: string) => byId.get(id) ?? null
  const summaries: PintaGallerySummary[] = []
  const dependencies = new Map<string, readonly string[] | null>()
  for (const asset of assets) {
    const thumbDataUrl = await cachedThumb(namespace, asset, findAsset)
    signal?.throwIfAborted()
    summaries.push({
      id: asset.id,
      name: asset.name,
      role: assetRole(asset.kind),
      style: assetStyle(asset.kind),
      updatedAt: asset.updatedAt,
      ...(asset.projectRef?.name ? { projectName: asset.projectRef.name } : {}),
      thumbDataUrl,
      ...(includeImageSelection ? { imageSelection: imageSelectionSummary(asset, findAsset) } : {}),
      ...(includeImageSelection && regionalWorldSource(asset, byId, dependencies)
        ? { regionalWorld: true as const }
        : {}),
      ...galleryCardFacts(asset),
    })
  }
  return summaries
}

/** Os números do cartão, do próprio registro (nada é desenhado nem exportado). */
function galleryCardFacts(
  asset: PintaWorkshopAsset,
): Pick<PintaGallerySummary, 'frames' | 'width' | 'height' | 'tiles' | 'cols' | 'rows'> {
  if (isWorkshopRegion(asset) || !isLegacyWorkshopAsset(asset)) return {}
  switch (asset.kind) {
    case 'map-set':
      return galleryCardFacts(asset.map)
    case 'pixel-sprite':
    case 'vector-sprite':
      return {
        frames: asset.animations.reduce((total, { frames }) => total + frames.length, 0),
        width: asset.frameWidth,
        height: asset.frameHeight,
      }
    case 'pixel-background': {
      const first = asset.cels[0]
      return first ? { width: first.width, height: first.height } : {}
    }
    case 'vector-background':
      return { width: asset.width, height: asset.height }
    case 'tileset':
    case 'vector-tileset':
      return { tiles: asset.tiles.length, width: asset.tileSize, height: asset.tileSize }
    case 'tilemap':
      return { cols: asset.cols, rows: asset.rows }
  }
}

/**
 * Every frame is solid shapes only (no text, picture, mask or see-through shape): it can
 * become a turtle shape, which paints each part with one solid color.
 */
function turtleShapeFacts(frames: readonly VectorFrame[]) {
  const shapesOnly = frames.every((shapes) =>
    visibleShapes(shapes).every(
      (shape) =>
        shape.type !== 'text' && shape.type !== 'image' && !shape.maskId && shape.opacity >= 1,
    ),
  )
  return shapesOnly ? ({ turtleShape: true } as const) : {}
}

function imageSelectionSummary(
  asset: PintaWorkshopAsset,
  findAsset: (id: string) => PintaWorkshopAsset | null,
): PintaImageSelectionSummary {
  if (isWorkshopRegion(asset)) return { kind: 'unavailable', reason: 'regional-runtime-required' }
  if (!isLegacyWorkshopAsset(asset))
    return { kind: 'unavailable', reason: 'regional-runtime-required' }
  // Only true is reported, so pixel facts keep the exact shape they always had.
  const vector = { vector: true } as const
  switch (asset.kind) {
    case 'map-set':
      return imageSelectionSummary(asset.map, findAsset)
    case 'pixel-sprite':
    case 'vector-sprite':
      return {
        kind: 'frame',
        width: asset.frameWidth,
        height: asset.frameHeight,
        animations: asset.animations.map(({ id, name, frames }) => ({
          id,
          name,
          frameCount: frames.length,
        })),
        // The whole sheet with its animations (`spritesheet`), for pygame projects.
        sheet: spritesheetSourceSize(asset),
        ...(asset.kind === 'vector-sprite'
          ? { ...vector, ...turtleShapeFacts(asset.animations.flatMap(({ frames }) => frames)) }
          : {}),
      }
    case 'pixel-background': {
      // Gallery records are sanitized: the first cel owns every layer's size,
      // including when that layer is hidden. This summary never flattens pixels.
      const first = asset.cels[0]
      if (!first) throw new Error('O cenário de pixels não tem uma camada válida.')
      return { kind: 'background', width: first.width, height: first.height }
    }
    case 'vector-background':
      return {
        kind: 'background',
        width: asset.width,
        height: asset.height,
        ...vector,
        ...turtleShapeFacts([asset.shapes]),
      }
    case 'tileset':
    case 'vector-tileset':
      return {
        kind: 'tile',
        width: asset.tileSize,
        height: asset.tileSize,
        tileCount: asset.tiles.length,
        sheet: tilesetSourceSize(asset),
        ...(asset.kind === 'vector-tileset' ? { ...vector, ...turtleShapeFacts(asset.tiles) } : {}),
      }
    case 'tilemap': {
      const tileset = embeddedTilesetOf(asset) ?? findAsset(asset.tilesetId)
      if (!tileset || !isTilesetKind(tileset))
        return { kind: 'unavailable', reason: 'needs-tileset' }
      return {
        kind: 'tilemap',
        width: asset.cols * tileset.tileSize,
        height: asset.rows * tileset.tileSize,
        // The atlas of every tileset the map uses (`map`), the default first.
        sheet: mapAtlasSourceSize(
          asset,
          collectMapTilesets(asset, (id) => {
            const found = findAsset(id)
            return found && isPintaMemoryAsset(found) ? found : null
          }),
        ),
        // A map is vector only through a vector tileset (its portable SVG path).
        ...(tileset.kind === 'vector-tileset' ? vector : {}),
      }
    }
  }
}

/**
 * Exporta o desenho e os mapas ligados pelas portas. O PNG é a miniatura;
 * cena, camadas e mapas de destino são a representação estruturada.
 * Usa os mesmos exportadores e tetos do envio manual e do jogo pronto.
 */
export async function exportAssetForStudio(
  id: string,
  options: { namespace?: string; signal?: AbortSignal } = {},
): Promise<ExportForStudioResult> {
  const namespace = options.namespace?.trim() ?? getPintaStorageNamespace()
  const signal = options.signal
  signal?.throwIfAborted()
  let captured: Awaited<ReturnType<typeof captureWorkshopPintaAssetForImage>>
  try {
    captured = await captureWorkshopPintaAssetForImage(id, {
      namespace,
      signal,
      includeSceneMaps: true,
    })
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof SceneMapClosureError)
      return { ok: false, reason: 'map-links-invalid', message: error.message }
    throw error
  }
  signal?.throwIfAborted()
  if (!captured.ok)
    return captured.reason === 'needs-tileset'
      ? { ok: false, reason: 'needs-tileset', message: NEEDS_TILESET_MESSAGE }
      : { ok: false, reason: captured.reason }
  const asset = captured.source
  const linked = captured.assets ?? captured.tilesets
  const present = new Set([asset.id, ...linked.map((a) => a.id)])
  if ([asset, ...linked].some((a) => pintaAssetDependencyIds(a).some((id) => !present.has(id))))
    return { ok: false, reason: 'needs-tileset', message: NEEDS_TILESET_MESSAGE }
  const result = await exportResolvedForStudio(asset, linked)
  signal?.throwIfAborted()
  return result
}

/**
 * O MESMO payload do `exportAssetForStudio`, a partir de um desenho JÁ carregado e sem
 * tocar o IndexedDB (14/10/2026, "Trazer da equipe"): o desenho é da COLEGA, desceu da
 * conta dela como `.pinta.json` e nunca passou pela galeria deste perfil. O mapa é o único
 * que precisa de outro desenho (as peças), e um documento só não o traz: sem ele a resposta
 * é `needs-tileset` com a frase, em vez do `raster-failed` mudo do caminho da galeria.
 */
export async function exportLoadedAssetForStudio(
  asset: PintaAsset,
): Promise<ExportForStudioResult> {
  if (asset.kind === 'tilemap' && pintaAssetDependencyIds(asset).length) {
    return { ok: false, reason: 'needs-tileset', message: NEEDS_TILESET_MESSAGE }
  }
  return exportResolvedForStudio(asset, [])
}

/** Full lesson closure already downloaded by an authorized host; never reads the personal gallery. */
export async function exportLessonDocumentForStudio(
  json: string,
  options: { signal?: AbortSignal; raster?: 'png'; limits?: PintaImageTargetLimits } = {},
): Promise<ExportForStudioResult> {
  options.signal?.throwIfAborted()
  const { readPintaLessonDocument } = await import('../assets/lesson')
  const document = await readPintaLessonDocument(json)
  options.signal?.throwIfAborted()
  if (!document.ok) throw Error('O desenho e todas as suas peças precisam estar completos.')
  // A reusable set is opened as its complete map, while its outer document owns
  // the exported identity. The authored file and dependency IDs are never changed.
  const root = studioMapSource(document.root)
  const catalog = [root, ...document.assets.filter((asset) => asset.id !== root.id)]
  const result = await exportResolvedForStudio(root, catalog, {
    includeSceneMaps: true,
    // JS receives a single admitted world instead of personal-library map associations.
    // Python's portable legacy map-world already embeds its entire closure in the PNG.
    inlineLinkedWorld: options.raster !== 'png',
  })
  options.signal?.throwIfAborted()
  if (!result.ok || options.raster !== 'png') return result
  try {
    if (!options.limits) throw Error('O destino precisa informar o espaço da imagem.')
    const source = pintaWorkshopBody(root)
    if (result.asset.regional) {
      assertPintaImageDimensions(result.asset.width, result.asset.height, options.limits)
      if (
        result.asset.dataUrl.length > options.limits.dataUrlChars ||
        readPngDataUrl(result.asset.dataUrl, PINTA_REGION_IMAGE_PNG_LIMITS).bytes.byteLength >
          options.limits.imageBytes
      )
        return { ok: false, reason: 'asset-too-big' }
      return result
    }
    if (!isLegacyWorkshopAsset(source)) return { ok: false, reason: 'raster-failed' }
    let selection: PintaImageRecipe['selection']
    switch (source.kind) {
      case 'pixel-sprite':
      case 'vector-sprite':
        selection = { kind: 'spritesheet' }
        break
      case 'tileset':
      case 'vector-tileset':
        selection = { kind: 'tileset' }
        break
      case 'pixel-background':
      case 'vector-background':
        selection = { kind: 'background' }
        break
      case 'tilemap':
        selection = { kind: 'map-world' }
        break
      default:
        return { ok: false, reason: 'raster-failed' }
    }
    const assets = catalog.map((asset) => pintaWorkshopBody(asset)).filter(isLegacyWorkshopAsset)
    const byId = new Map(assets.map((asset) => [asset.id, asset]))
    const tilesets =
      source.kind === 'tilemap' ? collectMapTilesets(source, (id) => byId.get(id) ?? null) : []
    const { deriveLoadedPintaImage } = await import('./portableImage')
    const image = await deriveLoadedPintaImage(
      source,
      {
        version: selection.kind === 'map-world' ? 2 : 1,
        algorithm: 'pinta-image-1',
        drawingId: source.id,
        selection,
        scale: 1,
      },
      options.limits,
      { assets, tilesets, signal: options.signal },
    )
    options.signal?.throwIfAborted()
    // The existing map-world derivation embeds every linked destination in the PNG itself.
    const { maps: _maps, ...canonical } = result.asset
    const asset = {
      ...canonical,
      dataUrl: image.dataUrl,
      width: image.derivation.output.width,
      height: image.derivation.output.height,
    }
    const size = validateStudioPayloadSize(asset)
    return size === 'ok' ? { ok: true, asset } : { ok: false, reason: size }
  } catch {
    options.signal?.throwIfAborted()
    return { ok: false, reason: 'raster-failed' }
  }
}

async function exportResolvedForStudio(
  asset: PintaWorkshopAsset,
  linked: readonly PintaWorkshopAsset[],
  options: { includeSceneMaps?: boolean; inlineLinkedWorld?: boolean } = {},
): Promise<ExportForStudioResult> {
  try {
    const payload = await buildStudioMapBundle(asset, [asset, ...linked], undefined, options)
    return payload ? { ok: true, asset: payload } : { ok: false, reason: 'raster-failed' }
  } catch (error) {
    if (error instanceof SceneMapClosureError)
      return { ok: false, reason: 'map-links-invalid', message: error.message }
    if (error instanceof StudioMapBundleError) return { ok: false, reason: error.reason }
    return { ok: false, reason: 'raster-failed' }
  }
}
