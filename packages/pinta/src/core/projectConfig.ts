import {
  PINTA_COLLISION_NATIVE_SCHEMA,
  PINTA_RESOURCE_NATIVE_SCHEMA,
} from '@sistemazero/core/creations'
import { COPY } from './copy'
import { newId } from './id'
import { DEFAULT_PALETTE_ID, type PaletteId } from './palette'
import type {
  PintaBitmap,
  PintaPixelLayer,
  PixelBackgroundAsset,
  PixelSpriteAsset,
  TilemapAsset,
  TilesetAsset,
  VectorBackgroundAsset,
  VectorSpriteAsset,
  VectorTilesetAsset,
} from './project'

/**
 * Tetos do pacote. ⚠️ NÃO há teto de QUANTIDADE de desenhos na galeria (18/08/2026, pedido dela:
 * "sem teto, igual o Estúdio") — o que limita é o orçamento portátil de 32 MiB do backup
 * (`MAX_BACKUP_FILE_BYTES`, com recado próprio) e, na nuvem, os tetos do members. A galeria tem
 * BUSCA por nome/tipo/jogo para continuar navegável com centenas de desenhos.
 *
 * Autoria e leitura permitem 256 × 256 células, 32 camadas e 256 peças. O orçamento total
 * continua em 2.097.152 células (4 MiB de índices); o cache RGBA retém no máximo 32 MiB.
 * Medições reais de renderização, gravação e reabertura estão em `scripts/map-budget-probe.ts`.
 * A entrega de aulas mantém seu orçamento HTTP próprio, definido no consumidor Members.
 */
export const PINTA_LIMITS = {
  maxAnimations: 12,
  maxFramesPerAnimation: 24,
  minFrameSize: 8,
  maxFrameSize: 128,
  maxBitmapSize: 512,
  maxTiles: 256,
  maxTilemapCols: 256,
  maxTilemapRows: 256,
  /** Camadas de peças E de objetos, somadas. */
  maxTilemapLayers: 32,
  /** Objetos por camada de objetos. */
  maxTilemapObjects: 512,
  maxObjectProperties: 16,
  maxObjectPropertyKeyChars: 32,
  maxObjectPropertyStringChars: 200,
  /** Nome e tipo de um objeto do mapa. */
  maxObjectNameChars: 48,
  /**
   * Maior coordenada/medida de objeto em pixels do mapa (256 colunas × peça de 48). É a do
   * formato, de propósito: um objeto de um mapa grande importado não pode ser puxado para dentro
   * do teto de criação quando o mapa cresce.
   */
  maxObjectCoord: 256 * 48,
  maxPixelLayers: 4,
  maxShapes: 500,
  maxNameChars: 48,
  maxAnimationNameChars: 30,
  maxExtraColors: 48,
} as const

/** Orçamento da entrega HTTP de aulas; independente da galeria pessoal. */
export const PINTA_LESSON_MAP_LIMITS = {
  maxCols: 128,
  maxRows: 128,
  maxLayers: 8,
  maxTiles: 64,
} as const

/**
 * O que o DOCUMENTO do mapa aceita ao ser LIDO (o sanitizador, a importação), separado do que o
 * editor deixa CRIAR (`PINTA_LIMITS`). Um mapa grande que chegue por importação ou de outro
 * aparelho é lido inteiro, nunca cortado. Cada destino mantém o seu próprio orçamento.
 *
 * `maxCells` é o orçamento que segura a memória: colunas × linhas × camadas de peças.
 */
export const PINTA_MAP_FORMAT_LIMITS = {
  maxTiles: 256,
  maxCols: 256,
  maxRows: 256,
  maxLayers: 32,
  maxCells: 2_097_152,
  /** Um grupo dentro de outro, até esta profundidade. */
  maxGroupDepth: 4,
  maxLayerProperties: 16,
  /** Deslocamento de camada, em pixels do mapa, para cada lado. */
  maxLayerOffset: 256 * 48,
  maxLayerParallax: 4,
  /** Maior coordenada de objeto em pixels do mapa (256 colunas × peça de 48). */
  maxObjectCoord: 256 * 48,
} as const

/**
 * Carimbo `schema` do registro para o que o formato de CAMADAS descreve: grupos, propriedades de
 * camada, peças viradas, mapa grande, conjunto de peças com mais de 64 peças.
 */
export const PINTA_MAP_SCHEMA = 3

/**
 * Carimbo `schema` para o que só a CENA COMPLETA descreve: formas, giro, papel e propriedades
 * tipadas de objeto, arte e instância de conjunto, animações, terrenos e propriedades de peça, e
 * o desenho do tipo conjunto.
 *
 * É um número separado do 3 porque já existe código publicado que conhece o 3 só com camadas. Se
 * a cena completa também gravasse 3, aquele código abriria o mapa, jogaria fora o que não conhece
 * e salvaria o resto por cima. Com 4 ele recusa o mapa (devolve `null`) e o registro fica como
 * está. Quem só usa camadas continua gravando 3.
 */
export const PINTA_SCENE_SCHEMA = 4

/** Offsets fracionários: o leitor completo de schema 4 arredondava esses valores. */
export const PINTA_PRECISE_SCHEMA = 5

/** Versões de recursos autocontidas e animação específica de objeto. */
export const PINTA_RESOURCE_SCHEMA = PINTA_RESOURCE_NATIVE_SCHEMA
/** Explicit object collision; previous readers silently discard this field. */
export const PINTA_COLLISION_SCHEMA = PINTA_COLLISION_NATIVE_SCHEMA
export const PINTA_RESOURCE_LIMITS = { maxVersions: 32, maxSnapshotBytes: 8 * 1024 * 1024 } as const

/** O maior carimbo que este código sabe ler. */
export const PINTA_MAX_SCHEMA = PINTA_COLLISION_SCHEMA

/**
 * Carimbo `schema` do personagem e do cenário vetoriais com camadas com nome (`vectorLayers`) ou
 * versões (`versions`) do Construtor (17/12/2026). É uma escada SÓ destes dois tipos (a dos mapas
 * continua em `PINTA_MAX_SCHEMA`): entra quando o desenho tem um dos campos e sai quando não tem
 * mais. O leitor destes tipos recusa carimbo maior, em vez de descartar o que não conhece.
 * O `1` cabe em qualquer declaração à nuvem (`pintaCanWriteNativeSchema`).
 */
export const PINTA_VECTOR_SCHEMA = 1

/**
 * Carimbo do Inventor (17/12/2026, proposta "Pinta e Molda para o Inventor") na MESMA escada do
 * vetor: o desenho com qualquer campo do Inventor (grupos de camadas, camada num grupo, mais de 6
 * camadas, plano, registro, créditos, conferências ou versão com "por quê") grava 2; o que só tem
 * campos do Construtor continua gravando 1. O leitor do Construtor (que conhece até 1) recusa o 2
 * inteiro, em vez de cortar os campos. Só grava com `INVENTOR_FORMATO.grava` (a tela do Inventor
 * só existe com ele).
 */
export const PINTA_VECTOR_INVENTOR_SCHEMA = 2

/**
 * Carimbo do Arquiteto (17/12/2026, proposta "Pinta e Molda para o Arquiteto") na MESMA escada: o
 * desenho com o trabalho do Arquiteto (`arquiteto`: critérios, comparação, decisões, pendências,
 * referências, cores com nome e variações; `core/arquitetoFormat.ts`) grava 3. O leitor do Inventor
 * (até 2) recusa o 3 inteiro, em vez de cortar o campo. Só grava com `ARQUITETO_FORMATO.grava`.
 */
export const PINTA_VECTOR_ARQUITETO_SCHEMA = 3

/**
 * Carimbo do Visionário (18/12/2026, proposta "Pinta e Molda para o Visionário") na MESMA escada: o
 * desenho com o trabalho do Visionário (`visionario`: Proposta, marcos, testes com pessoas,
 * licenças, limites, fase e intenções; `core/visionarioFormat.ts`) grava 4, ganhe ou não o 3 do
 * `arquiteto` ao lado. O leitor do Arquiteto (até 3) recusa o 4 inteiro. Só grava com
 * `VISIONARIO_FORMATO.grava`.
 */
export const PINTA_VECTOR_VISIONARIO_SCHEMA = 4

/** O maior carimbo do personagem/cenário vetorial que este código sabe ler. */
export const PINTA_VECTOR_MAX_SCHEMA = PINTA_VECTOR_VISIONARIO_SCHEMA

/**
 * Os tetos das camadas com nome e dos grupos. O LEITOR aceita até 12 camadas (o Inventor); a tela
 * do Construtor continua oferecendo 6 (`CAMADAS_MAX` em `components/editor/faisca/camadas.ts`), e
 * mais de 6 já é formato do Inventor (`construtorLayers`). Grupos (Inventor): até 8, nome até 40.
 */
export const PINTA_VECTOR_LAYER_LIMITS = {
  maxLayers: 12,
  maxNameChars: 40,
  construtorLayers: 6,
  maxGroups: 8,
  maxGroupNameChars: 40,
} as const

export function uniqueAnimationName(desired: string, takenNames: Iterable<string>): string {
  const taken = new Set(takenNames)
  const base = desired.trim().slice(0, PINTA_LIMITS.maxAnimationNameChars)
  if (!taken.has(base)) return base
  for (let suffixNumber = 2; suffixNumber <= PINTA_LIMITS.maxAnimations + 1; suffixNumber += 1) {
    const suffix = ` ${suffixNumber}`
    const candidate = `${base.slice(0, PINTA_LIMITS.maxAnimationNameChars - suffix.length).trimEnd()}${suffix}`
    if (!taken.has(candidate)) return candidate
  }
  return base
}

export const SPRITE_FRAME_SIZES = [16, 32, 48, 64] as const
export const BACKGROUND_SIZES = [
  { width: 160, height: 120 },
  { width: 240, height: 180 },
  { width: 480, height: 360 },
] as const
export const TILE_SIZES = [16, 32, 48] as const
export const VECTOR_SIZES = [
  { width: 480, height: 360 },
  { width: 960, height: 540 },
] as const
export const VECTOR_SPRITE_SIZES = [32, 64, 128] as const
export const VECTOR_TILE_SIZES = TILE_SIZES

const ASSET_NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/

export function normalizeAssetName(input: string): string | null {
  const trimmed = input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (!trimmed || trimmed.length > PINTA_LIMITS.maxNameChars) return null
  return ASSET_NAME_PATTERN.test(trimmed) ? trimmed : null
}

export function createBitmap(width: number, height: number): PintaBitmap {
  return { width, height, data: new Uint8Array(width * height) }
}

export function createPixelLayer(index: number): PintaPixelLayer {
  return { id: newId(), name: `${COPY.layers.namePrefix} ${index + 1}`, visible: true }
}

/** Um lado do quadro, dentro dos limites do modelo. */
function clampFrame(valor: number): number {
  return clampProjectInt(valor, PINTA_LIMITS.minFrameSize, PINTA_LIMITS.maxFrameSize)
}

export function createPixelSpriteAsset(input: {
  name: string
  /** Lado do quadro. Use `frameWidth`/`frameHeight` para um quadro deitado. */
  frameSize: number
  frameWidth?: number
  frameHeight?: number
  paletteId?: PaletteId
  now?: number
}): PixelSpriteAsset {
  const now = input.now ?? Date.now()
  // ⭐ O modelo SEMPRE teve `frameWidth` e `frameHeight` separados; quem forçava o
  // quadrado eram a fábrica e o assistente. Uma nave é 128x32, e num quadro
  // quadrado ela viria com 96px de vazio que a caixa de colisão herdaria.
  const size = clampFrame(input.frameWidth ?? input.frameSize)
  const alto = clampFrame(input.frameHeight ?? input.frameSize)
  return {
    id: newId(),
    kind: 'pixel-sprite',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    frameWidth: size,
    frameHeight: alto,
    paletteId: input.paletteId ?? DEFAULT_PALETTE_ID,
    layers: [createPixelLayer(0)],
    animations: [
      // ⚠️ O bitmap tem que casar com frameWidth × frameHeight: um quadro 128x32 com
      // bitmap 128x128 é DESCARTADO pelo sanitize, e o desenho some da galeria sem
      // uma linha de erro (foi o que aconteceu ao destravar o quadro deitado).
      { id: newId(), name: 'parado', fps: 8, loop: true, frames: [[createBitmap(size, alto)]] },
    ],
  }
}

export function createPixelBackgroundAsset(input: {
  name: string
  width: number
  height: number
  paletteId?: PaletteId
  now?: number
}): PixelBackgroundAsset {
  const now = input.now ?? Date.now()
  const width = clampProjectInt(input.width, 1, PINTA_LIMITS.maxBitmapSize)
  const height = clampProjectInt(input.height, 1, PINTA_LIMITS.maxBitmapSize)
  return {
    id: newId(),
    kind: 'pixel-background',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    paletteId: input.paletteId ?? DEFAULT_PALETTE_ID,
    layers: [createPixelLayer(0)],
    cels: [createBitmap(width, height)],
  }
}

export function createTilesetAsset(input: {
  name: string
  tileSize: number
  paletteId?: PaletteId
  now?: number
}): TilesetAsset {
  const now = input.now ?? Date.now()
  const tileSize = TILE_SIZES.includes(input.tileSize as (typeof TILE_SIZES)[number])
    ? input.tileSize
    : 16
  return {
    id: newId(),
    kind: 'tileset',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    tileSize,
    paletteId: input.paletteId ?? DEFAULT_PALETTE_ID,
    tiles: [createBitmap(tileSize, tileSize)],
    solid: [false],
    platform: [false],
  }
}

export function createTilemapAsset(input: {
  name: string
  tilesetId: string
  cols: number
  rows: number
  now?: number
}): TilemapAsset {
  const now = input.now ?? Date.now()
  const cols = clampProjectInt(input.cols, 1, PINTA_LIMITS.maxTilemapCols)
  const rows = clampProjectInt(input.rows, 1, PINTA_LIMITS.maxTilemapRows)
  return {
    id: newId(),
    kind: 'tilemap',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    tilesetId: input.tilesetId,
    cols,
    rows,
    layers: [
      { id: newId(), name: COPY.a11y.defaultLayer, visible: true, cells: emptyCells(cols * rows) },
    ],
  }
}

export function createVectorSpriteAsset(input: {
  name: string
  /** Lado do quadro. Use `frameWidth`/`frameHeight` para um quadro deitado. */
  frameSize: number
  frameWidth?: number
  frameHeight?: number
  now?: number
}): VectorSpriteAsset {
  const now = input.now ?? Date.now()
  const size = clampFrame(input.frameWidth ?? input.frameSize)
  const alto = clampFrame(input.frameHeight ?? input.frameSize)
  return {
    id: newId(),
    kind: 'vector-sprite',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    frameWidth: size,
    frameHeight: alto,
    animations: [{ id: newId(), name: 'parado', fps: 8, loop: true, frames: [[]] }],
  }
}

export function createVectorBackgroundAsset(input: {
  name: string
  width: number
  height: number
  now?: number
}): VectorBackgroundAsset {
  const now = input.now ?? Date.now()
  return {
    id: newId(),
    kind: 'vector-background',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    // 2048 também é o teto MOSTRADO no tamanho personalizado do wizard
    // (gallery/customSize.ts) — mudar aqui pede mudar lá (e no sanitize).
    width: clampProjectInt(input.width, 1, 2048),
    height: clampProjectInt(input.height, 1, 2048),
    shapes: [],
  }
}

export function createVectorTilesetAsset(input: {
  name: string
  tileSize: number
  now?: number
}): VectorTilesetAsset {
  const now = input.now ?? Date.now()
  const tileSize = VECTOR_TILE_SIZES.includes(input.tileSize as (typeof VECTOR_TILE_SIZES)[number])
    ? input.tileSize
    : 16
  return {
    id: newId(),
    kind: 'vector-tileset',
    name: input.name,
    createdAt: now,
    updatedAt: now,
    tileSize,
    tiles: [[]],
    solid: [false],
    platform: [false],
  }
}

function emptyCells(length: number): Int16Array {
  return new Int16Array(length).fill(-1)
}

export function clampProjectInt(value: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(value) ? value : min)
  return Math.min(Math.max(rounded, min), max)
}
