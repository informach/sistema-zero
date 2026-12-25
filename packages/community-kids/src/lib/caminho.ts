import type {
  LearnerTrackItemView,
  LearnerTrackUnitView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'

/**
 * O caminho da trilha: um "S" largo, uma parada por linha, com o nome ao lado do selo. A conta é uma
 * só nas sete faixas; o que muda é o tamanho, que vem da régua pelo `trilha.css`.
 */

/** Direita, esquerda, esquerda, direita… (entre dois nós do mesmo lado, uma barriga para fora). */
const LADOS = [1, -1, -1, 1] as const
/** O afastamento dos nós do centro: proporcional à largura, sem passar da borda no celular. */
const AMPLITUDE = { fracao: 0.22, minimo: 64, maximo: 150 } as const

/** O lado de cada parada no caminho: 1 à direita do centro, -1 à esquerda. */
export function ladoDaEtapa(index: number): 1 | -1 {
  return LADOS[index % LADOS.length] ?? 1
}

/** Quanto o nó se afasta do centro, em pixels, numa largura (a mesma conta do `trilha.css`). */
export function amplitudeDoCaminho(largura: number): number {
  return Math.min(AMPLITUDE.maximo, Math.max(AMPLITUDE.minimo, largura * AMPLITUDE.fracao))
}

export type Ponto = { x: number; y: number }
/** Um trecho do caminho: uma cúbica de `de` a `ate`, com os dois pontos de controle. */
type TrechoDoCaminho = { de: Ponto; c1: Ponto; c2: Ponto; ate: Ponto; arco: boolean }

/**
 * A geometria do caminho (referência "trilha simétrica", 15/12/2026), calculada a partir dos centros
 * dos nós: entre lados opostos, uma diagonal reta; entre dois nós do mesmo lado, um único arco
 * cúbico para fora. Com A = amplitude, M = centro − A (do nó até a borda) e f = min(0,45, M / 3A),
 * a diagonal leva as alças em P + f(Q − P) e Q − f(Q − P) (na própria reta) e o arco em
 * (X, P.y + fH) e (X, Q.y − fH), com X = P.x ± 2Af para fora. Como os passos verticais são iguais,
 * as duas alças de cada união ficam na mesma reta, opostas e do mesmo tamanho: o arco chega e sai na
 * direção da diagonal, sem quina nem "S". O arco é simétrico, então o ponto mais de fora fica na
 * metade da altura entre os dois nós (com f sem o teto, a meio caminho entre o nó e a borda), e a
 * diagonal seguinte é o reflexo exato da anterior nessa horizontal. Sem amplitude, uma reta vertical.
 */
export function trechosDoCaminho(
  pontos: readonly Ponto[],
  centro: number,
  amplitude: number,
): TrechoDoCaminho[] {
  const margem = Math.max(0, centro - amplitude)
  const f = amplitude > 0 ? Math.min(0.45, margem / (3 * amplitude)) : 0
  const trechos: TrechoDoCaminho[] = []
  for (let index = 1; index < pontos.length; index++) {
    const p = pontos[index - 1]
    const q = pontos[index]
    if (!p || !q) continue
    const altura = q.y - p.y
    const largura = q.x - p.x
    const mesmoLado = amplitude > 0 && Math.sign(p.x - centro) === Math.sign(q.x - centro)
    if (mesmoLado) {
      const x = p.x + (Math.sign(p.x - centro) || 1) * 2 * amplitude * f
      trechos.push({
        de: p,
        c1: { x, y: p.y + f * altura },
        c2: { x, y: q.y - f * altura },
        ate: q,
        arco: true,
      })
    } else {
      // Sem amplitude as alças ficam a um terço: a reta vertical, com as alças editáveis.
      const g = amplitude > 0 ? f : 1 / 3
      trechos.push({
        de: p,
        c1: { x: p.x + g * largura, y: p.y + g * altura },
        c2: { x: q.x - g * largura, y: q.y - g * altura },
        ate: q,
        arco: false,
      })
    }
  }
  return trechos
}

/** O traçado SVG do caminho, passando pelo centro de cada nó (o círculo cobre o trecho por baixo). */
export function curvaDoCaminho(
  pontos: readonly Ponto[],
  centro: number,
  amplitude: number,
): string {
  const primeiro = pontos[0]
  if (!primeiro) return ''
  return [
    `M${primeiro.x} ${primeiro.y}`,
    ...trechosDoCaminho(pontos, centro, amplitude).map(
      ({ c1, c2, ate }) => `C${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${ate.x} ${ate.y}`,
    ),
  ].join(' ')
}

function pontoDaCubica({ de, c1, c2, ate }: TrechoDoCaminho, t: number): Ponto {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * de.x + b * c1.x + c * c2.x + d * ate.x,
    y: a * de.y + b * c1.y + c * c2.y + d * ate.y,
  }
}

/** O comprimento da cúbica de t = 0 até `ate` (a reta é exata; o arco, por 256 cordas). */
function comprimento(trecho: TrechoDoCaminho, ate = 1): number {
  if (!trecho.arco) {
    const fim = pontoDaCubica(trecho, ate)
    return Math.hypot(fim.x - trecho.de.x, fim.y - trecho.de.y)
  }
  const passos = 256
  let total = 0
  let antes = trecho.de
  for (let i = 1; i <= passos; i++) {
    const agora = pontoDaCubica(trecho, (ate * i) / passos)
    total += Math.hypot(agora.x - antes.x, agora.y - antes.y)
    antes = agora
  }
  return total
}

/**
 * A distância, ao longo do caminho, do primeiro nó até o meio do primeiro arco (o ponto mais de fora
 * dele). Sem arco, zero.
 */
export function distanciaAteOMeioDoArco(
  pontos: readonly Ponto[],
  centro: number,
  amplitude: number,
): number {
  let distancia = 0
  for (const trecho of trechosDoCaminho(pontos, centro, amplitude)) {
    if (trecho.arco) return distancia + comprimento(trecho, 0.5)
    distancia += comprimento(trecho)
  }
  return 0
}

/**
 * As paradas do caminho: em cada unidade, o título, as etapas e o baú no fim. Sem unidades na leitura
 * (a conta do adulto), só as etapas, sem baú de enfeite.
 */
export type ParadaDoCaminho =
  | { readonly tipo: 'etapa'; readonly item: LearnerTrackItemView; readonly indice: number }
  | { readonly tipo: 'unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }
  | { readonly tipo: 'bau-unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }

export function paradasDoCaminho(track: LearnerTrackView): ParadaDoCaminho[] {
  const unidades = track.units ?? []
  if (unidades.length === 0)
    return track.items.map((item, indice): ParadaDoCaminho => ({ tipo: 'etapa', item, indice }))
  return unidades.flatMap((unidade, ordem): ParadaDoCaminho[] => [
    { tipo: 'unidade', unidade, ordem },
    ...track.items
      .slice(unidade.start, unidade.start + unidade.count)
      .map((item, k): ParadaDoCaminho => ({ tipo: 'etapa', item, indice: unidade.start + k })),
    { tipo: 'bau-unidade', unidade, ordem },
  ])
}
