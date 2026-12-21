/**
 * As contas PURAS da tela do Molda do Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda
 * para o Arquiteto"): o referencial (mundo, peça, vista) com o zero no centro da mesa e os
 * negativos, a sequência do Prever e as três previsões, o avaliador das relações entre peças (sobre
 * os limites de verdade, `sceneRestingPlace`/`scenePieceBounds`) com o conserto, o que cada vista
 * não mostra e as cores do projeto com nome. Nada aqui toca em React nem no palco.
 *
 * Unidades: 1 bloco = 2 unidades (`SCENE_STACK_STEP`); os números da tela são em blocos.
 */
import {
  ARQUITETO_VISTAS,
  type ArquitetoCor,
  type ArquitetoCriterio,
  type ArquitetoRelacao,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  ARQUITETO_SCENE_COPY,
  type ArquitetoReferencialId,
  type ArquitetoTarefaId,
  type InventorVistaId,
} from '../../../../core/faiscaSceneCopy'
import { newId } from '../../../../core/id'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import type { SceneAnimationClip, SceneAnimationTrack } from '../../../../scene/animation'
import {
  allocateSceneId,
  finishSceneCommand,
  requireEditableScene,
  sceneCommandSelection,
} from '../../../../scene/commandContext'
import {
  convertSceneNodesToMesh,
  editSceneMesh,
  transformSceneNodes,
} from '../../../../scene/commands'
import type { MoldaSceneDocument, SceneMeshGeometry } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import {
  type AffineMatrix,
  affineInverse,
  identityMatrix,
  type Quaternion,
  quaternionFromEulerXYZ,
  transformDirection,
} from '../../../../scene/matrix'
import { extrudeMeshFaces } from '../../../../scene/meshExtrude'
import { sceneGeometryMesh } from '../../../../scene/parametricGeometry'
import { sceneLocalBounds, sceneNodePivot } from '../../../../scene/pivot'
import { SCENE_STACK_STEP, scenePieceBounds, sceneRestingPlace } from '../../../../scene/placement'
import { readSceneAnimationClip } from '../../../../scene/readAnimation'
import { rigidSceneAnimationClip } from '../../../../scene/rigidEmptyAnimations'
import { triangulateFace } from '../../../../scene/triangulate'
import { requireScene } from '../../../../scene/validation'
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

// ================================================================================================
// Rodada 2 (18/12/2026): poses, ferramentas novas, escala pela finalidade, critérios por vista,
// decisões, pendências e alternativas. Tudo PURO.
// ================================================================================================

// ----- Animar: poses (2 a 4) -----

/** Uma pose da peça: o giro em Y (graus, de ⅛ em ⅛) e quanto ela sobe (blocos, de meio em meio). */
export interface ArquitetoPose {
  nome: string
  giro: number
  altura: number
}

export const ARQUITETO_POSES_MIN = 2
export const ARQUITETO_POSES_MAX = 4
/** O começo do nome do clipe das poses (os nomes das poses vêm depois, separados por " | "). */
export const ARQUITETO_POSES_PREFIXO = 'Poses: '
/** Segundos por volta (da primeira pose até ela de novo), como a velocidade do Inventor. */
export const ARQUITETO_POSES_SEGUNDOS = [1, 2, 3, 4] as const
const CLIP_NOME_MAX = 48

const giroLimpo = (graus: number) => {
  const passo = Math.round(graus / 45) * 45
  const norm = ((passo % 360) + 360) % 360
  return norm > 180 ? norm - 360 : norm
}
const alturaLimpa = (blocos: number) => Math.round(blocos * 2) / 2

/** O nome do clipe com os nomes das poses (cortados para caber em 48 letras). */
export function arquitetoNomeDasPoses(nomes: readonly string[]): string {
  const limpos = nomes.map((nome, i) => {
    const t = nome.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()
    return t || copy.poses.padrao(i + 1)
  })
  const sobra = CLIP_NOME_MAX - ARQUITETO_POSES_PREFIXO.length - 3 * (limpos.length - 1)
  const cada = Math.max(1, Math.floor(sobra / Math.max(1, limpos.length)))
  return `${ARQUITETO_POSES_PREFIXO}${limpos.map((t) => t.slice(0, cada).trim() || '·').join(' | ')}`
}

const quatMul = (a: readonly number[], b: readonly number[]): Quaternion => {
  const [ax, ay, az, aw] = a as [number, number, number, number]
  const [bx, by, bz, bw] = b as [number, number, number, number]
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ]
}

/** O clipe das poses da peça: o nome começa por "Poses: " e só mexe nela (giro e posição). */
export function arquitetoClipeDasPoses(
  doc: MoldaSceneDocument,
  id: string,
): SceneAnimationClip | null {
  return (
    (doc.animations ?? []).find(
      (clip) =>
        clip.name.startsWith(ARQUITETO_POSES_PREFIXO) &&
        clip.tracks.length === 2 &&
        clip.tracks.every((track) => track.nodeId === id) &&
        clip.tracks.some((track) => track.channel === 'rotation') &&
        clip.tracks.some((track) => track.channel === 'translation'),
    ) ?? null
  )
}

/**
 * As poses guardadas da peça (`null` sem o clipe). O clipe pode estar no espaço da peça
 * (`local-delta`) ou no absoluto (`local`, peça com giro/posição em TRS): as duas leituras dão o
 * giro e a subida RELATIVOS ao lugar de descanso.
 */
export function arquitetoPoses(
  doc: MoldaSceneDocument,
  id: string,
): { clipId: string; poses: ArquitetoPose[]; segundos: number } | null {
  const clip = arquitetoClipeDasPoses(doc, id)
  if (!clip) return null
  const nomes = clip.name.slice(ARQUITETO_POSES_PREFIXO.length).split(' | ')
  const rot = clip.tracks.find((track) => track.channel === 'rotation')!
  const mov = clip.tracks.find((track) => track.channel === 'translation')!
  const n = nomes.length
  if (n < ARQUITETO_POSES_MIN || n > ARQUITETO_POSES_MAX) return null
  if (rot.keys.length < n || mov.keys.length < n) return null
  const node = doc.nodes.find((entry) => entry.id === id)
  const rest = clip.space === 'local' && node?.transform.kind === 'trs' ? node.transform : null
  const poses = nomes.map((nome, i): ArquitetoPose => {
    let q = rot.keys[i]!.value as readonly number[]
    let dy = (mov.keys[i]!.value as Vec3)[1]
    if (rest) {
      const r = rest.rotation
      q = quatMul([-r[0], -r[1], -r[2], r[3]], q)
      dy = (dy - rest.translation[1]) / (rest.scale[1] || 1)
    }
    const graus = (2 * Math.atan2(q[1]!, q[3]!) * 180) / Math.PI
    return { nome, giro: giroLimpo(graus), altura: alturaLimpa(dy / ARQUITETO_BLOCK) }
  })
  return { clipId: clip.id, poses, segundos: clip.duration }
}

/** O instante (segundos) em que a pose `i` aparece no clipe de `n` poses. */
export function arquitetoTempoDaPose(i: number, n: number, segundos: number): number {
  return (segundos * i) / Math.max(1, n)
}

/**
 * Grava as poses como um clipe do documento (um só por peça, trocado no lugar): a pose 1, a 2... e a
 * 1 de novo no fim (uma volta), com o meio feito pelo Molda (`smooth`). O giro é em volta do ponto
 * de giro da peça (o pivô). Recusa (lança) peça travada.
 */
export function arquitetoComPoses(
  doc: MoldaSceneDocument,
  id: string,
  poses: readonly ArquitetoPose[],
  segundos: number,
  nextId: () => string = newId,
): MoldaSceneDocument {
  const selected = sceneCommandSelection(doc, [id])
  requireEditableScene(selected)
  requireScene(
    poses.length >= ARQUITETO_POSES_MIN && poses.length <= ARQUITETO_POSES_MAX,
    'poses',
    copy.poses.say.quantas,
  )
  const n = poses.length
  const tempo = (i: number) => (i === n ? segundos : arquitetoTempoDaPose(i, n, segundos))
  const seq = [...poses, poses[0]!]
  const rotation: SceneAnimationTrack = {
    nodeId: id,
    channel: 'rotation',
    keys: seq.map((pose, i) => ({
      time: tempo(i),
      value: quaternionFromEulerXYZ([0, giroLimpo(pose.giro), 0]),
      interpolation: 'smooth' as const,
    })),
  }
  const translation: SceneAnimationTrack = {
    nodeId: id,
    channel: 'translation',
    keys: seq.map((pose, i) => ({
      time: tempo(i),
      value: [0, alturaLimpa(pose.altura) * ARQUITETO_BLOCK, 0] as Vec3,
      interpolation: 'smooth' as const,
    })),
  }
  const antigo = arquitetoClipeDasPoses(doc, id)
  const clip = rigidSceneAnimationClip(
    doc,
    readSceneAnimationClip({
      id: antigo?.id ?? allocateSceneId(doc, nextId)(),
      name: arquitetoNomeDasPoses(poses.map((pose) => pose.nome)),
      duration: segundos,
      fps: 24,
      loop: true,
      space: 'local-delta',
      tracks: [rotation, translation],
    }),
  )
  const animations = antigo
    ? (doc.animations ?? []).map((entry) => (entry.id === antigo.id ? clip : entry))
    : [...(doc.animations ?? []), clip]
  if (antigo && JSON.stringify(antigo) === JSON.stringify(clip)) return doc
  return finishSceneCommand({ ...doc, animations })
}

/** Tira o clipe das poses da peça (o mesmo documento quando não há). */
export function arquitetoSemPoses(doc: MoldaSceneDocument, id: string): MoldaSceneDocument {
  const clip = arquitetoClipeDasPoses(doc, id)
  if (!clip) return doc
  requireEditableScene(sceneCommandSelection(doc, [id]))
  return finishSceneCommand({
    ...doc,
    animations: (doc.animations ?? []).filter((entry) => entry.id !== clip.id),
  })
}

// ----- Ferramentas novas: pivô livre, puxar, malha e unir -----

export type ArquitetoFerramentaId = 'pivo' | 'puxar' | 'malha' | 'unir'
export const ARQUITETO_FERRAMENTAS: readonly ArquitetoFerramentaId[] = [
  'pivo',
  'puxar',
  'malha',
  'unir',
]
export type ArquitetoLado = 'cima' | 'frente' | 'tras' | 'esquerda' | 'direita' | 'baixo'
export const ARQUITETO_LADOS: readonly ArquitetoLado[] = [
  'cima',
  'frente',
  'tras',
  'esquerda',
  'direita',
  'baixo',
]
const LADO_DIR: Record<ArquitetoLado, Vec3> = {
  cima: [0, 1, 0],
  baixo: [0, -1, 0],
  frente: [0, 0, 1],
  tras: [0, 0, -1],
  direita: [1, 0, 0],
  esquerda: [-1, 0, 0],
}
export type ArquitetoEixo = 0 | 1 | 2

const comprimento = (v: Vec3) => Math.hypot(v[0], v[1], v[2])

function mundoDa(doc: MoldaSceneDocument, id: string): AffineMatrix {
  const world = indexSceneDocument(doc).scene.worldMatrices.get(id)
  requireScene(world, 'node', copy.semPeca)
  return world as AffineMatrix
}

/** O ponto de giro da peça agora, em blocos, a partir do meio dela (nos eixos da peça). */
export function arquitetoPivoNumeros(doc: MoldaSceneDocument, id: string): Vec3 | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  try {
    const local = sceneLocalBounds(doc, id)
    if (!local) return null
    const world = mundoDa(doc, id)
    const pivo = sceneNodePivot(node)
    return [0, 1, 2].map((axis) => {
      const escala = comprimento([world[axis * 4]!, world[axis * 4 + 1]!, world[axis * 4 + 2]!])
      return alturaLimpa(((pivo[axis]! - local.center[axis]!) * escala) / ARQUITETO_BLOCK)
    }) as Vec3
  } catch {
    return null
  }
}

/**
 * O pivô livre: o ponto de giro anda meio bloco num eixo da PEÇA. Não sai mais de meio bloco para
 * fora da peça (`null` = recusa). Devolve o ponto novo (coordenadas da peça).
 */
export function arquitetoPivoMovido(
  doc: MoldaSceneDocument,
  id: string,
  eixo: ArquitetoEixo,
  sinal: 1 | -1,
): Vec3 | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  const local = sceneLocalBounds(doc, id)
  if (!local) return null
  const world = mundoDa(doc, id)
  const escala = comprimento([world[eixo * 4]!, world[eixo * 4 + 1]!, world[eixo * 4 + 2]!]) || 1
  const passo = ARQUITETO_STEP / escala
  const ponto = [...sceneNodePivot(node)] as Vec3
  ponto[eixo] = ponto[eixo]! + sinal * passo
  if (
    ponto[eixo]! < local.min[eixo]! - passo - EPS ||
    ponto[eixo]! > local.max[eixo]! + passo + EPS
  )
    return null
  ponto[eixo] = Math.round(ponto[eixo]! * 1e6) / 1e6
  return ponto
}

/** A normal de uma face da malha (Newell), na peça. */
function normalDaFace(mesh: SceneMeshGeometry, faceId: string): Vec3 {
  const pts = mesh.faces[faceId]!.corners.map((corner) => mesh.vertices[corner.vertexId]!)
  const n: Vec3 = [0, 0, 0]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!
    const b = pts[(i + 1) % pts.length]!
    n[0] += (a[1] - b[1]) * (a[2] + b[2])
    n[1] += (a[2] - b[2]) * (a[0] + b[0])
    n[2] += (a[0] - b[0]) * (a[1] + b[1])
  }
  const len = comprimento(n) || 1
  return [n[0] / len, n[1] / len, n[2] / len]
}

/** A malha da peça (convertida da forma pronta quando preciso). */
function malhaDa(doc: MoldaSceneDocument, id: string): SceneMeshGeometry {
  const node = doc.nodes.find((entry) => entry.id === id)
  requireScene(node?.kind === 'mesh', 'node', copy.semPeca)
  const geometry = doc.geometries.find((entry) => entry.id === node.geometryId)
  requireScene(geometry, 'geometry', copy.semPeca)
  return sceneGeometryMesh(geometry)
}

/** As faces da peça viradas para um lado do MUNDO (as que olham para lá, com folga de ~25°). */
export function arquitetoFacesDoLado(
  doc: MoldaSceneDocument,
  id: string,
  lado: ArquitetoLado,
): string[] {
  const mesh = malhaDa(doc, id)
  const world = mundoDa(doc, id)
  const alvo = LADO_DIR[lado]
  return Object.keys(mesh.faces).filter((faceId) => {
    const w = transformDirection(world, normalDaFace(mesh, faceId))
    const len = comprimento(w) || 1
    return (w[0] * alvo[0] + w[1] * alvo[1] + w[2] * alvo[2]) / len > 0.9
  })
}

/** A forma pronta vira malha (o mesmo documento quando já é). */
function comoMalha(doc: MoldaSceneDocument, id: string, nextId: () => string) {
  const node = doc.nodes.find((entry) => entry.id === id)
  const geometry =
    node?.kind === 'mesh' ? doc.geometries.find((entry) => entry.id === node.geometryId) : null
  return geometry && geometry.kind !== 'mesh' ? convertSceneNodesToMesh(doc, [id], nextId) : doc
}

/**
 * Puxar (a versão da faixa): a face do lado escolhido sai meio bloco para fora e faz volume novo.
 * A forma pronta vira malha no MESMO comando. Lança (recusa) sem face daquele lado.
 */
export function arquitetoPuxar(
  doc: MoldaSceneDocument,
  id: string,
  lado: ArquitetoLado,
  nextId: () => string = newId,
): MoldaSceneDocument {
  const malha = comoMalha(doc, id, nextId)
  const faces = arquitetoFacesDoLado(malha, id, lado)
  requireScene(faces.length, 'faces', copy.ferramentas.say.semFace)
  const world = mundoDa(malha, id)
  const mesh = malhaDa(malha, id)
  const escala = comprimento(transformDirection(world, normalDaFace(mesh, faces[0]!))) || 1
  return editSceneMesh(
    malha,
    id,
    (source) => extrudeMeshFaces(source, faces, ARQUITETO_STEP / escala, nextId),
    nextId,
  )
}

/**
 * Malha (a versão da faixa): os pontos da face do lado escolhido andam meio bloco num eixo do MUNDO
 * (um telhado torto de propósito). Recusa (lança) se alguma face ficar sem jeito de virar triângulos.
 */
export function arquitetoMexerFace(
  doc: MoldaSceneDocument,
  id: string,
  lado: ArquitetoLado,
  eixo: ArquitetoEixo,
  sinal: 1 | -1,
  nextId: () => string = newId,
): MoldaSceneDocument {
  const malha = comoMalha(doc, id, nextId)
  const faces = arquitetoFacesDoLado(malha, id, lado)
  requireScene(faces.length, 'faces', copy.ferramentas.say.semFace)
  const inversa = affineInverse(mundoDa(malha, id))
  requireScene(inversa, 'node', copy.ferramentas.say.torta)
  const mundo: Vec3 = [0, 0, 0]
  mundo[eixo] = sinal * ARQUITETO_STEP
  const d = transformDirection(inversa, mundo)
  return editSceneMesh(
    malha,
    id,
    (source) => {
      const pontos = new Set(
        faces.flatMap((faceId) => source.faces[faceId]?.corners.map((c) => c.vertexId) ?? []),
      )
      const vertices = { ...source.vertices }
      for (const v of pontos) {
        const p = vertices[v]!
        vertices[v] = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]
      }
      const next = { ...source, vertices }
      for (const face of Object.values(next.faces))
        requireScene(
          triangulateFace(face.corners.map((c) => next.vertices[c.vertexId]!)).status === 'ok',
          'faces',
          copy.ferramentas.say.torta,
        )
      return next
    },
    nextId,
  )
}

// ----- Escala pela finalidade -----

export type ArquitetoFinalidade = 'porta' | 'mesa' | 'banco' | 'personagem'
export const ARQUITETO_FINALIDADES: readonly ArquitetoFinalidade[] = [
  'porta',
  'mesa',
  'banco',
  'personagem',
]
/** A Guardiã do Pinta: 2 blocos de altura, 1 de largura (a régua do guia). */
export const ARQUITETO_GUARDIA = { altura: 2, largura: 1 } as const

const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a)

/** "3 : 2" (em meios blocos reduzidos; "1,5 : 1" quando sobra meio). */
export function arquitetoProporcao(altura: number, largura: number): string {
  const a = Math.round(altura * 2)
  const l = Math.round(largura * 2)
  if (a <= 0 || l <= 0) return '·'
  // Os meios blocos reduzidos pelo maior divisor: 3 por 2 blocos = 3 : 2; 1,5 por 1 = 3 : 2.
  const g = mdc(a, l)
  const x = a / g
  const y = l / g
  return `${arquitetoNumero(x)} : ${arquitetoNumero(y)}`
}

/**
 * A medida da escolha (ou do modelo) comparada com a Guardiã para a finalidade: as medidas em blocos,
 * a proporção e se cabe (`ok`) com a frase.
 */
export function arquitetoEscala(
  bounds: Bounds,
  finalidade: ArquitetoFinalidade,
): { altura: number; largura: number; proporcao: string; ok: boolean; frase: string } {
  const e = copy.escala
  const altura = alturaLimpa((bounds.max[1] - bounds.min[1]) / ARQUITETO_BLOCK)
  const largura = alturaLimpa(
    Math.max(bounds.max[0] - bounds.min[0], bounds.max[2] - bounds.min[2]) / ARQUITETO_BLOCK,
  )
  const proporcao = arquitetoProporcao(altura, largura)
  const g = ARQUITETO_GUARDIA
  let ok = true
  let frase: string
  if (finalidade === 'porta') {
    const folga = altura - g.altura
    if (largura < g.largura) {
      ok = false
      frase = e.porta.estreita
    } else if (folga < 0) {
      ok = false
      frase = e.porta.naoPassa(arquitetoNumero(-folga))
    } else if (folga === 0) {
      ok = false
      frase = e.porta.raspando
    } else frase = e.porta.folga(arquitetoNumero(folga))
  } else if (finalidade === 'mesa') {
    ok = altura >= 0.5 && altura <= 1.5
    frase = altura < 0.5 ? e.mesa.baixa : altura > 1.5 ? e.mesa.alta : e.mesa.boa
  } else if (finalidade === 'banco') {
    ok = altura >= 0.5 && altura <= 1
    frase = altura < 0.5 ? e.banco.baixo : altura > 1 ? e.banco.alto : e.banco.bom
  } else {
    const vezes = altura / g.altura
    ok = vezes >= 0.5 && vezes <= 2
    frase =
      vezes === 1
        ? e.personagem.igual
        : vezes > 1
          ? e.personagem.maior(arquitetoNumero(Math.round(vezes * 10) / 10))
          : e.personagem.menor(arquitetoNumero(Math.round(vezes * 10) / 10))
  }
  return { altura, largura, proporcao, ok, frase }
}

// ----- Conferir por vista: critérios -----

export type ArquitetoVista = (typeof ARQUITETO_VISTAS)[number]
/** O estado do critério na tela (o "Mudou depois" sai da impressão, como no Inventor). */
export type ArquitetoCriterioNaTela = 'hipotese' | 'conferido' | 'mudou' | 'naoPassou'

export function arquitetoEstadoDoCriterio(
  criterio: ArquitetoCriterio,
  impressao: string | null,
): ArquitetoCriterioNaTela {
  if (criterio.estado === 'hipotese') return 'hipotese'
  if (criterio.estado === 'naoPassou') return 'naoPassou'
  return impressao !== null && criterio.impressao === impressao ? 'conferido' : 'mudou'
}

/** A vista do Molda guardada no critério (`null` = sem vista: confere em qualquer uma). */
export function arquitetoVistaDoCriterio(criterio: ArquitetoCriterio): ArquitetoVista | null {
  return (ARQUITETO_VISTAS as readonly string[]).includes(criterio.contexto ?? '')
    ? (criterio.contexto as ArquitetoVista)
    : null
}

/** A vista que o palco mostra agora (as 4 vistas não contam como uma vista só). */
export function arquitetoVistaAberta(view: string, quad: boolean): ArquitetoVista | null {
  if (quad) return null
  return view === 'front'
    ? 'frente'
    : view === 'right'
      ? 'lado'
      : view === 'top'
        ? 'cima'
        : view === 'mesa'
          ? 'perspectiva'
          : null
}

// ----- Decisões, pendências e alternativas -----

/** A versão "B" de uma comparação é o modelo de agora. */
export const ARQUITETO_AGORA = 'agora'

export function arquitetoPlacar(work: ArquitetoWork | undefined): {
  a: number
  b: number
  e: number
  faltam: number
  vencedora: 'A' | 'B' | null
} {
  const notas = work?.comparacao?.notas ?? {}
  const placar = { a: 0, b: 0, e: 0, faltam: 0 }
  for (const criterio of work?.criterios ?? []) {
    const nota = notas[criterio.id]
    if (nota === 'A') placar.a++
    else if (nota === 'B') placar.b++
    else if (nota === 'E') placar.e++
    else placar.faltam++
  }
  return { ...placar, vencedora: placar.a === placar.b ? null : placar.a > placar.b ? 'A' : 'B' }
}

/** O critério que pesou para a letra escolhida (o primeiro com o voto nela), ou vazio. */
export function arquitetoCriterioDaEscolha(
  work: ArquitetoWork | undefined,
  letra: 'A' | 'B',
): string {
  const notas = work?.comparacao?.notas ?? {}
  return (work?.criterios ?? []).find((criterio) => notas[criterio.id] === letra)?.id ?? ''
}
