import type { PintaImageDerivation } from '@sistemazero/core/studio/pinta-image'
import {
  codeUsesPintaScenePlayer,
  PINTA_STUDIO_LEGACY_LIMITS,
} from '@sistemazero/core/studio/pinta-limits'
import type { PintaRegionalMarker } from '@sistemazero/core/studio/pinta-regional-marker'
import {
  type PintaScene,
  readPintaScene,
  sceneFitsStudio,
} from '@sistemazero/core/studio/pinta-scene'
import { courseModelDataUrl, isCourseModelStub } from './courseModels'
import { readPintaImageAssetMetadata } from './pintaImageAsset'
import {
  admittedRegionalMarker,
  assertRegionalProjectAssetProof,
  type PintaRegionalProjectAdmissions,
} from './pintaRegionalProjectAdmission'
import { hasRegionalPintaReference, UNSUPPORTED_PINTA_REGION } from './pintaRegionalReference'
import { validProMaterialPath } from './proAssetPaths'
import { MAX_ASSETS_COUNT, MAX_ASSETS_TOTAL_CHARS } from './projectAssetBudget'
import { ProjectDocumentError } from './projectDocumentGuards'
import {
  isScene3DAssetKind,
  isValidScene3DDataUrl,
  readScene3DDataMetadata,
  readScene3DPythonMetadata,
} from './scene3d/assets'
import { assertScene3DReferences } from './scene3d/referencias'

/** Uma animação nomeada de uma spritesheet (vinda do Pinta). */
export interface ProjectSpriteAnim {
  /** Nome escolhido no Pinta (ex.: `andar`, `pular`) — o rótulo do seletor. */
  name: string
  /** Índices row-major na folha INTEIRA (os mesmos que o runtime do Jogo 2D usa). */
  from: number
  to: number
  fps: number
  loop: boolean
}

/**
 * Caixa de colisão MEDIDA no desenho, em FRAÇÃO do quadro (0..1).
 *
 * Quem mede é o Pinta (só ele sabe onde tem pixel); aqui ela só viaja. Fração e
 * não pixel porque o mesmo desenho entra no jogo em qualquer tamanho.
 */
export interface ProjectSpriteHitbox {
  x: number
  y: number
  w: number
  h: number
}

/** Metadados de SPRITESHEET de um asset: geometria do quadro + animações nomeadas. */
export interface ProjectSpriteMeta {
  frameW: number
  frameH: number
  /** Logical rows per expression bank (normal, feliz, triste, bravo, surpreso). */
  faceRows?: number
  animations: ProjectSpriteAnim[]
  /** OMITIDA quando o desenho preenche o quadro (payload antigo byte-idêntico). */
  hitbox?: ProjectSpriteHitbox
}

/** Metadados de TILESET de um asset: tamanho do tile + tiles sólidos (colisão). */
export interface ProjectTilesetMeta {
  tileSize: number
  /** Índices de tile SÓLIDOS — subconjunto ordenado/deduplicado (colisão do mapa). */
  solid: number[]
  /**
   * Índices de tile PLATAFORMA (one-way: pisa por cima, atravessa por baixo).
   * OMITIDO quando vazio (payload antigo sem plataforma fica byte-idêntico).
   */
  platform?: number[]
}

/**
 * Folha de peças EMBUTIDA no metadado de MAPA — auto-contida de propósito: a
 * criança pode nunca ter enviado o tileset separado, e referência por nome a
 * outro asset quebraria com rename/exclusão.
 */
export interface ProjectTilemapTilesetMeta {
  /** `data:image/...` da folha de peças (teto próprio, menor que o do asset). */
  dataUrl: string
  width: number
  height: number
}

/**
 * Metadados de MAPA DE TILES de um asset (vindos do Pinta ou do fatiador de
 * upload): a grade jogável + a folha de peças embutida. Alimenta o bloco
 * "Criar mapa do meu desenho" — e, ao contrário de `sprite`/`tileset`, VAI ao
 * preview (via `__SZGAME_ASSET_META`), porque o runtime monta o mapa com ele.
 * O `dataUrl` do PRÓPRIO asset segue sendo o PNG achatado do mapa (miniatura).
 */
export interface ProjectTilemapMeta {
  /** Tamanho do tile na ARTE, em px (o runtime encaixa na tela sozinho). */
  tileSize: number
  cols: number
  rows: number
  /** MESMO formato do bloco clássico: células por espaço, linhas por `;`, `.` = vazio. */
  grid: string
  /** Índices de tile sólidos (colisão), deduplicados/ordenados. */
  solid: number[]
  /**
   * Índices de tile PLATAFORMA (one-way). OMITIDO quando vazio (retrocompat
   * byte-idêntica com payloads antigos sem plataforma).
   */
  platform?: number[]
  /**
   * Grade SÓ das camadas "da frente" (mesmo formato do `grid`), desenhada POR
   * CIMA dos sprites. OMITIDA quando o mapa não tem frente. O Jogo 2D Avançado
   * (gk) a usa na opção "frente" do "Desenhar o mapa".
   */
  frontGrid?: string
  tileset: ProjectTilemapTilesetMeta
}

/**
 * Asset embutido no projeto (Fase "Studio rico"). Imagens (e, no futuro, áudio)
 * que o aluno envia do computador ou escolhe da biblioteca. Guardadas como `data:`
 * URL — autossuficientes, offline, sem servidor; passam na CSP do preview
 * (`img-src data:`) e exportam no ZIP. Campo `Project.assets?` é OPCIONAL
 * (retrocompatível: projetos legados não têm).
 */
export interface ProjectAsset {
  regional?: PintaRegionalMarker
  /** Optional preserved URL from conversion or an imported binary file. */
  proPath?: string
  /** Explicit provenance, never inferred from the file extension. */
  license?: { name: string; attribution?: string; sourceUrl?: string }
  /** Estável (gerado no browser). Fallback de saneamento: o próprio `name`. */
  id: string
  /** Nome único amigável, kebab-case, referenciado pelos blocos (ex.: `heroi`). */
  name: string
  /**
   * Imagem (desenho/sprite), áudio (som/música importado) ou binário 3D:
   * `model3d` (modelo GLB) / `environment3d` (céu HDR). Os 3D são carregados
   * pelo runtime do Jogo 3D Avançado via `.parse()` (nunca por fetch — a rede
   * é bloqueada no preview). `font` (TTF/OTF) é só dos projetos Python: o
   * Raylib e o Pygame Zero abrem a fonte pelo caminho do arquivo.
   */
  kind: 'image' | 'audio' | 'model3d' | 'environment3d' | 'font' | 'scene3d' | 'scene3d-data'
  /** Compiler-owned physical terrain data; no generic binary uploads. */
  dado3d?: { papel: 'alturas' | 'buracos' }
  /** Generated source module; user edits are preserved on identical reimport. */
  cena3dPython?: { modulo: string }
  /**
   * `data:image/...;base64,...` (imagem), `data:audio/...;base64,...` (áudio) ou
   * `data:model|image/...;base64,...` (3D) — validado: o prefixo precisa casar
   * com o `kind` (ver `isValidAssetDataUrl`).
   */
  dataUrl: string
  /**
   * Nome do arquivo original (ex.: `nave.glb`). Só nos assets 3D e nas fontes, onde a
   * EXTENSÃO é sinal de tipo: `isValidAssetDataUrl` cruza extensão × MIME ×
   * assinatura binária, então um `.glb` com bytes de HDR é recusado.
   */
  originalFileName?: string
  width?: number
  height?: number
  /**
   * `lesson-art` (29/10/2026): o desenho que a criança fez num bloco de Pinta da aula, posto
   * pelo HOST nos materiais do jogo com o nome da vaga de arte (`docs/plans/2026-10-29-desenho-
   * da-crianca-no-jogo-design.md`). Volta a cada abertura do bloco, então fica fora da impressão
   * do conteúdo (como a biblioteca do curso) e o painel não deixa renomear nem apagar: o nome é
   * o da vaga, e quem muda o desenho é o Pinta da aula.
   */
  source: 'upload' | 'library' | 'lesson-art'
  /**
   * `microphone` (07/12/2026): o som que a criança gravou no gravador do Estúdio (as falas da
   * Cena Viva). Só em `kind: 'audio'`. A marca segue o som quando a criança o renomeia, e os
   * servidores recusam tornar público um projeto com ela (`core/studio/recorded-voice`).
   */
  capture?: 'microphone'
  /**
   * O desenho é um FUNDO (16/12/2026, "trazer um cenário" da Cena Viva): um fundo do Pinta
   * (papel `background`) ou o que a criança trouxe pelo + da fileira de Cenários. Só em imagem.
   * A Cena Viva o lista entre os cenários, não entre os personagens.
   */
  background?: true
  /** Quando veio da biblioteca embutida (starter pack) ou da pessoal (`personal:<id>`). */
  libId?: string
  /**
   * De qual app a criação veio quando `libId` é `personal:<id>`: `pinta` (desenho) ou
   * `molda` (modelo, céu ou TEXTURA). Decide qual editor o "✏️ Editar" do painel de
   * Imagens abre: a textura do Molda é uma imagem comum, mas não é um desenho do
   * Pinta. Legado sem o campo: o painel decide pelo registro da biblioteca pessoal,
   * depois pelos catálogos do Pinta e do Molda, e só o `kind` 3D cai em Molda; uma
   * imagem sem evidência fica SEM botão (e, quando os dois catálogos responderam sem
   * conhecê-la, o card pede nova importação). O painel só grava este campo com
   * evidência (registro ou catálogo) e com namespace pessoal, nunca pelo palpite do
   * `kind` (`components/assets/creationOrigin.ts`).
   */
  libOrigin?: 'pinta' | 'molda'
  /** Token de igualdade dos bytes copiados da biblioteca; nunca ordene entre aparelhos. */
  libRevision?: number
  /** Explicit portable image recipe, native-source provenance and captured PNG output. */
  pintaImage?: PintaImageDerivation
  /**
   * Metadados de SPRITESHEET vindos do Pinta (animações nomeadas com faixa de
   * quadros/fps). Alimenta o SELETOR de animação por nome no bloco "Animar sprite"
   * (sem ele a criança digita from/to à mão — fallback). Opcional: asset legado /
   * de upload / sem metadado não tem. Quadros, animações e caixa também vão ao preview.
   */
  sprite?: ProjectSpriteMeta
  /** Metadados de TILESET vindos do Pinta (tamanho + tiles sólidos) — seletor de sólidos. */
  tileset?: ProjectTilesetMeta
  /**
   * Metadados de MAPA DE TILES (grade + folha embutida). Diferente dos outros
   * metas, ESTE vai ao preview (`__SZGAME_ASSET_META`) — o bloco "Criar mapa do
   * meu desenho" monta o mapa inteiro a partir dele em runtime.
   */
  tilemapFront?: ProjectTilemapMeta
  scene?: PintaScene
  tilemap?: ProjectTilemapMeta
}

/** Teto defensivo de nome (a UI já normaliza; aqui é só anti-lixo). */
const MAX_ASSET_NAME_CHARS = 48
/**
 * Teto do `dataUrl` de UM asset (chars do data: URL). ~800 mil chars ≈ 580 KB de
 * binário após o inflar do base64 (a UI faz downscale/compressão antes; isto é a
 * cerca anti-inchaço do save/quota). Subido ~2x (2026-06) p/ projetos maiores.
 * ⚠️ Manter em sincronia com STUDIO_MAX_ASSET_CHARS do Pinta
 * (packages/pinta/src/components/editor/EditorScreen.tsx) — a ponte "Usar no
 * Estúdio" valida lá primeiro para dar a mensagem gentil; mudar aqui sem lá
 * faria o Pinta recusar o que o Estúdio aceitaria (ou vice-versa).
 */
const MAX_ASSET_DATA_URL_CHARS = PINTA_STUDIO_LEGACY_LIMITS.imageChars
/**
 * Teto do `dataUrl` de UM asset de ÁUDIO (som/música importado). ~7 mi chars ≈
 * 5 MB de binário — cobre efeitos curtos E uma música inteira. Bem maior que o
 * de imagem porque áudio não tem downscale (o arquivo entra como veio). Áudio
 * não passa pelo Pinta, então não há sincronia a manter.
 */
const MAX_AUDIO_DATA_URL_CHARS = 7_000_000
/**
 * Teto do `dataUrl` de UM binário 3D (modelo GLB / céu HDR). ~7 mi chars ≈ 5 MB,
 * o mesmo do áudio: um GLB de criança (poucos milhares de tris, textura embutida
 * pequena) cabe folgado, e o teto de IMAGEM (~580 KB) mataria qualquer modelo de
 * verdade. Com o orçamento total de ~24 MB dá p/ ~4 modelos por projeto.
 */
const MAX_MODEL3D_DATA_URL_CHARS = 7_000_000
/**
 * Teto do `dataUrl` de UMA fonte (~1,4 MB de binário). As fontes dos jogos (pixel,
 * título) têm de 20 a 400 KB; uma fonte com milhares de glifos não tem lugar aqui.
 */
const MAX_FONT_DATA_URL_CHARS = 2_000_000
/** Tetos do metadado (anti-DoS; o metadado NÃO conta na cota de `dataUrl`). */
const MAX_SPRITE_ANIMS = 32
const MAX_TILESET_SOLID = 64
const MAX_ANIM_NAME_CHARS = 48
/**
 * Tetos do metadado de MAPA. A folha embutida tem teto PRÓPRIO (menor que o do
 * asset): a folha máxima real do Pinta (64 peças × 32 px) fica bem abaixo;
 * 180k chars ≈ 131 KB de binário dá folga p/ vetor rasterizado.
 * ⚠️ Manter em sincronia com STUDIO_MAX_TILEMAP_SHEET_CHARS do Pinta
 * (packages/pinta/src/components/editor/EditorScreen.tsx — valida antes p/ dar
 * a mensagem gentil).
 */
const MAX_TILEMAP_SHEET_CHARS = PINTA_STUDIO_LEGACY_LIMITS.sheetChars
/** Grade 100×100 do Pinta ≈ 30–40k chars; 60k = folga. */
const MAX_TILEMAP_GRID_CHARS = PINTA_STUDIO_LEGACY_LIMITS.gridChars
/** Colunas/linhas do mapa (o Pinta capa em 100). */
const MAX_TILEMAP_DIM = PINTA_STUDIO_LEGACY_LIMITS.dimension

const ASSET_NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/
const ASSET_DATA_URL_PREFIX = 'data:image/'
const AUDIO_DATA_URL_PREFIX = 'data:audio/'
/**
 * Assets 3D: cada kind tem MIME, extensão e ASSINATURA binária próprios, e os
 * três precisam concordar (ver `isValidAssetDataUrl`). Um `.glb` com bytes de
 * HDR — ou um GLB versão 1, que o three não abre — é recusado na porta.
 * ⚠️ KTX2/Draco ficam de FORA de propósito: o transcoder é WebAssembly e a CSP
 * do preview não tem `wasm-unsafe-eval` (decisão de segurança infantil), então
 * seriam assets que VALIDAM mas nunca CARREGAM.
 */
const ASSET_3D_SPECS = {
  model3d: { mime: 'data:model/gltf-binary', ext: '.glb' },
  environment3d: { mime: 'data:image/vnd.radiance', ext: '.hdr' },
} as const

type Asset3DKind = keyof typeof ASSET_3D_SPECS

function isAsset3DKind(value: unknown): value is Asset3DKind {
  return value === 'model3d' || value === 'environment3d'
}

/** Decodifica só o COMEÇO do base64 (o header basta p/ a assinatura). */
export function dataUrlHeadBytes(value: string, count: number): Uint8Array | null {
  const comma = value.indexOf(',')
  if (comma < 0) return null
  // 4 chars de base64 = 3 bytes; pega com folga e corta depois.
  const chunk = value.slice(comma + 1, comma + 1 + Math.ceil(count / 3) * 4 + 4)
  try {
    const bin = atob(chunk)
    const n = Math.min(count, bin.length)
    const out = new Uint8Array(n)
    for (let i = 0; i < n; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

function startsWithBytes(bytes: Uint8Array, sig: readonly number[]): boolean {
  if (bytes.length < sig.length) return false
  for (let i = 0; i < sig.length; i++) if (bytes[i] !== sig[i]) return false
  return true
}

/** `glTF` + versão 2 em uint32 LE. Versão 1 é recusada (o three não abre). */
export function isGlbV2(bytes: Uint8Array): boolean {
  if (!startsWithBytes(bytes, [0x67, 0x6c, 0x54, 0x46])) return false
  if (bytes.length < 8) return false
  const b0 = bytes[4] ?? 0
  const b1 = bytes[5] ?? 0
  const b2 = bytes[6] ?? 0
  const b3 = bytes[7] ?? 0
  return (b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) === 2
}

/** `#?RADIANCE` (assinatura do .hdr). */
function isRadianceHdr(bytes: Uint8Array): boolean {
  return startsWithBytes(bytes, [0x23, 0x3f, 0x52, 0x41, 0x44, 0x49, 0x41, 0x4e, 0x43, 0x45])
}

function hasValid3DSignature(kind: Asset3DKind, value: string): boolean {
  const bytes = dataUrlHeadBytes(value, 16)
  if (!bytes) return false
  return kind === 'model3d' ? isGlbV2(bytes) : isRadianceHdr(bytes)
}

/**
 * Fontes: a extensão do arquivo decide o MIME, e os bytes precisam ser de uma fonte
 * sfnt. `00 01 00 00` e `true` são contornos TrueType, `OTTO` é CFF; as duas
 * extensões aceitam as três assinaturas, porque há `.otf` com contornos TrueType.
 * WOFF/WOFF2 ficam de fora: o raylib do computador não abre esses formatos.
 */
const FONT_SPECS: Readonly<Record<string, string>> = {
  '.ttf': 'data:font/ttf',
  '.otf': 'data:font/otf',
}

function fontMimeFor(fileName: string): string | undefined {
  const dot = fileName.lastIndexOf('.')
  return dot < 0 ? undefined : FONT_SPECS[fileName.slice(dot).toLowerCase()]
}

function isSfntFont(value: string): boolean {
  const bytes = dataUrlHeadBytes(value, 4)
  if (!bytes) return false
  return (
    startsWithBytes(bytes, [0x00, 0x01, 0x00, 0x00]) ||
    startsWithBytes(bytes, [0x74, 0x72, 0x75, 0x65]) ||
    startsWithBytes(bytes, [0x4f, 0x54, 0x54, 0x4f])
  )
}

function toPositiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : null
}
function toNonNegativeInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null
}

/**
 * Valida/normaliza os metadados de SPRITESHEET de um asset (vindos do Pinta ou de
 * um Project não confiável). Metadado inválido → `undefined` (o asset NUNCA cai por
 * causa dele; o seletor cai no fallback manual). Exportado p/ o Studio ser o dono
 * do formato — a biblioteca pessoal reusa este mesmo portão.
 */
export function sanitizeSpriteMeta(raw: unknown): ProjectSpriteMeta | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const frameW = toPositiveInt(r.frameW)
  const frameH = toPositiveInt(r.frameH)
  if (frameW === null || frameH === null || !Array.isArray(r.animations)) return undefined
  const animations: ProjectSpriteAnim[] = []
  const seen = new Set<string>()
  for (const item of r.animations) {
    if (animations.length >= MAX_SPRITE_ANIMS) break
    if (!item || typeof item !== 'object') continue
    const a = item as Record<string, unknown>
    const name = typeof a.name === 'string' ? a.name.trim().slice(0, MAX_ANIM_NAME_CHARS) : ''
    if (!name || seen.has(name)) continue
    const from = toNonNegativeInt(a.from)
    const to = toNonNegativeInt(a.to)
    const fps = toPositiveInt(a.fps)
    if (from === null || to === null || fps === null || to < from) continue
    seen.add(name)
    animations.push({ name, from, to, fps, loop: a.loop === true })
  }
  if (animations.length === 0 && !toPositiveInt(r.faceRows)) return undefined
  const hitbox = sanitizeSpriteHitbox(r.hitbox)
  const faceRows = toPositiveInt(r.faceRows)
  return {
    frameW,
    frameH,
    animations,
    ...(faceRows ? { faceRows } : {}),
    ...(hitbox ? { hitbox } : {}),
  }
}

/**
 * A caixa tem que CABER no quadro e ter área. Fora disso ela vira `undefined` e
 * o sprite volta a colidir pelo retângulo inteiro — degradar é sempre melhor que
 * uma caixa torta que ninguém consegue explicar para a criança.
 */
function sanitizeSpriteHitbox(raw: unknown): ProjectSpriteHitbox | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const num = (value: unknown): number | null =>
    typeof value === 'number' && Number.isFinite(value) ? value : null
  const x = num(r.x)
  const y = num(r.y)
  const w = num(r.w)
  const h = num(r.h)
  if (x === null || y === null || w === null || h === null) return undefined
  if (x < 0 || y < 0 || w <= 0 || h <= 0) return undefined
  if (x + w > 1 || y + h > 1) return undefined
  // Quadro inteiro não é caixa: some para o payload ficar igual ao de antes.
  if (x === 0 && y === 0 && w === 1 && h === 1) return undefined
  return { x, y, w, h }
}

/**
 * Valida/normaliza os metadados de TILESET de um asset. `undefined` se não houver
 * tamanho de tile válido; `solid` vazio é VÁLIDO (tileset sem colisão). Índices
 * deduplicados/ordenados, capados. Exportado (a biblioteca pessoal reusa).
 */
/** Índices não-negativos, deduplicados, capados (dedupe opcional contra `exclude`). */
function sanitizeTileIndexList(raw: unknown, exclude?: Set<number>): number[] {
  const set = new Set<number>()
  for (const value of Array.isArray(raw) ? raw : []) {
    if (set.size >= MAX_TILESET_SOLID) break
    const n = toNonNegativeInt(value)
    if (n !== null && !exclude?.has(n)) set.add(n)
  }
  return [...set].sort((a, b) => a - b)
}

export function sanitizeTilesetMeta(raw: unknown): ProjectTilesetMeta | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const tileSize = toPositiveInt(r.tileSize)
  if (tileSize === null) return undefined
  const solid = sanitizeTileIndexList(r.solid)
  // Plataforma exclui os já-sólidos (sólido vence) e some quando vazia.
  const platform = sanitizeTileIndexList(r.platform, new Set(solid))
  return { tileSize, solid, ...(platform.length ? { platform } : {}) }
}

/**
 * Valida/normaliza os metadados de MAPA DE TILES. Tudo-ou-nada: sem grade OU sem
 * folha embutida válida → `undefined` (o asset segue vivo como imagem comum; o
 * bloco "Criar mapa do meu desenho" simplesmente não o lista). NÃO valida a
 * consistência grade×cols×rows — o `parseGrid` do runtime é tolerante por
 * construção. Exportado (biblioteca pessoal e projectStore reusam).
 */
export function sanitizeTilemapMeta(raw: unknown): ProjectTilemapMeta | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const tileSize = toPositiveInt(r.tileSize)
  const cols = toPositiveInt(r.cols)
  const rows = toPositiveInt(r.rows)
  if (tileSize === null || cols === null || rows === null) return undefined
  if (cols > MAX_TILEMAP_DIM || rows > MAX_TILEMAP_DIM) return undefined
  const grid = typeof r.grid === 'string' ? r.grid.trim() : ''
  if (!grid || grid.length > MAX_TILEMAP_GRID_CHARS) return undefined
  const ts = r.tileset
  if (!ts || typeof ts !== 'object' || Array.isArray(ts)) return undefined
  const t = ts as Record<string, unknown>
  const sheetUrl = t.dataUrl
  if (
    typeof sheetUrl !== 'string' ||
    !sheetUrl.startsWith(ASSET_DATA_URL_PREFIX) ||
    sheetUrl.length > MAX_TILEMAP_SHEET_CHARS
  ) {
    return undefined
  }
  const sheetW = toPositiveInt(t.width)
  const sheetH = toPositiveInt(t.height)
  if (sheetW === null || sheetH === null) return undefined
  const solid = sanitizeTileIndexList(r.solid)
  const platform = sanitizeTileIndexList(r.platform, new Set(solid))
  // Grade da frente (opcional): mesma régua do `grid`; OMITIDA quando ausente,
  // grande demais OU sem nenhuma peça (só '.'/espaços) — retrocompat byte-idêntica.
  const rawFront = typeof r.frontGrid === 'string' ? r.frontGrid.trim() : ''
  const frontGrid =
    rawFront && rawFront.length <= MAX_TILEMAP_GRID_CHARS && /[^\s.;]/.test(rawFront)
      ? rawFront
      : ''
  return {
    tileSize,
    cols,
    rows,
    grid,
    solid,
    ...(platform.length ? { platform } : {}),
    ...(frontGrid ? { frontGrid } : {}),
    tileset: { dataUrl: sheetUrl, width: sheetW, height: sheetH },
  }
}

/**
 * Normaliza um nome de asset para kebab-case ASCII, único e referenciável pelos
 * blocos: minúsculas, sem acento, espaços/underscores → hífen, sem barra. `null`
 * se sobrar vazio ou exceder o teto. (`herói do mar` → `heroi-do-mar`.)
 */
export function normalizeAssetName(input: string): string | null {
  const trimmed = input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove diacríticos (herói → heroi)
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (!trimmed || trimmed.length > MAX_ASSET_NAME_CHARS) return null
  return ASSET_NAME_PATTERN.test(trimmed) ? trimmed : null
}

/**
 * `data:` URL de imagem, áudio ou binário 3D dentro do teto do seu tipo. Recusa
 * qualquer outro esquema. `kind` opcional: `'image'`/`'audio'` exige aquele
 * prefixo; ausente aceita imagem OU áudio (cada um no seu teto).
 *
 * Para os kinds 3D (`model3d`/`environment3d`) e a `font` a validação é TRI-MODAL e o
 * `fileName` é OBRIGATÓRIO: extensão × MIME × assinatura binária precisam
 * concordar. É o que impede um `.glb` com bytes de HDR — ou um GLB versão 1,
 * que o three não abre — de entrar no projeto e só explodir no runtime.
 */
export function isValidAssetDataUrl(
  value: unknown,
  kind?: ProjectAsset['kind'],
  fileName?: string,
  dataLimits: ProjectAssetDataLimits = PROJECT_ASSET_LIMITS,
): value is string {
  if (typeof value !== 'string') return false
  if (isScene3DAssetKind(kind)) return isValidScene3DDataUrl(value, kind, fileName)
  if (kind === 'font') {
    if (value.length > MAX_FONT_DATA_URL_CHARS || typeof fileName !== 'string') return false
    const mime = fontMimeFor(fileName)
    if (!mime || (!value.startsWith(`${mime};`) && !value.startsWith(`${mime},`))) return false
    return isSfntFont(value)
  }
  if (isAsset3DKind(kind)) {
    const spec = ASSET_3D_SPECS[kind]
    if (value.length > MAX_MODEL3D_DATA_URL_CHARS) return false
    if (!value.startsWith(`${spec.mime};`) && !value.startsWith(`${spec.mime},`)) return false
    if (typeof fileName !== 'string' || !fileName.toLowerCase().endsWith(spec.ext)) return false
    return hasValid3DSignature(kind, value)
  }
  const isImage = value.startsWith(ASSET_DATA_URL_PREFIX)
  const isAudio = value.startsWith(AUDIO_DATA_URL_PREFIX)
  if (kind === 'image') return isImage && value.length <= dataLimits.maxAssetDataUrlChars
  if (kind === 'audio') return isAudio && value.length <= dataLimits.maxAudioDataUrlChars
  if (isImage) return value.length <= dataLimits.maxAssetDataUrlChars
  if (isAudio) return value.length <= dataLimits.maxAudioDataUrlChars
  return false
}

/** Detached, bounded attribution shared by import and material insertion. */
export function sanitizeProjectAssetLicense(value: unknown): ProjectAsset['license'] {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !('name' in value) ||
    typeof value.name !== 'string' ||
    value.name.length === 0 ||
    value.name.length > 120
  )
    return undefined
  const license: NonNullable<ProjectAsset['license']> = { name: value.name }
  if (
    'attribution' in value &&
    typeof value.attribution === 'string' &&
    value.attribution.length <= 600
  )
    license.attribution = value.attribution
  if (
    'sourceUrl' in value &&
    typeof value.sourceUrl === 'string' &&
    value.sourceUrl.length <= 1000 &&
    /^https?:\/\//.test(value.sourceUrl)
  )
    license.sourceUrl = value.sourceUrl
  return license
}

/**
 * Valida/normaliza `assets` vindos de um Project não confiável (disco, host,
 * import). Descarta asset com `dataUrl` inválido (prefixo `data:image/`/`data:audio/`
 * que não casa com o `kind`, ou fora do teto) ou nome inválido em vez de quebrar;
 * deduplica por nome e respeita o orçamento total e o teto de quantidade. Retorna
 * sempre um array (vazio se nada válido).
 */
export function sanitizeProjectAssets(
  raw: unknown,
  options: {
    materialPath?: (path: unknown, kind?: ProjectAsset['kind']) => path is string
    dataLimits?: ProjectAssetDataLimits
    regionalMaterials?: PintaRegionalProjectAdmissions
    /** Recebe os avisos do que foi deixado de fora sem derrubar o material (hoje, a cena). */
    warnings?: string[]
  } = {},
): ProjectAsset[] {
  if (options.regionalMaterials) assertRegionalProjectAssetProof(raw, options.regionalMaterials)
  if (!Array.isArray(raw)) return []
  const materialPath = options.materialPath ?? validProMaterialPath
  const dataLimits = options.dataLimits ?? PROJECT_ASSET_LIMITS
  const out: ProjectAsset[] = []
  const seenNames = new Set<string>()
  let totalChars = 0
  for (const item of raw) {
    if (out.length >= MAX_ASSETS_COUNT) break
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const a = item as Record<string, unknown>
    const regional = hasRegionalPintaReference(a)
      ? admittedRegionalMarker(a, options.regionalMaterials)
      : undefined
    if (!regional && hasRegionalPintaReference(a))
      throw new ProjectDocumentError('invalid-document', UNSUPPORTED_PINTA_REGION)
    const pintaImage = readPintaImageAssetMetadata(a)
    if (
      a.kind !== 'image' &&
      a.kind !== 'audio' &&
      a.kind !== 'font' &&
      !isAsset3DKind(a.kind) &&
      !isScene3DAssetKind(a.kind)
    )
      continue
    const kind: ProjectAsset['kind'] = a.kind
    // 3D: a validação cruza extensão × MIME × assinatura, então o nome do
    // arquivo original faz parte do contrato (sem ele o asset é descartado).
    const fileName = typeof a.originalFileName === 'string' ? a.originalFileName : undefined
    // Imagens de uma cena do Molda (textura, céu 360°, mapa de alturas) vêm com o pacote e o
    // orçamento da cena; o teto de 800 mil caracteres das imagens soltas de projetos JavaScript
    // recusava um céu 2048×1024 e o projeto inteiro falhava ao guardar.
    const daCena =
      kind === 'image' &&
      a.source === 'library' &&
      typeof a.libId === 'string' &&
      a.libId.startsWith('cenario-recurso:')
    const limites = daCena
      ? {
          ...dataLimits,
          maxAssetDataUrlChars: Math.max(
            dataLimits.maxAssetDataUrlChars,
            MAX_MODEL3D_DATA_URL_CHARS,
          ),
        }
      : dataLimits
    if (!isValidAssetDataUrl(a.dataUrl, kind, fileName, limites)) continue
    const name = typeof a.name === 'string' ? normalizeAssetName(a.name) : null
    if (!name || seenNames.has(name)) continue
    if (totalChars + a.dataUrl.length > dataLimits.maxAssetsTotalChars) continue
    const source: ProjectAsset['source'] =
      a.source === 'library' || a.source === 'lesson-art' ? a.source : 'upload'
    const asset: ProjectAsset = {
      id: typeof a.id === 'string' && a.id.trim() ? a.id.slice(0, 64) : name,
      name,
      kind,
      dataUrl: a.dataUrl,
      source,
      // A marca da fala gravada (só em som): é o único sinal da voz da criança que o servidor lê.
      ...(kind === 'audio' && a.capture === 'microphone' ? { capture: 'microphone' as const } : {}),
      ...(kind === 'image' && a.background === true ? { background: true as const } : {}),
      ...(pintaImage ? { pintaImage } : {}),
      ...(regional ? { regional } : {}),
    }
    if (materialPath(a.proPath, kind)) asset.proPath = a.proPath
    if (kind === 'scene3d-data') {
      const meta = readScene3DDataMetadata(a.dado3d)
      if (!meta) continue
      asset.dado3d = meta
    }
    if (a.cena3dPython !== undefined) {
      const meta = readScene3DPythonMetadata(a.cena3dPython)
      if (kind !== 'scene3d' || !meta) continue
      asset.cena3dPython = meta
    }
    const license = sanitizeProjectAssetLicense(a.license)
    if (license) asset.license = license
    if (fileName && (isAsset3DKind(kind) || kind === 'font' || isScene3DAssetKind(kind)))
      asset.originalFileName = fileName.slice(0, 128)
    if (typeof a.width === 'number' && Number.isFinite(a.width) && a.width > 0) {
      asset.width = Math.floor(a.width)
    }
    if (typeof a.height === 'number' && Number.isFinite(a.height) && a.height > 0) {
      asset.height = Math.floor(a.height)
    }
    if (source === 'library' && typeof a.libId === 'string' && a.libId.trim()) {
      asset.libId = a.libId.slice(0, 128)
      if (a.libOrigin === 'pinta' || a.libOrigin === 'molda') asset.libOrigin = a.libOrigin
      if (
        typeof a.libRevision === 'number' &&
        Number.isFinite(a.libRevision) &&
        a.libRevision > 0
      ) {
        asset.libRevision = Math.round(a.libRevision)
      }
    }
    // Metadado do Pinta (animações/tiles) — opcional; inválido é DESCARTADO sem
    // derrubar o asset. Não entra na cota de `dataUrl` (tetos próprios por campo).
    const sprite = sanitizeSpriteMeta(a.sprite)
    if (sprite) asset.sprite = sprite
    const tileset = sanitizeTilesetMeta(a.tileset)
    if (tileset) asset.tileset = tileset
    const tilemap = sanitizeTilemapMeta(a.tilemap)
    if (tilemap) asset.tilemap = tilemap
    const front = sanitizeTilemapMeta(a.tilemapFront)
    if (front) asset.tilemapFront = front
    const scene = sanitizeSceneMeta(a.scene)
    if (scene) {
      // A cena conta no orçamento, igual à escrita (`projectAssetBudgetChars`). Se ela não
      // cabe, sai SÓ a cena: a imagem, que cabe, fica, e a criança é avisada.
      const sceneChars = JSON.stringify(scene).length
      if (totalChars + a.dataUrl.length + sceneChars > dataLimits.maxAssetsTotalChars) {
        const warning = `O cenário do desenho "${name}" não coube neste projeto e ficou de fora. A imagem foi mantida.`
        options.warnings?.push(warning)
        console.warn(warning)
      } else {
        asset.scene = scene
        totalChars += sceneChars
      }
    }
    seenNames.add(name)
    totalChars += a.dataUrl.length
    out.push(asset)
  }
  assertScene3DReferences(out)
  return out
}

/**
 * Quanto um material pesa no orçamento total do projeto: os bytes dele e a cena do Pinta,
 * que pode passar de 2 milhões de caracteres. Fonte única para a escrita (store, varredura
 * dos desenhos) e para a leitura: o que a escrita aceita, a leitura não descarta.
 */
export function projectAssetBudgetChars(asset: { dataUrl: string; scene?: unknown }): number {
  return asset.dataUrl.length + (asset.scene ? JSON.stringify(asset.scene).length : 0)
}

/**
 * Manifesto `nome → dataUrl` consumido pelo preview (semeado em
 * `window.__SZGAME_ASSETS`) e pelo runtime do game-2d. Tolerante: ignora entradas
 * malformadas. Reusado pelos 3 call sites de `buildPreviewDoc` + o PreviewIframe.
 */
export function assetManifest(
  assets: readonly ProjectAsset[] | undefined | null,
  regionalMaterials?: PintaRegionalProjectAdmissions,
): Record<string, string> {
  const out: Record<string, string> = Object.create(null)
  if (!assets) return out
  if (regionalMaterials) assertRegionalProjectAssetProof(assets, regionalMaterials)
  for (const a of assets) {
    if (hasRegionalPintaReference(a) && !regionalMaterials)
      throw new ProjectDocumentError('invalid-document', UNSUPPORTED_PINTA_REGION)
    if (a && a.kind === 'image' && typeof a.name === 'string' && typeof a.dataUrl === 'string') {
      out[a.name] = a.dataUrl
    }
  }
  return out
}

/**
 * Manifesto `nome → dataUrl` só dos assets de ÁUDIO — irmão do `assetManifest`,
 * semeado no preview em `window.__SZGAME_SOUNDS` (separado das imagens). O runtime
 * toca com `new Audio(dataUrl)` (a CSP libera `media-src data:`).
 */
export function soundManifest(
  assets: readonly ProjectAsset[] | undefined | null,
): Record<string, string> {
  const out: Record<string, string> = Object.create(null)
  if (!assets) return out
  for (const a of assets) {
    if (a && a.kind === 'audio' && typeof a.name === 'string' && typeof a.dataUrl === 'string') {
      out[a.name] = a.dataUrl
    }
  }
  return out
}

/** Uma entrada do manifesto 3D: o binário + o tipo e o nome de arquivo confiáveis. */
export interface Asset3DManifestEntry {
  kind: Asset3DKind
  dataUrl: string
  fileName: string
}

/**
 * Manifesto `nome → { kind, dataUrl, fileName }` só dos binários 3D (modelo GLB /
 * céu HDR) — irmão do `assetManifest`/`soundManifest`, semeado no preview em
 * `window.__SZGAME_ASSETS_3D`. Leva o `kind` e o `fileName` junto porque o runtime
 * precisa escolher o loader certo (GLTFLoader × RGBELoader), e ambos são
 * carregados por `.parse()` de um ArrayBuffer — NUNCA por fetch (a rede é
 * bloqueada no preview).
 */
export function asset3DManifest(
  assets: readonly ProjectAsset[] | undefined | null,
): Record<string, Asset3DManifestEntry> {
  const out: Record<string, Asset3DManifestEntry> = Object.create(null)
  if (!assets) return out
  for (const a of assets) {
    if (!a || !isAsset3DKind(a.kind)) continue
    if (typeof a.name !== 'string' || typeof a.dataUrl !== 'string') continue
    if (typeof a.originalFileName !== 'string') continue
    // Modelo da biblioteca dos cursos já carregado (`preloadCourseModels`): o arquivo de
    // verdade no lugar do GLB mínimo que o projeto guarda.
    const resolvedModel = courseModelDataUrl(a)
    if (!resolvedModel && isCourseModelStub(a)) continue
    const dataUrl = resolvedModel ?? a.dataUrl
    out[a.name] = { kind: a.kind, dataUrl, fileName: a.originalFileName }
  }
  return out
}

/**
 * Manifesto `nome → metadados de preview` — irmão do `assetManifest`, mas só com
 * o que o runtime precisa: mapa, caixa de colisão e animações nomeadas. Semeado em `window.__SZGAME_ASSET_META`
 * pelos mesmos call sites. Só entra asset com meta presente (objeto vazio = nada
 * a injetar; o assetsBridge emite saída byte-idêntica à de antes).
 *
 * A CENA do Pinta (até 2,1 milhões de caracteres) só viaja quando o código do jogo usa um
 * bloco de cenário: é a mesma pergunta que escolhe o motor (`codeUsesPintaScenePlayer`), feita
 * ao MESMO contexto (`extensionBootstrapContext`). Sem contexto (chamador antigo, teste) a
 * cena vai: é o lado seguro. Quando ela fica de fora, vai só o sinal `hasScene`, para o
 * bloco antigo de mapa dizer à criança que aquele desenho é um cenário.
 *
 * `tilemapFront` não viaja: nenhum motor o lê (a frente do cenário é lida da própria cena) e
 * a folha repetida custava até 180 mil caracteres por documento.
 */
export function assetMetaManifest(
  assets: readonly ProjectAsset[] | undefined | null,
  context?: { code: string },
  regionalMaterials?: PintaRegionalProjectAdmissions,
): Record<string, ProjectAssetPreviewMeta> {
  const out: Record<string, ProjectAssetPreviewMeta> = {}
  if (!assets) return out
  if (regionalMaterials) assertRegionalProjectAssetProof(assets, regionalMaterials)
  const sendScene = !context || codeUsesPintaScenePlayer(context.code)
  for (const a of assets) {
    if (hasRegionalPintaReference(a)) {
      if (!regionalMaterials)
        throw new ProjectDocumentError('invalid-document', UNSUPPORTED_PINTA_REGION)
      out[a.name] = { hasScene: true }
      continue
    }
    if (a?.kind !== 'image' || typeof a.name !== 'string') continue
    const hitbox = a.sprite?.hitbox
    // Named animation is resolved by the engine, so its geometry travels with it.
    const sprite = a.sprite?.animations.length || a.sprite?.faceRows ? a.sprite : undefined
    if (!a.tilemap && !a.scene && !hitbox && !sprite) continue
    out[a.name] = {
      ...(a.tilemap ? { tilemap: a.tilemap } : {}),
      ...(a.scene ? (sendScene ? { scene: a.scene } : { hasScene: true as const }) : {}),
      ...(hitbox ? { hitbox } : {}),
      ...(sprite ? { sprite } : {}),
    }
  }
  return out
}

/** O que de fato viaja no `window.__SZGAME_ASSET_META` (mapa, cena e/ou caixa). */
export interface ProjectAssetPreviewMeta {
  scene?: PintaScene
  /** O desenho tem cena, mas este jogo não usa bloco de cenário: a cena ficou de fora. */
  hasScene?: true
  tilemap?: ProjectTilemapMeta
  hitbox?: ProjectSpriteHitbox
  sprite?: ProjectSpriteMeta
}

/** Limites públicos dos assets — a UI lê para validar upload e mostrar avisos. */
export interface ProjectAssetDataLimits {
  maxAssetDataUrlChars: number
  maxAudioDataUrlChars: number
  maxAssetsTotalChars: number
}
export const PROJECT_ASSET_LIMITS = {
  maxAssetDataUrlChars: MAX_ASSET_DATA_URL_CHARS,
  maxAudioDataUrlChars: MAX_AUDIO_DATA_URL_CHARS,
  maxModel3DDataUrlChars: MAX_MODEL3D_DATA_URL_CHARS,
  maxAssetsTotalChars: MAX_ASSETS_TOTAL_CHARS,
  maxAssetsCount: MAX_ASSETS_COUNT,
  maxAssetNameChars: MAX_ASSET_NAME_CHARS,
  maxTilemapSheetChars: MAX_TILEMAP_SHEET_CHARS,
  maxTilemapGridChars: MAX_TILEMAP_GRID_CHARS,
  maxTilemapDim: MAX_TILEMAP_DIM,
} as const

export function sanitizeSceneMeta(raw: unknown): PintaScene | undefined {
  const scene = readPintaScene(raw)
  return scene &&
    sceneFitsStudio(scene) &&
    [...scene.tilesets, ...(scene.art ?? [])].every((a) => isValidAssetDataUrl(a.image, 'image'))
    ? scene
    : undefined
}
