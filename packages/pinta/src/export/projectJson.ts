/**
 * Backup completo da galeria — `.pinta.json`: todos os assets do perfil com os
 * bitmaps em RLE+base64 (`core/bitmapCodec.ts`) e as células dos tilemaps como
 * arrays. O import devolve `{ assets, warnings }` (padrão studio: nunca lança,
 * descarta o inválido AVISANDO) e o chamador re-persiste com ids/nomes tratados.
 *
 * VERSÕES do envelope: a v2 (10/2026) é a v1 + mapas com camadas de OBJETOS e
 * peças por camada (`tilemapNeedsV2`). O arquivo só sai v2 quando algum desenho
 * dele PRECISA — todo o resto continua saindo v1, byte a byte como antes, e uma
 * versão antiga do Pinta continua lendo. O import aceita as duas; uma versão
 * antiga recusa a v2 com o recado de versão, em vez de perder os objetos calada.
 *
 * A v10 (Construtor, 17/12/2026) é a primeira com DOIS dígitos: personagem ou cenário vetorial
 * com camadas com nome ou versões (`vectorNeedsConstrutorFormat`). Os números 8 e 9 já são dos
 * envelopes regional e do ateliê (leitores próprios que reconstroem o desenho vetorial pelo
 * sanitizador antigo e perderiam os campos calados). O medidor do backup soma o dígito a mais.
 * Como o corpo de cada desenho na nuvem é este envelope com um asset (`assetToJson`), a v10 também
 * impede uma aba antiga de baixar o desenho e cortá-lo.
 *
 * A v11 (Inventor, 17/12/2026) é a do formato do Inventor (`vectorNeedsInventorFormat`: grupos de
 * camadas, mais de 6 camadas, plano, registro, créditos, conferências, versão com "por quê") e dos
 * créditos da foto trazida (`pixelNeedsInventorFormat`). O leitor do Construtor (até 10) recusa o
 * arquivo inteiro em vez de cortar os campos.
 *
 * A v12 (Arquiteto, 17/12/2026) é a do trabalho do Arquiteto no vetor e dos campos das telas de
 * faixa no pixel (`assetNeedsArquitetoEnvelope`, `core/arquitetoFormat.ts`). O leitor do Inventor
 * (até 11) recusa o arquivo inteiro. Só sai quando os gravadores ligam (o passo B): no passo A o
 * `withPintaSchemaStamp` tira os campos antes, e o envelope acompanha o que sobrou.
 *
 * A v13 (Visionário, 18/12/2026) é a do trabalho do Visionário (`visionario`) no vetor e no pixel
 * e das versões do pixel (`versions`, retratos já codificados em RLE/base64, que o codec do
 * arquivo leva como estão; `assetNeedsVisionarioEnvelope`, `core/visionarioFormat.ts`). O leitor
 * do Arquiteto (até 12) recusa o arquivo inteiro. Só sai com `VISIONARIO_FORMATO.grava` (o passo B).
 */

import { tileLayerToWire } from '../assets/wire'
import { assetNeedsArquitetoEnvelope, withPintaWriterGates } from '../core/arquitetoFormat'
import { decodeBitmap, type EncodedBitmap, encodeBitmap } from '../core/bitmapCodec'
import { JsonByteSizeCache } from '../core/jsonBytes'
import { REGION_METADATA_BUDGET } from '../core/mapDocumentBoundary'
import {
  isTileLayer,
  type PintaAsset,
  pixelNeedsInventorFormat,
  sanitizePintaAsset,
  tilemapNeedsV2,
  tilemapNeedsV3,
  tilemapNeedsV4,
  tilemapNeedsV5,
  tilemapNeedsV6,
  tilemapNeedsV7,
  tilesetNeedsV4,
  vectorNeedsConstrutorFormat,
  vectorNeedsInventorFormat,
  withPintaSchemaStamp,
} from '../core/project'
import { PINTA_MAX_SCHEMA, PINTA_RESOURCE_LIMITS } from '../core/projectConfig'
import { assetNeedsVisionarioEnvelope } from '../core/visionarioFormat'

const FORMAT = 'pinta-gallery'
/** A versão que um arquivo SEM nada novo leva (e a única que versões antigas leem). */
const BASE_VERSION = 1
/** Mapas com objetos / peças por camada. */
const OBJECTS_VERSION = 2
/** Mapas com grupos, camadas além de 8, peças viradas, mapas grandes (`tilemapNeedsV3`). */
const SCENE_VERSION = 3
/**
 * A cena completa (`assetNeedsV4`): objetos com forma, giro, papel ou propriedade tipada, arte e
 * instância de conjunto, animações, terrenos e propriedades de peça, e o desenho conjunto.
 *
 * É outro número porque já existe Pinta publicado que lê o envelope 3 conhecendo só as camadas:
 * ele importaria o arquivo e descartaria o resto calado. Com 4 ele recusa o arquivo inteiro com
 * o recado de versão.
 */
const COMPLETE_SCENE_VERSION = 4
/** O leitor completo de 4 arredondava offsets; o envelope 5 recusa o arquivo inteiro nele. */
const PRECISE_SCENE_VERSION = 5
const RESOURCE_SCENE_VERSION = 6
const COLLISION_SCENE_VERSION = 7
/**
 * Camadas com nome e versões do Construtor no personagem/cenário vetorial. O leitor aceita já no
 * passo A do rollout (`CONSTRUTOR_FORMATO`); só sai quando um desenho tem os campos novos.
 */
const VECTOR_LAYERS_VERSION = 10
/**
 * O formato do Inventor (grupos, plano, registro, créditos, conferências). O leitor aceita já no
 * passo A (`INVENTOR_FORMATO`); só sai quando um desenho tem os campos do Inventor.
 */
const INVENTOR_VERSION = 11
/**
 * O trabalho do Arquiteto (vetor) e os campos das telas de faixa no pixel. O leitor aceita já no
 * passo A (`ARQUITETO_FORMATO`, `FAIXA_NO_PIXEL`); só sai quando um desenho GRAVA esses campos.
 */
const ARQUITETO_VERSION = 12
/**
 * O trabalho do Visionário (vetor e pixel). O leitor aceita já no passo A (`VISIONARIO_FORMATO`);
 * só sai quando um desenho GRAVA o campo.
 */
const VISIONARIO_VERSION = 13
/**
 * O maior envelope `.pinta.json` que este código lê (o teto do `READABLE_VERSIONS`). Quem tem
 * leitor próprio do envelope (o bloco de aula, `assets/lesson.ts`) usa ESTE número: subiu o
 * envelope, sobe junto.
 */
export const MAX_PINTA_BACKUP_ENVELOPE_VERSION = VISIONARIO_VERSION
const READABLE_VERSIONS: ReadonlySet<unknown> = new Set([
  BASE_VERSION,
  OBJECTS_VERSION,
  SCENE_VERSION,
  COMPLETE_SCENE_VERSION,
  PRECISE_SCENE_VERSION,
  RESOURCE_SCENE_VERSION,
  COLLISION_SCENE_VERSION,
  VECTOR_LAYERS_VERSION,
  INVENTOR_VERSION,
  ARQUITETO_VERSION,
  VISIONARIO_VERSION,
])
export function canReadPintaBackupEnvelope(version: unknown): version is number {
  return READABLE_VERSIONS.has(version)
}

const UTF8 = new TextEncoder()

/**
 * ⚠️ As versões até 7 têm UM dígito e o cabeçalho mede os mesmos bytes que o da v1. A v10, a v11, a
 * v12 e a v13 têm um byte a mais: o medidor incremental do backup soma `WIDE_HEADER_EXTRA_BYTES` quando
 * algum desenho pede uma delas (`assetNeedsWideEnvelope`).
 */
function jsonHeader(version: number): string {
  return [
    '{',
    `  "format": ${JSON.stringify(FORMAT)},`,
    `  "version": ${version},`,
    '  "assets": [',
  ].join('\n')
}
const JSON_HEADER = jsonHeader(BASE_VERSION)
const EMPTY_JSON = `${JSON_HEADER}]\n}`
const NON_EMPTY_PREFIX = `${JSON_HEADER}\n`
const NON_EMPTY_SUFFIX = '\n  ]\n}'
const ASSET_SEPARATOR = ',\n'
const WIDE_HEADER_EXTRA_BYTES = String(VECTOR_LAYERS_VERSION).length - String(BASE_VERSION).length

interface EncodedAssetBase {
  id: string
  kind: string
  name: string
  createdAt: number
  updatedAt: number
  paletteId?: string
}

/** Um asset com os bitmaps CODIFICADOS (estrutura espelha o modelo). */
type EncodedAsset = EncodedAssetBase & Record<string, unknown>

function encodeAsset(input: PintaAsset): EncodedAsset {
  if ('schema' in input && typeof input.schema === 'number' && input.schema > PINTA_MAX_SCHEMA)
    throw new RangeError('Esta versão do desenho exige um gravador compatível.')
  // O carimbo `schema` do arquivo acompanha o conteúdo, mesmo que a chave em memória esteja velha.
  const asset = withPintaSchemaStamp(input)
  switch (asset.kind) {
    case 'map-set':
      return { ...asset, map: encodeAsset(asset.map) }
    // Backup PRESERVA as camadas (não achata): um quadro é a lista de cels.
    case 'pixel-sprite':
      return {
        ...asset,
        animations: asset.animations.map((a) => ({
          ...a,
          frames: a.frames.map((cels) => cels.map((cel) => encodeBitmap(cel))),
        })),
      }
    case 'pixel-background':
      return { ...asset, cels: asset.cels.map((cel) => encodeBitmap(cel)) }
    case 'tileset':
      return { ...asset, tiles: asset.tiles.map((t) => encodeBitmap(t)) }
    case 'tilemap':
      return {
        ...asset,
        ...(asset.resources
          ? {
              resources: asset.resources.map((version) => ({
                ...version,
                asset: encodeAsset(version.asset),
              })),
            }
          : {}),
        // Camada de objetos já é JSON puro; só as células viram array.
        layers: asset.layers.map((l) => (isTileLayer(l) ? tileLayerToWire(l, asset) : { ...l })),
      }
    // Shapes vetoriais já são JSON puro — passam direto, sem codec.
    case 'vector-sprite':
    case 'vector-background':
    case 'vector-tileset':
      return { ...asset }
  }
}

function utf8ByteLength(value: string): number {
  return UTF8.encode(value).byteLength
}

/** Um asset com a indentação exata que ocupa dentro de `assets: [...]`. */
function assetJsonFragment(asset: PintaAsset): string {
  return encodedAssetJsonFragment(encodeAsset(asset))
}

function encodedAssetJsonFragment(asset: unknown): string {
  return JSON.stringify(asset, null, 2)
    .split('\n')
    .map((line) => `    ${line}`)
    .join('\n')
}

const EMPTY_JSON_BYTES = utf8ByteLength(EMPTY_JSON)
const NON_EMPTY_FIXED_BYTES = utf8ByteLength(NON_EMPTY_PREFIX) + utf8ByteLength(NON_EMPTY_SUFFIX)
const ASSET_SEPARATOR_BYTES = utf8ByteLength(ASSET_SEPARATOR)

interface CachedAssetBytes {
  updatedAt: number
  bytes: number
  /** O desenho pede o envelope v10 (cabeçalho com um byte a mais)? */
  wide: boolean
}
interface ProjectedAssetBytes extends CachedAssetBytes {
  id: string
}

/** Um asset do inventário: bytes medidos, ou PENDENTES (o asset fica guardado até medir). */
interface InventoryEntry {
  updatedAt: number
  bytes: number | null
  asset: PintaAsset | null
  wide: boolean
}

/**
 * Medidor incremental do backup. A chave `{id, updatedAt}` cobre leituras do
 * IndexedDB; `refreshIds` força os assets recebidos numa mutação, inclusive se
 * um chamador externo reutilizar o mesmo timestamp com conteúdo diferente.
 *
 * INVENTÁRIO (revisão de desempenho, 19/08/2026): além do cache por asset, o medidor
 * guarda a galeria INTEIRA (`seed` na carga da galeria) com um total corrente, para o
 * autosave projetar o orçamento com `totalBytes() − bytes(tocados) + bytes(novos)` SEM
 * reler e sanitizar a galeria do IndexedDB a cada gravação (antes: 500 desenhos ×
 * 1 autosave/s = 500 registros crus relidos por segundo enquanto a criança desenhava).
 * Os bytes de cada asset são medidos sob demanda (ou em fatias ociosas, `warmUp`), então
 * semear é barato e o custo da medição sai do primeiro traço da criança.
 */
export class GalleryBackupSizeCache {
  readonly #assets = new Map<string, CachedAssetBytes>()
  readonly #inventory = new Map<string, InventoryEntry>()
  // Candidate summaries hold numbers/IDs only; no pending art roots enter confirmed warmup.
  readonly #projections = new WeakMap<PintaAsset, ProjectedAssetBytes>()
  readonly #pending = new Map<string, ProjectedAssetBytes>()
  #seeded = false

  byteLength(assets: readonly PintaAsset[], refreshIds: ReadonlySet<string> = new Set()): number {
    if (assets.length === 0) return EMPTY_JSON_BYTES
    let bytes = NON_EMPTY_FIXED_BYTES + ASSET_SEPARATOR_BYTES * (assets.length - 1)
    for (const asset of assets) bytes += this.#measure(asset, refreshIds.has(asset.id))
    return bytes + (assets.some(assetNeedsWideEnvelope) ? WIDE_HEADER_EXTRA_BYTES : 0)
  }

  invalidate(ids: Iterable<string>): void {
    for (const id of ids) {
      this.#assets.delete(id)
      this.#pending.delete(id)
    }
  }

  /** O inventário já representa a galeria? (`seed` já rodou.) */
  get seeded(): boolean {
    return this.#seeded
  }

  /** Membership only: unknown IDs require an authoritative read before a mutation. */
  has(id: string): boolean {
    return this.#inventory.has(id)
  }

  /** Quantos itens do inventário ainda não foram medidos. */
  get pendingCount(): number {
    let pending = 0
    for (const entry of this.#inventory.values()) if (entry.bytes === null) pending += 1
    return pending
  }

  /**
   * Substitui o inventário pela galeria dada (a carga da galeria, ou a primeira gravação
   * sem carga). Bytes já medidos para o mesmo `{id, updatedAt}` são reaproveitados; o
   * resto fica PENDENTE (medido em `totalBytes`/`warmUp`).
   */
  seed(assets: readonly PintaAsset[]): void {
    this.#inventory.clear()
    for (const asset of assets) this.#inventoryEntry(asset)
    this.#seeded = true
  }

  /**
   * Alinha o inventário aos ids que existem no disco (outra aba/descida de outra instância
   * gravou ou apagou): ids novos entram via `loadMissing` (só eles são lidos), ids sumidos saem.
   */
  async syncIds(
    ids: Iterable<string>,
    loadMissing: (missing: readonly string[]) => Promise<readonly PintaAsset[]>,
  ): Promise<void> {
    const present = new Set(ids)
    for (const id of [...this.#inventory.keys()]) if (!present.has(id)) this.#inventory.delete(id)
    const missing = [...present].filter((id) => !this.#inventory.has(id))
    if (missing.length === 0) return
    for (const asset of await loadMissing(missing)) this.#inventoryEntry(asset)
  }

  /** O backup da galeria como está no inventário (mede o que ainda estiver pendente). */
  totalBytes(): number {
    if (this.#inventory.size === 0) return EMPTY_JSON_BYTES
    let bytes = NON_EMPTY_FIXED_BYTES + ASSET_SEPARATOR_BYTES * (this.#inventory.size - 1)
    let wide = false
    for (const entry of this.#inventory.values()) {
      bytes += this.#entryBytes(entry)
      wide ||= entry.wide
    }
    return bytes + (wide ? WIDE_HEADER_EXTRA_BYTES : 0)
  }

  /**
   * O backup DEPOIS de gravar `changed` (substituindo/adicionando), SEM mexer no inventário.
   * Os tocados são medidos de novo (é a mutação: o conteúdo mudou).
   */
  projectedBytes(changed: readonly PintaAsset[]): number {
    const changedIds = new Set(changed.map((asset) => asset.id))
    let count = 0
    let bytes = 0
    let wide = false
    for (const [id, entry] of this.#inventory) {
      if (changedIds.has(id)) continue
      count += 1
      bytes += this.#entryBytes(entry)
      wide ||= entry.wide
    }
    for (const asset of changed) {
      count += 1
      // A speculative size must never be reused by idle warmup as confirmed data.
      const projection = {
        id: asset.id,
        updatedAt: asset.updatedAt,
        bytes: utf8ByteLength(assetJsonFragment(asset)),
        wide: assetNeedsWideEnvelope(asset),
      }
      this.#projections.set(asset, projection)
      this.#pending.set(asset.id, projection)
      bytes += projection.bytes
      wide ||= projection.wide
    }
    if (count === 0) return EMPTY_JSON_BYTES
    return (
      NON_EMPTY_FIXED_BYTES +
      ASSET_SEPARATOR_BYTES * (count - 1) +
      bytes +
      (wide ? WIDE_HEADER_EXTRA_BYTES : 0)
    )
  }

  /** A gravação de `changed` deu certo: entram no inventário com os bytes já medidos. */
  commit(changed: readonly PintaAsset[]): void {
    for (const asset of changed) {
      const projection = this.#projections.get(asset)
      const bytes =
        projection?.id === asset.id &&
        projection.updatedAt === asset.updatedAt &&
        this.#pending.get(asset.id) === projection
          ? projection.bytes
          : this.#measure(asset, true)
      this.#projections.delete(asset)
      this.#pending.delete(asset.id)
      const wide = assetNeedsWideEnvelope(asset)
      this.#assets.set(asset.id, { updatedAt: asset.updatedAt, bytes, wide })
      this.#inventory.set(asset.id, { updatedAt: asset.updatedAt, bytes, asset: null, wide })
    }
  }

  remove(id: string): void {
    this.#inventory.delete(id)
    this.#assets.delete(id)
    this.#pending.delete(id)
  }

  /**
   * Mede os pendentes em fatias (`deadline` = ms de orçamento por fatia; devolve `true`
   * quando acabou). Para rodar em tempo ocioso depois da carga da galeria.
   */
  warmUp(deadlineMs = 8, now: () => number = () => performance.now()): boolean {
    const start = now()
    for (const entry of this.#inventory.values()) {
      if (entry.bytes !== null) continue
      this.#entryBytes(entry)
      if (now() - start > deadlineMs) return false
    }
    return true
  }

  #inventoryEntry(asset: PintaAsset): void {
    const cached = this.#assets.get(asset.id)
    const known = cached?.updatedAt === asset.updatedAt ? cached.bytes : null
    this.#inventory.set(asset.id, {
      updatedAt: asset.updatedAt,
      bytes: known,
      asset: known === null ? asset : null,
      wide: assetNeedsWideEnvelope(asset),
    })
  }

  #entryBytes(entry: InventoryEntry): number {
    if (entry.bytes !== null) return entry.bytes
    // Pendente: mede agora e solta a referência ao asset.
    const bytes = entry.asset ? this.#measure(entry.asset, false) : 0
    entry.bytes = bytes
    entry.asset = null
    return bytes
  }

  #measure(asset: PintaAsset, force: boolean): number {
    const cached = this.#assets.get(asset.id)
    if (!force && cached?.updatedAt === asset.updatedAt) return cached.bytes
    const fragmentBytes = utf8ByteLength(assetJsonFragment(asset))
    this.#assets.set(asset.id, {
      updatedAt: asset.updatedAt,
      bytes: fragmentBytes,
      wide: assetNeedsWideEnvelope(asset),
    })
    return fragmentBytes
  }
}

/**
 * Um quadro de pixel do backup → lista de cels. Aceita o formato ANTIGO (um
 * bitmap solto, antes das camadas): o sanitize também tolera, mas normalizar
 * aqui deixa o decode previsível.
 */
function decodeBackupBitmap(raw: unknown, strict: boolean): unknown {
  if (
    strict &&
    (!raw ||
      typeof raw !== 'object' ||
      Array.isArray(raw) ||
      Object.keys(raw).length !== 3 ||
      !['width', 'height', 'rle'].every((key) => Object.hasOwn(raw, key)))
  )
    throw new Error('Bitmap de backup com campos não reconhecidos.')
  const bitmap = decodeBitmap(raw as EncodedBitmap)
  if (strict && !bitmap) throw new Error('Bitmap de backup inválido.')
  return bitmap
}

function decodeFrame(raw: unknown, strict = false): unknown[] {
  const list = Array.isArray(raw) ? raw : [raw]
  return list.map((cel) => decodeBackupBitmap(cel, strict))
}

/** Reverte a codificação p/ o shape que o `sanitizePintaAsset` valida. */
function decodeAsset(raw: unknown, strictBitmap = false): unknown {
  if (!raw || typeof raw !== 'object') return raw
  const a = raw as Record<string, unknown>
  switch (a.kind) {
    case 'map-set':
      return {
        ...a,
        map:
          a.map && typeof a.map === 'object' && 'kind' in a.map && a.map.kind === 'tilemap'
            ? decodeAsset(a.map, strictBitmap)
            : a.map,
      }
    case 'pixel-sprite': {
      if (!Array.isArray(a.animations)) return a
      return {
        ...a,
        animations: a.animations.map((animation) => {
          if (!animation || typeof animation !== 'object') return animation
          const anim = animation as Record<string, unknown>
          if (!Array.isArray(anim.frames)) return anim
          // Backup ANTIGO: o quadro era um bitmap só (o sanitize também aceita).
          return { ...anim, frames: anim.frames.map((f) => decodeFrame(f, strictBitmap)) }
        }),
      }
    }
    case 'pixel-background':
      return { ...a, cels: decodeFrame(a.cels ?? a.bitmap, strictBitmap) }
    case 'tileset':
      return {
        ...a,
        tiles: Array.isArray(a.tiles)
          ? a.tiles.map((t) => decodeBackupBitmap(t, strictBitmap))
          : [],
      }
    case 'tilemap': {
      if (!Array.isArray(a.layers)) return a
      return {
        ...a,
        ...(Array.isArray(a.resources) && a.resources.length <= PINTA_RESOURCE_LIMITS.maxVersions
          ? {
              resources: a.resources.map((entry) => {
                if (!entry || typeof entry !== 'object') return entry
                const version = entry as Record<string, unknown>
                const resource = version.asset
                return {
                  ...version,
                  asset:
                    resource &&
                    typeof resource === 'object' &&
                    'kind' in resource &&
                    resource.kind !== 'tilemap' &&
                    resource.kind !== 'map-set'
                      ? decodeAsset(resource, strictBitmap)
                      : resource,
                }
              }),
            }
          : {}),
        layers: a.layers.map((layer) => {
          if (!layer || typeof layer !== 'object') return layer
          const l = layer as Record<string, unknown>
          return { ...l }
        }),
      }
    }
    default:
      return a
  }
}

/** Teto do arquivo comprimido em texto antes de carregá-lo inteiro na memória. */
export const MAX_BACKUP_FILE_BYTES = 32 * 1024 * 1024

/** A galeria inteira → texto do `.pinta.json`. */
export function galleryToPintaJson(assets: readonly PintaAsset[]): string {
  return pintaBackupFromEncoded(assets.map(encodeAsset), envelopeVersionFor(assets))
}

/** Shared container layout; callers own version admission and asset codecs. */
export function pintaBackupFromEncoded(assets: readonly unknown[], version: number): string {
  if (assets.length === 0) return `${jsonHeader(version)}]\n}`
  const prefix = version === BASE_VERSION ? NON_EMPTY_PREFIX : `${jsonHeader(version)}\n`
  return `${prefix}${assets.map(encodedAssetJsonFragment).join(ASSET_SEPARATOR)}${NON_EMPTY_SUFFIX}`
}

/** Measure each encoded asset before assembling a potentially oversized gallery string. */
export function pintaEncodedBackupByteLength(assets: readonly unknown[], version: number): number {
  return new JsonByteSizeCache(REGION_METADATA_BUDGET.maxDepth + 2).byteLength(
    pintaBackupContainer(assets, version),
    MAX_BACKUP_FILE_BYTES,
  )
}

/** Shared logical envelope for the formatter and its incremental boundary-size adapters. */
export function pintaBackupContainer(assets: readonly unknown[], version: number) {
  return { format: FORMAT, version, assets }
}

// Internal building blocks for new containers; the public writer/reader admits 1–7 and 10.
export { decodeAsset as decodePintaBackupAsset, encodeAsset as encodePintaBackupAsset }

/** O desenho usa algo que o envelope v2 não descreve (pede o v3 ou o v4)? */
export function assetNeedsV3(asset: PintaAsset): boolean {
  return (
    assetNeedsV4(asset) ||
    (asset.kind === 'tilemap' && tilemapNeedsV3(asset)) ||
    ((asset.kind === 'tileset' || asset.kind === 'vector-tileset') &&
      (asset.schema !== undefined || asset.tiles.length > 64))
  )
}

/** O desenho usa algo que só o envelope v4 (cena completa) descreve? Decide pelo conteúdo. */
export function assetNeedsV4(asset: PintaAsset): boolean {
  return (
    asset.kind === 'map-set' ||
    (asset.kind === 'tilemap' && tilemapNeedsV4(asset)) ||
    ((asset.kind === 'tileset' || asset.kind === 'vector-tileset') && tilesetNeedsV4(asset))
  )
}

/** Frações em qualquer camada do mapa ou da definição reutilizável precisam do envelope 5. */
export function assetNeedsV5(asset: PintaAsset): boolean {
  return asset.kind === 'tilemap'
    ? tilemapNeedsV5(asset)
    : asset.kind === 'map-set' && tilemapNeedsV5(asset.map)
}

/**
 * A versão do envelope: a MENOR que descreve tudo o que está no arquivo. Um arquivo sem nada
 * novo continua saindo na versão 1, que todo Pinta lê; um Pinta que não conhece a versão recusa
 * o arquivo inteiro com recado, em vez de importar os mapas cortados.
 */
export function envelopeVersionFor(assets: readonly PintaAsset[]): number {
  if (assets.some(assetNeedsV13)) return VISIONARIO_VERSION
  if (assets.some(assetNeedsV12)) return ARQUITETO_VERSION
  if (assets.some(assetNeedsV11)) return INVENTOR_VERSION
  if (assets.some(assetNeedsV10)) return VECTOR_LAYERS_VERSION
  if (
    assets.some((asset) =>
      asset.kind === 'tilemap'
        ? tilemapNeedsV7(asset)
        : asset.kind === 'map-set' && tilemapNeedsV7(asset.map),
    )
  )
    return COLLISION_SCENE_VERSION
  if (
    assets.some((asset) =>
      asset.kind === 'tilemap'
        ? tilemapNeedsV6(asset)
        : asset.kind === 'map-set' && tilemapNeedsV6(asset.map),
    )
  )
    return RESOURCE_SCENE_VERSION
  if (assets.some(assetNeedsV5)) return PRECISE_SCENE_VERSION
  if (assets.some(assetNeedsV4)) return COMPLETE_SCENE_VERSION
  if (assets.some(assetNeedsV3)) return SCENE_VERSION
  return assets.some(assetNeedsV2) ? OBJECTS_VERSION : BASE_VERSION
}

/**
 * O personagem ou cenário vetorial tem camadas com nome ou versões (o formato do Construtor)? Só
 * o envelope 10 descreve: um Pinta anterior recusa o arquivo inteiro em vez de importar o desenho
 * sem eles. Decide pelo conteúdo, como os outros.
 */
export function assetNeedsV10(asset: PintaAsset): boolean {
  return (
    (asset.kind === 'vector-sprite' || asset.kind === 'vector-background') &&
    vectorNeedsConstrutorFormat(asset)
  )
}

/** O desenho usa algo do formato do Inventor? Só o envelope 11 descreve. */
export function assetNeedsV11(asset: PintaAsset): boolean {
  if (asset.kind === 'vector-sprite' || asset.kind === 'vector-background')
    return vectorNeedsInventorFormat(asset)
  return pixelNeedsInventorFormat(asset)
}

/**
 * O desenho GRAVA algo do Arquiteto (vetor) ou das telas de faixa (pixel)? Só o envelope 12
 * descreve. Decide pelo que os gravadores escrevem agora (`withPintaWriterGates`): no passo A os
 * campos saem do arquivo e o envelope não sobe.
 */
export function assetNeedsV12(asset: PintaAsset): boolean {
  return assetNeedsArquitetoEnvelope(withPintaWriterGates(asset))
}

/**
 * O desenho GRAVA o trabalho do Visionário (ou versões no pixel, 18/12/2026)? Só o envelope 13
 * descreve. Decide pelo que os gravadores escrevem agora (`withPintaWriterGates`): no passo A os
 * campos saem e o envelope não sobe.
 */
export function assetNeedsV13(asset: PintaAsset): boolean {
  return assetNeedsVisionarioEnvelope(withPintaWriterGates(asset))
}

/**
 * O envelope deste desenho tem dois dígitos (10 a 13)? Só os testes do vetor e do pixel, que
 * são baratos (o medidor chama isto para cada desenho da galeria na carga).
 */
function assetNeedsWideEnvelope(asset: PintaAsset): boolean {
  return (
    assetNeedsV13(asset) || assetNeedsV12(asset) || assetNeedsV11(asset) || assetNeedsV10(asset)
  )
}

/** O desenho usa algo que só o envelope v2 descreve (objetos, peças por camada)? */
export function assetNeedsV2(asset: PintaAsset): boolean {
  return asset.kind === 'tilemap' && tilemapNeedsV2(asset)
}

/** Tamanho EXATO do backup que a galeria produziria, medido em bytes UTF-8. */
export function galleryBackupByteLength(assets: readonly PintaAsset[]): number {
  return new GalleryBackupSizeCache().byteLength(assets)
}

export interface PintaImportResult {
  assets: PintaAsset[]
  /** Descartes explicados (padrão studio: nada some em silêncio). */
  warnings: string[]
}

/** Parse + decode + sanitize. NUNCA lança. */
export function importPintaJson(text: string): PintaImportResult {
  const warnings: string[] = []
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { assets: [], warnings: ['O arquivo não é um .pinta.json válido.'] }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { assets: [], warnings: ['O arquivo não é um .pinta.json válido.'] }
  }
  const doc = parsed as Record<string, unknown>
  if (doc.format !== FORMAT || !Array.isArray(doc.assets)) {
    return { assets: [], warnings: ['O arquivo não parece um backup do Pinta.'] }
  }
  if (!canReadPintaBackupEnvelope(doc.version)) {
    return {
      assets: [],
      warnings: ['A versão deste backup não é compatível com esta versão do Pinta.'],
    }
  }
  const assets: PintaAsset[] = []
  for (const raw of doc.assets) {
    // Cinturão extra do contrato "nunca lança": um registro que exploda no
    // decode vira descarte-com-aviso, sem derrubar o restauro inteiro.
    let decoded: PintaAsset | null = null
    try {
      decoded = sanitizePintaAsset(decodeAsset(raw))
    } catch {
      decoded = null
    }
    if (decoded) {
      assets.push(decoded)
    } else {
      const name =
        raw && typeof raw === 'object' && typeof (raw as { name?: unknown }).name === 'string'
          ? ((raw as { name: string }).name ?? '')
          : ''
      warnings.push(
        name
          ? `O desenho "${name}" estava corrompido e foi pulado.`
          : 'Um desenho corrompido foi pulado.',
      )
    }
  }
  return { assets, warnings }
}
