import { type CharacterFace, expressions } from '@sistemazero/core/character-face'
import { PINTA_STUDIO_LEGACY_LIMITS } from '@sistemazero/core/studio/pinta-limits'
import { readPintaProjectedScene } from '@sistemazero/core/studio/pinta-projected-scene'
import { readPintaRegionScene } from '@sistemazero/core/studio/pinta-region-scene'
import { sceneFitsStudio } from '@sistemazero/core/studio/pinta-scene'
import { tilemapNeedsV3 } from '../core/project'
import { faceScale, faceSheet } from './faceSheet'
import { exportPintaScene } from './scene'
import { scenePng } from './sceneDrawing'
/** A ponte "Usar no Estúdio": conserva SVG vetorial quando cabe no projeto. */

import type { ActiveFrameRef } from '../core/assetEdit'
import { flattenActiveOf } from '../core/assetEdit'
import {
  type AnyTilesetAsset,
  isTilesetKind,
  type PintaAsset,
  resolveAssetPalette,
  type TilemapAsset,
} from '../core/project'
import type { PintaSpriteMeta, PintaTilemapMeta, PintaTilesetMeta } from '../core/types'
import { collectMapTilesets } from '../tiles/mapTilesets'
import { packTileset, tilesetPngDataUrl } from '../tiles/packTileset'
import {
  packVectorTileset,
  vectorTilesetPngDataUrl,
  vectorTilesetPortableSvg,
} from '../tiles/packVectorTileset'
import { tilemapThumbnail } from '../tiles/renderTilemap'
import { vectorTilemapPngDataUrl } from '../tiles/renderVectorTilemap'
import { hasFrontLayer, type TileLayerFilter, usesMapTileset } from '../tiles/tilemapOps'
import { vectorToPortableSvg } from '../vector/portableSvg'
import { vectorPngDataUrl } from '../vector/rasterize'
import { bitmapToPngDataUrl } from './png'
import { pixelSpriteHitbox, vectorSpriteHitbox } from './spriteHitbox'
import { packSpritesheet, spritesheetPngDataUrl } from './spritesheet'
import { tilemapToStudioGrid } from './studioGrid'
import { packVectorSpritesheet, vectorSheetPngDataUrl, vectorSheetPortableSvg } from './vectorSheet'

export interface StudioPayload {
  scene?: import('../core/types').PintaSceneWire
  dataUrl: string
  width: number
  height: number
  /** Só sprites: animações nomeadas p/ o seletor do bloco "Animar sprite" no Estúdio. */
  sprite?: PintaSpriteMeta
  /** Só tilesets: tamanho + índices sólidos p/ o seletor de tiles do Estúdio. */
  tileset?: PintaTilesetMeta
  /** Só tilemaps: grade jogável + folha de peças EMBUTIDA (mapa auto-contido). */
  tilemap?: PintaTilemapMeta
  /**
   * Só tilemaps COM camada "da frente": a grade só das camadas da frente (mesma
   * folha embutida) — o Estúdio desenha por cima do jogador.
   */
  tilemapFront?: PintaTilemapMeta
}

/** A folha animada tem o mesmo contrato para desenhos vetoriais e de pixel. */
async function spritePayload(
  pack: ReturnType<typeof packSpritesheet> | ReturnType<typeof packVectorSpritesheet>,
  base: string | null,
  face: CharacterFace | undefined,
  hitbox: PintaSpriteMeta['hitbox'] | null,
): Promise<StudioPayload | null> {
  if (!base) return null
  const dataUrl = face ? await faceSheet(base, face, pack) : base
  if (!dataUrl) return null
  const scale = face ? faceScale(pack) : 1
  const sprite = spriteMetaFromPack(pack)
  sprite.frameW *= scale
  sprite.frameH *= scale
  if (face) sprite.faceRows = pack.rows
  if (hitbox) sprite.hitbox = hitbox
  return {
    dataUrl,
    width: pack.columns * sprite.frameW,
    height: pack.rows * sprite.frameH * (face ? expressions.length : 1),
    sprite,
  }
}

/** Extrai as animações da geometria da folha (mesma p/ pixel e vetor). */
export function spriteMetaFromPack(pack: {
  frameWidth: number
  frameHeight: number
  animations: ReadonlyArray<{ name: string; from: number; to: number; fps: number; loop: boolean }>
}): PintaSpriteMeta {
  return {
    frameW: pack.frameWidth,
    frameH: pack.frameHeight,
    animations: pack.animations.map((a) => ({
      name: a.name,
      from: a.from,
      to: a.to,
      fps: a.fps,
      loop: a.loop,
    })),
  }
}

/** boolean[] paralelo → lista de índices ligados. */
function indicesOf(flags: readonly boolean[]): number[] {
  return flags.flatMap((f, i) => (f ? [i] : []))
}

/**
 * Índices SÓLIDOS + PLATAFORMA de um tileset. `platform` é OMITIDO quando vazio
 * → payload de tileset sem plataforma fica byte-idêntico ao de antes (retrocompat).
 */
export function tilesetMetaFrom(
  tileSize: number,
  solid: readonly boolean[],
  platform: readonly boolean[] = [],
): PintaTilesetMeta {
  const platformIdx = indicesOf(platform)
  return {
    tileSize,
    solid: indicesOf(solid),
    ...(platformIdx.length ? { platform: platformIdx } : {}),
  }
}

/**
 * Metadados de MAPA (puro, testável sem canvas): grade no formato do Estúdio +
 * sólidos/plataformas do tileset + a folha de peças já rasterizada (`sheet`).
 * `platform` OMITIDO quando vazio (retrocompat byte-idêntica).
 *
 * ⭐ Mapa com VÁRIAS peças: o meta continua sendo de UM tileset (o padrão do
 * mapa, que é o que os runtimes JS sabem desenhar) — a grade e a frente levam só
 * as camadas dessas peças (`tilemapToStudioGrid` já filtra). As camadas de outras
 * peças e as de objetos aparecem só na miniatura e no `.pinta-tilemap.json`.
 */
export function tilemapMetaFrom(
  tilemap: TilemapAsset,
  tileset: AnyTilesetAsset,
  sheet: { dataUrl: string; width: number; height: number },
  include?: TileLayerFilter,
): PintaTilemapMeta {
  const platformIdx = indicesOf(tileset.platform)
  // Grade da FRENTE só no meta COMPLETO (sem predicado) e quando há camada de
  // frente — o gk a desenha por cima do jogador na opção "frente". O meta
  // `tilemapFront` (chamado COM predicado) não repete essa grade.
  const frontGrid =
    include === undefined && hasFrontLayer(tilemap, usesMapTileset(tilemap))
      ? tilemapToStudioGrid(tilemap, (l) => l.front === true)
      : undefined
  return {
    tileSize: tileset.tileSize,
    cols: tilemap.cols,
    rows: tilemap.rows,
    grid: tilemapToStudioGrid(tilemap, include),
    solid: indicesOf(tileset.solid),
    ...(platformIdx.length ? { platform: platformIdx } : {}),
    ...(frontGrid ? { frontGrid } : {}),
    tileset: sheet,
  }
}

// Teto de UM asset no Studio — manter em sincronia com
// MAX_ASSET_DATA_URL_CHARS de packages/studio/src/core/project.ts (o
// EditorScreen valida de novo antes de enviar, com a mensagem gentil).
export const STUDIO_MAX_ASSET_CHARS = PINTA_STUDIO_LEGACY_LIMITS.imageChars

// Teto da FOLHA de peças embutida no metadado de MAPA — manter em sincronia com
// MAX_TILEMAP_SHEET_CHARS de packages/studio/src/core/project.ts (o sanitizador
// de lá descartaria o metadado em silêncio).
export const STUDIO_MAX_TILEMAP_SHEET_CHARS = PINTA_STUDIO_LEGACY_LIMITS.sheetChars

function svgDataUrlWithinLimit(svg: string, limit: number): string | null {
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  return dataUrl.length <= limit ? dataUrl : null
}

/**
 * O payload cabe nos tetos do Estúdio? Funil ÚNICO das checagens que antes
 * viviam duplicadas nos call sites (enviar, jogar o mapa, reenvio automático).
 */
export function validateStudioPayloadSize(
  payload: StudioPayload,
): 'ok' | 'asset-too-big' | 'sheet-too-big' {
  if (payload.dataUrl.length > STUDIO_MAX_ASSET_CHARS) return 'asset-too-big'
  if (
    payload.scene &&
    (payload.scene.version === 5
      ? !readPintaProjectedScene(JSON.stringify(payload.scene))
      : payload.scene.version === 4
        ? !readPintaRegionScene(JSON.stringify(payload.scene))
        : !sceneFitsStudio(payload.scene))
  )
    return 'asset-too-big'
  if (payload.tilemap && payload.tilemap.tileset.dataUrl.length > STUDIO_MAX_TILEMAP_SHEET_CHARS) {
    return 'sheet-too-big'
  }
  if (
    payload.tilemapFront &&
    payload.tilemapFront.tileset.dataUrl.length > STUDIO_MAX_TILEMAP_SHEET_CHARS
  ) {
    return 'sheet-too-big'
  }
  return 'ok'
}

// Maior lado da MINIATURA do mapa na biblioteca (o runtime não usa esta imagem
// — só a grade+folha do metadado). Capar evita cota estourada e canvas gigante.
const STUDIO_TILEMAP_THUMB_PX = 512

export async function buildStudioPayload(
  asset: PintaAsset,
  findAsset: (id: string) => PintaAsset | null,
  frameRef: ActiveFrameRef,
): Promise<StudioPayload | null> {
  switch (asset.kind) {
    case 'pixel-sprite': {
      const pack = packSpritesheet(asset)
      const base = spritesheetPngDataUrl(asset, pack)
      // ⭐ A caixa de colisão sai do DESENHO: um quadro 128x128 com uma nave de
      // 128x32 tem 96px de vazio, e no Estúdio o vazio encostava sem encostar.
      const hitbox = pixelSpriteHitbox(
        asset.animations.flatMap((a) => a.frames),
        asset.layers,
        asset.frameWidth,
        asset.frameHeight,
      )
      return spritePayload(pack, base, asset.carinha, hitbox)
    }
    case 'tileset': {
      const pack = packTileset(asset)
      const dataUrl = tilesetPngDataUrl(asset)
      if (!dataUrl) return null
      return {
        dataUrl,
        width: pack.columns * pack.tileSize,
        height: pack.rows * pack.tileSize,
        tileset: tilesetMetaFrom(asset.tileSize, asset.solid, asset.platform),
      }
    }
    case 'map-set':
      return buildStudioPayload(asset.map, findAsset, frameRef)
    case 'tilemap': {
      // A miniatura desenha TODAS as peças do mapa; o meta jogável é das padrão.
      const tilesets = collectMapTilesets(asset, findAsset)
      const tileset = tilesets[0]
      if (!tileset || !isTilesetKind(tileset)) return null
      // dataUrl do ASSET = miniatura do mapa achatado, CAPADA em 512px (o
      // runtime usa a grade+folha do metadado, não esta imagem) — mapas grandes
      // não estouram a cota nem o teto de canvas do device.
      const nativeMax = Math.max(asset.cols, asset.rows) * tileset.tileSize
      const thumbScale =
        nativeMax > STUDIO_TILEMAP_THUMB_PX ? STUDIO_TILEMAP_THUMB_PX / nativeMax : 1
      let scene = tilemapNeedsV3(asset) ? await exportPintaScene(asset, findAsset) : null
      const thumb = scene
        ? await scenePng(scene, 1, STUDIO_TILEMAP_THUMB_PX)
        : tileset.kind === 'tileset'
          ? tilemapThumbnail(asset, tilesets, STUDIO_TILEMAP_THUMB_PX)
          : await vectorTilemapPngDataUrl(asset, tilesets, thumbScale).then((url) =>
              url
                ? {
                    dataUrl: url,
                    width: Math.round(asset.cols * tileset.tileSize * thumbScale),
                    height: Math.round(asset.rows * tileset.tileSize * thumbScale),
                  }
                : null,
            )
      if (!thumb) return null
      const dataUrl = thumb.dataUrl
      // A FOLHA de peças vai EMBUTIDA no metadado (mapa auto-contido): o bloco
      // "Criar mapa do meu desenho" monta grade + peças + sólidos sozinho.
      const sheetPack =
        tileset.kind === 'tileset' ? packTileset(tileset) : packVectorTileset(tileset)
      const sheetUrl =
        tileset.kind === 'tileset'
          ? tilesetPngDataUrl(tileset)
          : (svgDataUrlWithinLimit(
              await vectorTilesetPortableSvg(tileset),
              STUDIO_MAX_TILEMAP_SHEET_CHARS,
            ) ?? (await vectorTilesetPngDataUrl(tileset)))
      if (!sheetUrl) return null
      const sheet = {
        dataUrl: sheetUrl,
        width: sheetPack.columns * tileset.tileSize,
        height: sheetPack.rows * tileset.tileSize,
      }
      scene ??= await exportPintaScene(asset, findAsset)
      // `tilemap` = mapa COMPLETO (todas as camadas visíveis) — é o que a ponte
      // "Usar no Estúdio" grava em "Meus desenhos" e o que o "Jogar meu mapa"
      // desenha como base. A frente (se houver) vira um 2º meta SÓ com as
      // camadas "da frente", que o jogo redesenha DEPOIS do jogador (as peças
      // de frente aparecem nos dois passes = oclusão por cima do herói; sem
      // filtrar o `tilemap` aqui a decoração NÃO some no caminho "Meus desenhos").
      const legacy = !tilemapNeedsV3(asset) && tileset.tiles.length <= 64
      const front = legacy && hasFrontLayer(asset, usesMapTileset(asset))
      return {
        dataUrl,
        width: thumb.width,
        height: thumb.height,
        scene,
        ...(legacy ? { tilemap: tilemapMetaFrom(asset, tileset, sheet) } : {}),
        ...(front
          ? { tilemapFront: tilemapMetaFrom(asset, tileset, sheet, (l) => l.front === true) }
          : {}),
      }
    }
    case 'vector-background': {
      const svg = svgDataUrlWithinLimit(await vectorToPortableSvg(asset), STUDIO_MAX_ASSET_CHARS)
      if (svg) return { dataUrl: svg, width: asset.width, height: asset.height }
      // SVG acima do orçamento: conserva o fallback raster anterior.
      const scaled = await vectorPngDataUrl(asset, 2)
      if (scaled && scaled.length <= STUDIO_MAX_ASSET_CHARS) {
        return { dataUrl: scaled, width: asset.width * 2, height: asset.height * 2 }
      }
      const dataUrl = await vectorPngDataUrl(asset)
      if (!dataUrl) return null
      return { dataUrl, width: asset.width, height: asset.height }
    }
    case 'vector-sprite': {
      const pack = packVectorSpritesheet(asset)
      const base =
        svgDataUrlWithinLimit(await vectorSheetPortableSvg(pack), STUDIO_MAX_ASSET_CHARS) ??
        (await vectorSheetPngDataUrl(pack))
      const hitbox = vectorSpriteHitbox(
        asset.animations.flatMap((a) => a.frames),
        asset.frameWidth,
        asset.frameHeight,
      )
      return spritePayload(pack, base, asset.carinha, hitbox)
    }
    case 'vector-tileset': {
      const pack = packVectorTileset(asset)
      const dataUrl =
        svgDataUrlWithinLimit(await vectorTilesetPortableSvg(asset), STUDIO_MAX_ASSET_CHARS) ??
        (await vectorTilesetPngDataUrl(asset))
      if (!dataUrl) return null
      return {
        dataUrl,
        width: pack.columns * pack.tileSize,
        height: pack.rows * pack.tileSize,
        tileset: tilesetMetaFrom(asset.tileSize, asset.solid, asset.platform),
      }
    }
    default: {
      // Cenário: o Estúdio recebe o desenho VISÍVEL (camadas achatadas).
      const bitmap = flattenActiveOf(asset, frameRef)
      if (!bitmap) return null
      const dataUrl = bitmapToPngDataUrl(bitmap, resolveAssetPalette(asset))
      if (!dataUrl) return null
      return { dataUrl, width: bitmap.width, height: bitmap.height }
    }
  }
}
