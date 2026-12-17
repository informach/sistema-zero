/**
 * As FORMAS e as PEÇAS prontas do Pinta da Faísca (16/12/2026, prancha 2 do canvas aprovado).
 *
 * Cada uma é desenhada numa caixa de 24 x 24 (as mesmas medidas dos ícones das cartas do canvas)
 * e levada para o desenho por `mapeador`: um quadrado no meio da folha, do tamanho de um terço do
 * lado menor. Assim o ícone da carta e o que entra no desenho são o MESMO desenho.
 *
 * Só dados e geometria (sem React): as formas saem das fábricas de `vector/shapes.ts`, os
 * caminhos usam o nosso subconjunto de `d` (M/L/C/Z absolutos, que `parsePathD` entende: um `a`
 * ou um relativo seria ignorado por mover e redimensionar). A peça de várias partes nasce num
 * GRUPO (`groupId`): tocar nela escolhe a peça inteira.
 */
import { newId } from '../../../core/id'
import { round2 } from '../../../vector/geometry'
import type { Vec2, VectorShape } from '../../../vector/model'
import {
  makeEllipse,
  makeLine,
  makePath,
  makePolygonFromPoints,
  makeRect,
  type ShapeStyle,
} from '../../../vector/shapes'

export const FAISCA_FORMAS = [
  'bola',
  'quadrado',
  'triangulo',
  'estrela',
  'coracao',
  'nuvem',
] as const
export type FaiscaForma = (typeof FAISCA_FORMAS)[number]

export const FAISCA_PECAS = ['olhos', 'boca', 'chapeu', 'roda', 'janela', 'flor'] as const
export type FaiscaPeca = (typeof FAISCA_PECAS)[number]

/** A tinta escura da plataforma: o contorno das formas e das peças. */
export const FAISCA_TINTA = '#0F1A33'

/** Os caminhos em 24 x 24 (os mesmos dos ícones das cartas), em comandos absolutos. */
export const CORACAO_24 =
  'M 12 21 C 12 21 4 15.7 4 10 C 4 6 9 4.5 12 7.2 C 15 4.5 20 6 20 10 C 20 15.7 12 21 12 21 Z'
export const NUVEM_24 = 'M 7 19 C 0.5 19 0.5 9.2 6.4 9 C 7.5 2 17 2 18 9 C 23.5 9 23.5 19 17.5 19 Z'
export const ESTRELA_24: readonly Vec2[] = [
  { x: 12, y: 2 },
  { x: 15.1, y: 8.3 },
  { x: 22, y: 9.3 },
  { x: 17, y: 14.2 },
  { x: 18.2, y: 21 },
  { x: 12, y: 17.8 },
  { x: 5.8, y: 21 },
  { x: 7, y: 14.2 },
  { x: 2, y: 9.3 },
  { x: 8.9, y: 8.3 },
]
export const BOCA_24 = 'M 3 9 L 21 9 C 21 13.97 16.97 18 12 18 C 7.03 18 3 13.97 3 9 Z'
export const LINGUA_24 = 'M 8 15 C 8.6 17.4 15.4 17.4 16 15 C 14 14.2 10 14.2 8 15 Z'

/** Leva um ponto da caixa de 24 para o desenho. */
export interface Mapeador {
  ponto: (x: number, y: number) => Vec2
  /** Quantas unidades do desenho vale uma unidade da caixa de 24. */
  escala: number
}

/** O quadrado no meio da folha onde a forma ou a peça nasce (um terço do lado menor). */
export function mapeadorNoMeio(doc: { width: number; height: number }): Mapeador {
  const lado = Math.max(Math.round(Math.min(doc.width, doc.height) / 3), 12)
  const x0 = doc.width / 2 - lado / 2
  const y0 = doc.height / 2 - lado / 2
  const escala = lado / 24
  return {
    escala,
    ponto: (x, y) => ({ x: round2(x0 + x * escala), y: round2(y0 + y * escala) }),
  }
}

/** A grossura do contorno das formas e das peças: proporcional ao tamanho, nunca fio. */
export function contornoFaisca(m: Mapeador): number {
  return round2(Math.max(2, m.escala * 0.75))
}

function caminho(m: Mapeador, d24: string): string {
  return d24
    .split(' ')
    .reduce<{ out: string[]; par: number | null }>(
      (acc, token) => {
        if (/^[MLCZ]$/.test(token)) {
          acc.out.push(token)
          return acc
        }
        const valor = Number(token)
        if (acc.par === null) {
          acc.par = valor
          return acc
        }
        const p = m.ponto(acc.par, valor)
        acc.out.push(String(p.x), String(p.y))
        acc.par = null
        return acc
      },
      { out: [], par: null },
    )
    .out.join(' ')
}

/** Caminho FECHADO e pintado (`makePath` nasce sem preenchimento: é a régua do pincel). */
function caminhoPintado(m: Mapeador, d24: string, style: ShapeStyle): VectorShape {
  return { ...makePath(caminho(m, d24), style), fill: style.fill }
}

function circulo(m: Mapeador, cx: number, cy: number, r: number, style: ShapeStyle): VectorShape {
  return makeEllipse(m.ponto(cx - r, cy - r), m.ponto(cx + r, cy + r), style)
}

function retangulo(
  m: Mapeador,
  x: number,
  y: number,
  w: number,
  h: number,
  raio: number,
  style: ShapeStyle,
): VectorShape {
  return makeRect(m.ponto(x, y), m.ponto(x + w, y + h), style, raio * m.escala)
}

/**
 * Uma forma pronta: só o CONTORNO, na cor escolhida, e sem preenchimento (pedido dela em
 * 17/12/2026: quem enche é o Balde, se a criança quiser). O Quadrado nasce com os cantos retos.
 */
export function construirForma(
  forma: FaiscaForma,
  doc: { width: number; height: number },
  cor: string,
): VectorShape {
  const m = mapeadorNoMeio(doc)
  const style: ShapeStyle = {
    fill: 'none',
    stroke: { color: cor, width: contornoFaisca(m) },
    opacity: 1,
  }
  switch (forma) {
    case 'bola':
      return circulo(m, 12, 12, 10, style)
    case 'quadrado':
      return retangulo(m, 2, 2, 20, 20, 0, style)
    case 'triangulo':
      return makePolygonFromPoints([m.ponto(12, 2), m.ponto(22, 21), m.ponto(2, 21)], style)
    case 'estrela':
      return makePolygonFromPoints(
        ESTRELA_24.map((p) => m.ponto(p.x, p.y)),
        style,
      )
    case 'coracao':
      return caminhoPintado(m, CORACAO_24, style)
    case 'nuvem':
      return caminhoPintado(m, NUVEM_24, style)
  }
}

/** Uma peça pronta, com as cores dela (as do canvas), num grupo só. */
export function construirPeca(
  peca: FaiscaPeca,
  doc: { width: number; height: number },
): VectorShape[] {
  const m = mapeadorNoMeio(doc)
  const fio = { color: FAISCA_TINTA, width: contornoFaisca(m) }
  const com = (fill: string, stroke: ShapeStyle['stroke'] = fio): ShapeStyle => ({
    fill,
    stroke,
    opacity: 1,
  })
  const partes = ((): VectorShape[] => {
    switch (peca) {
      case 'olhos':
        return [
          circulo(m, 7, 12, 5, com('#FFFFFF')),
          circulo(m, 17, 12, 5, com('#FFFFFF')),
          circulo(m, 8, 13, 2.2, com(FAISCA_TINTA, null)),
          circulo(m, 18, 13, 2.2, com(FAISCA_TINTA, null)),
        ]
      case 'boca':
        return [
          caminhoPintado(m, BOCA_24, com('#CF3F36')),
          caminhoPintado(m, LINGUA_24, com('#F368A6', null)),
        ]
      case 'chapeu':
        return [
          retangulo(m, 7, 4, 10, 12, 2, com('#6D3BF5')),
          retangulo(m, 2, 16, 20, 4, 2, com('#6D3BF5')),
          retangulo(m, 7, 12, 10, 3, 0, com('#FFC02E', null)),
        ]
      case 'roda':
        return [
          circulo(m, 12, 12, 10, com(FAISCA_TINTA, null)),
          circulo(m, 12, 12, 4.5, com('#D6DEEA', null)),
        ]
      case 'janela':
        return [
          retangulo(m, 3, 3, 18, 18, 2, com('#BFE3FF')),
          makeLine(m.ponto(12, 3), m.ponto(12, 21), com('none')),
          makeLine(m.ponto(3, 12), m.ponto(21, 12), com('none')),
        ]
      case 'flor':
        return [
          circulo(m, 12, 5, 4, com('#F368A6')),
          circulo(m, 19, 11, 4, com('#F368A6')),
          circulo(m, 16, 19, 4, com('#F368A6')),
          circulo(m, 8, 19, 4, com('#F368A6')),
          circulo(m, 5, 11, 4, com('#F368A6')),
          circulo(m, 12, 13, 3.5, com('#FFC02E')),
        ]
    }
  })()
  if (partes.length < 2) return partes
  const groupId = newId()
  return partes.map((parte) => ({ ...parte, groupId }))
}
