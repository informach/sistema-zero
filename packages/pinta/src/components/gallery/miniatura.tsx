/**
 * A miniatura REAL de um desenho: canvas pixelado para pixel art, SVG para vetor e o minimapa de
 * cores para o mapa. A galeria (a foto do cartão) e os editores (os seletores de desenho) usam a
 * mesma, então o que se escolhe é o que entra.
 */
import { faceUrl } from '@sistemazero/core/character-face'
import type { JSX } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  isPintaMemoryAsset,
  isWorkshopProjectedMap,
  type PintaMemoryAsset,
  type PintaWorkshopAsset,
} from '../../core/assetMemory'
import { thumbnailBitmap, thumbnailShapes } from '../../core/assetThumb'
import { COPY } from '../../core/copy'
import { perfSpan } from '../../core/perf'
import {
  type PintaBitmap,
  resolveAssetPalette,
  type TilesetAsset,
  type VectorTilesetAsset,
} from '../../core/project'
import { paintBitmapCapped } from '../../pixel/render'
import {
  isRegionalGalleryCard,
  type PintaGalleryEntry,
  type RegionalGalleryCard,
} from '../../state/regionGalleryIndex'
import { TileChunkCache } from '../../tiles/chunks'
import { collectMapTilesets } from '../../tiles/mapTilesets'
import { paintMinimap, tilemapOverview } from '../../tiles/minimap'
import { loadVectorSheet, pixelSheetCanvas } from '../../tiles/sheetCanvas'
import { VectorFrameSvg } from '../../vector/VectorFrameSvg'
import { readStoredRegionMapViewport } from '../editor/mapTools/storedRegionMapCanvas'
import { ProjectedMapThumb } from './ProjectedMapThumb'

/**
 * Teto da miniatura (maior lado, em pixels do canvas): a caixa do card tem ~140–160 px
 * CSS, então 192 px mantém nitidez de sobra e corta o backing store de um cenário
 * 512×512 de 1 MiB para ~147 KB — com centenas de cards montados é a diferença entre
 * caber e não caber na memória de um tablet escolar.
 */
export const GALLERY_THUMB_MAX_PX = 192

/**
 * UM `IntersectionObserver` por RAIZ rolável (a galeria rola dentro de `overflow-y-auto`, não
 * na janela; com `root` = janela, o retângulo do card era recortado pelo rolável ANTES da
 * margem e nada era pintado "meia tela antes"): o canvas só é pintado quando o card chega
 * perto da área visível (`rootMargin` de meia tela), e não volta a "longe". Sem a API
 * (happy-dom, navegador antigo) pinta já. A raiz é o ancestral marcado com
 * `data-pin-scroll-root`; sem ele, a janela.
 */
interface NearObserverSlot {
  root: Element | null
  observer: IntersectionObserver
  targets: Set<Element>
}

const nearTargets = new WeakMap<Element, { slot: NearObserverSlot; onNear: () => void }>()
const nearObservers = new Map<Element | null, NearObserverSlot>()

function releaseNearTarget(element: Element, notify: boolean): void {
  const registered = nearTargets.get(element)
  if (!registered) return
  const { slot, onNear } = registered
  nearTargets.delete(element)
  slot.targets.delete(element)
  slot.observer.unobserve(element)
  if (slot.targets.size === 0) {
    slot.observer.disconnect()
    nearObservers.delete(slot.root)
  }
  if (notify) onNear()
}

function nearObserverFor(root: Element | null): NearObserverSlot {
  let slot = nearObservers.get(root)
  if (!slot) {
    const targets = new Set<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) releaseNearTarget(entry.target, true)
        }
      },
      { root, rootMargin: '50% 0px' },
    )
    slot = { root, observer, targets }
    nearObservers.set(root, slot)
  }
  return slot
}
function observeNear(element: Element, onNear: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    onNear()
    return () => {}
  }
  const root = element.closest('[data-pin-scroll-root]')
  const slot = nearObserverFor(root)
  nearTargets.set(element, { slot, onNear })
  slot.targets.add(element)
  slot.observer.observe(element)
  return () => releaseNearTarget(element, false)
}

/** `true` quando o elemento já esteve perto da janela (uma vez; não volta). */
function useNearViewport(ref: { current: Element | null }, enabled: boolean): boolean {
  const [near, setNear] = useState(!enabled)
  useEffect(() => {
    if (!enabled || near) return
    const element = ref.current
    if (!element) {
      setNear(true)
      return
    }
    return observeNear(element, () => setNear(true))
  }, [enabled, near, ref])
  return near
}

function PixelThumb({
  asset,
  bitmap,
  paint,
}: {
  asset: PintaWorkshopAsset
  bitmap: PintaBitmap
  /** Pinta o canvas (false = ainda longe da janela; fica no emoji de fundo). */
  paint: boolean
}): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!paint || !canvas || !('paletteId' in asset)) return
    // happy-dom: getContext() null → paintBitmapCapped devolve false e a thumb fica
    // no emoji de fundo (nunca quebra).
    perfSpan('pinta:thumb:paint', () =>
      paintBitmapCapped(canvas, bitmap, resolveAssetPalette(asset), GALLERY_THUMB_MAX_PX),
    )
  }, [asset, bitmap, paint])

  return (
    <canvas
      ref={canvasRef}
      className="pin-pixelated relative h-full w-full object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

function TilemapThumb({
  asset,
  findAsset,
}: {
  asset: Extract<PintaMemoryAsset, { kind: 'tilemap' }>
  findAsset?: (id: string) => PintaMemoryAsset | null
}): JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Todas as peças do mapa: cada célula pinta com a cor da camada que venceu nela.
  const tilesets = useMemo(
    () => (findAsset ? collectMapTilesets(asset, findAsset) : []),
    [asset, findAsset],
  )
  const tileset = tilesets[0] ?? null
  const overview = useMemo(
    () => (tileset ? tilemapOverview(asset, tilesets) : null),
    [asset, tileset, tilesets],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !overview) return
    paintMinimap(canvas, overview.width, overview.height, overview.colors)
  }, [overview])

  if (!tileset) return null
  return (
    <canvas
      ref={canvasRef}
      className="pin-pixelated relative h-full w-full object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

/** O fundo por trás do desenho: o xadrez dos editores, ou a `Foto` de um cartão, que ele enche. */
const FUNDO = {
  checker: 'pin-checkerboard aspect-square rounded-xl border-2 border-pin-border',
  foto: 'h-full',
} as const

/** Quantas peças a foto de um conjunto mostra: quatro por fileira, em três fileiras. */
const PECAS_NA_FOTO = 12

/** As primeiras peças de um conjunto de pixel art, lado a lado, numa folha só. */
function folhaDasPecas(conjunto: TilesetAsset): PintaBitmap | null {
  const pecas = conjunto.tiles.slice(0, PECAS_NA_FOTO)
  if (!pecas.length) return null
  const lado = conjunto.tileSize
  const colunas = Math.min(4, pecas.length)
  const width = colunas * lado
  const data = new Uint8Array(width * lado * Math.ceil(pecas.length / colunas))
  pecas.forEach((peca, i) => {
    const x = (i % colunas) * lado
    const y = Math.floor(i / colunas) * lado
    for (let linha = 0; linha < peca.height; linha++)
      data.set(
        peca.data.subarray(linha * peca.width, (linha + 1) * peca.width),
        (y + linha) * width + x,
      )
  })
  return { width, height: data.length / width, data }
}

function PecasDeFormas({ conjunto }: { conjunto: VectorTilesetAsset }): JSX.Element {
  const pecas = conjunto.tiles.slice(0, PECAS_NA_FOTO)
  return (
    <span
      className="relative grid h-full w-full content-center"
      style={{ gridTemplateColumns: `repeat(${Math.min(4, pecas.length)}, minmax(0, 1fr))` }}
    >
      {pecas.map((peca, i) => (
        <VectorFrameSvg
          // biome-ignore lint/suspicious/noArrayIndexKey: as peças não têm id; a ordem É a identidade
          key={i}
          width={conjunto.tileSize}
          height={conjunto.tileSize}
          shapes={peca}
          className="w-full"
        />
      ))}
    </span>
  )
}

function RegionalCardThumb({ asset, paint }: { asset: RegionalGalleryCard; paint: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!paint || !canvas) return
    const controller = new AbortController()
    const cellPx = 8
    const stage = {
      clientWidth: GALLERY_THUMB_MAX_PX,
      clientHeight: GALLERY_THUMB_MAX_PX,
      scrollLeft: asset.preview.col * cellPx + 8,
      scrollTop: asset.preview.row * cellPx + 8,
    }
    const cache = new TileChunkCache()
    const sheets = new Map<string, HTMLCanvasElement | null>()
    const stop: (() => void)[] = []
    let pendingSheets = 0
    void readStoredRegionMapViewport(asset.id, {
      stage,
      cellPx,
      pad: 0,
      showCollision: false,
      namespace: asset.namespace,
      revision: asset.revision,
      signal: controller.signal,
    })
      .then((view) => {
        if (!view || controller.signal.aborted) return
        const redraw = () => {
          if (controller.signal.aborted) return
          view.paint({
            canvas,
            cache,
            time: 0,
            sheetOf: (tileset) => {
              if (!sheets.has(tileset.id)) {
                if (tileset.kind === 'tileset') sheets.set(tileset.id, pixelSheetCanvas(tileset))
                else {
                  sheets.set(tileset.id, null)
                  pendingSheets++
                  stop.push(
                    loadVectorSheet(
                      tileset,
                      (sheet) => {
                        pendingSheets--
                        sheets.set(tileset.id, sheet)
                        redraw()
                      },
                      () => {
                        pendingSheets--
                        redraw()
                      },
                    ),
                  )
                }
              }
              return sheets.get(tileset.id) ?? null
            },
          })
          canvas.style.transform = ''
          if (!pendingSheets) {
            cache.clear()
            sheets.clear()
            stop.length = 0
          }
        }
        redraw()
      })
      .catch(() => {
        // The cover is decorative. The editor reports storage errors when opening.
      })
    return () => {
      controller.abort()
      cache.clear()
      for (const dispose of stop) dispose()
    }
  }, [asset, paint])
  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas ref={canvasRef} className="pin-pixelated relative h-full w-full object-contain" />
    </div>
  )
}

export function AssetThumb({
  asset,
  findAsset,
  paint = true,
  surface = 'checker',
  fit = 'contain',
}: {
  asset: PintaWorkshopAsset
  findAsset?: (id: string) => PintaWorkshopAsset | null
  /** `false` = o canvas ainda não é pintado (o cartão está longe da janela). */
  paint?: boolean
  surface?: keyof typeof FUNDO
  fit?: 'cover' | 'contain'
}): JSX.Element {
  const naFoto = surface === 'foto'
  const bitmap = useMemo(
    () => (naFoto && asset.kind === 'tileset' ? folhaDasPecas(asset) : thumbnailBitmap(asset)),
    [asset, naFoto],
  )
  const shapesDoc = useMemo(
    () => (naFoto && asset.kind === 'vector-tileset' ? null : thumbnailShapes(asset)),
    [asset, naFoto],
  )

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${FUNDO[surface]}`}
    >
      {surface === 'checker' ? (
        <span aria-hidden="true" className="absolute text-4xl opacity-30">
          {COPY.kinds[asset.kind].emoji}
        </span>
      ) : asset.kind === 'vector-tileset' ? (
        <PecasDeFormas conjunto={asset} />
      ) : null}
      {bitmap ? <PixelThumb asset={asset} bitmap={bitmap} paint={paint} /> : null}
      {shapesDoc && shapesDoc.shapes.length > 0 ? (
        <VectorFrameSvg
          width={shapesDoc.width}
          height={shapesDoc.height}
          shapes={shapesDoc.shapes}
          className="relative h-full w-full"
          preserveAspectRatio={fit === 'cover' ? 'xMidYMid slice' : undefined}
        />
      ) : null}
      {(asset.kind === 'vector-sprite' || asset.kind === 'pixel-sprite') && asset.carinha ? (
        <img
          alt=""
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: fit }}
          src={faceUrl(asset.carinha, 'normal', asset.frameWidth, asset.frameHeight)}
        />
      ) : null}
      {isWorkshopProjectedMap(asset) && paint ? (
        <ProjectedMapThumb asset={asset} findAsset={findAsset} />
      ) : null}
      {isPintaMemoryAsset(asset) && asset.kind === 'tilemap' ? (
        <TilemapThumb
          asset={asset}
          findAsset={(id) => {
            const found = findAsset?.(id)
            return found && isPintaMemoryAsset(found) ? found : null
          }}
        />
      ) : null}
      {asset.kind === 'map-set' ? (
        <TilemapThumb
          asset={asset.map}
          findAsset={(id) => {
            const found = findAsset?.(id)
            return found && isPintaMemoryAsset(found) ? found : null
          }}
        />
      ) : null}
    </div>
  )
}

/**
 * O desenho dentro da `Foto` de um cartão (um desenho inteiro ou um mapa por regiões), pintado só
 * quando chega perto da janela. O lugar e a fase enchem a foto; o personagem aparece inteiro.
 */
export function FotoDoDesenho({
  asset,
  findAsset,
}: {
  asset: PintaGalleryEntry
  findAsset?: (id: string) => PintaWorkshopAsset | null
}): JSX.Element {
  const fit = /background$|^tilemap$/.test(asset.kind) ? 'cover' : 'contain'
  const rootRef = useRef<HTMLDivElement>(null)
  const near = useNearViewport(rootRef, true)
  return (
    <div ref={rootRef} className="pin-na-foto" data-fit={fit} aria-hidden="true">
      {isRegionalGalleryCard(asset) ? (
        <RegionalCardThumb asset={asset} paint={near} />
      ) : (
        <AssetThumb asset={asset} findAsset={findAsset} paint={near} surface="foto" fit={fit} />
      )}
    </div>
  )
}
