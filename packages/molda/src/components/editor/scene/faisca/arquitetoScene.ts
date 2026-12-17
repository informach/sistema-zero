/**
 * As contas PURAS da tela do Molda do Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda
 * para o Arquiteto"): o referencial (mundo, peça, vista) com o zero no centro da mesa e os
 * negativos, a sequência do Prever e as três previsões, o avaliador das relações entre peças (sobre
 * os limites de verdade, `sceneRestingPlace`/`scenePieceBounds`) com o conserto, o que cada vista
 * não mostra e as cores do projeto com nome. Nada aqui toca em React nem no palco.
 *
 * Unidades: 1 bloco = 2 unidades (`SCENE_STACK_STEP`); os números da tela são em blocos.
 */
import type { ArquitetoCor, ArquitetoRelacao } from '@sistemazero/core/creations/arquiteto-work'
import {
  ARQUITETO_SCENE_COPY,
  type ArquitetoReferencialId,
  type ArquitetoTarefaId,
  type InventorVistaId,
} from '../../../../core/faiscaSceneCopy'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import { transformSceneNodes } from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { identityMatrix } from '../../../../scene/matrix'
import { SCENE_STACK_STEP, scenePieceBounds, sceneRestingPlace } from '../../../../scene/placement'
import { faiscaSwatchOf } from './faiscaScene'

const copy = ARQUITETO_SCENE_COPY

export const ARQUITETO_TAREFAS: readonly ArquitetoTarefaId[] = [
  'montar',
  'prever',
  'relacoes',
  'pintar',
  'animar',
  'conferir',
]
export const ARQUITETO_REFERENCIAIS: readonly ArquitetoReferencialId[] = ['mundo', 'peca', 'vista']

/** Um bloco em unidades do documento. */
export const ARQUITETO_BLOCK = SCENE_STACK_STEP
/** O passo do Mover no referencial: meio bloco. */
export const ARQUITETO_STEP = SCENE_STACK_STEP / 2
/** O Prever anda 2 blocos. */
export const ARQUITETO_PREVER_PASSO = 2 * SCENE_STACK_STEP
const EPS = 1e-3

/** Número em blocos, com vírgula e o sinal de menos ("−2", "3,5", "0"). */
export function arquitetoNumero(blocos: number): string {
  const r = Math.round(blocos * 10) / 10
  const v = Object.is(r, -0) ? 0 : r
  return String(v).replace('.', ',').replace('-', '−')
}

/** Os limites de verdade das peças (o telhado pela base real); `null` sem nada visível. */
export function arquitetoBounds(doc: MoldaSceneDocument, ids: readonly string[]): Bounds | null {
  if (!ids.length) return null
  try {
    return sceneRestingPlace(doc, ids)?.bounds ?? null
  } catch {
    return null
  }
}

/** O giro em Y da peça, em graus de 0 a 359 (pela matriz de mundo). */
export function arquitetoGiroGraus(doc: MoldaSceneDocument, id: string): number {
  try {
    const world = indexSceneDocument(doc).scene.worldMatrices.get(id)
    if (!world) return 0
    const angle = (Math.atan2(world[8]!, world[0]!) * 180) / Math.PI
    return ((Math.round(angle) % 360) + 360) % 360
  } catch {
    return 0
  }
}

const meio = (b: Bounds, axis: 0 | 1 | 2) => (b.min[axis] + b.max[axis]) / 2

/**
 * A posição e o giro da escolha no referencial: no do MUNDO o meio da peça em X e Z e a base em Y,
 * em blocos, com o zero no centro da mesa (o lado esquerdo e o de trás são negativos); no da PEÇA ela
 * é a origem dela mesma (zeros); na VISTA não há números (`null`).
 */
export function arquitetoNumeros(
  bounds: Bounds | null,
  giro: number,
  ref: ArquitetoReferencialId,
): { x: number; y: number; z: number; giro: number } | null {
  if (!bounds || ref === 'vista') return null
  if (ref === 'peca') return { x: 0, y: 0, z: 0, giro: 0 }
  return {
    x: meio(bounds, 0) / ARQUITETO_BLOCK,
    y: bounds.min[1] / ARQUITETO_BLOCK,
    z: meio(bounds, 2) / ARQUITETO_BLOCK,
    giro,
  }
}

const limpo = (value: number) => {
  const r = Math.round(value * 1e6) / 1e6
  return r === 0 ? 0 : r
}

/** O X de uma peça girada `graus` em Y, no chão (x, z). Giro positivo leva +X para −Z. */
export function arquitetoXDaPeca(graus: number): [number, number] {
  const a = (graus * Math.PI) / 180
  return [limpo(Math.cos(a)), limpo(-Math.sin(a))]
}

const unit = (v: Vec3): Vec3 => {
  const n = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / n, v[1] / n, v[2] / n]
}

/**
 * As direções dos eixos X, Y e Z desenhados no palco: as do mundo, as da peça girada (em Y) ou as da
 * vista (direita e cima da tela, e Z vindo para quem olha).
 */
export function arquitetoEixosDirs(
  ref: ArquitetoReferencialId,
  giro: number,
  vista: InventorVistaId,
): [Vec3, Vec3, Vec3] {
  if (ref === 'mundo')
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
  if (ref === 'peca') {
    const [x, z] = arquitetoXDaPeca(giro)
    // O Z da peça é o X dela girado ¼ de volta para a frente: sem giro, igual ao do mundo.
    return [
      [x, 0, z],
      [0, 1, 0],
      [limpo(-z), 0, x],
    ]
  }
  if (vista === 'frente')
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
  if (vista === 'lado')
    return [
      [0, 0, -1],
      [0, 1, 0],
      [1, 0, 0],
    ]
  if (vista === 'cima')
    return [
      [1, 0, 0],
      [0, 0, -1],
      [0, 1, 0],
    ]
  // A mesa na diagonal (1, 1, 1) e as 4 vistas (a grande é a diagonal).
  return [unit([1, 0, -1]), unit([-1, 2, -1]), unit([1, 1, 1])]
}

/** O delta do Mover meio bloco num eixo do chão, no referencial do mundo ou da peça. */
export function arquitetoMoverDelta(
  eixo: 'X' | 'Z',
  sinal: 1 | -1,
  ref: 'mundo' | 'peca',
  giro: number,
): Vec3 {
  const [x, z] = ref === 'peca' ? arquitetoXDaPeca(giro) : [1, 0]
  const dir: [number, number] = eixo === 'X' ? [x, z] : [limpo(-z), x]
  return [limpo(dir[0] * sinal * ARQUITETO_STEP), 0, limpo(dir[1] * sinal * ARQUITETO_STEP)]
}

/** Mover peças por um delta do mundo (unidades). O mesmo documento quando o delta é zero. */
export function arquitetoTranslate(
  doc: MoldaSceneDocument,
  ids: readonly string[],
  delta: Vec3,
): MoldaSceneDocument {
  const matrix = identityMatrix()
  matrix[12] = delta[0]
  matrix[13] = delta[1]
  matrix[14] = delta[2]
  return transformSceneNodes(doc, ids, matrix)
}

// ----- Prever -----

export type ArquitetoOrdem = 'girar' | 'mover'
export type ArquitetoLetra = 'A' | 'B' | 'C'

export interface ArquitetoOpcao {
  letra: ArquitetoLetra
  /** O deslocamento no chão (x, z), em unidades, e se a peça gira. */
  delta: [number, number]
  gira: boolean
}

/**
 * As três previsões, vistas de cima: A = anda em X do mundo e gira; B = anda no X da peça DEPOIS do
 * giro e gira; C = anda em X do mundo e esquece o giro. (Na peça sem giro, como no canvas, B vai para
 * trás.)
 */
export function arquitetoOpcoes(giro: number): ArquitetoOpcao[] {
  const passo = ARQUITETO_PREVER_PASSO
  const [bx, bz] = arquitetoXDaPeca(giro + 90)
  return [
    { letra: 'A', delta: [passo, 0], gira: true },
    { letra: 'B', delta: [limpo(bx * passo), limpo(bz * passo)], gira: true },
    { letra: 'C', delta: [passo, 0], gira: false },
  ]
}

/** O deslocamento de verdade da sequência (o giro é no lugar, em volta do meio da peça). */
export function arquitetoSequenciaDelta(
  ordem: ArquitetoOrdem,
  ref: 'mundo' | 'peca',
  giro: number,
): [number, number] {
  const passo = ARQUITETO_PREVER_PASSO
  if (ref === 'mundo') return [passo, 0]
  const [x, z] = arquitetoXDaPeca(ordem === 'girar' ? giro + 90 : giro)
  return [limpo(x * passo), limpo(z * passo)]
}

/**
 * A letra do resultado: a opção que gira e bate com o deslocamento de verdade. Mover primeiro no X
 * de uma peça já girada pode dar um lugar que não é A nem B: aí `null` (nenhuma das três).
 */
export function arquitetoResultado(
  ordem: ArquitetoOrdem,
  ref: 'mundo' | 'peca',
  giro: number,
): ArquitetoLetra | null {
  const [dx, dz] = arquitetoSequenciaDelta(ordem, ref, giro)
  const hit = arquitetoOpcoes(giro).find(
    (opcao) =>
      opcao.gira && Math.abs(opcao.delta[0] - dx) < EPS && Math.abs(opcao.delta[1] - dz) < EPS,
  )
  return hit?.letra ?? null
}

/** O porquê da comparação (frases fixas da plataforma). */
export function arquitetoPorque(ordem: ArquitetoOrdem, ref: 'mundo' | 'peca'): string {
  if (ref === 'mundo') return copy.prever.porque.mundo
  return ordem === 'mover' ? copy.prever.porque.moverPrimeiro : copy.prever.porque.peca
}

/** A caixa onde a peça pararia numa opção (o fantasma roxo da previsão). */
export function arquitetoFantasma(bounds: Bounds, opcao: ArquitetoOpcao): Bounds {
  const [dx, dz] = opcao.delta
  const cx = meio(bounds, 0) + dx
  const cz = meio(bounds, 2) + dz
  // Girada ¼ de volta, a pegada troca a largura pelo fundo.
  const w = opcao.gira ? bounds.max[2] - bounds.min[2] : bounds.max[0] - bounds.min[0]
  const d = opcao.gira ? bounds.max[0] - bounds.min[0] : bounds.max[2] - bounds.min[2]
  return {
    min: [cx - w / 2, bounds.min[1], cz - d / 2],
    max: [cx + w / 2, bounds.max[1], cz + d / 2],
  }
}

/** A sequência do Prever: a ordem dos dois passos e o referencial do passo de mover. */
export interface ArquitetoSequencia {
  ordem: ArquitetoOrdem
  ref: 'mundo' | 'peca'
}

/** O que a coluna do Prever mostra: onde a peça está, as três opções e o resultado de verdade. */
export interface ArquitetoPrevisaoAberta {
  agora: Bounds
  giro: number
  opcoes: Record<ArquitetoLetra, Bounds>
  /** A letra que a sequência dá (`null` = um lugar fora das três). */
  resultado: ArquitetoLetra | null
  /** O deslocamento de verdade no chão (x, z), em unidades. */
  delta: [number, number]
}

/** A previsão aberta para uma peça; `null` sem limites (peça sem nada visível). */
export function arquitetoPrevisao(
  doc: MoldaSceneDocument,
  id: string,
  seq: ArquitetoSequencia,
): ArquitetoPrevisaoAberta | null {
  const agora = arquitetoBounds(doc, [id])
  if (!agora) return null
  const giro = arquitetoGiroGraus(doc, id)
  const [a, b, c] = arquitetoOpcoes(giro) as [ArquitetoOpcao, ArquitetoOpcao, ArquitetoOpcao]
  return {
    agora,
    giro,
    opcoes: {
      A: arquitetoFantasma(agora, a),
      B: arquitetoFantasma(agora, b),
      C: arquitetoFantasma(agora, c),
    },
    resultado: arquitetoResultado(seq.ordem, seq.ref, giro),
    delta: arquitetoSequenciaDelta(seq.ordem, seq.ref, giro),
  }
}

/**
 * Girar `graus` em Y em volta do meio da peça e andar (dx, dz), numa matriz só (um comando, um
 * desfazer). O giro é pelo meio de verdade, não pelo ponto de giro do Animar.
 */
function giraEAnda(
  doc: MoldaSceneDocument,
  id: string,
  graus: number,
  delta: [number, number],
): MoldaSceneDocument {
  const b = arquitetoBounds(doc, [id])
  if (!b) return doc
  const cx = meio(b, 0)
  const cz = meio(b, 2)
  const a = (graus * Math.PI) / 180
  const c = limpo(Math.cos(a))
  const s = limpo(Math.sin(a))
  const m = identityMatrix()
  // Ry em colunas: o X vai para (c, 0, −s) e o Z para (s, 0, c).
  m[0] = c
  m[2] = -s
  m[8] = s
  m[10] = c
  m[12] = limpo(cx - (c * cx + s * cz) + delta[0])
  m[14] = limpo(cz - (-s * cx + c * cz) + delta[1])
  return transformSceneNodes(doc, [id], m)
}

/** Aplica a sequência do Prever na peça: ¼ de volta em Y no lugar e o passo de mover. */
export function arquitetoAplicaSequencia(
  doc: MoldaSceneDocument,
  id: string,
  seq: ArquitetoSequencia,
): MoldaSceneDocument {
  const giro = arquitetoGiroGraus(doc, id)
  return giraEAnda(doc, id, 90, arquitetoSequenciaDelta(seq.ordem, seq.ref, giro))
}

/** Volta a sequência aplicada (o deslocamento que ela deu), num passo novo. */
export function arquitetoDesfazSequencia(
  doc: MoldaSceneDocument,
  id: string,
  delta: readonly [number, number],
): MoldaSceneDocument {
  return giraEAnda(doc, id, -90, [-delta[0], -delta[1]])
}

// ----- Relações -----

export interface ArquitetoConserto {
  /** A peça que se move no conserto e quanto (unidades). */
  id: string
  delta: Vec3
}

export interface ArquitetoAvaliacao {
  relacao: ArquitetoRelacao
  ok: boolean
  /** As duas peças ainda existem (sem elas a relação não se confere nem se conserta). */
  existe: boolean
  nota: string
  conserto: ArquitetoConserto | null
}

const overlap = (a: Bounds, b: Bounds, axis: 0 | 1 | 2) =>
  Math.min(a.max[axis], b.max[axis]) - Math.max(a.min[axis], b.min[axis])

/** O vão entre as caixas num eixo (negativo = se cruzam). */
const vao = (a: Bounds, b: Bounds, axis: 0 | 1 | 2) =>
  Math.max(a.min[axis] - b.max[axis], b.min[axis] - a.max[axis])

const blocos = (unidades: number) => {
  const b = Math.abs(unidades) / ARQUITETO_BLOCK
  return `${arquitetoNumero(b)} ${b === 1 ? 'bloco' : 'blocos'}`
}

/**
 * Confere uma relação entre duas peças pelos limites de verdade e diz como consertar (mexendo
 * só uma peça, num comando só). Tipos:
 * - encostadas: as caixas se tocam numa face (vão zero num eixo e cruzam nos outros dois);
 * - alinhadas: os meios batem em X ou em Z (o eixo de menor diferença);
 * - mesmaAltura: as bases em Y iguais;
 * - espelhadas: a segunda é o reflexo da primeira no X = 0 (mesmo tamanho, mesma altura e fundo);
 * - apoiada: a primeira está em cima da segunda (base na altura do topo, com as pegadas cruzando).
 */
export function arquitetoAvaliaRelacao(
  doc: MoldaSceneDocument,
  relacao: ArquitetoRelacao,
  caixas?: ReadonlyMap<string, Bounds>,
): ArquitetoAvaliacao {
  const [ia, ib] = relacao.pecas
  const box = (id: string) => caixas?.get(id) ?? arquitetoBounds(doc, [id])
  const nodeIds = new Set(doc.nodes.map((node) => node.id))
  const a = nodeIds.has(ia) ? box(ia) : null
  const b = nodeIds.has(ib) ? box(ib) : null
  const n = copy.relacoes.nota
  if (!a || !b) return { relacao, ok: false, existe: false, nota: n.sumiu, conserto: null }
  switch (relacao.tipo) {
    case 'encostadas': {
      const gaps = ([0, 1, 2] as const).map((axis) => vao(a, b, axis))
      const axis = ([0, 1, 2] as const).reduce<0 | 1 | 2>(
        (best, i) => (gaps[i]! > gaps[best]! ? i : best),
        0,
      )
      const cruza = ([0, 1, 2] as const)
        .filter((i) => i !== axis)
        .every((i) => overlap(a, b, i) > EPS)
      const ok = Math.abs(gaps[axis]!) < EPS && cruza
      const delta: Vec3 = [0, 0, 0]
      if (!ok && gaps[axis]! > EPS)
        delta[axis] =
          b.min[axis] >= a.max[axis] ? a.max[axis] - b.min[axis] : a.min[axis] - b.max[axis]
      return {
        relacao,
        ok,
        existe: true,
        nota: n.encostadas(ok, blocos(Math.max(0, gaps[axis]!))),
        conserto: ok || delta.every((v) => v === 0) ? null : { id: ib, delta },
      }
    }
    case 'alinhadas': {
      const dx = meio(a, 0) - meio(b, 0)
      const dz = meio(a, 2) - meio(b, 2)
      const axis = Math.abs(dx) <= Math.abs(dz) ? 0 : 2
      const dif = axis === 0 ? dx : dz
      const ok = Math.abs(dif) < EPS
      const delta: Vec3 = [0, 0, 0]
      delta[axis] = dif
      return {
        relacao,
        ok,
        existe: true,
        nota: n.alinhadas(ok, axis === 0 ? 'X' : 'Z', blocos(dif)),
        conserto: ok ? null : { id: ib, delta },
      }
    }
    case 'mesmaAltura': {
      const dif = a.min[1] - b.min[1]
      const ok = Math.abs(dif) < EPS
      return {
        relacao,
        ok,
        existe: true,
        nota: n.mesmaAltura(
          ok,
          arquitetoNumero(a.min[1] / ARQUITETO_BLOCK),
          arquitetoNumero(b.min[1] / ARQUITETO_BLOCK),
        ),
        conserto: ok ? null : { id: ib, delta: [0, dif, 0] },
      }
    }
    case 'espelhadas': {
      const delta: Vec3 = [-meio(a, 0) - meio(b, 0), a.min[1] - b.min[1], meio(a, 2) - meio(b, 2)]
      const mesmoTamanho = ([0, 1, 2] as const).every(
        (i) => Math.abs(a.max[i] - a.min[i] - (b.max[i] - b.min[i])) < EPS,
      )
      const ok = mesmoTamanho && delta.every((v) => Math.abs(v) < EPS)
      return {
        relacao,
        ok,
        existe: true,
        nota: n.espelhadas(ok),
        conserto: ok || !mesmoTamanho ? null : { id: ib, delta },
      }
    }
    case 'apoiada': {
      const dif = b.max[1] - a.min[1]
      const cruza = overlap(a, b, 0) > EPS && overlap(a, b, 2) > EPS
      const ok = Math.abs(dif) < EPS && cruza
      return {
        relacao,
        ok,
        existe: true,
        nota: n.apoiada(ok),
        conserto: ok || !cruza ? null : { id: ia, delta: [0, dif, 0] },
      }
    }
  }
}

/** Todas as relações conferidas, as quebradas primeiro (a ordem entre iguais fica). */
export function arquitetoRelacoes(
  doc: MoldaSceneDocument,
  relacoes: readonly ArquitetoRelacao[],
): ArquitetoAvaliacao[] {
  let caixas: Map<string, Bounds> | undefined
  try {
    caixas = new Map(scenePieceBounds(doc).map((entry) => [entry.id, entry.bounds]))
  } catch {
    caixas = undefined
  }
  // Grupos não estão nas caixas por peça: caem no `sceneRestingPlace` do grupo.
  const all = relacoes.map((relacao) => arquitetoAvaliaRelacao(doc, relacao, caixas))
  return [...all.filter((entry) => !entry.ok), ...all.filter((entry) => entry.ok)]
}

/** O nome da relação com os nomes das peças (texto da criança: nunca para a voz da plataforma). */
export function arquitetoNomeDaRelacao(
  relacao: ArquitetoRelacao,
  nome: (id: string) => string,
): string {
  const [a, b] = relacao.pecas
  return copy.relacoes.nome[relacao.tipo](nome(a), nome(b))
}

// ----- Vistas -----

/**
 * O que a vista não mostra: a frase fixa da vista e o que o modelo de agora esconde nela (peça
 * coberta por outra de frente ou de lado; de cima, peças em alturas diferentes que se sobrepõem no
 * chão). No máximo quatro linhas.
 */
export function arquitetoNaoMostra(doc: MoldaSceneDocument, vista: InventorVistaId): string[] {
  const out: string[] = [...copy.vistas[vista]]
  let pieces: Array<{ id: string; bounds: Bounds }>
  try {
    pieces = scenePieceBounds(doc)
  } catch {
    return out
  }
  const nomes = new Map(doc.nodes.map((node) => [node.id, node.name]))
  if (vista === 'frente' || vista === 'lado') {
    // De frente: desenho em x, y e a frente é +z. De lado (a vista `right`): desenho em z, y e a
    // frente é +x.
    const [u, d] = vista === 'frente' ? ([0, 2] as const) : ([2, 0] as const)
    for (const { id, bounds } of pieces) {
      const coberta = pieces.some(
        (other) =>
          other.id !== id &&
          other.bounds.min[u] <= bounds.min[u] + EPS &&
          other.bounds.max[u] >= bounds.max[u] - EPS &&
          other.bounds.min[1] <= bounds.min[1] + EPS &&
          other.bounds.max[1] >= bounds.max[1] - EPS &&
          other.bounds.min[d] >= bounds.max[d] - EPS,
      )
      if (coberta) out.push(copy.vistas.escondida(nomes.get(id) ?? ''))
    }
  }
  if (vista === 'cima') {
    outer: for (let i = 0; i < pieces.length; i++)
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i]!
        const b = pieces[j]!
        if (
          overlap(a.bounds, b.bounds, 0) > EPS &&
          overlap(a.bounds, b.bounds, 2) > EPS &&
          Math.abs(a.bounds.max[1] - b.bounds.max[1]) > EPS
        ) {
          out.push(copy.vistas.alturas(nomes.get(a.id) ?? '', nomes.get(b.id) ?? ''))
          break outer
        }
      }
  }
  return out.slice(0, 4)
}

// ----- Pintar -----

/** A cor do projeto com esse nome (sem caixa nem espaços nas pontas), se houver. */
export function arquitetoCorPeloNome(
  cores: readonly ArquitetoCor[],
  nome: string,
): ArquitetoCor | undefined {
  const alvo = nome.trim().toLocaleLowerCase('pt-BR')
  return cores.find((cor) => cor.nome.trim().toLocaleLowerCase('pt-BR') === alvo)
}

const HEX = /^#[0-9a-f]{6}$/

/** A cor de base da peça como `#rrggbb` (cor lisa ou da paleta do modelo); `null` sem cor lisa. */
export function arquitetoHexDaPeca(doc: MoldaSceneDocument, id: string): string | null {
  const swatch = faiscaSwatchOf(doc, id)
  if (!swatch) return null
  const lower = swatch.toLowerCase()
  if (HEX.test(lower)) return lower
  const rgb = /^rgb\((\d+) (\d+) (\d+)\)$/.exec(lower)
  if (!rgb) return null
  return `#${rgb
    .slice(1, 4)
    .map((v) => Number(v).toString(16).padStart(2, '0'))
    .join('')}`
}

/** As peças que estão com essa cor de base (a troca da cor com nome muda todas juntas). */
export function arquitetoPecasDaCor(doc: MoldaSceneDocument, hex: string): string[] {
  const alvo = hex.toLowerCase()
  return doc.nodes
    .filter((node) => node.kind === 'mesh' && arquitetoHexDaPeca(doc, node.id) === alvo)
    .map((node) => node.id)
}

/** Um id novo para o trabalho do Arquiteto (relação, previsão, cor). */
export function arquitetoNovoId(prefixo: string, existentes: readonly { id: string }[]): string {
  const usados = new Set(existentes.map((entry) => entry.id))
  for (let i = existentes.length + 1; ; i++) {
    const id = `${prefixo}${i}`
    if (!usados.has(id)) return id
  }
}
