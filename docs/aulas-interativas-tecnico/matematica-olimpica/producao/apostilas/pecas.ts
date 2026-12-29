/**
 * Peças flat 2D dos desenhos das apostilas. Cada função devolve um pedaço de SVG; `desenho()` monta
 * o quadro. O desenho mostra os mesmos números da aula: nada de figura genérica.
 */
import { resolve } from 'node:path'

const RAIZ = resolve(import.meta.dir, '../../../../..')
const url = (arquivo: string) => `file:///${resolve(RAIZ, arquivo).replaceAll('\\', '/')}`

export const COR = {
  noite: '#0f1a33',
  texto: '#33405c',
  cinza: '#5d6a83',
  linha: '#cfd8e8',
  papel: '#ffffff',
  fundo: '#f3f6fc',
  azul: '#1d5be8',
  azulClaro: '#c9dafc',
  amarelo: '#ffc928',
  amareloClaro: '#ffeeb8',
  verde: '#0b7a4b',
  verdeClaro: '#bfe8d2',
  coral: '#e2513f',
  coralClaro: '#ffd3cc',
  roxo: '#7238c9',
  roxoClaro: '#dfcff7',
  madeira: '#d9a566',
  madeiraClara: '#f0cf9e',
  pele: '#ebb087',
} as const
export type Cor = keyof typeof COR | (string & {})
const cor = (c: Cor) => COR[c as keyof typeof COR] ?? c

/** O quadro do desenho. `alt` descreve o que se vê, para quem ouve a página. */
export const desenho = (w: number, h: number, alt: string, ...partes: string[]) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt.replaceAll('"', '&quot;')}" xmlns="http://www.w3.org/2000/svg">${partes.join('')}</svg>`

/** Potência `x^{2}`, índice `a_{n}` e raiz `√{50}` dentro do texto do desenho. */
const notacao = (s: string, t: number) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replace(/\^\{([^{}]*)\}/g, (_, e) => desvio(e, t, -0.36))
    .replace(/_\{([^{}]*)\}/g, (_, e) => desvio(e, t, 0.2))
    .replace(/√\{([^{}]*)\}/g, (_, e) => `√<tspan text-decoration="overline">${e}</tspan>`)
/** Sobe ou desce um pedaço menor e volta à linha: o espaço de largura zero leva o texto de volta. */
const desvio = (e: string, t: number, d: number) =>
  `<tspan dy="${(t * d).toFixed(1)}" font-size="${(t * 0.7).toFixed(1)}">${e}</tspan><tspan dy="${(-t * d).toFixed(1)}">\u200b</tspan>`

export type Texto = {
  t?: number
  c?: Cor
  a?: 'start' | 'middle' | 'end'
  p?: number
  f?: 'titulo'
}
export const txt = (x: number, y: number, s: string | number, o: Texto = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${o.a ?? 'middle'}" font-family="${o.f ? 'Baloo 2' : 'Nunito'}, Arial, sans-serif" font-weight="${o.p ?? 800}" font-size="${o.t ?? 18}" fill="${cor(o.c ?? 'noite')}">${notacao(String(s), o.t ?? 18)}</text>`
export const linhas = (x: number, y: number, ls: string[], o: Texto = {}) =>
  ls.map((l, i) => txt(x, y + i * (o.t ?? 18) * 1.25, l, o)).join('')

export type Forma = { c?: Cor; b?: Cor; e?: number; r?: number; tracejado?: boolean; op?: number }
const borda = (o: Forma) =>
  `${o.b ? ` stroke="${cor(o.b)}" stroke-width="${o.e ?? 2}"` : ''}${o.tracejado ? ' stroke-dasharray="7 6"' : ''}${o.op ? ` opacity="${o.op}"` : ''}`
export const ret = (x: number, y: number, w: number, h: number, o: Forma = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 0}" fill="${o.c ? cor(o.c) : 'none'}"${borda(o)}/>`
export const circ = (x: number, y: number, r: number, o: Forma = {}) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.c ? cor(o.c) : 'none'}"${borda(o)}/>`
export const poli = (pontos: [number, number][], o: Forma = {}) =>
  `<polygon points="${pontos.map((p) => p.join(',')).join(' ')}" fill="${o.c ? cor(o.c) : 'none'}" stroke-linejoin="round"${borda(o)}/>`
export const traco = (pontos: [number, number][], o: Forma = {}) =>
  `<polyline points="${pontos.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${cor(o.b ?? 'noite')}" stroke-width="${o.e ?? 3}" stroke-linecap="round" stroke-linejoin="round"${o.tracejado ? ' stroke-dasharray="7 7"' : ''}/>`
export const caminho = (d: string, o: Forma = {}) =>
  `<path d="${d}" fill="${o.c ? cor(o.c) : 'none'}" stroke-linecap="round" stroke-linejoin="round"${borda(o)}/>`
export const grupo = (x: number, y: number, dentro: string, escala = 1, giro = 0) =>
  `<g transform="translate(${x} ${y})${giro ? ` rotate(${giro})` : ''}${escala !== 1 ? ` scale(${escala})` : ''}">${dentro}</g>`

/** Reta com ponta. `curva` levanta o meio (salto na reta numérica). */
export function seta(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  o: Forma & { curva?: number } = {},
) {
  const c = cor(o.b ?? 'azul')
  const e = o.e ?? 3
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2 - (o.curva ?? 0) * 2
  const ang = Math.atan2(y2 - (o.curva ? my : y1), x2 - (o.curva ? mx : x1))
  const p = 5 + e * 2
  const ponta = [2.6, -2.6].map(
    (d) => `${x2 + p * Math.cos(ang + d)},${y2 + p * Math.sin(ang + d)}`,
  )
  return `<path d="M${x1} ${y1}${o.curva ? ` Q${mx} ${my} ${x2} ${y2}` : ` L${x2} ${y2}`}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round"/><path d="M${ponta[0]} L${x2},${y2} L${ponta[1]}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`
}
/** Chave deitada com o rótulo embaixo (ou em cima, com `acima`). */
export function chave(
  x1: number,
  x2: number,
  y: number,
  rotulo: string,
  o: Texto & { acima?: boolean } = {},
) {
  const s = o.acima ? -1 : 1
  const m = (x1 + x2) / 2
  return `${caminho(`M${x1} ${y} q0 ${8 * s} 8 ${8 * s} H${m - 8} q8 0 8 ${8 * s} q0 ${-8 * s} 8 ${-8 * s} H${x2 - 8} q8 0 8 ${-8 * s}`, { b: o.c ?? 'azul', e: 2.5 })}${txt(m, o.acima ? y - 23 : y + 18 + (o.t ?? 18), rotulo, { c: o.c ?? 'azul', ...o })}`
}
export const certo = (x: number, y: number, r = 13) =>
  circ(x, y, r, { c: 'verde' }) +
  traco(
    [
      [x - r * 0.45, y + r * 0.05],
      [x - r * 0.1, y + r * 0.4],
      [x + r * 0.5, y - r * 0.35],
    ],
    { b: 'papel', e: r * 0.26 },
  )
export const errado = (x: number, y: number, r = 13) =>
  circ(x, y, r, { c: 'coral' }) +
  traco(
    [
      [x - r * 0.38, y - r * 0.38],
      [x + r * 0.38, y + r * 0.38],
    ],
    { b: 'papel', e: r * 0.26 },
  ) +
  traco(
    [
      [x + r * 0.38, y - r * 0.38],
      [x - r * 0.38, y + r * 0.38],
    ],
    { b: 'papel', e: r * 0.26 },
  )
/** Etiqueta com texto dentro; a largura acompanha o texto. */
export function etiqueta(
  x: number,
  y: number,
  s: string,
  o: Texto & { fundo?: Cor; w?: number } = {},
) {
  const t = o.t ?? 17
  const w = o.w ?? s.length * t * 0.56 + 22
  return (
    ret(x - w / 2, y - t * 0.95, w, t * 1.9, { c: o.fundo ?? 'azulClaro', r: t * 0.6 }) +
    txt(x, y + t * 0.36, s, { ...o, t })
  )
}

// ── A família e o Zappy ─────────────────────────────────────────────────────────────────────────

/**
 * Dedé e Debinha crescem com a faixa: crianças do Faísca ao Construtor, depois `-inventor`,
 * `-arquiteto` e `-visionario`. No Realizador, adultos, são André e Débora.
 */
export type Pessoa =
  | 'helena'
  | 'julio'
  | 'dede-crianca'
  | 'debinha-crianca'
  | 'dede-inventor'
  | 'debinha-inventor'
  | 'dede-arquiteto'
  | 'debinha-arquiteto'
  | 'dede-visionario'
  | 'debinha-visionario'
  | 'andre'
  | 'debora'
  | 'zappy'
/** O centro e o raio do rosto dentro do boneco de corpo inteiro. */
export const CABECA: Record<Pessoa, [number, number, number]> = {
  helena: [240, 142, 122],
  julio: [240, 134, 108],
  'dede-crianca': [240, 122, 112],
  'debinha-crianca': [240, 150, 132],
  'dede-inventor': [240, 134, 112],
  'debinha-inventor': [240, 148, 126],
  'dede-arquiteto': [240, 134, 112],
  'debinha-arquiteto': [240, 148, 126],
  'dede-visionario': [240, 134, 112],
  'debinha-visionario': [240, 148, 126],
  andre: [240, 134, 108],
  debora: [240, 142, 122],
  zappy: [240, 300, 150],
}
let recorte = 0
/** Só o rosto, dentro de um círculo. */
export function rosto(quem: Pessoa, x: number, y: number, r: number, fundo: Cor = 'amareloClaro') {
  const [cx, cy, cr] = CABECA[quem]
  const e = r / cr
  const id = `r${++recorte}`
  return `${circ(x, y, r, { c: fundo })}<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#${id})"><image href="${url(`art/aulas/flat-2d/prototipos/${quem}.svg`)}" x="${x - cx * e}" y="${y - cy * e}" width="${480 * e}" height="${760 * e}"/></g>`
}
/** De corpo inteiro; `h` é a altura do quadro (a pessoa ocupa quase tudo). */
export const pessoa = (quem: Pessoa, x: number, y: number, h: number) =>
  `<image href="${url(`art/aulas/flat-2d/prototipos/${quem}.svg`)}" x="${x - (h * 480) / 1520}" y="${y}" width="${(h * 480) / 760}" height="${h}"/>`
/** Balão de fala. `ponta`: de que lado está quem fala. */
export function balao(
  x: number,
  y: number,
  w: number,
  ls: string[],
  o: Texto & { ponta?: 'esq' | 'dir' | 'baixo'; fundo?: Cor } = {},
) {
  const t = o.t ?? 17
  const h = ls.length * t * 1.25 + 20
  const f = { c: o.fundo ?? 'papel', b: 'noite', e: 2 } as const
  const p = o.ponta ?? 'esq'
  const m = y + h / 2
  const bico =
    p === 'esq'
      ? `M${x + 1} ${m - 8} L${x - 14} ${m + 4} L${x + 1} ${m + 10}`
      : p === 'dir'
        ? `M${x + w - 1} ${m - 8} L${x + w + 14} ${m + 4} L${x + w - 1} ${m + 10}`
        : `M${x + w / 2 - 10} ${y + h - 1} L${x + w / 2 - 2} ${y + h + 14} L${x + w / 2 + 10} ${y + h - 1}`
  return (
    ret(x, y, w, h, { ...f, r: 14 }) +
    caminho(bico, f) +
    linhas(x + w / 2, y + 12 + t * 0.85, ls, { p: 700, ...o, t })
  )
}
/** Bonequinho de contorno, para filas e grupos. */
export const boneco = (x: number, y: number, h = 50, c: Cor = 'azulClaro') =>
  circ(x, y + h * 0.2, h * 0.19, { c, b: 'noite', e: 2 }) +
  caminho(
    `M${x - h * 0.24} ${y + h} V${y + h * 0.68} Q${x - h * 0.24} ${y + h * 0.44} ${x} ${y + h * 0.44} Q${x + h * 0.24} ${y + h * 0.44} ${x + h * 0.24} ${y + h * 0.68} V${y + h} Z`,
    { c, b: 'noite', e: 2 },
  )

// ── Material de matemática ──────────────────────────────────────────────────────────────────────

/** Repete uma peça em linhas de `porLinha`, com o passo dado. */
export const repetir = (
  n: number,
  porLinha: number,
  passoX: number,
  passoY: number,
  peca: (x: number, y: number, i: number) => string,
  x0 = 0,
  y0 = 0,
) =>
  Array.from({ length: n }, (_, i) =>
    peca(x0 + (i % porLinha) * passoX, y0 + Math.floor(i / porLinha) * passoY, i),
  ).join('')
/** Cubinhos do material dourado: centena, dezena e unidade, com o canto de cima à esquerda em (x, y). */
export const unidade = (x: number, y: number, l = 12, c: Cor = 'amarelo') =>
  ret(x, y, l, l, { c, b: 'noite', e: 1.4, r: 2 })
export const dezena = (x: number, y: number, l = 12, c: Cor = 'verdeClaro') =>
  repetir(10, 1, 0, l, (a, b) => unidade(a, b, l, c), x, y)
export const centena = (x: number, y: number, l = 12, c: Cor = 'azulClaro') =>
  repetir(100, 10, l, l, (a, b) => ret(a, b, l, l, { c, b: 'noite', e: 1, r: 1 }), x, y)
/** Malha de `cols` por `lins`; `pinta` diz a cor de cada casa (coluna e linha a partir de 0). */
export const malha = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  pinta: (c: number, r: number) => Cor | null = () => null,
) =>
  repetir(
    cols * lins,
    cols,
    l,
    l,
    (a, b, i) =>
      ret(a, b, l, l, { c: pinta(i % cols, Math.floor(i / cols)) ?? 'papel', b: 'cinza', e: 1.5 }),
    x,
    y,
  )
/** Régua de `ini` a `fim`, com `p` pontos por unidade. */
export function regua(
  x: number,
  y: number,
  ini: number,
  fim: number,
  p: number,
  o: { h?: number; quebrada?: boolean; t?: number } = {},
) {
  const h = o.h ?? 52
  const w = (fim - ini) * p
  const m = 22
  const esq = o.quebrada
    ? `L${x - m + 7} ${y + h * 0.75} L${x - m - 5} ${y + h * 0.5} L${x - m + 8} ${y + h * 0.28}`
    : ''
  return (
    caminho(`M${x - m} ${y} H${x + w + m} V${y + h} H${x - m} ${esq} Z`, {
      c: 'amareloClaro',
      b: 'noite',
      e: 2,
    }) +
    Array.from(
      { length: fim - ini + 1 },
      (_, i) =>
        traco(
          [
            [x + i * p, y],
            [x + i * p, y + h * 0.3],
          ],
          { e: 2 },
        ) + txt(x + i * p, y + h * 0.78, ini + i, { t: o.t ?? 17 }),
    ).join('') +
    Array.from({ length: fim - ini }, (_, i) =>
      traco(
        [
          [x + (i + 0.5) * p, y],
          [x + (i + 0.5) * p, y + h * 0.17],
        ],
        { e: 1.4, b: 'cinza' },
      ),
    ).join('')
  )
}
/** Lápis deitado, do começo ao fim exatos. */
export const lapis = (x1: number, x2: number, y: number, h = 22, c: Cor = 'coral') =>
  ret(x1, y, 11, h, { c: 'coralClaro', b: 'noite', e: 2, r: 4 }) +
  ret(x1 + 11, y, x2 - x1 - 11 - h, h, { c, b: 'noite', e: 2 }) +
  poli(
    [
      [x2 - h, y],
      [x2, y + h / 2],
      [x2 - h, y + h],
    ],
    { c: 'madeiraClara', b: 'noite', e: 2 },
  ) +
  poli(
    [
      [x2 - h * 0.36, y + h * 0.32],
      [x2, y + h / 2],
      [x2 - h * 0.36, y + h * 0.68],
    ],
    { c: 'noite' },
  )
/** Barra partida em pedaços: `[largura, rótulo, cor]`. */
export function barra(
  x: number,
  y: number,
  h: number,
  partes: [number, string, Cor?][],
  o: Texto = {},
) {
  let p = x
  return partes
    .map(([w, r, c]) => {
      const s =
        ret(p, y, w, h, { c: c ?? 'azulClaro', b: 'noite', e: 2 }) +
        (r ? txt(p + w / 2, y + h / 2 + (o.t ?? 18) * 0.36, r, o) : '')
      p += w
      return s
    })
    .join('')
}
/** Reta numérica com os rótulos dados (posição de 0 a 1) e os saltos entre eles. */
export function reta(
  x: number,
  y: number,
  w: number,
  marcas: [number, string][],
  saltos: { de: number; ate: number; rotulo: string; c?: Cor }[] = [],
  altura = 26,
) {
  const X = (v: number) => x + v * w
  return (
    traco(
      [
        [x - 14, y],
        [x + w + 14, y],
      ],
      { e: 3 },
    ) +
    marcas
      .map(
        ([v, r]) =>
          traco(
            [
              [X(v), y - 8],
              [X(v), y + 8],
            ],
            { e: 3 },
          ) + txt(X(v), y + 30, r),
      )
      .join('') +
    saltos
      .map(
        (s) =>
          seta(
            X(s.de) + (s.ate > s.de ? 2 : -2),
            y - 11,
            X(s.ate) - (s.ate > s.de ? 2 : -2),
            y - 11,
            { b: s.c ?? 'azul', curva: altura },
          ) + txt((X(s.de) + X(s.ate)) / 2, y - 18 - altura, s.rotulo, { c: s.c ?? 'azul', t: 17 }),
      )
      .join('')
  )
}
/** Relógio de ponteiros. O das horas anda com os minutos. */
export function relogio(x: number, y: number, r: number, h: number, m: number) {
  const p = (g: number, d: number): [number, number] => [
    x + r * d * Math.sin((g * Math.PI) / 180),
    y - r * d * Math.cos((g * Math.PI) / 180),
  ]
  return (
    circ(x, y, r, { c: 'papel', b: 'noite', e: r * 0.06 }) +
    Array.from({ length: 12 }, (_, i) => {
      const [a, b] = p((i + 1) * 30, 0.77)
      return txt(a, b + r * 0.075, i + 1, { t: r * 0.21 })
    }).join('') +
    Array.from({ length: 60 }, (_, i) =>
      traco([p(i * 6, i % 5 ? 0.93 : 0.9), p(i * 6, 0.97)], { e: i % 5 ? 1 : 2.4, b: 'cinza' }),
    ).join('') +
    traco([[x, y], p((h % 12) * 30 + m / 2, 0.45)], { e: r * 0.085 }) +
    traco([[x, y], p(m * 6, 0.68)], { e: r * 0.055, b: 'azul' }) +
    circ(x, y, r * 0.06, { c: 'noite' })
  )
}
/** Balança de dois pratos. `pende`: -1 desce a esquerda, 0 em equilíbrio, 1 desce a direita. O conteúdo fica apoiado no prato. */
export function balanca(
  x: number,
  y: number,
  esq: string,
  dir: string,
  pende: -1 | 0 | 1 = 0,
  abre = 120,
  pe = 96,
) {
  const d = pende * 16
  const prato = (cx: number, cy: number, dentro: string) =>
    traco(
      [
        [cx - 58, cy],
        [cx + 58, cy],
      ],
      { e: 6, b: 'azul' },
    ) + grupo(cx, cy - 3, dentro)
  return (
    poli(
      [
        [x - pe * 0.31, y + pe],
        [x + pe * 0.31, y + pe],
        [x, y + 8],
      ],
      { c: 'azulClaro', b: 'noite', e: 2 },
    ) +
    traco(
      [
        [x - abre, y - d],
        [x + abre, y + d],
      ],
      { e: 6 },
    ) +
    circ(x, y, 7, { c: 'noite' }) +
    prato(x - abre, y - d - 6, esq) +
    prato(x + abre, y + d - 6, dir)
  )
}
/** Moeda e nota do real, sem copiar o desenho verdadeiro. */
export const moeda = (x: number, y: number, valor: string, r = 21) =>
  circ(x, y, r, { c: 'amarelo', b: 'noite', e: 2 }) +
  circ(x, y, r * 0.78, { b: '#b98900', e: 1.4 }) +
  txt(x, y + r * 0.26, valor, { t: valor.length > 2 ? r * 0.56 : r * 0.78 })
export const nota = (x: number, y: number, valor: string | number, c: Cor = 'verdeClaro', w = 88) =>
  ret(x, y, w, w * 0.5, { c, b: 'noite', e: 2, r: 6 }) +
  circ(x + w / 2, y + w * 0.25, w * 0.17, { c: 'papel' }) +
  txt(x + w / 2, y + w * 0.32, valor, { t: w * 0.2 })
/** Tabela simples: a primeira linha é o cabeçalho. `marca` pinta uma casa (linha e coluna a partir de 0). */
export function tabela(
  x: number,
  y: number,
  larguras: number[],
  linhasT: (string | number)[][],
  o: { h?: number; t?: number; marca?: (l: number, c: number) => Cor | null } = {},
) {
  const h = o.h ?? 32
  return linhasT
    .map((l, i) => {
      let p = x
      return l
        .map((v, c) => {
          const w = larguras[c] ?? 60
          const s =
            ret(p, y + i * h, w, h, {
              c: o.marca?.(i, c) ?? (i ? 'papel' : 'azulClaro'),
              b: 'cinza',
              e: 1.4,
            }) + txt(p + w / 2, y + i * h + h / 2 + (o.t ?? 16) * 0.36, v, { t: o.t ?? 16 })
          p += w
          return s
        })
        .join('')
    })
    .join('')
}
/** Gráfico de barras com a linha de cada unidade. `max` é o topo da escala; `passo`, de quanto em quanto. */
export function grafico(
  x: number,
  y: number,
  w: number,
  h: number,
  dados: [string, number, Cor?][],
  max: number,
  passo = 1,
  eixo = '',
) {
  const v = (n: number) => y + h - (n / max) * h
  const l = w / dados.length
  return (
    Array.from(
      { length: Math.floor(max / passo) + 1 },
      (_, i) =>
        traco(
          [
            [x, v(i * passo)],
            [x + w, v(i * passo)],
          ],
          { e: i ? 1 : 3, b: i ? 'linha' : 'noite' },
        ) + txt(x - 9, v(i * passo) + 5, i * passo, { t: 14, a: 'end', c: 'cinza' }),
    ).join('') +
    dados
      .map(
        ([r, n, c], i) =>
          ret(x + i * l + l * 0.2, v(n), l * 0.6, (n / max) * h, {
            c: c ?? 'azulClaro',
            b: 'noite',
            e: 2,
          }) + txt(x + (i + 0.5) * l, y + h + 20, r, { t: 15 }),
      )
      .join('') +
    (eixo ? txt(x - 8, y - 12, eixo, { t: 14, a: 'start', c: 'cinza' }) : '')
  )
}
/** Folha de caderno com linhas escritas. */
export const folha = (x: number, y: number, w: number, ls: string[], o: Texto = {}) => {
  const t = o.t ?? 17
  const p = t * 1.65
  return (
    ret(x, y, w, ls.length * p + 18, { c: 'papel', b: 'noite', e: 2, r: 6 }) +
    ls
      .map(
        (l, i) =>
          traco(
            [
              [x + 12, y + 14 + (i + 0.85) * p],
              [x + w - 12, y + 14 + (i + 0.85) * p],
            ],
            { e: 1, b: 'linha' },
          ) + txt(x + 16, y + 10 + (i + 0.72) * p, l, { a: 'start', p: 700, ...o, t }),
      )
      .join('')
  )
}
/** Cubo visto de quina (isométrico). (x, y) é o canto de baixo da frente. */
export const cubo = (
  x: number,
  y: number,
  l = 26,
  c: [Cor, Cor, Cor] = ['#dbe7ff', '#9dbcf7', '#6f9bf0'],
) => {
  const a = l * 0.866
  const b = l / 2
  const f = { b: 'noite', e: 1.8 } as const
  return (
    poli(
      [
        [x, y],
        [x - a, y - b],
        [x - a, y - b - l],
        [x, y - l],
      ],
      { c: c[1], ...f },
    ) +
    poli(
      [
        [x, y],
        [x + a, y - b],
        [x + a, y - b - l],
        [x, y - l],
      ],
      { c: c[2], ...f },
    ) +
    poli(
      [
        [x, y - l],
        [x - a, y - b - l],
        [x, y - 2 * l],
        [x + a, y - b - l],
      ],
      { c: c[0], ...f },
    )
  )
}
/** Torres de cubos: `alturas[fila][coluna]`, com a fila 0 no fundo. Desenha de trás para a frente. */
export const torres = (x: number, y: number, alturas: number[][], l = 26) =>
  alturas
    .flatMap((fila, f) =>
      fila.flatMap((n, c) =>
        Array.from({ length: n }, (_, k) =>
          cubo(x + (c - f) * l * 0.866, y + (c + f) * l * 0.5 - k * l, l),
        ),
      ),
    )
    .join('')

// ── Coisas das histórias ────────────────────────────────────────────────────────────────────────

const P2 = { b: 'noite', e: 2 } as const
export const estrela = (x: number, y: number, r = 16, c: Cor = 'amarelo') =>
  poli(
    Array.from({ length: 10 }, (_, i) => {
      const d = i % 2 ? r * 0.45 : r
      const g = (i * Math.PI) / 5
      return [x + d * Math.sin(g), y - d * Math.cos(g)] as [number, number]
    }),
    { c, ...P2 },
  )
/** Peça de encaixe com pontas arredondadas e o texto no meio (cartão, algarismo). */
export const cartao = (
  x: number,
  y: number,
  s: string | number,
  o: { c?: Cor; w?: number; h?: number; t?: number } = {},
) => {
  const w = o.w ?? 46,
    h = o.h ?? 56
  return (
    ret(x, y, w, h, { c: o.c ?? 'papel', r: 8, ...P2 }) +
    txt(x + w / 2, y + h / 2 + (o.t ?? 28) * 0.36, s, { t: o.t ?? 28 })
  )
}
export const bandeira = (x: number, y: number, c: Cor | null, w = 36, h = 44) =>
  poli(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x + w / 2, y + h - 14],
      [x, y + h],
    ],
    { c: c ?? 'papel', b: c ? 'noite' : 'cinza', e: 2, tracejado: !c },
  )
export const sorvete = (
  x: number,
  y: number,
  bola: Cor,
  cobertura: 'granulado' | 'calda' | 'confete',
) =>
  poli(
    [
      [x - 15, y + 20],
      [x + 15, y + 20],
      [x, y + 56],
    ],
    { c: 'madeiraClara', ...P2 },
  ) +
  circ(x, y + 8, 19, { c: bola, ...P2 }) +
  (cobertura === 'calda'
    ? caminho(
        `M${x - 17} ${y + 2} Q${x} ${y - 24} ${x + 17} ${y + 2} q-5 8 -9 0 q-5 9 -9 0 q-6 8 -10 0 q-3 5 -6 0 Z`,
        { c: '#7a3b12', ...P2 },
      )
    : cobertura === 'granulado'
      ? [
          [-8, 0],
          [4, -4],
          [10, 6],
          [-3, 9],
          [-12, 10],
        ]
          .map(([a, b]) =>
            traco(
              [
                [x + a!, y + b!],
                [x + a! + 5, y + b! + 3],
              ],
              { e: 3, b: 'papel' },
            ),
          )
          .join('')
      : [
          [-8, 0],
          [5, -5],
          [11, 6],
          [-2, 9],
        ]
          .map(([a, b], i) =>
            circ(x + a!, y + b!, 3.6, { c: ['azul', 'amarelo', 'verde', 'papel'][i] }),
          )
          .join(''))
export const camiseta = (x: number, y: number, c: Cor, e = 1) =>
  grupo(
    x,
    y,
    caminho('M-14 -18 L-30 -8 L-24 6 L-15 1 V24 H15 V1 L24 6 L30 -8 L14 -18 Q0 -6 -14 -18 Z', {
      c,
      ...P2,
    }),
    e,
  )
export const bermuda = (x: number, y: number, c: Cor, e = 1) =>
  grupo(x, y, caminho('M-18 -16 H18 L22 18 H3 L0 -2 L-3 18 H-22 Z', { c, ...P2 }), e)
export const meia = (x: number, y: number, c: Cor, e = 1) =>
  grupo(
    x,
    y,
    caminho('M-9 -24 H11 V4 L-6 22 Q-22 32 -26 18 Q-26 12 -9 0 Z', { c, ...P2 }) +
      traco(
        [
          [-9, -15],
          [11, -15],
        ],
        { e: 2 },
      ),
    e,
  )
export const carrinho = (x: number, y: number, c: Cor = 'coral', e = 1) =>
  grupo(
    x,
    y,
    caminho('M-24 8 V-2 Q-24 -6 -18 -7 L-10 -18 H8 L16 -7 Q24 -6 24 0 V8 Z', { c, ...P2 }) +
      ret(-7, -14, 13, 7, { c: 'papel' }) +
      circ(-13, 9, 6, { c: 'noite' }) +
      circ(13, 9, 6, { c: 'noite' }) +
      circ(-13, 9, 2.4, { c: 'papel' }) +
      circ(13, 9, 2.4, { c: 'papel' }),
    e,
  )
export const flor = (x: number, y: number, c: Cor = 'coral', e = 1) =>
  grupo(
    x,
    y,
    traco(
      [
        [0, 6],
        [0, 30],
      ],
      { e: 3, b: 'verde' },
    ) +
      Array.from({ length: 5 }, (_, i) =>
        circ(9 * Math.sin((i * 72 * Math.PI) / 180), -9 * Math.cos((i * 72 * Math.PI) / 180), 7, {
          c,
          b: 'noite',
          e: 1.4,
        }),
      ).join('') +
      circ(0, 0, 5.5, { c: 'amarelo', b: 'noite', e: 1.4 }),
    e,
  )
export const vaso = (x: number, y: number, flores: number, c: Cor = 'coral') =>
  Array.from({ length: flores }, (_, i) =>
    flor(x + (i - (flores - 1) / 2) * 22, y - 32 - (i % 2) * 8, c),
  ).join('') +
  poli(
    [
      [x - 42, y],
      [x + 42, y],
      [x + 32, y + 40],
      [x - 32, y + 40],
    ],
    { c: 'madeira', ...P2 },
  )
export const saco = (x: number, y: number, bolas: Cor[], porLinha = 3) => {
  const l = Math.ceil(bolas.length / porLinha)
  return (
    caminho(
      `M${x - 46} ${y} Q${x - 66} ${y + 96} ${x} ${y + 96} Q${x + 66} ${y + 96} ${x + 46} ${y} Z`,
      { c: 'madeiraClara', ...P2 },
    ) +
    bolas
      .map((c, i) => {
        const f = Math.floor(i / porLinha)
        const n = Math.min(porLinha, bolas.length - f * porLinha)
        return circ(
          x + ((i % porLinha) - (n - 1) / 2) * 28,
          y + 74 - f * 27 + (l === 1 ? -14 : 0),
          12,
          { c, ...P2 },
        )
      })
      .join('')
  )
}
export const caixa = (
  x: number,
  y: number,
  w: number,
  h: number,
  c: Cor = 'madeiraClara',
  rotulo = '',
) =>
  ret(x, y, w, h, { c, r: 4, ...P2 }) +
  traco(
    [
      [x, y + h * 0.24],
      [x + w, y + h * 0.24],
    ],
    { e: 2 },
  ) +
  (rotulo ? txt(x + w / 2, y + h * 0.72, rotulo, { t: 17 }) : '')
export const pote = (x: number, y: number, w: number, h: number, c: Cor = 'papel') =>
  ret(x + 6, y - 9, w - 12, 10, { c: 'cinza', r: 3, ...P2 }) + ret(x, y, w, h, { c, r: 12, ...P2 })
export const morango = (x: number, y: number, r = 9) =>
  caminho(
    `M${x} ${y + r * 1.4} Q${x - r * 1.5} ${y - r * 0.2} ${x - r * 0.7} ${y - r * 0.8} Q${x} ${y - r * 1.1} ${x + r * 0.7} ${y - r * 0.8} Q${x + r * 1.5} ${y - r * 0.2} ${x} ${y + r * 1.4} Z`,
    { c: 'coral', b: 'noite', e: 1.6 },
  ) +
  poli(
    [
      [x - r * 0.8, y - r * 0.9],
      [x, y - r * 0.3],
      [x + r * 0.8, y - r * 0.9],
      [x, y - r * 1.5],
    ],
    { c: 'verde' },
  )
export const bola = (x: number, y: number, r: number, c: Cor) => circ(x, y, r, { c, ...P2 })
/** Placa de cem com o rótulo: a mesma peça da biblioteca, sem os cem quadradinhos quando fica pequena. */
export const placa = (x: number, y: number, l = 60, c: Cor = 'azulClaro') =>
  ret(x, y, l, l, { c, ...P2 }) +
  Array.from(
    { length: 9 },
    (_, i) =>
      traco(
        [
          [x + ((i + 1) * l) / 10, y],
          [x + ((i + 1) * l) / 10, y + l],
        ],
        { e: 0.6, b: 'azul' },
      ) +
      traco(
        [
          [x, y + ((i + 1) * l) / 10],
          [x + l, y + ((i + 1) * l) / 10],
        ],
        { e: 0.6, b: 'azul' },
      ),
  ).join('')
export const barra10 = (x: number, y: number, l = 60, c: Cor = 'verdeClaro') =>
  ret(x, y, l / 10, l, { c, b: 'noite', e: 1.4 }) +
  Array.from({ length: 9 }, (_, i) =>
    traco(
      [
        [x, y + ((i + 1) * l) / 10],
        [x + l / 10, y + ((i + 1) * l) / 10],
      ],
      { e: 0.8, b: 'verde' },
    ),
  ).join('')
/** Balança com o cadeado da combinação que não vale. */
export const cadeado = (x: number, y: number) =>
  caminho(`M${x - 8} ${y - 2} V${y - 10} Q${x} ${y - 24} ${x + 8} ${y - 10} V${y - 2}`, {
    b: 'noite',
    e: 3.4,
  }) + ret(x - 13, y - 3, 26, 20, { c: 'cinza', r: 4, ...P2 })
/** Contorno de um retângulo em pedaços, para contar a cerca. */
export const cercado = (x: number, y: number, cols: number, lins: number, l: number) =>
  malha(x, y, cols, lins, l, () => 'verdeClaro') +
  ret(x, y, cols * l, lins * l, { b: 'coral', e: 5 }) +
  [
    ...Array.from({ length: cols + 1 }, (_, i) => [
      [x + i * l, y],
      [x + i * l, y + lins * l],
    ]).flat(),
    ...Array.from({ length: lins + 1 }, (_, i) => [
      [x, y + i * l],
      [x + cols * l, y + i * l],
    ]).flat(),
  ]
    .map(([a, b]) => circ(a!, b!, 3.6, { c: 'noite' }))
    .join('')
/** O caminho na malha, com cada passo numerado. `pontos` são as casas (coluna e linha) por onde passa. */
export const caminhoNaMalha = (
  x: number,
  y: number,
  l: number,
  pontos: [number, number][],
  o: { c?: Cor; numeros?: boolean } = {},
) =>
  pontos
    .slice(1)
    .map(([c, r], i) => {
      const [a, b] = pontos[i]!
      const X = (n: number) => x + (n + 0.5) * l
      const Y = (n: number) => y + (n + 0.5) * l
      const f = l * 0.24
      const dx = Math.sign(c - a),
        dy = Math.sign(r - b)
      const m = [
        (X(a) + X(c)) / 2 - (dy ? -l * 0.38 : 0),
        (Y(b) + Y(r)) / 2 - (dx ? l * 0.38 : 0),
      ] as const
      return (
        seta(X(a) + dx * f, Y(b) + dy * f, X(c) - dx * f, Y(r) - dy * f, {
          e: l > 40 ? 4 : 3,
          b: o.c ?? 'azul',
        }) +
        (o.numeros === false
          ? ''
          : circ(m[0], m[1], l * 0.2, { c: o.c ?? 'azul' }) +
            txt(m[0], m[1] + l * 0.11, i + 1, { t: l * 0.3, c: 'papel' }))
      )
    })
    .join('')
