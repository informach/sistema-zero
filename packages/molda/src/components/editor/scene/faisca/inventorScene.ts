/**
 * As contas do Molda do Inventor (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Inventor")
 * que não dependem de tela: medidas em blocos (1 bloco = 1 casa = 2 unidades da grade), "Onde
 * está" em casas e em x, y, z a partir do canto da casa A1, "em relação a outra peça", o par do
 * espelho de montagem, o comparar a mudança, o tamanho do modelo perto do robô, o que a câmera do
 * jogo mostra, a caixa de contato, um movimento por peça e o "Só o topo" do Pintar. Puro.
 */

import type { InventorCheckId, InventorPlanPart } from '@sistemazero/core/creations/inventor-work'
import { newInventorId } from '@sistemazero/core/creations/inventor-work'
import type { CorDeFuncao } from '@sistemazero/ui/kids'
import {
  INVENTOR_SCENE_COPY,
  type InventorApoioId,
  type InventorCameraId,
  type InventorJeitoId,
  type InventorMovimentoId,
  type InventorPainelId,
  type InventorTarefaId,
  type InventorVistaId,
  meioEmMeio,
} from '../../../../core/faiscaSceneCopy'
import { newId } from '../../../../core/id'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import { createSceneAnimationPreset } from '../../../../scene/animationPresets'
import { sceneAppearanceUsage } from '../../../../scene/appearanceUsage'
import { allocateSceneId, finishSceneCommand } from '../../../../scene/commandContext'
import { transformSceneNodes } from '../../../../scene/commands'
import type {
  MoldaSceneDocument,
  SceneGeometry,
  SceneMaterial,
  SceneUvTransform,
} from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { evaluateSceneNodeFlags } from '../../../../scene/evaluate'
import { identityMatrix } from '../../../../scene/matrix'
import { SCENE_STACK_STEP, scenePieceBounds, sceneRestingPlace } from '../../../../scene/placement'
import { construtorFaixa } from './construtorScene'
import type { ExploradorView } from './exploradorScene'
import { EXPLORADOR_PIECES, type FaiscaPiece } from './faiscaScene'

const copy = INVENTOR_SCENE_COPY

/** Um bloco (uma casa) em unidades da grade, e o passo de meio bloco. */
export const INVENTOR_BLOCK = SCENE_STACK_STEP
export const INVENTOR_STEP = SCENE_STACK_STEP / 2

export const INVENTOR_TAREFAS: readonly InventorTarefaId[] = [
  'montar',
  'pintar',
  'animar',
  'conferir',
]
export const INVENTOR_VISTAS: readonly InventorVistaId[] = [
  'perspectiva',
  'frente',
  'lado',
  'cima',
  'quatro',
]
export const INVENTOR_CAMERAS: readonly InventorCameraId[] = ['lado', 'cima', 'perspectiva']
export const INVENTOR_JEITOS: readonly InventorJeitoId[] = ['mover', 'girar', 'tamanho', 'espelho']
export const INVENTOR_MOVIMENTOS: readonly InventorMovimentoId[] = [
  'nenhum',
  'girar',
  'balancar',
  'pular',
]
export const INVENTOR_APOIOS: readonly InventorApoioId[] = [
  'eixos',
  'graus',
  'casas',
  'sombra',
  'atalhos',
  'menosMov',
]
export const INVENTOR_PAINEIS: readonly InventorPainelId[] = [
  'plano',
  'versoes',
  'registro',
  'arquivo',
  'apoios',
]
export type InventorApoios = Record<InventorApoioId, boolean>
/** Os apoios ao abrir: os eixos começam desligados (decisão de 17/12/2026). */
export const INVENTOR_APOIOS_INICIAIS: InventorApoios = {
  eixos: false,
  graus: false,
  casas: true,
  sombra: true,
  atalhos: true,
  menosMov: false,
}

/** As sete peças do trilho, na ordem e com as cores do protótipo do Inventor. */
const ORDER = ['bloco', 'rampa', 'tubo', 'bola', 'cone', 'telhado', 'anel'] as const
const NEW_COLOR: Record<(typeof ORDER)[number], string> = {
  bloco: '#1B5CF3',
  rampa: '#0E7C86',
  tubo: '#7FD1D8',
  bola: '#C8246F',
  cone: '#FF9F43',
  telhado: '#CF3F36',
  anel: '#FFC02E',
}
const LADRILHO: Record<(typeof ORDER)[number], CorDeFuncao> = {
  bloco: 'azul',
  rampa: 'teal',
  tubo: 'verde',
  bola: 'rosa',
  cone: 'laranja',
  telhado: 'vermelho',
  anel: 'amarelo',
}
export const INVENTOR_PIECES: readonly FaiscaPiece[] = ORDER.map((id) => {
  const piece = EXPLORADOR_PIECES.find((entry) => entry.id === id)!
  return { ...piece, cor: LADRILHO[id], color: NEW_COLOR[id] }
})

export interface InventorColor {
  name: string
  hex: string
}
/** As doze cores da faixa e as quatro do projeto (as mesmas do Pinta do Inventor). */
export const INVENTOR_COLORS: readonly InventorColor[] = [
  { name: 'azul', hex: '#1B5CF3' },
  { name: 'verde-água', hex: '#0E7C86' },
  { name: 'verde', hex: '#0B7A54' },
  { name: 'amarelo', hex: '#FFC02E' },
  { name: 'laranja', hex: '#FF9F43' },
  { name: 'vermelho', hex: '#CF3F36' },
  { name: 'rosa', hex: '#C8246F' },
  { name: 'roxo', hex: '#6D3BF5' },
  { name: 'cinza', hex: '#46536E' },
  { name: 'branco', hex: '#F4F7FB' },
  { name: 'grafite', hex: '#30405F' },
  { name: 'azul-claro', hex: '#7FD1D8' },
]
export const INVENTOR_PROJECT_COLORS: readonly InventorColor[] = [
  { name: 'laranja do robô', hex: '#FF9F43' },
  { name: 'azul da cabeça do robô', hex: '#6E9BFF' },
  { name: 'verde da fase', hex: '#2E8B57' },
  { name: 'azul da noite', hex: '#142040' },
]

/** Velocidades do Animar: voltas (Girar) ou vezes (Pular, Balançar) por segundo. */
export const INVENTOR_VELOCIDADES = [0.5, 1, 2, 3] as const

/** O robô do jogo, a régua: 1 casa de largura, 2 blocos de altura, 1 de fundo. */
export const INVENTOR_ROBO = { largura: 1, altura: 2, fundo: 1 } as const

/** O que o palco mostra: a mesa (diagonal) ou uma vista reta, e as 4 vistas. */
export function inventorPalco(
  tarefa: InventorTarefaId,
  vista: InventorVistaId,
  camera: InventorCameraId,
): { view: ExploradorView; quad: boolean } {
  if (tarefa === 'conferir')
    return { view: camera === 'lado' ? 'front' : camera === 'cima' ? 'top' : 'mesa', quad: false }
  if (vista === 'quatro') return { view: 'mesa', quad: true }
  return {
    view:
      vista === 'frente' ? 'front' : vista === 'lado' ? 'right' : vista === 'cima' ? 'top' : 'mesa',
    quad: false,
  }
}

/** Os limites de verdade da escolha (o telhado pela base real); `null` sem nada visível. */
export function inventorBounds(doc: MoldaSceneDocument, ids: readonly string[]): Bounds | null {
  if (!ids.length) return null
  try {
    return sceneRestingPlace(doc, ids)?.bounds ?? null
  } catch {
    return null
  }
}

export interface InventorMedidas {
  largura: number
  altura: number
  fundo: number
}

/** As três medidas em blocos (largura em x, altura em y, fundo em z). */
export function inventorMedidas(bounds: Bounds): InventorMedidas {
  const de = (axis: 0 | 1 | 2) =>
    Math.round(((bounds.max[axis] - bounds.min[axis]) / INVENTOR_BLOCK) * 100) / 100
  return { largura: de(0), altura: de(1), fundo: de(2) }
}

/** "3 × 1 × 1½": largura × altura × fundo, de meio em meio bloco. */
export function inventorMedidasTexto(m: InventorMedidas): string {
  return `${meioEmMeio(m.largura)} × ${meioEmMeio(m.altura)} × ${meioEmMeio(m.fundo)}`
}

/** "na casa B3" ou "nas casas B3 a D3" (a mesa presa, letra pela coluna e número pela fileira). */
export function inventorCasas(bounds: Bounds, half: number): string {
  return `n${construtorFaixa(bounds, half).texto}`
}

/** A altura da base em blocos (0 = no chão). */
export const inventorAltura = (bounds: Bounds) =>
  Math.max(0, Math.round((bounds.min[1] / INVENTOR_BLOCK) * 100) / 100)

/**
 * x, y e z do canto da peça contados a partir do canto da casa A1 (a ponta −x, −z da mesa), em
 * blocos, de meio em meio. Dentro da mesa nunca dá negativo (preso em 0 por garantia).
 */
export function inventorEixos(bounds: Bounds, half: number): { x: number; y: number; z: number } {
  const meio = (value: number) => Math.max(0, Math.round((value / INVENTOR_BLOCK) * 2) / 2)
  return {
    x: meio(bounds.min[0] + half),
    y: meio(bounds.min[1]),
    z: meio(bounds.min[2] + half),
  }
}

/** O canto de onde os eixos partem (o canto −x, −z da mesa, no chão). */
export const inventorOrigemDosEixos = (half: number): Vec3 => [-half, 0, -half]

/** Para onde a peça aponta: o giro em Y em oitavos de volta (0 a 7). */
export function inventorGiro(doc: MoldaSceneDocument, id: string): number {
  try {
    const world = indexSceneDocument(doc).scene.worldMatrices.get(id)
    if (!world) return 0
    const angle = Math.atan2(world[8]!, world[0]!)
    return (((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8) as number
  } catch {
    return 0
  }
}

/** "sem giro", "girada ¼", "girada 90°" (com o apoio Giros em graus). */
export function inventorGiroTexto(oitavos: number, graus: boolean): string {
  const g = (((oitavos * 45) % 360) + 360) % 360
  if (g === 0) return copy.giro.sem
  return graus ? copy.giro.graus(g) : (copy.giro.fracao[g] ?? copy.giro.graus(g))
}

/** O retrato de uma peça para o "Comparar a mudança": limites e giro. */
export interface InventorRetrato {
  bounds: Bounds
  giro: number
}

type Aspecto = keyof typeof copy.side.aspectos

/** O que mudou e o que ficou igual entre dois retratos da mesma peça. */
export function inventorComparacao(
  antes: InventorRetrato,
  agora: InventorRetrato,
): { mudou: string[]; igual: string[] } {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
  const a = inventorMedidas(antes.bounds)
  const b = inventorMedidas(agora.bounds)
  const lugar = [0, 1, 2].every((axis) => near(antes.bounds.min[axis]!, agora.bounds.min[axis]!))
  const tamanho = near(a.largura, b.largura) && near(a.altura, b.altura) && near(a.fundo, b.fundo)
  const proporcao =
    a.altura > 0 &&
    b.altura > 0 &&
    near(a.largura / a.altura, b.largura / b.altura) &&
    near(a.fundo / a.altura, b.fundo / b.altura)
  const direcao = antes.giro === agora.giro
  const mudou: string[] = []
  const igual: string[] = []
  const pares: Array<[Aspecto, boolean]> = [
    ['lugar', lugar],
    ['tamanho', tamanho],
    ['proporcao', proporcao],
    ['direcao', direcao],
  ]
  for (const [aspecto, same] of pares) (same ? igual : mudou).push(copy.side.aspectos[aspecto])
  return { mudou, igual }
}

const LADOS: Array<[RegExp, string]> = [
  [/\besquerdo\b/, 'direito'],
  [/\besquerda\b/, 'direita'],
  [/\bdireito\b/, 'esquerdo'],
  [/\bdireita\b/, 'esquerda'],
]

/** O nome do outro lado: "braço esquerdo" → "braço direito". `null` sem lado no nome. */
function nomeDoOutroLado(nome: string): string | null {
  const lower = nome.toLowerCase()
  for (const [pattern, swap] of LADOS) if (pattern.test(lower)) return lower.replace(pattern, swap)
  return null
}

/**
 * O par do espelho de montagem: pelo nome ("hélice esquerda" ↔ "hélice direita") ou, sem lado no
 * nome, a peça com as mesmas medidas, a mesma altura e o mesmo fundo, espelhada no meio da mesa
 * (x ↔ −x). `null` sem par.
 */
export function inventorPar(doc: MoldaSceneDocument, id: string): string | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  const outro = nomeDoOutroLado(node.name)
  if (outro) {
    const par = doc.nodes.find(
      (entry) => entry.id !== id && entry.kind === 'mesh' && entry.name.toLowerCase() === outro,
    )
    if (par) return par.id
  }
  let pieces: Array<{ id: string; bounds: Bounds }>
  try {
    pieces = scenePieceBounds(doc)
  } catch {
    return null
  }
  const own = pieces.find((entry) => entry.id === id)?.bounds
  if (!own) return null
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01
  const m = inventorMedidas(own)
  if (near(own.min[0] + own.max[0], 0)) return null
  const par = pieces.find(({ id: other, bounds }) => {
    if (other === id) return false
    const n = inventorMedidas(bounds)
    return (
      near(n.largura, m.largura) &&
      near(n.altura, m.altura) &&
      near(n.fundo, m.fundo) &&
      near(bounds.min[1], own.min[1]) &&
      near(bounds.min[2], own.min[2]) &&
      near(bounds.min[0], -own.max[0])
    )
  })
  return par?.id ?? null
}

/**
 * A outra peça do "em relação a": o par do espelho, senão a peça logo embaixo, senão a que está
 * em cima, senão a mais perto. `null` sozinha na mesa.
 */
export function inventorParceiro(doc: MoldaSceneDocument, id: string): string | null {
  const par = inventorPar(doc, id)
  if (par) return par
  let place: ReturnType<typeof sceneRestingPlace>
  let pieces: Array<{ id: string; bounds: Bounds }>
  try {
    place = sceneRestingPlace(doc, [id])
    pieces = scenePieceBounds(doc)
  } catch {
    return null
  }
  if (!place) return null
  if (place.supports[0]) return place.supports[0]
  const own = place.bounds
  const others = pieces.filter((entry) => entry.id !== id)
  const acima = others.find(
    (entry) =>
      Math.abs(entry.bounds.min[1] - own.max[1]) < 1e-6 &&
      entry.bounds.min[0] < own.max[0] &&
      entry.bounds.max[0] > own.min[0] &&
      entry.bounds.min[2] < own.max[2] &&
      entry.bounds.max[2] > own.min[2],
  )
  if (acima) return acima.id
  const center = (b: Bounds) => [0, 1, 2].map((i) => (b.min[i]! + b.max[i]!) / 2)
  const c = center(own)
  const nearest = others
    .map((entry) => ({
      id: entry.id,
      d: Math.hypot(...center(entry.bounds).map((v, i) => v - c[i]!)),
    }))
    .sort((a, b) => a.d - b.d)[0]
  return nearest?.id ?? null
}

/** "em cima, à direita, a 3 casas de distância, no mesmo fundo" (a peça `a` perto da `b`). */
export function inventorRelacao(a: Bounds, b: Bounds): string[] {
  const r = copy.relacao
  const near = (x: number, y: number) => Math.abs(x - y) < 0.01
  const partes: string[] = []
  if (near(a.min[1], b.min[1]) && near(a.max[1], b.max[1])) partes.push(r.mesmaAltura)
  else if (a.min[1] >= b.max[1] - 0.01) partes.push(r.emCima)
  else if (a.max[1] <= b.min[1] + 0.01) partes.push(r.embaixo)
  else partes.push(a.min[1] > b.min[1] ? r.maisAlta : r.maisBaixa)
  const ca = (a.min[0] + a.max[0]) / 2
  const cb = (b.min[0] + b.max[0]) / 2
  const dx = Math.abs(ca - cb) / INVENTOR_BLOCK
  if (dx < 0.01) partes.push(r.centrada)
  else
    partes.push(r.lado(ca < cb, `${meioEmMeio(dx)} ${Math.round(dx * 2) === 2 ? 'casa' : 'casas'}`))
  const fa = (a.min[2] + a.max[2]) / 2
  const fb = (b.min[2] + b.max[2]) / 2
  partes.push(near(fa, fb) ? r.mesmoFundo : fa < fb ? r.tras : r.frente)
  return partes
}

/** Move a peça `id` para os limites dados (o canto de menor coordenada vai para `alvo`). */
function moverPara(
  doc: MoldaSceneDocument,
  id: string,
  de: Bounds,
  alvo: Vec3,
): MoldaSceneDocument {
  const dx = alvo[0] - de.min[0]
  const dy = alvo[1] - de.min[1]
  const dz = alvo[2] - de.min[2]
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9 && Math.abs(dz) < 1e-9) return doc
  const delta = identityMatrix()
  delta[12] = dx
  delta[13] = dy
  delta[14] = dz
  return transformSceneNodes(doc, [id], delta)
}

/**
 * O espelho de montagem: o par fica onde a escolhida ficou, espelhado no meio da mesa (x ↔ −x),
 * na mesma altura e no mesmo fundo.
 */
export function inventorAlinharPar(
  doc: MoldaSceneDocument,
  escolhida: string,
  par: string,
): MoldaSceneDocument {
  const a = inventorBounds(doc, [escolhida])
  const b = inventorBounds(doc, [par])
  if (!a || !b) return doc
  return moverPara(doc, par, b, [-a.max[0], a.min[1], a.min[2]])
}

/** O modelo inteiro: os limites das peças visíveis e os do "corpo" (sem as marcadas sem contato). */
export interface InventorModelo {
  bounds: Bounds | null
  corpo: Bounds | null
  /** As peças visíveis marcadas sem contato (nomes). */
  fora: string[]
  pecas: number
}

function juntar(list: readonly Bounds[]): Bounds | null {
  if (!list.length) return null
  const min: Vec3 = [Infinity, Infinity, Infinity]
  const max: Vec3 = [-Infinity, -Infinity, -Infinity]
  for (const b of list)
    for (const i of [0, 1, 2] as const) {
      min[i] = Math.min(min[i], b.min[i])
      max[i] = Math.max(max[i], b.max[i])
    }
  return { min, max }
}

export function inventorModelo(doc: MoldaSceneDocument): InventorModelo {
  let pieces: Array<{ id: string; bounds: Bounds }>
  try {
    pieces = scenePieceBounds(doc)
  } catch {
    return { bounds: null, corpo: null, fora: [], pecas: 0 }
  }
  const index = indexSceneDocument(doc)
  const semContato = (id: string) => {
    let current: string | null = id
    while (current !== null) {
      const node = index.scene.nodes.get(current)
      if (!node) return false
      if (node.noContact) return true
      current = node.parentId
    }
    return false
  }
  const fora = pieces.filter((entry) => semContato(entry.id))
  const corpo = pieces.filter((entry) => !semContato(entry.id))
  return {
    bounds: juntar(pieces.map((entry) => entry.bounds)),
    corpo: juntar(corpo.map((entry) => entry.bounds)),
    fora: fora.map((entry) => index.scene.nodes.get(entry.id)?.name ?? ''),
    pecas: pieces.length,
  }
}

/** "cerca de 4" quando não bate no meio bloco; "4½" quando bate. Em casas. */
export function inventorCerca(units: number): string {
  const casas = units / INVENTOR_BLOCK
  const meia = Math.round(casas * 2) / 2
  return `${Math.abs(meia - casas) > 0.01 ? 'cerca de ' : ''}${meioEmMeio(meia)} ${
    Math.round(meia * 2) === 2 ? 'casa' : 'casas'
  }`
}

/** Quantas vezes o modelo é mais largo que o robô (1 casa), de meio em meio. */
export function inventorVezesORobo(bounds: Bounds): string {
  const casas = (bounds.max[0] - bounds.min[0]) / INVENTOR_BLOCK
  return meioEmMeio(Math.round((casas / INVENTOR_ROBO.largura) * 2) / 2)
}

/**
 * O que a câmera do jogo mostra: de lado (a vista de frente da mesa) e de cima, uma peça fica
 * escondida quando outra cobre o desenho dela inteiro e está toda na frente. Na perspectiva tudo
 * aparece (o jogo mostra o que a câmera dele mostrar).
 */
export function inventorCameraMostra(
  doc: MoldaSceneDocument,
  camera: InventorCameraId,
): { total: number; vistas: number; escondidas: string[] } {
  let pieces: Array<{ id: string; bounds: Bounds }>
  try {
    pieces = scenePieceBounds(doc)
  } catch {
    return { total: 0, vistas: 0, escondidas: [] }
  }
  if (camera === 'perspectiva')
    return { total: pieces.length, vistas: pieces.length, escondidas: [] }
  // De lado: desenho em x, y e a frente é +z. De cima: desenho em x, z e a frente é +y.
  const [u, v, d] = camera === 'lado' ? ([0, 1, 2] as const) : ([0, 2, 1] as const)
  const eps = 0.01
  const hidden = pieces.filter(({ id, bounds }) =>
    pieces.some(
      (other) =>
        other.id !== id &&
        other.bounds.min[u] <= bounds.min[u] + eps &&
        other.bounds.max[u] >= bounds.max[u] - eps &&
        other.bounds.min[v] <= bounds.min[v] + eps &&
        other.bounds.max[v] >= bounds.max[v] - eps &&
        other.bounds.min[d] >= bounds.max[d] - eps,
    ),
  )
  const nomes = new Map(doc.nodes.map((node) => [node.id, node.name]))
  return {
    total: pieces.length,
    vistas: pieces.length - hidden.length,
    escondidas: hidden.map((entry) => nomes.get(entry.id) ?? ''),
  }
}

/**
 * Onde o robô fica: na casa à direita do modelo (uma casa de folga), na fileira do meio dele,
 * dentro da mesa; sem espaço à direita, à esquerda. Sem modelo, no meio da mesa.
 */
export function inventorRobo(model: Bounds | null, half: number): { min: Vec3; max: Vec3 } {
  const casa = INVENTOR_BLOCK
  const altura = INVENTOR_ROBO.altura * INVENTOR_BLOCK
  const up = (value: number) => -half + Math.ceil((value + half - 1e-6) / casa) * casa
  const down = (value: number) => -half + Math.floor((value + half + 1e-6) / casa) * casa
  const fits = (start: number) => start >= -half - 1e-6 && start + casa <= half + 1e-6
  const box = (x0: number, z0: number) => ({
    min: [x0, 0, z0] as Vec3,
    max: [x0 + casa, altura, z0 + casa] as Vec3,
  })
  if (!model) return box(-casa / 2, -casa / 2)
  const inside = (start: number) => Math.min(Math.max(start, -half), half - casa)
  const zMeio = inside(down((model.min[2] + model.max[2]) / 2 - casa / 2))
  const xMeio = inside(down((model.min[0] + model.max[0]) / 2 - casa / 2))
  // À direita, à esquerda, na frente e atrás do modelo; sem espaço, na ponta direita da mesa.
  const direita = up(model.max[0])
  const esquerda = down(model.min[0]) - casa
  const frente = up(model.max[2])
  const tras = down(model.min[2]) - casa
  if (fits(direita)) return box(direita, zMeio)
  if (fits(esquerda)) return box(esquerda, zMeio)
  if (fits(frente)) return box(xMeio, frente)
  if (fits(tras)) return box(xMeio, tras)
  return box(half - casa, zMeio)
}

/** As sombras no chão: a pegada de cada peça que está no alto (fora do chão). */
export function inventorSombras(doc: MoldaSceneDocument): Array<{ min: Vec3; max: Vec3 }> {
  try {
    return scenePieceBounds(doc)
      .filter((entry) => entry.bounds.min[1] > 0.01)
      .map(({ bounds }) => ({
        min: [bounds.min[0], 0, bounds.min[2]] as Vec3,
        max: [bounds.max[0], 0, bounds.max[2]] as Vec3,
      }))
  } catch {
    return []
  }
}

// ----- movimento -----

const PRESET: Record<
  Exclude<InventorMovimentoId, 'nenhum'>,
  { kind: 'bounce' | 'sway' | 'spin'; axis: 'x' | 'y' | 'z'; amount: number }
> = {
  pular: { kind: 'bounce', axis: 'y', amount: INVENTOR_STEP },
  balancar: { kind: 'sway', axis: 'z', amount: 20 },
  girar: { kind: 'spin', axis: 'y', amount: 1 },
}

/** Os movimentos de uma peça: os clipes com uma faixa só, dela. */
function clipesDa(doc: MoldaSceneDocument, id: string) {
  return (doc.animations ?? []).filter(
    (clip) => clip.tracks.length === 1 && clip.tracks[0]!.nodeId === id,
  )
}

/** O movimento da peça (o primeiro clipe só dela) e a velocidade, ou `null` parada. */
export function inventorMovimento(
  doc: MoldaSceneDocument,
  id: string,
): { kind: Exclude<InventorMovimentoId, 'nenhum'>; vel: number; clipId: string } | null {
  const clip = clipesDa(doc, id)[0]
  if (!clip) return null
  const track = clip.tracks[0]!
  const kind: Exclude<InventorMovimentoId, 'nenhum'> =
    track.channel === 'translation'
      ? 'pular'
      : track.keys[0]?.interpolation === 'linear'
        ? 'girar'
        : 'balancar'
  const raw = clip.duration > 0 ? 1 / clip.duration : 1
  const vel = INVENTOR_VELOCIDADES.reduce((best, value) =>
    Math.abs(value - raw) < Math.abs(best - raw) ? value : best,
  )
  return { kind, vel, clipId: clip.id }
}

/**
 * Troca o movimento da peça (um por peça): os clipes só dela saem e entra o novo, com os presets
 * que o Molda já tem (Pular, Balançar, Girar), na velocidade dada. `nenhum` = parada.
 */
export function inventorComMovimento(
  doc: MoldaSceneDocument,
  id: string,
  kind: InventorMovimentoId,
  vel: number,
  nome: string,
  nextId: () => string = newId,
): MoldaSceneDocument {
  const old = new Set(clipesDa(doc, id).map((clip) => clip.id))
  const without: MoldaSceneDocument = old.size
    ? { ...doc, animations: (doc.animations ?? []).filter((clip) => !old.has(clip.id)) }
    : doc
  if (kind === 'nenhum') return old.size ? finishSceneCommand(without) : doc
  const preset = PRESET[kind]
  return createSceneAnimationPreset(
    without,
    [id],
    {
      ...preset,
      name: `${copy.side.movimentos[kind]} ${nome}`.slice(0, 48),
      duration: 1 / Math.max(INVENTOR_VELOCIDADES[0], vel),
    },
    nextId,
  )
}

// ----- pintar -----

/** A face de cima de cada forma que tem uma: caixa (py), rampa (slope) e tubo (top). */
function topoDa(geometry: SceneGeometry | undefined): 'py' | 'slope' | 'top' | null {
  if (!geometry) return null
  if (geometry.kind === 'box') return 'py'
  if (geometry.kind === 'wedge') return 'slope'
  if (geometry.kind === 'cylinder') return 'top'
  return null
}

const UV_PADRAO: SceneUvTransform = { origin: [0, 0], u: [1, 0], v: [0, 1] }

/** "#RRGGBB" de um material de cor lisa (`null` com paleta). */
export function inventorHexDo(material: SceneMaterial | undefined): string | null {
  if (material?.baseColor.kind !== 'rgba') return null
  const [r, g, b] = material.baseColor.value
  const byte = (c: number) =>
    Math.round(Math.min(1, Math.max(0, c)) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${byte(r)}${byte(g)}${byte(b)}`.toUpperCase()
}

/** A cor da peça e a do topo (a do topo = a da peça quando ele não tem material próprio). */
export function inventorCoresDa(
  doc: MoldaSceneDocument,
  id: string,
): { peca: string | null; topo: string | null; temTopo: boolean } {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return { peca: null, topo: null, temTopo: false }
  const geometry = doc.geometries.find((entry) => entry.id === node.geometryId)
  const material = (materialId: string | undefined) =>
    doc.materials.find((entry) => entry.id === materialId)
  const peca = inventorHexDo(material(node.materialId))
  const face = topoDa(geometry)
  if (!face || !geometry || geometry.kind === 'mesh' || geometry.kind === 'path')
    return { peca, topo: peca, temTopo: false }
  const surface = geometry.surfaces[face]
  return {
    peca,
    topo: surface?.materialId ? inventorHexDo(material(surface.materialId)) : peca,
    temTopo: true,
  }
}

/** O acabamento da peça pelo material dela: fosco (sem brilho) ou com brilho. */
export function inventorBrilho(doc: MoldaSceneDocument, id: string): boolean | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  const material = doc.materials.find((entry) => entry.id === node.materialId)
  return material ? material.roughness < 0.5 : null
}

/**
 * "Só o topo": a face de cima da peça ganha um material só dela com a cor dada (o resto da peça
 * fica). `null` quando a forma não tem topo separado (bola, cone, anel, telhado, malha).
 */
export function paintSceneTop(
  doc: MoldaSceneDocument,
  id: string,
  rgba: [number, number, number, number],
  nextId: () => string = newId,
): MoldaSceneDocument | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  const geometry = doc.geometries.find((entry) => entry.id === node.geometryId)
  const face = topoDa(geometry)
  if (!face || !geometry || geometry.kind === 'mesh' || geometry.kind === 'path') return null
  const usage = sceneAppearanceUsage(doc)
  const current = geometry.surfaces[face]
  const own = current?.materialId
  const users = own ? (usage.materials.get(own) ?? []) : []
  const base = doc.materials.find((entry) => entry.id === (own ?? node.materialId))
  if (!base) return null
  // O material do topo já é só desta peça e só do topo: troca a cor nele.
  const onlyHere =
    own &&
    users.every((user) => user === id) &&
    own !== node.materialId &&
    !Object.entries(geometry.surfaces).some(([key, s]) => key !== face && s?.materialId === own)
  const allocate = allocateSceneId(doc, nextId)
  if (onlyHere) {
    return finishSceneCommand({
      ...doc,
      materials: doc.materials.map((entry) =>
        entry.id === own ? { ...entry, baseColor: { kind: 'rgba' as const, value: rgba } } : entry,
      ),
    })
  }
  const materialId = allocate()
  const material: SceneMaterial = {
    ...base,
    id: materialId,
    name: `${node.name} (topo)`.slice(0, 48),
    baseColor: { kind: 'rgba', value: rgba },
  }
  const shared = doc.nodes.some(
    (other) => other.kind === 'mesh' && other.id !== id && other.geometryId === geometry.id,
  )
  const changed = {
    ...geometry,
    ...(shared ? { id: allocate() } : {}),
    surfaces: {
      ...geometry.surfaces,
      [face]: {
        uv: current?.uv ?? UV_PADRAO,
        materialId,
      },
    },
  } as SceneGeometry
  return finishSceneCommand({
    ...doc,
    nodes: doc.nodes.map((entry) =>
      entry.id === id && entry.kind === 'mesh' ? { ...entry, geometryId: changed.id } : entry,
    ),
    geometries: shared
      ? [...doc.geometries, changed]
      : doc.geometries.map((entry) => (entry.id === geometry.id ? changed : entry)),
    materials: [...doc.materials, material],
  })
}

// ----- plano, versões, arquivo -----

/** O plano que vem do host (as partes da missão do Pensa), cada uma esperando a anterior. */
export function inventorPlanoDoHost(
  parts: ReadonlyArray<{ id: string; name: string }> | undefined,
): InventorPlanPart[] {
  const plan: InventorPlanPart[] = []
  for (const part of parts ?? []) {
    const name = part.name.trim().slice(0, 48)
    if (!name) continue
    plan.push({
      id: /^[A-Za-z0-9_-]{1,40}$/.test(part.id) ? part.id : newInventorId('p'),
      name,
      state: 'fazer',
      dependsOn: plan.at(-1)?.id ?? null,
      check: '',
      estimate: 1,
      took: null,
    })
  }
  return plan.slice(0, 12)
}

/** O nome guardado da versão leva o "por quê" depois de dois pontos. */
export function inventorNomeDaVersao(nome: string, porque: string, max: number): string {
  const n = nome.trim()
  const p = porque.trim()
  return (p ? `${n}: ${p}` : n).slice(0, max)
}

/** O nome e o "por quê" de volta (o "por quê" é o que vem depois do primeiro ": "). */
export function inventorPartesDaVersao(nome: string): { nome: string; porque: string } {
  const at = nome.indexOf(': ')
  return at > 0 ? { nome: nome.slice(0, at), porque: nome.slice(at + 2) } : { nome, porque: '' }
}

/** "drone-patrulha": o nome do arquivo baixado. */
export function inventorArquivo(nome: string): string {
  const slug = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'modelo'
}

/** As conferências que faltam, no texto do "Falta conferir". */
export function inventorFaltam(ids: readonly InventorCheckId[]): string[] {
  return ids.map((id) => copy.conferir.faltam[id])
}

/** As peças visíveis (malhas), para o resumo de "o que mexe". */
export function inventorPecasVisiveis(doc: MoldaSceneDocument): string[] {
  try {
    const index = indexSceneDocument(doc)
    const flags = evaluateSceneNodeFlags(index.scene)
    return doc.nodes
      .filter((node) => node.kind === 'mesh' && !flags.get(node.id)?.hidden)
      .map((node) => node.id)
  } catch {
    return []
  }
}
