/**
 * O desenho em PIXEL de cada faixa (`FAIXA_NO_PIXEL`, 17/12/2026, plano §3): os dados e as contas da
 * casca `FaiscaPixelEditor`, sem React. Que ferramentas cada faixa mostra (com o nome e a letra do
 * dicionário comum), quantos quadros, que cores, e o trabalho que a faixa grava no documento de pixel
 * (plano, conferências do "Conferir no jogo" e o trabalho do Arquiteto), e as contas do Visionário
 * (custo medido e as cinzas do protótipo).
 *
 * ⭐ A faixa é comparada pelo NOME exato (nunca `creatorBandLayout`). Cada faixa leva o que a de
 * baixo tem e acrescenta (`faixaChega`).
 * ⚠️ O trabalho (plano, `checks`, `arquiteto`) só é gravado com `FAIXA_NO_PIXEL.liga` (passo B); a
 * casca só existe com o interruptor ligado, e `comTrabalhoNoPixel` também confere.
 */
import { pintaContentFingerprint } from '@sistemazero/core/creations'
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoDecisao,
  type ArquitetoWork,
  withoutArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  INVENTOR_WORK_LIMITS,
  type InventorCheckId,
  type InventorChecks,
  type InventorPlanPart,
  withoutInventorWork,
} from '@sistemazero/core/creations/inventor-work'
import { FAIXA_NO_PIXEL } from '@sistemazero/core/creations/named-versions'
import { withoutVisionarioWork } from '@sistemazero/core/creations/visionario-work'
import {
  PINTA_PIXEL_TOOL_NAMES,
  type PintaPixelToolNameId,
} from '@sistemazero/core/creator-tools/tool-names'
import { pintaAssetToWire } from '../../../../assets/wire'
import { type ActiveFrameRef, activeCelsOf } from '../../../../core/assetEdit'
import { newId } from '../../../../core/id'
import { TRANSPARENT_INDEX } from '../../../../core/palette'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import { PINTA_LIMITS } from '../../../../core/projectConfig'
import { assetToJson } from '../../../../export/assetJson'
import { flattenCels } from '../../../../pixel/layers'
import { paintedBounds, type SelectionRect } from '../../../../pixel/selection'
import type { FaixaDoEditor } from '../faiscaEditor'

export type FaixaDoPixel = FaixaDoEditor

const ORDEM: readonly FaixaDoPixel[] = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
]

/** A faixa `band` já tem o que começa na faixa `desde`? (cada degrau leva o de baixo) */
export function faixaChega(band: FaixaDoPixel, desde: FaixaDoPixel): boolean {
  return ORDEM.indexOf(band) >= ORDEM.indexOf(desde)
}

/**
 * As ferramentas de cada faixa, na ordem do trilho (plano §3). Faísca: Lápis (grosso), Apagar e
 * Balde. Explorador: + Linha, Retângulo, Círculo e Pegar cor. Construtor: + Escolher (e mover).
 * Inventor, Arquiteto e Visionário: + Trocar cor (o Visionário acrescenta painéis, não ferramentas).
 */
export const PIXEL_TOOLS_DA_FAIXA: Readonly<Record<FaixaDoPixel, readonly PintaPixelToolNameId[]>> =
  {
    faisca: ['pencil', 'eraser', 'fill'],
    explorador: ['pencil', 'eraser', 'fill', 'line', 'rect', 'ellipse', 'picker'],
    construtor: ['pencil', 'eraser', 'fill', 'line', 'rect', 'ellipse', 'picker', 'select'],
    inventor: [
      'pencil',
      'eraser',
      'fill',
      'line',
      'rect',
      'ellipse',
      'picker',
      'select',
      'recolor',
    ],
    arquiteto: [
      'pencil',
      'eraser',
      'fill',
      'line',
      'rect',
      'ellipse',
      'picker',
      'select',
      'recolor',
    ],
    visionario: [
      'pencil',
      'eraser',
      'fill',
      'line',
      'rect',
      'ellipse',
      'picker',
      'select',
      'recolor',
    ],
  }

export interface PixelToolDaFaixa {
  id: PintaPixelToolNameId
  /** O nome comum (nunca renomeado por faixa). */
  nome: string
  /** A letra comum do atalho. */
  tecla: string
}

/**
 * As ferramentas que a faixa mostra, já sem as que a aula não liberou (somem, nunca com cadeado).
 * Nome e letra do dicionário comum (`PINTA_PIXEL_TOOL_NAMES`).
 */
export function ferramentasDoPixel(
  band: FaixaDoPixel,
  liberada: (id: string) => boolean = () => true,
): PixelToolDaFaixa[] {
  return PIXEL_TOOLS_DA_FAIXA[band]
    .filter((id) => liberada(id))
    .map((id) => ({ id, ...PINTA_PIXEL_TOOL_NAMES[id] }))
}

/** Os alternadores e as ações da folha de cada faixa (ids da curadoria do pixel). */
export type AjusteDoPixel = 'grid' | 'mirror' | 'filled' | 'flipH' | 'flipV' | 'rotate'

export function ajustesDoPixel(
  band: FaixaDoPixel,
  liberada: (id: string) => boolean = () => true,
): AjusteDoPixel[] {
  const todos: AjusteDoPixel[] = ['grid']
  if (faixaChega(band, 'explorador')) todos.push('mirror', 'filled')
  if (faixaChega(band, 'inventor')) todos.push('flipH', 'flipV', 'rotate')
  return todos.filter((id) => liberada(id))
}

/**
 * Quantos quadros por animação cada faixa usa (o personagem; o cenário não tem quadros). A Faísca
 * não anima. Nunca acima do teto do formato (`PINTA_LIMITS.maxFramesPerAnimation`).
 */
export function quadrosMaxDoPixel(band: FaixaDoPixel): number {
  const porFaixa: Record<FaixaDoPixel, number> = {
    faisca: 0,
    explorador: 4,
    construtor: 8,
    inventor: 12,
    arquiteto: 12,
    visionario: 12,
  }
  return Math.min(porFaixa[band], PINTA_LIMITS.maxFramesPerAnimation)
}

/** O teto das camadas é o do formato (`PINTA_LIMITS.maxPixelLayers`); a tela não sobe. */
export const PIXEL_CAMADAS_MAX = PINTA_LIMITS.maxPixelLayers

/** O "Lápis grosso" da Faísca: o traço de 2 quadradinhos (a régua da sessão vai de 1 a 3). */
export const FAISCA_PIXEL_GROSSURA = 2
/** A Faísca vê 9 cores (as primeiras da paleta do desenho, sem o transparente). */
export const FAISCA_PIXEL_CORES = 9

/** Os índices de paleta que a faixa mostra: as cores de verdade (sem o transparente e o vazio). */
export function coresDaFaixa(colors: readonly string[], band: FaixaDoPixel): number[] {
  const indices: number[] = []
  colors.forEach((hex, index) => {
    if (index !== TRANSPARENT_INDEX && hex) indices.push(index)
  })
  return band === 'faisca' ? indices.slice(0, FAISCA_PIXEL_CORES) : indices
}

// ── O desenho de agora ────────────────────────────────────────────────────────

/** O quadro de agora com as camadas visíveis achatadas (`null` sem nada visível). */
export function desenhoDoQuadro(asset: PixelLayeredAsset, ref: ActiveFrameRef): PintaBitmap | null {
  const cels = activeCelsOf(asset, ref)
  return cels ? flattenCels(cels, asset.layers) : null
}

/** O retângulo do que está pintado no quadro (`null` vazio). */
export function caixaDoPixel(bitmap: PintaBitmap | null): SelectionRect | null {
  return bitmap ? paintedBounds(bitmap) : null
}

/** A cor que mais aparece no quadro (a "cor principal"), ou `null` sem nada pintado. */
export function corPrincipalDoPixel(
  bitmap: PintaBitmap | null,
  colors: readonly string[],
): string | null {
  if (!bitmap) return null
  const conta = new Map<number, number>()
  for (const value of bitmap.data) {
    if (value === TRANSPARENT_INDEX || !colors[value]) continue
    conta.set(value, (conta.get(value) ?? 0) + 1)
  }
  let melhor: number | null = null
  let quantos = 0
  for (const [index, total] of conta) {
    if (total > quantos) {
      melhor = index
      quantos = total
    }
  }
  return melhor === null ? null : (colors[melhor] ?? null)
}

// ── O trabalho no documento ────────────────────────────────────────────────────

type ChaveDoTrabalho = 'plan' | 'checks' | 'arquiteto'
type ValorDoTrabalho = {
  plan: InventorPlanPart[]
  checks: InventorChecks
  arquiteto: ArquitetoWork
}

function vazio(valor: unknown): boolean {
  if (Array.isArray(valor)) return valor.length === 0
  if (valor && typeof valor === 'object') return Object.keys(valor).length === 0
  return valor === undefined || valor === null
}

/**
 * O desenho com um campo de trabalho trocado (vazio = o campo sai, para o documento sem trabalho
 * continuar igual). Com `FAIXA_NO_PIXEL.liga` desligado devolve o MESMO asset: nada é gravado.
 */
export function comTrabalhoNoPixel<A extends PixelLayeredAsset, K extends ChaveDoTrabalho>(
  asset: A,
  chave: K,
  valor: ValorDoTrabalho[K] | undefined,
): A {
  if (!FAIXA_NO_PIXEL.liga) return asset
  if (vazio(valor)) {
    if (!(chave in asset)) return asset
    const copia = { ...asset }
    delete copia[chave]
    return copia
  }
  return { ...asset, [chave]: valor }
}

/**
 * O conteúdo que as conferências medem no pixel: o transporte do desenho sem o trabalho do Inventor
 * e do Arquiteto, sem as versões e sem o nome e o cadeado das camadas. Marcar, nomear, travar ou
 * guardar uma versão não muda o jogo; mexer nos pixels, nos quadros, no tamanho ou no que aparece,
 * sim.
 */
export function conteudoDoPixelParaConferir(asset: PixelLayeredAsset): Record<string, unknown> {
  // O trabalho do Visionário (Proposta, testes, licenças…) também não é o desenho, nem as versões.
  const { versions: _versions, ...wire } = withoutVisionarioWork(
    withoutArquitetoWork(withoutInventorWork(pintaAssetToWire(asset) as Record<string, unknown>)),
  ) as Record<string, unknown>
  const camadas = Array.isArray(wire.layers)
    ? (wire.layers as Array<{ id?: unknown; visible?: unknown }>).map((layer) => ({
        id: layer.id,
        visible: layer.visible,
      }))
    : wire.layers
  return { ...wire, layers: camadas }
}

/** A impressão do conteúdo de agora (a que cada conferência guarda). `null` sem como calcular. */
export async function impressaoDoPixel(asset: PixelLayeredAsset): Promise<string | null> {
  try {
    return await pintaContentFingerprint(conteudoDoPixelParaConferir(asset))
  } catch {
    return null
  }
}

/** Marca (com a impressão de agora) ou desmarca uma conferência. */
export function marcarConferenciaNoPixel<A extends PixelLayeredAsset>(
  asset: A,
  id: InventorCheckId,
  impressao: string | null,
): A {
  const checks: InventorChecks = { ...(asset.checks ?? {}) }
  if (impressao) checks[id] = impressao
  else delete checks[id]
  return comTrabalhoNoPixel(asset, 'checks', checks)
}

/** A parte nova do plano (sem dependência: no pixel o plano é a lista simples do Construtor). */
export function novaParteDoPixel(nome: string): InventorPlanPart {
  return {
    id: novoIdDoTrabalho(),
    name: nome.replace(/\s+/g, ' ').trim().slice(0, INVENTOR_WORK_LIMITS.partName),
    state: 'fazer',
    dependsOn: null,
    check: '',
    estimate: 1,
    took: null,
  }
}

/** Um id que o saneador aceita (até 40 de `[A-Za-z0-9_-]`). */
export function novoIdDoTrabalho(): string {
  return (
    newId()
      .replace(/[^A-Za-z0-9_-]/g, '')
      .slice(0, 40) || `t${Date.now().toString(36)}`
  )
}

// ── O trabalho do Arquiteto ─────────────────────────────────────────────────

/** O nome que a criança deu a cada cor (`#rrggbb` em minúsculas → nome). */
export function nomesDasCores(asset: PixelLayeredAsset): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const cor of asset.arquiteto?.cores ?? []) mapa.set(cor.cor.toLowerCase(), cor.nome)
  return mapa
}

/**
 * O desenho com o nome da cor (`#rrggbb`) guardado: troca o nome de uma cor que já tem, ou entra
 * no fim. Nome vazio tira o nome. `null` quando não cabe mais (`ARQUITETO_WORK_LIMITS.cores`).
 */
export function nomearCor<A extends PixelLayeredAsset>(
  asset: A,
  hex: string,
  nome: string,
): A | null {
  const cor = hex.toLowerCase()
  const limpo = nome.replace(/\s+/g, ' ').trim().slice(0, ARQUITETO_WORK_LIMITS.nome)
  const atual = asset.arquiteto?.cores ?? []
  const existe = atual.find((item) => item.cor.toLowerCase() === cor)
  let cores = atual
  if (!limpo) cores = atual.filter((item) => item !== existe)
  else if (existe) cores = atual.map((item) => (item === existe ? { ...item, nome: limpo } : item))
  else {
    if (atual.length >= ARQUITETO_WORK_LIMITS.cores) return null
    cores = [...atual, { id: novoIdDoTrabalho(), nome: limpo, cor }]
  }
  return comArquiteto(asset, { cores })
}

/** O desenho com mais uma decisão no diário. `null` sem "Decidi" ou com o diário cheio. */
export function comDecisao<A extends PixelLayeredAsset>(
  asset: A,
  texto: { decidi: string; vi: string; aberto: string },
  agora: number,
): A | null {
  const max = ARQUITETO_WORK_LIMITS.texto
  const limpar = (valor: string) => valor.replace(/\s+/g, ' ').trim().slice(0, max)
  const decidi = limpar(texto.decidi)
  const atual = asset.arquiteto?.decisoes ?? []
  if (!decidi || atual.length >= ARQUITETO_WORK_LIMITS.decisoes) return null
  const decisao: ArquitetoDecisao = {
    id: novoIdDoTrabalho(),
    decidi,
    criterio: '',
    vi: limpar(texto.vi),
    aberto: limpar(texto.aberto),
    em: new Date(agora).toISOString(),
  }
  return comArquiteto(asset, { decisoes: [...atual, decisao] })
}

/** O desenho com uma parte do trabalho do Arquiteto trocada (lista vazia = a chave sai). */
export function comArquiteto<A extends PixelLayeredAsset>(
  asset: A,
  patch: Partial<ArquitetoWork>,
): A {
  const proximo: Record<string, unknown> = { ...(asset.arquiteto ?? {}) }
  for (const [chave, valor] of Object.entries(patch)) {
    if (vazio(valor)) delete proximo[chave]
    else proximo[chave] = valor
  }
  return comTrabalhoNoPixel(asset, 'arquiteto', proximo as ArquitetoWork)
}

// ── O trabalho do Visionário (18/12/2026) ───────────────────────────────────

/** Os quadros achatados do desenho: todos os quadros de todas as animações, ou o cenário. */
function quadrosAchatados(asset: PixelLayeredAsset): PintaBitmap[] {
  const frames =
    asset.kind === 'pixel-sprite'
      ? asset.animations.flatMap((animation) => animation.frames)
      : [asset.cels]
  const out: PintaBitmap[] = []
  for (const cels of frames) {
    const bitmap = flattenCels(cels, asset.layers)
    if (bitmap) out.push(bitmap)
  }
  return out
}

export interface CustoDoPixel {
  /** Quadradinhos pintados, somados em todos os quadros (as camadas visíveis achatadas). */
  pintados: number
  /** Cores da paleta que aparecem em algum quadro. */
  cores: number
  /** Quadros do desenho (o cenário conta 1). */
  quadros: number
}

/** O custo do desenho de pixel: o que o arquivo carrega, medido (nunca votado). */
export function custoDoPixel(asset: PixelLayeredAsset): CustoDoPixel {
  const quadros =
    asset.kind === 'pixel-sprite'
      ? asset.animations.reduce((total, animation) => total + animation.frames.length, 0)
      : 1
  let pintados = 0
  const usadas = new Set<number>()
  for (const bitmap of quadrosAchatados(asset)) {
    for (const value of bitmap.data) {
      if (value === TRANSPARENT_INDEX) continue
      pintados += 1
      usadas.add(value)
    }
  }
  return { pintados, cores: usadas.size, quadros }
}

/** O peso do `.pinta.json` deste desenho, em bytes (`null` se não deu para medir). */
export function pesoDoPixel(asset: PixelLayeredAsset): number | null {
  try {
    return new TextEncoder().encode(assetToJson(asset)).byteLength
  } catch {
    return null
  }
}

/** Quanto a cor se afasta do cinza (0 = cinza puro). */
function croma(hex: string): number {
  const valor = /^#([0-9a-f]{6})$/i.exec(hex)?.[1]
  if (!valor) return Number.POSITIVE_INFINITY
  const r = Number.parseInt(valor.slice(0, 2), 16)
  const g = Number.parseInt(valor.slice(2, 4), 16)
  const b = Number.parseInt(valor.slice(4, 6), 16)
  return Math.max(r, g, b) - Math.min(r, g, b)
}

/** A luz da cor (para pôr as cinzas do claro ao escuro). */
function luz(hex: string): number {
  const valor = /^#([0-9a-f]{6})$/i.exec(hex)?.[1]
  if (!valor) return 0
  const r = Number.parseInt(valor.slice(0, 2), 16)
  const g = Number.parseInt(valor.slice(2, 4), 16)
  const b = Number.parseInt(valor.slice(4, 6), 16)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Quantas cinzas o protótipo mostra. */
export const CINZAS_DO_PROTOTIPO = 4

/**
 * As cinzas do protótipo no pixel: o desenho é indexado na paleta (não dá para pintar uma cor de
 * fora), então são as 4 cores DA PALETA mais perto do cinza, do claro ao escuro. Índices de paleta.
 */
export function cinzasDaPaleta(colors: readonly string[]): number[] {
  const indices: number[] = []
  colors.forEach((hex, index) => {
    if (index !== TRANSPARENT_INDEX && hex) indices.push(index)
  })
  return indices
    .map((index, ordem) => ({ index, ordem, hex: colors[index] ?? '' }))
    .sort((a, b) => croma(a.hex) - croma(b.hex) || a.ordem - b.ordem)
    .slice(0, CINZAS_DO_PROTOTIPO)
    .sort((a, b) => luz(b.hex) - luz(a.hex))
    .map((item) => item.index)
}
