import type { CorDeFuncao } from '../regua'
import type { Materia } from './tipos'
import { barco, bola, elipse, forma, grupo, ret, traco } from './traco'

/** A terra de uma ilha: beira, chão e a cor da placa e das paradas. */
export type Terra = readonly [beira: string, chao: string, cor: CorDeFuncao]

const AZUL: Terra = ['#94bdee', '#dbeaff', 'azul']
/** As ilhas repetem estas seis cores, nesta ordem. */
const TERRAS: readonly Terra[] = [
  AZUL,
  ['#72ccad', '#d5f6df', 'verde'],
  ['#b59ee6', '#eae2ff', 'roxo'],
  ['#f0b78a', '#ffe8d2', 'laranja'],
  ['#eda3c4', '#ffe0ec', 'rosa'],
  ['#86c9cf', '#d3f3f4', 'teal'],
]
export const terraDoLugar = (indice: number): Terra => TERRAS[indice % TERRAS.length] ?? AZUL
/** A última ilha, de areia. */
export const AREIA: Terra = ['#e2bd6d', '#fff2cc', 'noite']

type Ponto = readonly [number, number]

/** Uma curva fechada e macia que passa por todos os pontos. */
function curvaFechada(pontos: readonly Ponto[]): string {
  const n = pontos.length
  const em = (i: number) => pontos[((i % n) + n) % n] as Ponto
  const f = (v: number) => v.toFixed(1)
  return `${pontos
    .map((b, i) => {
      const [a, c, d] = [em(i - 1), em(i + 1), em(i + 2)]
      const inicio = i ? '' : `M${f(b[0])} ${f(b[1])}`
      return `${inicio}C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
    })
    .join('')}Z`
}

/** Uma ilha de qualquer tamanho: água clara em volta, beira na cor e chão claro. */
export function ilha(
  x: number,
  y: number,
  w: number,
  h: number,
  [beira, chao]: Terra,
  jeito = 0,
): string {
  const lados = 44
  const cheia = 2 / 3.7
  const onda = Math.min(w, h) * 0.014
  const d = curvaFechada(
    Array.from({ length: lados }, (_, i) => {
      const a = (i / lados) * Math.PI * 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const o = onda * (Math.sin(a * 5 + jeito * 1.7) + 1.3 * Math.sin(a * 3 + jeito))
      const raio = (v: number, meio: number) =>
        Math.sign(v) * Math.abs(v) ** cheia * (meio - onda * 2 + o)
      return [x + raio(c, w / 2), y + raio(s, h / 2)] as const
    }),
  )
  return `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity=".38" stroke-width="30"/><path d="${d}" transform="translate(0 15)" fill="${beira}" stroke="${beira}" stroke-width="7"/><path d="${d}" fill="${chao}" stroke="#fff" stroke-width="7"/>`
}

const ILHA_DA_FAISCA =
  'M-219 18C-221 -42 -195 -91 -123 -113Q-73 -147 7 -135C66 -138 125 -139 168 -91Q225 -59 219 12C232 78 186 108 126 121Q52 151 -22 138C-85 145 -146 121 -170 104Q-226 78 -219 18Z'
/** A ilha grande da Faísca, de 446 por 296, esticada por `sx` e `sy`. */
export function ilhaDaFaisca(
  x: number,
  y: number,
  sx: number,
  sy: number,
  [beira, chao]: Terra,
): string {
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${forma(ILHA_DA_FAISCA, '#a3dfea', '#dffaff', 27)}<g transform="translate(0 12)">${forma(ILHA_DA_FAISCA, beira, beira, 7)}</g>${forma(ILHA_DA_FAISCA, chao, '#fff', 5)}${traco('M-189 43l5 -4 6 6 5 -6M101 -72l5 -5 6 5 7 -5M-35 107l5 -5 6 5 6 -5', beira, 4)}</g>`
}

const cargueiro = (x: number, y: number, s: number) =>
  grupo(
    x,
    y,
    s,
    elipse(4, 18, 66, 9, '#ffffffa0') +
      forma('M-62 -8H62L50 18H-48Z', '#0e7c86') +
      ret(-62, -14, 124, 8, 3, '#0a5a61') +
      ret(-44, -32, 26, 18, 2, '#ffc02e') +
      ret(-16, -32, 26, 18, 2, '#f45858') +
      ret(-30, -50, 26, 18, 2, '#16aa72') +
      ret(24, -46, 28, 32, 3, '#fff8e8') +
      ret(29, -40, 18, 9, 2, '#7fd0ff'),
  )
const balao = (x: number, y: number, s: number) =>
  grupo(
    x,
    y,
    s,
    forma('M-34 -52A34 36 0 0 1 34 -52Q30 -22 9 -8H-9Q-30 -22 -34 -52Z', '#7c4dff') +
      forma('M-13 -52A13 36 0 0 1 13 -52Q12 -22 5 -8H-5Q-12 -22 -13 -52Z', '#ffc02e') +
      traco('M-8 -6L-6 8M8 -6L6 8', '#925b46', 2.5) +
      ret(-9, 8, 18, 14, 4, '#c98a54'),
  )
const drone = (x: number, y: number, s: number) =>
  grupo(
    x,
    y,
    s,
    traco('M-30 -4L30 -4', '#293d66', 6) +
      ret(-15, -12, 30, 18, 8, '#36a3ee') +
      bola(0, 0, 5, '#d8f0ff') +
      elipse(-30, -12, 20, 4, '#5b6785') +
      elipse(30, -12, 20, 4, '#5b6785') +
      traco('M-30 -4V-11M30 -4V-11', '#293d66', 4),
  )
/** O que passa na água, entre uma fileira de ilhas e a outra. */
export function quemPassa(materia: Materia, x: number, y: number, s: number, vez: number): string {
  if (materia === 'matematica') return barco(x, y, s)
  if (materia === 'financas') return vez % 2 ? barco(x, y, s) : cargueiro(x, y, s)
  return [balao, drone, barco][vez % 3]?.(x, y, s) ?? ''
}

export interface PontoDoCaminho {
  x: number
  y: number
}
/** Os pedaços do caminho, de um ponto ao seguinte, cada um com uma curva pequena. */
export function caminho(pontos: readonly PontoDoCaminho[], curva = 0.1): string[] {
  return pontos.slice(1).map((p, i) => {
    const a = pontos[i] as PontoDoCaminho
    const v = i % 2 ? curva : -curva
    return `M${a.x} ${a.y}Q${(a.x + p.x) / 2 - (p.y - a.y) * v} ${(a.y + p.y) / 2 + (p.x - a.x) * v} ${p.x} ${p.y}`
  })
}
/** O caminho de pontinhos: branco no que falta, amarelo no que já foi andado. */
export const pontilhado = (d: string, cor: string, w: number) =>
  d
    ? `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="1 ${w * 1.9}"/>`
    : ''
