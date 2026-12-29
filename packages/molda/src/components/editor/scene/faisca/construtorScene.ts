/**
 * As contas do Molda do Construtor (17/12/2026, prancha 3 do canvas do Construtor) que não
 * dependem de tela: as casas da mesa presa (o mapa do Mover, "as casas B3 a D3"), o encaixe nas
 * casas depois de girar, as medidas do Tamanho em meios blocos, as recusas do ×2 e do ÷2, as
 * perguntas do Prever, o boneco de comparar, o Medir, as conferências e o Plano guardado no
 * aparelho. Puro (o Plano só toca o `localStorage` que receber).
 */
import { CONSTRUTOR_SCENE_COPY, type ConstrutorMedidaId } from '../../../../core/faiscaSceneCopy'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import {
  CASA_DA_MESA_PRESA,
  casaDaMesaPresa,
  casasDaMesaPresa,
  letraDaLinha,
} from '../../../../scene/casasDaMesa'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { evaluateSceneNodeFlags } from '../../../../scene/evaluate'
import {
  SCENE_ROOF,
  SCENE_STACK_STEP,
  scenePieceBounds,
  sceneRestingPlace,
} from '../../../../scene/placement'
import type { ExploradorView } from './exploradorScene'
import { EXPLORADOR_PIECES, type FaiscaPiece } from './faiscaScene'

const pcopy = CONSTRUTOR_SCENE_COPY.predict

/** Meio bloco: o menor passo do Tamanho do Construtor (uma unidade da grade). */
export const CONSTRUTOR_HALF_BLOCK = SCENE_STACK_STEP / 2

export type ConstrutorView = ExploradorView
export const CONSTRUTOR_VIEWS: readonly ConstrutorView[] = ['mesa', 'front', 'right', 'top']

export type ConstrutorJeito = 'mover' | 'tamanho' | 'girar' | 'cor'
export const CONSTRUTOR_JEITOS: readonly ConstrutorJeito[] = ['mover', 'tamanho', 'girar', 'cor']

/** As oito cores da coluna, na ordem do canvas do Construtor. */
export const CONSTRUTOR_COLORS = [
  { name: 'Azul', hex: '#1B5CF3' },
  { name: 'Laranja', hex: '#FF9F43' },
  { name: 'Vermelho', hex: '#CF3F36' },
  { name: 'Amarelo', hex: '#FFC02E' },
  { name: 'Verde', hex: '#2FBF71' },
  { name: 'Roxo', hex: '#6D3BF5' },
  { name: 'Cinza', hex: '#8B9BB4' },
  { name: 'Marrom', hex: '#8B5A3C' },
] as const

/** As sete peças do trilho (as do Explorador), com a cor com que nascem no canvas do Construtor. */
const NEW_COLOR: Record<string, string> = {
  bloco: '#2FBF71',
  bola: '#CF3F36',
  tubo: '#0B7A54',
  cone: '#C8246F',
  telhado: '#FFC02E',
  rampa: '#0E7C86',
  anel: '#6D3BF5',
}
export const CONSTRUTOR_PIECES: readonly FaiscaPiece[] = EXPLORADOR_PIECES.map((piece) => ({
  ...piece,
  color: NEW_COLOR[piece.id] ?? piece.color,
}))

/** Os nomes que a peça ganha "de fábrica" (o do trilho, com ou sem número, e os da oficina comum). */
const FACTORY_NAME =
  /^(bloco|bola|tubo|cone|telhado|rampa|anel|caixa|cilindro|esfera|malha|plano|peça|forma|grupo)( \d+)?$/i

export function nomeDeFabrica(nome: string): boolean {
  return FACTORY_NAME.test(nome.trim())
}

/** O nome da peça nova: "Bloco 1", "Bloco 2"… pelo que já existe com o mesmo começo. */
export function nomeDaPecaNova(document: MoldaSceneDocument, label: string): string {
  const pattern = new RegExp(`^${label} (\\d+)$`)
  let next = 1
  for (const node of document.nodes) {
    const match = pattern.exec(node.name)
    if (match) next = Math.max(next, Number(match[1]) + 1)
  }
  return `${label} ${next}`
}

/** O nome da cópia: "Tábua 2", "Tábua 3"… (o número no fim cresce; sem número, começa no 2). */
export function nomeDaCopia(document: MoldaSceneDocument, nome: string): string {
  const base = nome.replace(/ \d+$/, '')
  const taken = new Set(document.nodes.map((node) => node.name))
  for (let n = 2; n < 1000; n++) {
    const candidate = `${base} ${n}`.slice(0, 48)
    if (!taken.has(candidate)) return candidate
  }
  return base
}

/** As casas que um contorno (visto de cima) cobre: índices e o texto "a casa B3" / "as casas B3 a D3". */
export interface ConstrutorFaixa {
  c0: number
  c1: number
  l0: number
  l1: number
  texto: string
}

const FOLGA = 0.02

export function construtorFaixa(bounds: Bounds, half: number): ConstrutorFaixa {
  const c0 = casaDaMesaPresa(Math.min(bounds.min[0] + FOLGA, bounds.max[0]), half)
  const c1 = casaDaMesaPresa(Math.max(bounds.max[0] - FOLGA, bounds.min[0]), half)
  const l0 = casaDaMesaPresa(Math.min(bounds.min[2] + FOLGA, bounds.max[2]), half)
  const l1 = casaDaMesaPresa(Math.max(bounds.max[2] - FOLGA, bounds.min[2]), half)
  const de = `${letraDaLinha(c0)}${l0 + 1}`
  const ate = `${letraDaLinha(c1)}${l1 + 1}`
  return { c0, c1, l0, l1, texto: de === ate ? `a casa ${de}` : `as casas ${de} a ${ate}` }
}

/** O nome da casa `(coluna, fileira)` do mapa: "B3". */
export function nomeDaCasaDoMapa(coluna: number, fileira: number): string {
  return `${letraDaLinha(coluna)}${fileira + 1}`
}

/** Onde começa a casa `index` (o canto de menor coordenada). */
export function inicioDaCasa(index: number, half: number): number {
  return -half + CASA_DA_MESA_PRESA * index
}

/** Prende `start` para que a peça de `size` fique dentro da mesa (centrada se for maior que ela). */
function prender(start: number, size: number, half: number): number {
  if (size >= 2 * half) return -size / 2
  return Math.min(Math.max(start, -half), half - size)
}

/**
 * O Mover pelo mapa: quanto andar em x e z para o canto de menor coordenada da escolha começar
 * na casa tocada, presa dentro da mesa.
 */
export function construtorMoverDelta(
  bounds: Bounds,
  casa: { coluna: number; fileira: number },
  half: number,
): [number, number] {
  const w = bounds.max[0] - bounds.min[0]
  const d = bounds.max[2] - bounds.min[2]
  const x = prender(inicioDaCasa(casa.coluna, half), w, half)
  const z = prender(inicioDaCasa(casa.fileira, half), d, half)
  return [x - bounds.min[0] || 0, z - bounds.min[2] || 0]
}

/**
 * Depois de girar: com `snap` (a peça ficou alinhada às casas), o canto vai para a linha de casa
 * mais perto; sempre, a escolha volta para dentro da mesa.
 */
export function construtorEncaixe(bounds: Bounds, half: number, snap: boolean): [number, number] {
  const step = CASA_DA_MESA_PRESA
  const fit = (axis: 0 | 2) => {
    const size = bounds.max[axis] - bounds.min[axis]
    const start = snap
      ? Math.round((bounds.min[axis] + half) / step) * step - half
      : bounds.min[axis]
    return prender(start, size, half) - bounds.min[axis] || 0
  }
  return [fit(0), fit(2)]
}

/** O giro em Y do nó no mundo, em radianos, pela primeira coluna da matriz. */
function yawOf(matrix: ArrayLike<number>): number {
  return Math.atan2(-(matrix[2] ?? 0), matrix[0] ?? 1)
}

/**
 * A escolha está alinhada às casas (não virada ⅛)? Cada peça pelo giro em Y no mundo, módulo um
 * quarto de volta; o telhado nasce girado 45° (`SCENE_ROOF`), e é esse o "reto" dele.
 */
export function construtorAlinhada(document: MoldaSceneDocument, ids: readonly string[]): boolean {
  const index = indexSceneDocument(document)
  const covered = coveredMeshes(document, ids)
  return covered.every((id) => {
    const node = index.scene.nodes.get(id)
    const world = index.scene.worldMatrices.get(id)
    if (node?.kind !== 'mesh' || !world) return true
    const geometry = index.geometries.get(node.geometryId)
    const native =
      geometry?.kind === 'cone' && geometry.tessellation?.around === SCENE_ROOF.around
        ? Math.PI / 4
        : 0
    const quarter = Math.PI / 2
    const rest = (((yawOf(world) - native) % quarter) + quarter) % quarter
    return Math.min(rest, quarter - rest) < 1e-3
  })
}

/**
 * A setinha da frente da peça (o Girar do canvas): no meio do topo, apontando para o +x da peça
 * (o comprimento dela) no chão; no telhado, descontado o giro de 45° com que ele nasce.
 */
export function construtorFrente(
  document: MoldaSceneDocument,
  id: string,
): { at: Vec3; dir: [number, number]; size: number } | null {
  const index = indexSceneDocument(document)
  const node = index.scene.nodes.get(id)
  const world = index.scene.worldMatrices.get(id)
  if (node?.kind !== 'mesh' || !world) return null
  let place: ReturnType<typeof sceneRestingPlace>
  try {
    place = sceneRestingPlace(document, [id])
  } catch {
    return null
  }
  if (!place) return null
  const geometry = index.geometries.get(node.geometryId)
  const native =
    geometry?.kind === 'cone' && geometry.tessellation?.around === SCENE_ROOF.around
      ? Math.PI / 4
      : 0
  const x = world[0] ?? 1
  const z = world[2] ?? 0
  const length = Math.hypot(x, z)
  if (length < 1e-9) return null
  // Desfaz o giro com que a peça nasce (o +x do telhado é a diagonal da base).
  const cos = Math.cos(native)
  const sin = Math.sin(native)
  const dir: [number, number] = [
    (x * cos - z * sin) / length || 0,
    (x * sin + z * cos) / length || 0,
  ]
  const { min, max } = place.bounds
  return {
    at: [(min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2],
    dir,
    size: Math.max(1, Math.min(max[0] - min[0], max[2] - min[2])),
  }
}

/** As peças (malhas) cobertas pela escolha: as próprias e as de dentro dos grupos escolhidos. */
export function coveredMeshes(document: MoldaSceneDocument, ids: readonly string[]): string[] {
  const chosen = new Set(ids)
  const parent = new Map(document.nodes.map((node) => [node.id, node.parentId]))
  const inside = (id: string) => {
    let current: string | null | undefined = id
    while (current) {
      if (chosen.has(current)) return true
      current = parent.get(current)
    }
    return false
  }
  return document.nodes.filter((node) => node.kind === 'mesh' && inside(node.id)).map((n) => n.id)
}

/** A escolha (ou algum grupo de cima dela) está travada? Devolve o nome de quem trava. */
export function construtorTravada(
  document: MoldaSceneDocument,
  ids: readonly string[],
): string | null {
  const nodes = new Map(document.nodes.map((node) => [node.id, node]))
  for (const id of [...ids, ...coveredMeshes(document, ids)]) {
    let current = nodes.get(id)
    while (current) {
      if (current.locked) return current.name
      current = current.parentId ? nodes.get(current.parentId) : undefined
    }
  }
  return null
}

/** As medidas que o Tamanho mostra para cada peça e os eixos que cada uma muda. */
export interface ConstrutorMedida {
  id: ConstrutorMedidaId
  axes: readonly (0 | 1 | 2)[]
  /** O tamanho agora, em unidades da grade (2 = um bloco). */
  size: number
}

export function construtorMedidas(piece: string | null, bounds: Bounds): ConstrutorMedida[] {
  const size = (axis: 0 | 1 | 2) => bounds.max[axis] - bounds.min[axis]
  const list: Array<[ConstrutorMedidaId, (0 | 1 | 2)[]]> =
    piece === 'bola'
      ? [['tamanho', [0, 1, 2]]]
      : piece === 'tubo' || piece === 'cone'
        ? [
            ['largura', [0, 2]],
            ['altura', [1]],
          ]
        : piece === 'anel'
          ? [
              ['largura', [0, 2]],
              ['grossura', [1]],
            ]
          : [
              ['comprimento', [0]],
              ['largura', [2]],
              ['altura', [1]],
            ]
  return list.map(([id, axes]) => ({ id, axes, size: size(axes[0]!) }))
}

/**
 * Um passo do Tamanho (meio bloco para mais ou para menos): o tamanho novo, ou o motivo da
 * recusa (menor que meio bloco ou maior que a mesa inteira).
 */
export function construtorPassoDeTamanho(
  size: number,
  maior: boolean,
  half: number,
): { ok: true; size: number } | { ok: false; reason: 'min' | 'max' } {
  // A medida anda de meio em meio bloco: primeiro arredonda para a grade de meios blocos.
  const steps = Math.round(size / CONSTRUTOR_HALF_BLOCK)
  const next = (steps + (maior ? 1 : -1)) * CONSTRUTOR_HALF_BLOCK
  if (next < CONSTRUTOR_HALF_BLOCK - 1e-9) return { ok: false, reason: 'min' }
  if (next > 2 * half + 1e-9) return { ok: false, reason: 'max' }
  return { ok: true, size: next }
}

/**
 * Tudo ×2 e ÷2: cabe? A metade recusa a peça que ficaria menor que meio bloco; o dobro recusa o
 * que passaria da mesa (comprimento é a maior medida do chão depois de dobrar).
 */
export function construtorEscala(
  pieces: readonly Bounds[],
  all: Bounds,
  factor: number,
  half: number,
): { ok: true } | { ok: false; reason: 'pequena' | 'nao-cabe'; comprimento: number } {
  const comprimento = Math.max(all.max[0] - all.min[0], all.max[2] - all.min[2]) * factor
  if (
    factor < 1 &&
    pieces.some((b) =>
      [0, 1, 2].some(
        (axis) => (b.max[axis]! - b.min[axis]!) * factor < CONSTRUTOR_HALF_BLOCK - 1e-9,
      ),
    )
  )
    return { ok: false, reason: 'pequena', comprimento }
  if (factor > 1 && comprimento > 2 * half + 1e-9)
    return { ok: false, reason: 'nao-cabe', comprimento }
  return { ok: true }
}

/** Uma pergunta do Prever: a pergunta, as respostas, a certa e a explicação depois de mostrar. */
export interface ConstrutorPrevisao {
  pergunta: string
  opcoes: ReadonlyArray<{ id: string; nome: string }>
  certo: string
  explica: string
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * "Quais casas vai ocupar" antes de girar ¼ ou ⅛: as respostas saem das casas de antes e de
 * depois. Mesmas casas: "As mesmas de agora" ou "Outras casas"; outras: as casas novas e "As
 * mesmas de agora" (a ordem muda com o sentido, para a certa não ficar sempre no mesmo lugar).
 */
export function construtorPrevisaoGiro(
  quem: string,
  fracao: '¼' | '⅛',
  antes: string,
  depois: string,
  sentido: 1 | -1,
): ConstrutorPrevisao {
  if (antes === depois)
    return {
      pergunta: pcopy.turnSame(quem, fracao),
      opcoes: [
        { id: 'mesmas', nome: pcopy.same },
        { id: 'outras', nome: pcopy.other },
      ],
      certo: 'mesmas',
      explica: pcopy.sameExplain(depois),
    }
  const nova = { id: 'depois', nome: capital(depois) }
  const mesmas = { id: 'antes', nome: pcopy.same }
  return {
    pergunta: pcopy.turnNow(quem, antes, fracao),
    opcoes: sentido > 0 ? [nova, mesmas] : [mesmas, nova],
    certo: 'depois',
    explica: pcopy.otherExplain(depois),
  }
}

/** "Cabe na mesa?" antes de dobrar tudo. */
export function construtorPrevisaoDobro(
  quem: string,
  cabe: boolean,
  comprimento: number,
  casasDaMesa: number,
): ConstrutorPrevisao {
  return {
    pergunta: pcopy.double(quem, casasDaMesa),
    opcoes: [
      { id: 'cabe', nome: pcopy.fits },
      { id: 'nao', nome: pcopy.noFit },
    ],
    certo: cabe ? 'cabe' : 'nao',
    explica: cabe ? pcopy.doubleFits : pcopy.doubleNoFit(comprimento / CASA_DA_MESA_PRESA),
  }
}

/** A frase do Zappy depois da resposta: acertou, errou (com a resposta dela) ou pulou. */
export function construtorRespostaDaPrevisao(
  previsao: ConstrutorPrevisao,
  escolha: string | null,
): string {
  const say = CONSTRUTOR_SCENE_COPY.say
  if (escolha === null) return say.predictSkip(previsao.explica)
  if (escolha === previsao.certo) return say.predictRight(previsao.explica)
  const nome = previsao.opcoes.find((opcao) => opcao.id === escolha)?.nome ?? escolha
  return say.predictWrong(nome, previsao.explica)
}

/** O boneco de comparar: 2 blocos de altura numa casa. Nunca entra no documento. */
export const BONECO_ALTURA = 2 * SCENE_STACK_STEP

export interface ConstrutorBoneco {
  bounds: Bounds
  /** A peça logo acima do boneco (ele no chão, ela por cima) e a folga entre os dois. */
  acima: { id: string; altura: number; folga: number } | null
  /** O boneco subiu numa peça (não estava livre no chão). */
  subiu: boolean
}

const overlaps = (a: Bounds, b: Bounds) =>
  a.min[0] < b.max[0] - 1e-9 &&
  a.max[0] > b.min[0] + 1e-9 &&
  a.min[2] < b.max[2] - 1e-9 &&
  a.max[2] > b.min[2] + 1e-9

/**
 * Onde o boneco fica na casa `(coluna, fileira)`: no chão, ou em cima da peça que estaria
 * dentro dele (como o assentar das peças). No chão, a peça mais baixa que passa por cima dele
 * diz se ele "passa raspando" (folga 0) ou "com folga".
 */
export function construtorBoneco(
  pieces: ReadonlyArray<{ id: string; bounds: Bounds }>,
  casa: { coluna: number; fileira: number },
  half: number,
): ConstrutorBoneco {
  const x = inicioDaCasa(casa.coluna, half)
  const z = inicioDaCasa(casa.fileira, half)
  const foot: Bounds = {
    min: [x, 0, z],
    max: [x + CASA_DA_MESA_PRESA, BONECO_ALTURA, z + CASA_DA_MESA_PRESA],
  }
  const under = pieces.filter((piece) => overlaps(foot, piece.bounds))
  let base = 0
  for (const piece of [...under].sort((a, b) => a.bounds.min[1] - b.bounds.min[1]))
    if (piece.bounds.min[1] < base + BONECO_ALTURA - 1e-6)
      base = Math.max(base, piece.bounds.max[1])
  const bounds: Bounds = {
    min: [x, base, z],
    max: [x + CASA_DA_MESA_PRESA, base + BONECO_ALTURA, z + CASA_DA_MESA_PRESA],
  }
  const above = under
    .filter((piece) => piece.bounds.min[1] >= base + BONECO_ALTURA - 1e-6)
    .sort((a, b) => a.bounds.min[1] - b.bounds.min[1])[0]
  return {
    bounds,
    acima:
      base < 1e-6 && above
        ? {
            id: above.id,
            altura: above.bounds.min[1] / SCENE_STACK_STEP,
            folga: (above.bounds.min[1] - BONECO_ALTURA) / SCENE_STACK_STEP,
          }
        : null,
    subiu: base > 1e-6,
  }
}

/**
 * O Medir entre duas peças: as casas vazias entre os contornos de cima (de lado, em x, e para a
 * frente, em z) e a linha de uma borda à outra, rente ao chão.
 */
export function construtorMedida(
  a: Bounds,
  b: Bounds,
): { dx: number; dz: number; from: Vec3; to: Vec3 } {
  const gap = (axis: 0 | 2) =>
    Math.max(0, b.min[axis] - a.max[axis], a.min[axis] - b.max[axis]) / CASA_DA_MESA_PRESA
  const ends = (axis: 0 | 2): [number, number] => {
    if (a.max[axis] <= b.min[axis]) return [a.max[axis], b.min[axis]]
    if (b.max[axis] <= a.min[axis]) return [a.min[axis], b.max[axis]]
    const middle = (Math.max(a.min[axis], b.min[axis]) + Math.min(a.max[axis], b.max[axis])) / 2
    return [middle, middle]
  }
  const [xa, xb] = ends(0)
  const [za, zb] = ends(2)
  const y = 0.05
  return { dx: gap(0), dz: gap(2), from: [xa, y, za], to: [xb, y, zb] }
}

/** As peças visíveis que não encostam no chão nem numa peça embaixo ("flutuando"). */
export function construtorFlutuando(document: MoldaSceneDocument): string[] {
  const out: string[] = []
  for (const { id } of scenePieceBounds(document)) {
    const place = sceneRestingPlace(document, [id])
    if (place && !place.ground && !place.supports.length) out.push(id)
  }
  return out
}

/** Mesmo dia no relógio do aparelho. */
export function mesmoDia(a: number, b: number): boolean {
  const x = new Date(a)
  const y = new Date(b)
  return (
    x.getFullYear() === y.getFullYear() &&
    x.getMonth() === y.getMonth() &&
    x.getDate() === y.getDate()
  )
}

export interface ConstrutorConferencia {
  id: 'flutuando' | 'vistas' | 'nomes' | 'boneco' | 'versao'
  ok: boolean
  texto: string
  nota: string
}

/**
 * As conferências que valem para qualquer modelo (a ferramenta mede sozinha): nada flutuando,
 * olhou de Frente, de Lado e de Cima, cada peça com nome, comparou com o boneco e uma versão
 * guardada hoje.
 */
export function construtorConferir(input: {
  document: MoldaSceneDocument
  vistas: ReadonlySet<ConstrutorView>
  bonecoUsado: boolean
  now: number
}): ConstrutorConferencia[] {
  const c = CONSTRUTOR_SCENE_COPY.check
  const { document } = input
  const index = indexSceneDocument(document)
  const flags = evaluateSceneNodeFlags(index.scene)
  const pieces = document.nodes.filter(
    (node) => node.kind === 'mesh' && !flags.get(node.id)?.hidden,
  )
  const flutuando = construtorFlutuando(document)
  const solta = document.nodes.find((node) => node.id === flutuando[0])
  const fabrica = document.nodes.find(
    (node) => (node.kind === 'mesh' || node.kind === 'group') && nomeDeFabrica(node.name),
  )
  const faltam = (['front', 'right', 'top'] as const).filter((view) => !input.vistas.has(view))
  const versao = (document.versions ?? []).some((version) => mesmoDia(version.createdAt, input.now))
  return [
    {
      id: 'flutuando',
      ok: pieces.length > 0 && !solta,
      texto: c.floating,
      nota: !pieces.length ? c.floatingEmpty : solta ? c.floatingNo(solta.name) : c.floatingOk,
    },
    {
      id: 'vistas',
      ok: faltam.length === 0,
      texto: c.views,
      nota: faltam.length
        ? c.viewsMissing(
            faltam.map((view) => CONSTRUTOR_SCENE_COPY.look.view[view].toLowerCase()).join(', '),
          )
        : c.ok,
    },
    {
      id: 'nomes',
      ok: pieces.length > 0 && !fabrica,
      texto: c.names,
      nota: !pieces.length ? c.floatingEmpty : fabrica ? c.namesNo(fabrica.name) : c.ok,
    },
    {
      id: 'boneco',
      ok: input.bonecoUsado,
      texto: c.boneco,
      nota: input.bonecoUsado ? c.ok : c.bonecoNo,
    },
    { id: 'versao', ok: versao, texto: c.version, nota: versao ? c.ok : c.versionNo },
  ]
}

/** Uma parte do Plano: Fazer (0), Fazendo (1) ou Feito (2). */
export interface ConstrutorParte {
  id: string
  nome: string
  coluna: 0 | 1 | 2
}

export const planoKey = (projectId: string) => `sz:molda:plano:${projectId}`

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * O Plano do modelo neste aparelho. Com as partes do host (a missão do Pensa), a lista é a dele
 * (com a coluna guardada de cada uma); sem elas, a lista que a criança escreveu.
 */
export function lerPlano(
  projectId: string,
  planParts?: ReadonlyArray<{ id: string; name: string }>,
  store: Storage | null = storage(),
): ConstrutorParte[] {
  let saved: ConstrutorParte[] = []
  try {
    const raw = JSON.parse(store?.getItem(planoKey(projectId)) ?? '[]')
    if (Array.isArray(raw))
      saved = raw.filter(
        (item): item is ConstrutorParte =>
          !!item &&
          typeof item.id === 'string' &&
          typeof item.nome === 'string' &&
          (item.coluna === 0 || item.coluna === 1 || item.coluna === 2),
      )
  } catch {
    saved = []
  }
  if (!planParts?.length) return saved
  return planParts.map((part) => ({
    id: part.id,
    nome: part.name,
    coluna: saved.find((item) => item.id === part.id)?.coluna ?? 0,
  }))
}

export function guardarPlano(
  projectId: string,
  parts: readonly ConstrutorParte[],
  store: Storage | null = storage(),
): void {
  try {
    store?.setItem(planoKey(projectId), JSON.stringify(parts))
  } catch {
    // Sem espaço ou sem permissão: o Plano segue só nesta tela.
  }
}

/** Uma peça (ou o boneco) no desenho 2D das "2 vistas", em unidades da grade. */
export interface ConstrutorDesenho {
  id: string
  forma: 'rect' | 'ellipse' | 'triangle'
  x0: number
  x1: number
  y0: number
  y1: number
  cor: string
}

/**
 * O desenho 2D da mesa (as "2 vistas"): de cima (x para a direita, z para baixo, a mais alta por
 * cima) ou de frente (x para a direita, a altura para cima, a mais perto por cima). Pelos limites
 * de verdade de cada peça; bola, tubo, cone e anel de cima são elipses; de frente, a bola é
 * elipse e o cone, triângulo.
 */
export function construtorDesenho(
  document: MoldaSceneDocument,
  vista: 'top' | 'front',
  colorOf: (id: string) => string,
): ConstrutorDesenho[] {
  const kinds = new Map<string, string>()
  for (const node of document.nodes) {
    if (node.kind !== 'mesh') continue
    const geometry = document.geometries.find((entry) => entry.id === node.geometryId)
    const roof = geometry?.kind === 'cone' && geometry.tessellation?.around === SCENE_ROOF.around
    kinds.set(node.id, roof ? 'roof' : (geometry?.kind ?? 'mesh'))
  }
  const pieces = scenePieceBounds(document)
  const order = [...pieces].sort((a, b) =>
    vista === 'top'
      ? a.bounds.max[1] - b.bounds.max[1]
      : a.bounds.min[2] + a.bounds.max[2] - b.bounds.min[2] - b.bounds.max[2],
  )
  return order.map(({ id, bounds }) => {
    const kind = kinds.get(id)
    const forma: ConstrutorDesenho['forma'] =
      vista === 'top'
        ? kind === 'sphere' || kind === 'cylinder' || kind === 'cone' || kind === 'torus'
          ? 'ellipse'
          : 'rect'
        : kind === 'sphere'
          ? 'ellipse'
          : kind === 'cone' || kind === 'roof'
            ? 'triangle'
            : 'rect'
    return {
      id,
      forma,
      x0: bounds.min[0],
      x1: bounds.max[0],
      y0: vista === 'top' ? bounds.min[2] : bounds.min[1],
      y1: vista === 'top' ? bounds.max[2] : bounds.max[1],
      cor: colorOf(id),
    }
  })
}

/** Quantas casas a mesa tem de lado (o texto do Prever e das recusas). */
export const casasDaMesa = (half: number) => casasDaMesaPresa(half)

/** Como o grupo aparece nas frases e botões: "Grupo Ponte" (ou o nome, se já começa com "Grupo"). */
export function nomeDoGrupo(nome: string): string {
  return /^grupo\b/i.test(nome.trim()) ? nome : `Grupo ${nome}`
}
