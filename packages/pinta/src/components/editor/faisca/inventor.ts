/**
 * O Pinta do Inventor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Inventor"): os dados
 * e as contas da tela, sem React. O trilho com as letras reais, a mudança líquida do "Comparar a
 * mudança", o contraste da régua WCAG, o "Ajustar o quadro ao desenho", o contorno claro, a
 * impressão das conferências, o plano, o registro e os créditos.
 *
 * ⭐ O plano, o registro, os créditos e as conferências moram NO DOCUMENTO (formato do Inventor,
 * `@sistemazero/core/creations/inventor-work`); a tela só existe com `INVENTOR_FORMATO.grava`.
 * Os textos são da criança: nunca vão para a voz da plataforma (`renderPlatformListen`).
 */
import { pintaContentFingerprint } from '@sistemazero/core/creations'
import {
  INVENTOR_CHECK_IDS,
  INVENTOR_WORK_LIMITS,
  type InventorCheckId,
  type InventorCredit,
  type InventorCreditKind,
  type InventorPlanPart,
  type InventorTest,
  type InventorTestStatus,
  newInventorId,
  nextInventorPartState,
  withoutInventorWork,
} from '@sistemazero/core/creations/inventor-work'
import { pintaAssetToWire } from '../../../assets/wire'
import { semTrabalhoDoArquiteto } from '../../../core/arquitetoFormat'
import { resizeAsset } from '../../../core/assetResize'
import { normalizeHex } from '../../../core/color'
import { COPY } from '../../../core/copy'
import type { VectorFrame, VectorSpriteAsset } from '../../../core/project'
import { PINTA_LIMITS } from '../../../core/projectConfig'
import { boundsUnion, shapeBounds, translateShape } from '../../../vector/geometry'
import type { VectorShape } from '../../../vector/model'
import { TOOLS, type VectorTool } from '../vector/vectorTools'
import { type DesenhoComCamadas, emTodosOsQuadros, quadrosDoDesenho } from './camadas'
import { animacaoVoltaAoComeco } from './construtor'
import type { ConstrutorTool, TrilhoToolInfo } from './faiscaEditor'

// ── O trilho ────────────────────────────────────────────────────────────────

/** O trilho do Inventor: o do Construtor e a Mão. */
export type InventorTool = ConstrutorTool | 'mao'

export interface InventorToolInfo extends Omit<TrilhoToolInfo, 'id'> {
  id: InventorTool
  /** A letra REAL do atalho (a do editor vetorial, `TOOLS`). */
  tecla: string
}

function tecla(tool: VectorTool): string {
  return TOOLS.find((item) => item.id === tool)?.shortcut ?? ''
}

function info(
  id: InventorTool,
  tile: string,
  ink: string,
  vectorTool: VectorTool,
): InventorToolInfo {
  return { id, label: COPY.inventor.tool[id], tile, ink, vectorTool, tecla: tecla(vectorTool) }
}

/** Na ordem do canvas: Escolher V, Lápis B, Linha L, Formas U, Balde G, Apagar E, Pegar cor I, Mão H. */
export const INVENTOR_TOOLS: readonly InventorToolInfo[] = [
  info('escolher', '#6D3BF5', '#FFFFFF', 'select'),
  info('lapis', '#1B5CF3', '#FFFFFF', 'brush'),
  info('linha', '#0E7C86', '#FFFFFF', 'line'),
  info('formas', '#FFC02E', '#0F1A33', 'rect'),
  info('balde', '#0B7A54', '#FFFFFF', 'fill'),
  info('apagar', '#B55A00', '#FFFFFF', 'eraser'),
  info('pegar', '#C8246F', '#FFFFFF', 'picker'),
  info('mao', '#46536E', '#FFFFFF', 'pan'),
]

const FORMAS_DE_ARRASTAR: readonly VectorTool[] = ['rect', 'ellipse', 'polygon', 'star']

/** O instrumento do Inventor que corresponde a uma ferramenta do escopo (atalho de teclado). */
export function inventorToolFor(tool: VectorTool): InventorTool | null {
  if (FORMAS_DE_ARRASTAR.includes(tool)) return 'formas'
  return INVENTOR_TOOLS.find((item) => item.vectorTool === tool)?.id ?? null
}

// ── A mudança líquida (Comparar a mudança) ──────────────────────────────────

/**
 * O que mudou no escolhido desde a PRIMEIRA mudança dele, contado pelos toques (não pela caixa:
 * girar ⅛ muda a caixa sem mudar o tamanho). `sw`/`sh` contam passos de tamanho na largura e na
 * altura; `r` conta oitavos de volta; `fx`/`fy` dizem se está espelhado.
 */
export interface MudancaLiquida {
  dx: number
  dy: number
  sw: number
  sh: number
  r: number
  fx: boolean
  fy: boolean
}

export const SEM_MUDANCA: MudancaLiquida = {
  dx: 0,
  dy: 0,
  sw: 0,
  sh: 0,
  r: 0,
  fx: false,
  fy: false,
}

/** O passo de Maior/Menor (e de cada lado sem a proporção): 1,2 vezes, como no canvas. */
export const PASSO_DO_TAMANHO = 1.2

export interface Comparacao {
  mudou: string[]
  igual: string[]
  /** A proporção mudou (a largura e a altura não andaram juntas). */
  proporcao: boolean
}

/** O que mudou e o que ficou igual, nas palavras da tela. `null` = ainda nada mudou. */
export function compararMudanca(m: MudancaLiquida): Comparacao {
  const N = COPY.inventor.comparar.nomes
  const mudou: string[] = []
  const igual: string[] = []
  ;(m.dx !== 0 || m.dy !== 0 ? mudou : igual).push(N.posicao)
  ;(m.sw !== 0 || m.sh !== 0 ? mudou : igual).push(N.tamanho)
  const proporcao = m.sw !== m.sh
  ;(proporcao ? mudou : igual).push(N.proporcao)
  ;(((m.r % 8) + 8) % 8 !== 0 ? mudou : igual).push(N.direcao)
  ;(m.fx || m.fy ? mudou : igual).push(N.lado)
  igual.push(N.cores)
  return { mudou, igual, proporcao }
}

/** "a, b e c". */
export function listaEmPalavras(itens: readonly string[]): string {
  if (itens.length < 2) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
}

/** O giro em palavras (oitavos de volta) ou em graus. */
export function giroEmPalavras(graus: number, emGraus: boolean): string {
  const normal = ((Math.round(graus) % 360) + 360) % 360
  if (emGraus) return `${normal}°`
  const oitavo = Math.round(normal / 45) * 45
  if (Math.abs(oitavo - normal) > 1) return `${normal}°`
  return COPY.inventor.giro[(oitavo % 360) as keyof typeof COPY.inventor.giro] ?? `${normal}°`
}

// ── Conferir no jogo ────────────────────────────────────────────────────────

/** A altura do herói de referência na prévia da fase (px do jogo). */
export const ALTURA_DO_HEROI = 48
/** A tela da fase da prévia. */
export const FASE = { width: 640, height: 360, chao: 300 } as const
/** O céu de cada fundo da fase. */
export const CEU = { dia: '#BFE3FF', noite: '#142040' } as const
export type FundoDaFase = keyof typeof CEU
/** O contraste mínimo da régua (WCAG para elementos gráficos): 3 : 1. */
export const CONTRASTE_MINIMO = 3
/** A folga de cada lado do "Ajustar o quadro ao desenho". */
export const FOLGA_DO_QUADRO = 4

function canal(valor: number): number {
  const x = valor / 255
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

/** A luminância relativa (WCAG) de uma cor `#rrggbb`; `null` quando não é cor. */
export function luminancia(hex: string): number | null {
  const cor = normalizeHex(hex)
  if (cor?.length !== 7) return null
  const r = canal(Number.parseInt(cor.slice(1, 3), 16))
  const g = canal(Number.parseInt(cor.slice(3, 5), 16))
  const b = canal(Number.parseInt(cor.slice(5, 7), 16))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** O contraste entre duas cores pela régua WCAG (de 1 a 21); `null` quando alguma não é cor. */
export function contraste(a: string, b: string): number | null {
  const x = luminancia(a)
  const y = luminancia(b)
  if (x === null || y === null) return null
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** O contraste com uma casa, cortado para baixo (3,96 vira 3,9: nunca promete mais). */
export function contrasteEmTexto(valor: number): string {
  return (Math.floor(valor * 10) / 10).toFixed(1).replace('.', ',')
}

/**
 * A cor PRINCIPAL do quadro: o fundo cheio da forma visível de maior área (o "tronco"); sem fundo
 * cheio, o contorno da maior. `null` = nada para medir.
 */
export function corPrincipal(frame: readonly VectorShape[]): string | null {
  let melhor: { cor: string; area: number } | null = null
  for (const shape of frame) {
    if (shape.hidden === true || shape.type === 'image') continue
    const fill = typeof shape.fill === 'string' && shape.fill !== 'none' ? shape.fill : null
    const cor = fill ?? (shape.stroke?.color || null)
    if (!cor || normalizeHex(cor) === null) continue
    const caixa = shapeBounds(shape)
    const area = caixa.width * caixa.height * (fill ? 1 : 0.25)
    if (!melhor || area > melhor.area) melhor = { cor, area }
  }
  return melhor?.cor ?? null
}

/** A caixa do que aparece em TODOS os quadros (o personagem) ou no cenário; `null` = vazio. */
export function caixaDoDesenho(asset: DesenhoComCamadas) {
  const visiveis = quadrosDoDesenho(asset).flatMap((frame) =>
    frame.filter((shape) => shape.hidden !== true),
  )
  if (visiveis.length === 0) return null
  return boundsUnion(visiveis.map(shapeBounds))
}

/** O tamanho do quadro (personagem) ou da folha (cenário). */
export function tamanhoDoQuadro(asset: DesenhoComCamadas): { width: number; height: number } {
  return asset.kind === 'vector-sprite'
    ? { width: asset.frameWidth, height: asset.frameHeight }
    : { width: asset.width, height: asset.height }
}

/**
 * "Ajustar o quadro ao desenho": o quadro passa a seguir o que aparece, com `FOLGA_DO_QUADRO` de
 * cada lado (o mesmo `resizeAsset` do Tamanho, depois de levar o desenho para o canto). UM
 * desenho novo (um commit); o MESMO quando já está ajustado ou não há o que ajustar.
 */
export function ajustarQuadroAoDesenho<A extends DesenhoComCamadas>(asset: A): A {
  const caixa = caixaDoDesenho(asset)
  if (!caixa) return asset
  const min = asset.kind === 'vector-sprite' ? PINTA_LIMITS.minFrameSize : 1
  const max = asset.kind === 'vector-sprite' ? PINTA_LIMITS.maxFrameSize : 2048
  const limitar = (valor: number) => Math.min(Math.max(valor, min), max)
  const largura = limitar(Math.ceil(caixa.width + FOLGA_DO_QUADRO * 2))
  const altura = limitar(Math.ceil(caixa.height + FOLGA_DO_QUADRO * 2))
  const dx = Math.round((FOLGA_DO_QUADRO - caixa.x) * 100) / 100
  const dy = Math.round((FOLGA_DO_QUADRO - caixa.y) * 100) / 100
  const atual = tamanhoDoQuadro(asset)
  if (
    Math.abs(dx) < 0.5 &&
    Math.abs(dy) < 0.5 &&
    largura === atual.width &&
    altura === atual.height
  )
    return asset
  const movido =
    dx === 0 && dy === 0
      ? asset
      : emTodosOsQuadros(asset, (frame) => frame.map((shape) => translateShape(shape, dx, dy)))
  const pronto = resizeAsset(movido, largura, altura, 'top-left')
  return (pronto ?? asset) as A
}

/** O quadro já segue o desenho (ajustar não mudaria nada)? */
export function quadroSegueDesenho(asset: DesenhoComCamadas): boolean {
  return caixaDoDesenho(asset) !== null && ajustarQuadroAoDesenho(asset) === asset
}

/** O fio claro do "Contorno claro". */
export const COR_DO_CONTORNO_CLARO = '#FFFFFF'

function recebeContorno(shape: VectorShape): boolean {
  return (
    shape.hidden !== true &&
    shape.locked !== true &&
    shape.type !== 'image' &&
    shape.type !== 'line' &&
    shape.type !== 'text' &&
    shape.fill !== 'none'
  )
}

/** Todas as formas cheias que aparecem já têm o contorno claro? */
export function temContornoClaro(asset: DesenhoComCamadas): boolean {
  const formas = quadrosDoDesenho(asset).flatMap((frame) => frame.filter(recebeContorno))
  return (
    formas.length > 0 &&
    formas.every((shape) => shape.stroke?.color?.toUpperCase() === COR_DO_CONTORNO_CLARO)
  )
}

/**
 * "Contorno claro": liga (todas as formas cheias ganham um fio claro, em todos os quadros) ou
 * desliga (o fio claro sai). Um commit; o Desfazer volta ao contorno de antes.
 */
export function alternarContornoClaro<A extends DesenhoComCamadas>(asset: A): A {
  const ligar = !temContornoClaro(asset)
  const { width, height } = tamanhoDoQuadro(asset)
  const fio = Math.max(1.5, Math.round((Math.min(width, height) / 40) * 10) / 10)
  return emTodosOsQuadros(asset, (frame) => {
    let mudou = false
    const next = frame.map((shape) => {
      if (!recebeContorno(shape)) return shape
      if (ligar) {
        mudou = true
        return { ...shape, stroke: { color: COR_DO_CONTORNO_CLARO, width: fio } } as VectorShape
      }
      if (shape.stroke?.color?.toUpperCase() !== COR_DO_CONTORNO_CLARO) return shape
      mudou = true
      return { ...shape, stroke: null } as VectorShape
    })
    return mudou ? (next as VectorFrame) : frame
  })
}

function semCadeado(frame: readonly unknown[]): unknown[] {
  return frame.map((shape) => {
    if (!shape || typeof shape !== 'object' || !('locked' in shape)) return shape
    const { locked: _locked, ...resto } = shape as Record<string, unknown>
    return resto
  })
}

/**
 * O conteúdo que as conferências medem: o transporte do desenho (`pintaAssetToWire`) SEM o
 * trabalho do Inventor e do Arquiteto, sem as versões, sem os nomes e a ordem das camadas e dos grupos, sem o
 * carimbo e sem o cadeado das formas. Marcar, renomear ou travar não muda o jogo; mexer no
 * desenho (formas, quadros, tamanho, o que aparece), sim.
 */
export function conteudoParaConferir(asset: DesenhoComCamadas): Record<string, unknown> {
  // O trabalho do Arquiteto (critérios, decisões, cores com nome…) também não é o desenho.
  const wire = withoutInventorWork(
    semTrabalhoDoArquiteto(pintaAssetToWire(asset) as Record<string, unknown>),
  )
  const {
    versions: _versions,
    vectorLayers: _layers,
    vectorLayerGroups: _groups,
    schema: _schema,
    ...resto
  } = wire
  if (Array.isArray(resto.shapes)) resto.shapes = semCadeado(resto.shapes)
  if (Array.isArray(resto.animations))
    resto.animations = (resto.animations as Array<Record<string, unknown>>).map((animation) => ({
      ...animation,
      frames: Array.isArray(animation.frames)
        ? (animation.frames as unknown[][]).map((frame) => semCadeado(frame))
        : animation.frames,
    }))
  return resto
}

/** A impressão do conteúdo de agora (a que cada conferência guarda). `null` sem como calcular. */
export async function impressaoParaConferir(asset: DesenhoComCamadas): Promise<string | null> {
  try {
    return await pintaContentFingerprint(conteudoParaConferir(asset))
  } catch {
    return null
  }
}

/** Marca (com a impressão de agora) ou desmarca uma conferência, num desenho novo. */
export function marcarConferencia<A extends DesenhoComCamadas>(
  asset: A,
  id: InventorCheckId,
  impressao: string | null,
): A {
  const checks = { ...(asset.checks ?? {}) }
  if (impressao) checks[id] = impressao
  else delete checks[id]
  const { checks: _old, ...rest } = asset
  return (Object.keys(checks).length ? { ...rest, checks } : rest) as A
}

export { INVENTOR_CHECK_IDS }

// ── Animar ──────────────────────────────────────────────────────────────────

/** O teto do canvas: 12 quadros por animação. */
export const INVENTOR_QUADROS_MAX = 12
/** O ritmo em números (quadros por segundo). */
export const RITMOS = [4, 6, 8, 10, 12, 16] as const

/** O ritmo seguinte (`passo` 1) ou anterior (-1), a partir do mais perto do de agora. */
export function proximoRitmo(fps: number, passo: 1 | -1): number {
  let perto = 0
  RITMOS.forEach((valor, index) => {
    if (Math.abs(valor - fps) < Math.abs((RITMOS[perto] ?? 8) - fps)) perto = index
  })
  const atual = RITMOS[perto] ?? 8
  if (atual !== fps && ((passo === 1 && atual > fps) || (passo === -1 && atual < fps))) return atual
  return RITMOS[Math.min(Math.max(perto + passo, 0), RITMOS.length - 1)] ?? atual
}

/** Um número com até `casas` casas e vírgula ("0,125", "0,75"). */
export function numeroEmTexto(valor: number, casas: number): string {
  const fator = 10 ** casas
  return String(Math.round(valor * fator) / fator).replace('.', ',')
}

/** A animação (do personagem) volta ao começo? Uma pose só = `null`. */
export function voltaAoComeco(asset: VectorSpriteAsset, animationId: string): boolean | null {
  const animation = asset.animations.find((item) => item.id === animationId)
  if (!animation || animation.frames.length < 2) return null
  return animacaoVoltaAoComeco({ ...asset, animations: [animation] }) === true
}

// ── O plano ─────────────────────────────────────────────────────────────────

const ID_DO_NUCLEO = /^[A-Za-z0-9_-]{1,40}$/

/**
 * O plano de agora: o do documento e, quando o host passa as partes da missão do Pensa
 * (`planParts`), uma linha por parte da missão que ainda não está no documento. A parte da missão
 * só entra no documento quando a criança mexe nela.
 */
export function planoDoInventor(
  plan: readonly InventorPlanPart[] | undefined,
  partes: readonly { id: string; name: string }[] | undefined,
): InventorPlanPart[] {
  const doDocumento = [...(plan ?? [])]
  const ids = new Set(doDocumento.map((part) => part.id))
  const nomes = new Set(doDocumento.map((part) => part.name))
  const daMissao: InventorPlanPart[] = []
  ;(partes ?? []).forEach((parte, index) => {
    const id = ID_DO_NUCLEO.test(parte.id) ? parte.id : `m${index + 1}`
    const name = parte.name.trim().slice(0, INVENTOR_WORK_LIMITS.partName)
    if (!name || ids.has(id) || nomes.has(name)) return
    const anterior = daMissao.at(-1)
    daMissao.push({
      id,
      name,
      state: 'fazer',
      dependsOn: anterior?.id ?? null,
      check: '',
      estimate: 1,
      took: null,
    })
  })
  return [...daMissao, ...doDocumento].slice(0, INVENTOR_WORK_LIMITS.planParts)
}

/** O plano do documento com a parte trocada (as partes da missão entram junto). */
export function trocarParte(
  plano: readonly InventorPlanPart[],
  id: string,
  mudar: (parte: InventorPlanPart) => InventorPlanPart,
): InventorPlanPart[] {
  return plano.map((parte) => (parte.id === id ? mudar(parte) : parte))
}

/** Fazer → Fazendo → Feito → Fazer; ao ficar feita, "levou" começa na estimativa. */
export function avancarParte(parte: InventorPlanPart): InventorPlanPart {
  const state = nextInventorPartState(parte.state)
  return {
    ...parte,
    state,
    took: state === 'feito' ? (parte.took ?? parte.estimate) : null,
  }
}

/** A estimativa (ou o "levou", com a parte feita) um passo acima ou abaixo. */
export function ajustarAulas(parte: InventorPlanPart, passo: 1 | -1): InventorPlanPart {
  if (parte.state === 'feito')
    return { ...parte, took: Math.min(99, Math.max(1, (parte.took ?? parte.estimate) + passo)) }
  return {
    ...parte,
    estimate: Math.min(INVENTOR_WORK_LIMITS.estimateMax, Math.max(1, parte.estimate + passo)),
  }
}

/** A parte nova: depende da última, como no canvas (a criança troca se não for assim). */
export function novaParte(plano: readonly InventorPlanPart[], nome: string): InventorPlanPart {
  return {
    id: newInventorId('p'),
    name: nome.trim().slice(0, INVENTOR_WORK_LIMITS.partName),
    state: 'fazer',
    dependsOn: plano.at(-1)?.id ?? null,
    check: '',
    estimate: 1,
    took: null,
  }
}

/** A dependência seguinte da parte: nenhuma → cada outra parte (sem ciclo) → nenhuma. */
export function proximaDependencia(
  plano: readonly InventorPlanPart[],
  parte: InventorPlanPart,
): string | null {
  const candidatas = plano.filter(
    (outra) => outra.id !== parte.id && !dependeDe(plano, outra, parte.id),
  )
  const ordem: (string | null)[] = [null, ...candidatas.map((outra) => outra.id)]
  const index = ordem.indexOf(parte.dependsOn)
  return ordem[(index + 1) % ordem.length] ?? null
}

/** `parte` depende (direta ou indiretamente) de `id`? */
function dependeDe(
  plano: readonly InventorPlanPart[],
  parte: InventorPlanPart,
  id: string,
): boolean {
  let at = parte.dependsOn
  let passos = 0
  while (at !== null && passos <= plano.length) {
    if (at === id) return true
    at = plano.find((item) => item.id === at)?.dependsOn ?? null
    passos += 1
  }
  return false
}

// ── O registro e os créditos ────────────────────────────────────────────────

export function novaHipotese(texto: string, checkId: InventorCheckId | null, agora: number) {
  return {
    id: newInventorId('t'),
    text: texto.replace(/\s+/g, ' ').trim().slice(0, INVENTOR_WORK_LIMITS.testText),
    status: 'aberta',
    seen: '',
    checkId,
    at: agora,
  } satisfies InventorTest
}

export function fecharHipotese(
  teste: InventorTest,
  status: Exclude<InventorTestStatus, 'aberta'>,
  seen: string,
): InventorTest {
  return { ...teste, status, seen: seen.slice(0, INVENTOR_WORK_LIMITS.seenText) }
}

export function novoCredito(kind: InventorCreditKind, texto: string): InventorCredit {
  return {
    id: newInventorId('c'),
    kind,
    text: texto.replace(/\s+/g, ' ').trim().slice(0, INVENTOR_WORK_LIMITS.creditText),
  }
}

/** O documento com um campo do trabalho do Inventor trocado (lista vazia tira o campo). */
export function comTrabalho<A extends DesenhoComCamadas, K extends 'plan' | 'testLog' | 'credits'>(
  asset: A,
  chave: K,
  valor: NonNullable<A[K]>,
): A {
  const copia = { ...asset } as Record<string, unknown>
  if ((valor as unknown[]).length === 0) delete copia[chave]
  else copia[chave] = valor
  return copia as A
}

// ── O arquivo ───────────────────────────────────────────────────────────────

/** "18 KB", "1,2 MB" ou "820 bytes". */
export function tamanhoEmTexto(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${numeroEmTexto(bytes / (1024 * 1024), 1)} MB`
}
