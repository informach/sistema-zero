/**
 * Card de um desenho na galeria: miniatura REAL do desenho (canvas 1:1
 * esticado por CSS pixelated para pixel; SVG inline para vetor; minimapa de
 * cores para o tilemap), nome e selinho de estilo.
 *
 * ⭐ 11/09/2026: o cartão das telas-modelo, o MESMO da galeria "Meus Jogos" do Estúdio
 * (`.sz-tool-card`: branco, cantos de 20px, sem borda aparente), com o nome em cima no Baloo
 * extra-negrito, a miniatura numa caixa cinza-clara (`.sz-tool-cover`) e as três ações embaixo.
 * A borda na cor do PAPEL saiu: o tipo fica no chip ao lado do nome (e no nome acessível).
 *
 * ⚠️ As três ações ficam NO card, cada uma com o alvo de 44px da regra de toque infantil. Um
 * menu "⋮" chegou a ser tentado e foi REJEITADO pela dona: não reintroduzir sem ela pedir. Os
 * diálogos de renomear/apagar seguem no GalleryScreen.
 *
 * ⭐ 11/12/2026, a tela inicial por faixa (`layout`): o pedido dela foi a galeria mudar por faixa.
 * Na Faísca (`block`) o desenho vira um bloco grande com o nome embaixo e as três ações à vista
 * (sem menu, pela regra acima); no Construtor (`row`) uma linha da tabela de projetos, com as três
 * ações à vista e quando mudou. Sem faixa, no Explorador e do Inventor em diante, o cartão de
 * sempre (`card`). As ações e os nomes acessíveis são os mesmos nos três.
 */

import { faceUrl } from '@sistemazero/core/character-face'
import { creatorGalleryWhen } from '@sistemazero/ui/creator-gallery-band'
import type { JSX } from 'react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  isPintaMemoryAsset,
  isWorkshopProjectedMap,
  type PintaMemoryAsset,
  type PintaWorkshopAsset,
} from '../../core/assetMemory'
import { thumbnailBitmap, thumbnailShapes } from '../../core/assetThumb'
import { COPY } from '../../core/copy'
import { perfSpan } from '../../core/perf'
import { assetStyle, type PintaBitmap, resolveAssetPalette } from '../../core/project'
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
import { Check, Copy, Pencil, Trash2 } from '../ui/icons'
import { ProjectedMapThumb } from './ProjectedMapThumb'

// Os dois extratores da "cara" do asset mudaram de casa para `core/assetThumb`
// (são puros e o seletor "Trazer um desenho" do vetor também precisa deles).
export { thumbnailBitmap, thumbnailShapes }

/** Cor do chip por PAPEL (a mesma nos dois estilos — é como a criança pensa). */
const KIND_CHIP_CLASSES: Record<PintaMemoryAsset['kind'], string> = {
  'map-set': 'bg-pin-kind-tilemap',
  'pixel-sprite': 'bg-pin-kind-sprite',
  'pixel-background': 'bg-pin-kind-background',
  tileset: 'bg-pin-kind-tileset',
  tilemap: 'bg-pin-kind-tilemap',
  'vector-sprite': 'bg-pin-kind-sprite',
  'vector-background': 'bg-pin-kind-background',
  'vector-tileset': 'bg-pin-kind-tileset',
}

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

/**
 * O FUNDO da miniatura. O xadrez é o do editor (o seletor "Trazer um desenho" roda também na
 * aula e no admin, onde a folha compartilhada não existe); a caixa cinza-clara é a capa das
 * galerias (`.sz-tool-cover`, a mesma dos cartões do Estúdio), só onde o host importa a folha.
 */
const THUMB_SURFACE_CLASSES = {
  checker: 'pin-checkerboard rounded-xl border-2 border-pin-border',
  cover: 'sz-tool-cover',
} as const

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
    <div className="sz-tool-cover relative flex aspect-square w-full items-center justify-center overflow-hidden">
      <span aria-hidden="true" className="absolute text-4xl opacity-30">
        {COPY.kinds.tilemap.emoji}
      </span>
      <canvas ref={canvasRef} className="pin-pixelated relative h-full w-full object-contain" />
    </div>
  )
}

/**
 * A miniatura do desenho. Exportada porque o seletor "Trazer um desenho" do
 * vetor usa a MESMA — é o que faz o seletor ser WYSIWYG com a galeria (entra
 * exatamente o que o card mostra) e impede as duas de divergirem.
 */
export function AssetThumb({
  asset,
  findAsset,
  paint = true,
  surface = 'checker',
  fit = 'contain',
}: {
  asset: PintaWorkshopAsset
  findAsset?: (id: string) => PintaWorkshopAsset | null
  /** `false` = o canvas do pixel ainda não é pintado (card longe da janela). */
  paint?: boolean
  /** O fundo por trás do desenho (ver `THUMB_SURFACE_CLASSES`). */
  surface?: keyof typeof THUMB_SURFACE_CLASSES
  fit?: 'cover' | 'contain'
}): JSX.Element {
  const bitmap = useMemo(() => thumbnailBitmap(asset), [asset])
  const shapesDoc = useMemo(() => thumbnailShapes(asset), [asset])

  return (
    <div
      className={`relative flex aspect-square w-full items-center justify-center overflow-hidden ${THUMB_SURFACE_CLASSES[surface]}`}
    >
      <span aria-hidden="true" className="absolute text-4xl opacity-30">
        {COPY.kinds[asset.kind].emoji}
      </span>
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
 * A miniatura de qualquer item da galeria (desenho ou mapa por regiões), pintada só quando chega
 * perto da janela, como no cartão. A galeria da Faísca usa a mesma, dentro do ladrilho dela.
 */
export function GalleryEntryThumb({
  asset,
  findAsset,
  className,
  fit = 'contain',
}: {
  asset: PintaGalleryEntry
  findAsset?: (id: string) => PintaWorkshopAsset | null
  className?: string
  fit?: 'cover' | 'contain'
}): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null)
  const near = useNearViewport(rootRef, true)
  return (
    <div ref={rootRef} className={className} data-pin-thumb-fit={fit} aria-hidden="true">
      {isRegionalGalleryCard(asset) ? (
        <RegionalCardThumb asset={asset} paint={near} />
      ) : (
        <AssetThumb asset={asset} findAsset={findAsset} paint={near} surface="cover" fit={fit} />
      )}
    </div>
  )
}

/**
 * `memo` + callbacks POR ID (estáveis na galeria): com centenas de desenhos, digitar na
 * busca ou abrir um diálogo re-renderizava todos os cards (e os callbacks inline davam
 * identidade nova a cada render, o que anularia o memo).
 */
export const AssetCard = memo(function AssetCard({
  asset,
  justCreated = false,
  findAsset,
  onOpen,
  onRename,
  onDuplicate,
  onRemove,
  selectable = false,
  selected = false,
  onToggleSelect,
  layout = 'card',
}: {
  asset: PintaGalleryEntry
  justCreated?: boolean
  /** Resolve outros assets do perfil (o tilemap precisa das peças p/ a thumb). */
  findAsset?: (id: string) => PintaWorkshopAsset | null
  onOpen: (id: string) => void
  onRename: (id: string) => void
  onDuplicate: (id: string) => Promise<void> | void
  onRemove: (id: string) => void
  /**
   * Modo de seleção do pack: o botão-miniatura ALTERNA marcar/desmarcar em vez
   * de abrir, e as três ações ficam `disabled` (sumir mudaria a altura do card
   * e a grade pularia). Props PRIMITIVAS + callback estável por id — nunca o
   * Set inteiro, senão o `memo` re-renderiza a galeria toda a cada toque.
   */
  selectable?: boolean
  selected?: boolean
  onToggleSelect?: (id: string) => void
  /** A apresentação da faixa (ver o cabeçalho do arquivo): cartão, bloco grande ou linha. */
  layout?: 'card' | 'block' | 'row'
}): JSX.Element {
  const kind = COPY.kinds[asset.kind]
  const style = assetStyle(asset.kind)
  const [duplicating, setDuplicating] = useState(false)
  // A trava do duplo clique é um REF: dois cliques no MESMO turno de JS chegam
  // antes de qualquer re-render marcar o botão como desabilitado.
  const duplicatingRef = useRef(false)
  // O canvas da miniatura só é pintado perto da janela (uma vez).
  const rootRef = useRef<HTMLDivElement>(null)
  const near = useNearViewport(rootRef, true)
  const thumbOnly = isRegionalGalleryCard(asset) ? (
    <RegionalCardThumb asset={asset} paint={near} />
  ) : (
    <AssetThumb asset={asset} findAsset={findAsset} paint={near} surface="cover" />
  )
  const openLabel = selectable
    ? selected
      ? COPY.gallery.selectionUnmark(asset.name)
      : COPY.gallery.selectionMark(asset.name)
    : COPY.a11y.openAsset(
        `${asset.name} (${kind.title}${style ? `, ${COPY.styleBadge[style]}` : ''})`,
      )
  const onThumb = () => {
    if (selectable) onToggleSelect?.(asset.id)
    else onOpen(asset.id)
  }
  const selectedMark =
    selectable && selected ? (
      <span
        aria-hidden="true"
        className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-full bg-pin-accent text-pin-accent-fg shadow"
      >
        <Check className="size-4" />
      </span>
    ) : null

  async function handleDuplicate(): Promise<void> {
    if (duplicatingRef.current) return
    duplicatingRef.current = true
    setDuplicating(true)
    try {
      await onDuplicate(asset.id)
    } finally {
      duplicatingRef.current = false
      setDuplicating(false)
    }
  }

  /**
   * As três ações num padrão só (C3, 12/12/2026): o ícone com o nome embaixo (`sz-tool-act`, o
   * secundário da faixa com o contorno e o degrau). Na linha da tabela e do Visionário em diante
   * fica só o ícone; o nome segue no nome acessível. Alvo de toque de 44px no mínimo.
   */
  const actionClass =
    'sz-tool-act focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent'

  const actionButtons = (
    <>
      <button
        type="button"
        onClick={() => onRename(asset.id)}
        disabled={selectable}
        aria-label={`${COPY.gallery.rename} ${asset.name}`}
        title={COPY.gallery.rename}
        className={`${actionClass} hover:bg-pin-border/40`}
      >
        <Pencil aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.rename}
        </span>
      </button>
      <button
        type="button"
        onClick={() => void handleDuplicate()}
        disabled={selectable || duplicating}
        aria-busy={duplicating}
        aria-label={`${COPY.gallery.duplicate} ${asset.name}`}
        title={COPY.gallery.duplicate}
        className={`${actionClass} hover:bg-pin-border/40 ${duplicating ? 'disabled:cursor-wait disabled:opacity-50' : ''}`}
      >
        <Copy aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.duplicate}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRemove(asset.id)}
        disabled={selectable}
        aria-label={`${COPY.gallery.remove} ${asset.name}`}
        title={COPY.gallery.remove}
        className={`${actionClass} sz-tool-act--perigo hover:bg-pin-danger/20`}
      >
        <Trash2 aria-hidden="true" className="size-4" />
        <span className="sz-tool-act__nome" aria-hidden="true">
          {COPY.gallery.remove}
        </span>
      </button>
    </>
  )

  if (layout === 'block') {
    // Faísca: o bloco grande (miniatura e nome num botão só) e as três ações à vista embaixo.
    return (
      <div ref={rootRef} className={`sz-tool-block ${justCreated ? 'pin-card-pop' : ''}`}>
        <button
          type="button"
          onClick={onThumb}
          aria-pressed={selectable ? selected : undefined}
          aria-label={openLabel}
          className="sz-tool-block__open focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent"
        >
          <span className={`relative block rounded-xl ${selected ? 'ring-4 ring-pin-accent' : ''}`}>
            {thumbOnly}
            {selectedMark}
          </span>
          <span className="sz-tool-block__name" title={asset.name}>
            {asset.name}
          </span>
        </button>
        {/* As três ações à vista, como no cartão de sempre: um menu "⋮"/"⋯" no cartão foi
            rejeitado pela dona (ver o topo do arquivo). */}
        <div className="sz-tool-block__actions flex flex-wrap justify-center gap-2">
          {actionButtons}
        </div>
      </div>
    )
  }

  if (layout === 'row') {
    // Construtor: uma linha da tabela de projetos (miniatura que abre, nome e tipo, quando mudou
    // e as três ações à vista). O `ref` do "perto da janela" fica no miolo, que é caixa de verdade.
    const when = creatorGalleryWhen(asset.updatedAt)
    return (
      <li className={`sz-tool-row ${justCreated ? 'pin-card-pop' : ''}`}>
        <button
          type="button"
          onClick={onThumb}
          aria-pressed={selectable ? selected : undefined}
          aria-label={openLabel}
          className={`sz-tool-row__thumb relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent ${
            selected ? 'ring-4 ring-pin-accent' : ''
          }`}
        >
          {thumbOnly}
          {selectable && selected ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 inline-flex size-5 items-center justify-center rounded-full bg-pin-accent text-pin-accent-fg shadow"
            >
              <Check className="size-3" />
            </span>
          ) : null}
        </button>
        <div ref={rootRef} className="sz-tool-row__main">
          <span className="sz-tool-row__name" title={asset.name}>
            {asset.name}
          </span>
          <span className="sz-tool-row__detail">
            {kind.title}
            {style ? ` · ${COPY.styleBadge[style]}` : ''}
          </span>
        </div>
        <span className="sz-tool-row__when">{when ? `Mudou ${when}` : ''}</span>
        <div className="sz-tool-row__actions">{actionButtons}</div>
      </li>
    )
  }

  return (
    <div ref={rootRef} className={`sz-tool-card gap-2.5 p-3 ${justCreated ? 'pin-card-pop' : ''}`}>
      {/* O nome em cima, como nos cartões do Estúdio: o chip do PAPEL (a cor que era a borda do
          cartão), o nome no Baloo e o selinho do ESTILO. */}
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          aria-hidden="true"
          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white ${KIND_CHIP_CLASSES[asset.kind]}`}
          title={kind.title}
        >
          {kind.emoji}
        </span>
        <span className="sz-tool-card-title min-w-0 flex-1 truncate" title={asset.name}>
          {asset.name}
        </span>
        {style ? (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 font-extrabold text-[11px] text-white leading-none ${
              style === 'pixel' ? 'bg-pin-style-pixel' : 'bg-pin-style-vector'
            }`}
          >
            {COPY.styleBadge[style]}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onThumb}
        aria-pressed={selectable ? selected : undefined}
        aria-label={openLabel}
        className={`relative rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent ${
          selected ? 'ring-4 ring-pin-accent' : ''
        }`}
      >
        {thumbOnly}
        {selectedMark}
      </button>
      <div className="flex items-center justify-between gap-1">{actionButtons}</div>
    </div>
  )
})
