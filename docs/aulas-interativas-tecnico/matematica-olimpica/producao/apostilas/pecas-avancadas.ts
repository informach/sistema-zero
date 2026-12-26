/**
 * Desenhos que entram do Construtor em diante: plano cartesiano, ângulos, conjuntos, árvore de
 * possibilidades, solução em linhas, sólidos. As peças básicas ficam em `pecas.ts`.
 */
import {
  type Cor,
  caminho,
  certo,
  circ,
  errado,
  etiqueta,
  type Forma,
  linhas,
  poli,
  ret,
  seta,
  type Texto,
  traco,
  txt,
} from './pecas'

export type Ponto = [number, number]

// ── Contas ──────────────────────────────────────────────────────────────────────────────────────

/** Fração em pé, com o traço na altura `y`. */
export function fracao(
  x: number,
  y: number,
  a: string | number,
  b: string | number,
  o: Texto = {},
) {
  const t = o.t ?? 22
  const w = Math.max(String(a).length, String(b).length) * t * 0.58 + 8
  return (
    txt(x, y - t * 0.28, a, { ...o, t }) +
    traco(
      [
        [x - w / 2, y],
        [x + w / 2, y],
      ],
      { e: Math.max(2, t * 0.09), b: o.c ?? 'noite' },
    ) +
    txt(x, y + t * 0.95, b, { ...o, t })
  )
}
/**
 * Conta armada, alinhada pela direita. `parcelas` são as linhas; a última é o resultado, embaixo do
 * traço. `vai` escreve os algarismos pequenos em cima, também alinhados (use espaço para pular casa).
 */
export function armada(
  x: number,
  y: number,
  sinal: string,
  parcelas: string[],
  o: { t?: number; vai?: string; c?: Cor } = {},
) {
  const t = o.t ?? 30
  const p = t * 0.72
  const n = Math.max(...parcelas.map((s) => s.length))
  const casa = (s: string, ly: number, tam: number, c: Cor) =>
    [...s.padStart(n, ' ')]
      .map((a, i) => (a === ' ' ? '' : txt(x - (n - 1 - i) * p, ly, a, { t: tam, c })))
      .join('')
  const fim = parcelas.length - 1
  const yl = (i: number) => y + i * t * 1.18 + (i === fim ? t * 0.3 : 0)
  return (
    (o.vai ? casa(o.vai, y - t * 0.95, t * 0.58, 'coral') : '') +
    parcelas.map((s, i) => casa(s, yl(i), t, i === fim ? (o.c ?? 'azul') : 'noite')).join('') +
    txt(x - n * p - t * 0.2, yl(fim - 1), sinal, { t }) +
    traco(
      [
        [x - n * p - t * 0.5, yl(fim - 1) + t * 0.3],
        [x + p * 0.7, yl(fim - 1) + t * 0.3],
      ],
      { e: 2.6 },
    )
  )
}
/**
 * Uma solução escrita em linhas numeradas. `errada` marca a linha que falha (a partir de 1) e
 * `nova` escreve embaixo a linha certa. Devolve o desenho; a altura é `alturaDaSolucao`.
 */
export function solucao(
  x: number,
  y: number,
  w: number,
  ls: string[],
  o: { t?: number; errada?: number; nova?: string } = {},
) {
  const t = o.t ?? 17
  const h = t * 1.75
  const linha = (s: string, i: number, n: string, fundo: Cor, bola: Cor) =>
    ret(x, y + i * (h + 5), w, h, { c: fundo, b: 'linha', e: 1.5, r: 7 }) +
    circ(x + h * 0.55, y + i * (h + 5) + h / 2, t * 0.66, { c: bola }) +
    txt(x + h * 0.55, y + i * (h + 5) + h / 2 + t * 0.32, n, { t: t * 0.88, c: 'papel' }) +
    txt(x + h * 1.15, y + i * (h + 5) + h / 2 + t * 0.35, s, { t, a: 'start', p: 700 })
  return (
    ls
      .map((s, i) =>
        i + 1 === o.errada
          ? linha(s, i, String(i + 1), 'coralClaro', 'coral') +
            errado(x + w - h * 0.55, y + i * (h + 5) + h / 2, t * 0.6)
          : linha(s, i, String(i + 1), 'papel', 'cinza'),
      )
      .join('') +
    (o.nova
      ? linha(o.nova, ls.length, String(o.errada ?? ls.length), 'verdeClaro', 'verde') +
        certo(x + w - h * 0.55, y + ls.length * (h + 5) + h / 2, t * 0.6)
      : '')
  )
}
export const alturaDaSolucao = (n: number, t = 17) => n * (t * 1.75 + 5)

// ── Plano cartesiano ────────────────────────────────────────────────────────────────────────────

/**
 * O plano de `de` até `ate`, com `p` pontos por unidade e a origem do desenho em (x, y), no alto à
 * esquerda. Devolve o desenho e as funções que põem pontos, linhas e curvas nas coordenadas certas.
 */
export function plano(
  x: number,
  y: number,
  p: number,
  de: Ponto,
  ate: Ponto,
  o: { passo?: number; rotulos?: number; grade?: boolean; nomes?: [string, string] } = {},
) {
  const passo = o.passo ?? 1
  const cada = o.rotulos ?? passo
  const em = (a: number, b: number): Ponto => [x + (a - de[0]) * p, y + (ate[1] - b) * p]
  const faixa = (i: number, f: number) =>
    Array.from(
      { length: Math.floor((f - i) / passo + 1e-9) + 1 },
      (_, k) => Math.round((i + k * passo) * 1e6) / 1e6,
    )
  const numero = (n: number) => String(n).replace('-', '−').replace('.', ',')
  const marca = (n: number) => Math.abs(n / cada - Math.round(n / cada)) < 1e-6 && n !== 0
  const [ox, oy] = em(Math.max(de[0], Math.min(0, ate[0])), Math.max(de[1], Math.min(0, ate[1])))
  const t = Math.min(15, Math.max(11, p * cada * 0.5))
  const svg =
    (o.grade === false
      ? ''
      : faixa(de[0], ate[0])
          .map((a) => traco([em(a, de[1]), em(a, ate[1])], { e: 1, b: 'linha' }))
          .join('') +
        faixa(de[1], ate[1])
          .map((b) => traco([em(de[0], b), em(ate[0], b)], { e: 1, b: 'linha' }))
          .join('')) +
    seta(em(de[0], 0)[0] - 6, oy, em(ate[0], 0)[0] + 16, oy, { b: 'noite', e: 2.2 }) +
    seta(ox, em(0, de[1])[1] + 6, ox, em(0, ate[1])[1] - 16, { b: 'noite', e: 2.2 }) +
    faixa(de[0], ate[0])
      .filter(marca)
      .map((a) => txt(em(a, 0)[0], oy + t + 5, numero(a), { t, c: 'cinza' }))
      .join('') +
    faixa(de[1], ate[1])
      .filter(marca)
      .map((b) => txt(ox - 7, em(0, b)[1] + t * 0.36, numero(b), { t, c: 'cinza', a: 'end' }))
      .join('') +
    (o.nomes
      ? txt(em(ate[0], 0)[0] + 22, oy + 5, o.nomes[0], { t: 16, a: 'start' }) +
        txt(ox + 10, em(0, ate[1])[1] - 10, o.nomes[1], { t: 16, a: 'start' })
      : '')
  return {
    svg,
    em,
    ponto: (a: number, b: number, nome = '', c: Cor = 'coral', dx = 10, dy = -9) => {
      const [px, py] = em(a, b)
      return (
        circ(px, py, 5.5, { c, b: 'papel', e: 1.5 }) +
        (nome ? txt(px + dx, py + dy, nome, { t: 16, a: dx < 0 ? 'end' : 'start' }) : '')
      )
    },
    linha: (pts: Ponto[], f: Forma = {}) =>
      traco(
        pts.map(([a, b]) => em(a, b)),
        { b: 'azul', ...f },
      ),
    area: (pts: Ponto[], f: Forma = {}) =>
      poli(
        pts.map(([a, b]) => em(a, b)),
        { c: 'azulClaro', b: 'azul', e: 2.5, op: 0.85, ...f },
      ),
    /** A curva de `f`, cortada onde sai do quadro. */
    curva: (f: (v: number) => number, i = de[0], fim = ate[0], forma: Forma = {}) => {
      const pedacos: Ponto[][] = [[]]
      for (let k = 0; k <= 120; k++) {
        const a = i + ((fim - i) * k) / 120
        const b = f(a)
        if (Number.isFinite(b) && b >= de[1] - 1e-6 && b <= ate[1] + 1e-6)
          pedacos.at(-1)!.push(em(a, b))
        else if (pedacos.at(-1)!.length) pedacos.push([])
      }
      return pedacos
        .filter((l) => l.length > 1)
        .map((l) => traco(l, { b: 'azul', ...forma }))
        .join('')
    },
  }
}

// ── Reta e intervalos ───────────────────────────────────────────────────────────────────────────

/** Reta numérica com números de verdade. `em(n)` dá a posição de um número, para pôr o que quiser em cima. */
export function retaReal(
  x: number,
  y: number,
  w: number,
  de: number,
  ate: number,
  o: { passo?: number; t?: number; rotulo?: (n: number) => string; setas?: boolean } = {},
) {
  const passo = o.passo ?? 1
  const em = (n: number) => x + ((n - de) / (ate - de)) * w
  const n = Math.floor((ate - de) / passo + 1e-9) + 1
  const s = o.setas === false ? 0 : 18
  return {
    em,
    svg:
      traco(
        [
          [x - s, y],
          [x + w + s, y],
        ],
        { e: 3 },
      ) +
      Array.from({ length: n }, (_, i) => {
        const v = Math.round((de + i * passo) * 1e6) / 1e6
        return (
          traco(
            [
              [em(v), y - 7],
              [em(v), y + 7],
            ],
            { e: 2.4 },
          ) +
          txt(
            em(v),
            y + 28,
            (o.rotulo ?? ((a) => String(a).replace('-', '−').replace('.', ',')))(v),
            {
              t: o.t ?? 16,
            },
          )
        )
      }).join(''),
    /** Trecho pintado; `aberto` deixa a bolinha vazia em cada ponta. `Infinity` vira seta. */
    trecho: (
      a: number,
      b: number,
      c: Cor = 'azul',
      aberto: [boolean, boolean] = [false, false],
    ) => {
      const i = Number.isFinite(a) ? em(a) : x - s
      const f = Number.isFinite(b) ? em(b) : x + w + s
      const bola = (p: number, vazio: boolean) =>
        circ(p, y, 7, { c: vazio ? 'papel' : c, b: c, e: 3 })
      return (
        traco(
          [
            [i, y],
            [f, y],
          ],
          { e: 7, b: c },
        ) +
        (Number.isFinite(a) ? bola(i, aberto[0]) : '') +
        (Number.isFinite(b) ? bola(f, aberto[1]) : '')
      )
    },
  }
}

// ── Geometria ───────────────────────────────────────────────────────────────────────────────────

const rumo = (o: Ponto, p: Ponto) => Math.atan2(p[1] - o[1], p[0] - o[0])
/** O ângulo em `v`, entre os lados que vão para `a` e `b` (o menor dos dois). `reto` faz o quadradinho. */
export function angulo(
  v: Ponto,
  a: Ponto,
  b: Ponto,
  rotulo = '',
  o: Texto & { r?: number; reto?: boolean; fundo?: Cor } = {},
) {
  const r = o.r ?? 26
  const c = o.c ?? 'coral'
  const i = rumo(v, a)
  let d = rumo(v, b) - i
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  const em = (g: number, k: number): Ponto => [v[0] + k * Math.cos(g), v[1] + k * Math.sin(g)]
  if (o.reto) {
    const l = r * 0.62
    return traco(
      [
        em(i, l),
        [em(i, l)[0] + em(i + d, l)[0] - v[0], em(i, l)[1] + em(i + d, l)[1] - v[1]],
        em(i + d, l),
      ],
      { e: 2.2, b: c },
    )
  }
  const [p, q] = [em(i, r), em(i + d, r)]
  const t = o.t ?? 16
  const [m, n] = em(i + d / 2, r + t * (0.75 + rotulo.length * 0.16))
  return (
    caminho(`M${v[0]} ${v[1]} L${p[0]} ${p[1]} A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${q[0]} ${q[1]} Z`, {
      c: o.fundo ?? 'coralClaro',
      b: c,
      e: 2,
    }) + (rotulo ? txt(m, n + t * 0.36, rotulo, { ...o, t, c: o.c ?? 'noite' }) : '')
  )
}
/** O nome ou a medida de um lado, afastado `fora` pontos dele (negativo muda de lado). */
export function lado(a: Ponto, b: Ponto, rotulo: string, fora = 16, o: Texto = {}) {
  const g = rumo(a, b) + Math.PI / 2
  const t = o.t ?? 17
  return txt(
    (a[0] + b[0]) / 2 + fora * Math.cos(g),
    (a[1] + b[1]) / 2 + fora * Math.sin(g) + t * 0.36,
    rotulo,
    { ...o, t },
  )
}
/** Os risquinhos de lados iguais. */
export function iguais(a: Ponto, b: Ponto, n = 1, c: Cor = 'coral') {
  const g = rumo(a, b)
  return Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * 6
    const [x, y] = [(a[0] + b[0]) / 2 + d * Math.cos(g), (a[1] + b[1]) / 2 + d * Math.sin(g)]
    const [u, w] = [7 * Math.cos(g + Math.PI / 2), 7 * Math.sin(g + Math.PI / 2)]
    return traco(
      [
        [x - u, y - w],
        [x + u, y + w],
      ],
      { e: 2.6, b: c },
    )
  }).join('')
}
/** Os cantos de um polígono regular de `n` lados. `gira` em graus; com 0, um canto aponta para cima. */
export const regular = (x: number, y: number, r: number, n: number, gira = 0): Ponto[] =>
  Array.from({ length: n }, (_, i) => {
    const g = ((i * 360) / n + gira - 90) * (Math.PI / 180)
    return [x + r * Math.cos(g), y + r * Math.sin(g)]
  })
/** Fatia de círculo, de `i` a `f` graus, contando do alto no sentido do relógio. */
export function fatia(x: number, y: number, r: number, i: number, f: number, o: Forma = {}) {
  if (f - i >= 360) return circ(x, y, r, o)
  const em = (g: number) =>
    `${x + r * Math.sin((g * Math.PI) / 180)} ${y - r * Math.cos((g * Math.PI) / 180)}`
  return caminho(`M${x} ${y} L${em(i)} A${r} ${r} 0 ${f - i > 180 ? 1 : 0} 1 ${em(f)} Z`, o)
}
/** Círculo em fatias (pizza ou setores): `[quanto, cor, rótulo]`. As fatias somam o círculo inteiro. */
export function setores(x: number, y: number, r: number, partes: [number, Cor, string?][], t = 16) {
  const total = partes.reduce((s, [n]) => s + n, 0)
  let g = 0
  return partes
    .map(([n, c, s]) => {
      const i = g
      g += (n / total) * 360
      const m = (((i + g) / 2) * Math.PI) / 180
      return (
        fatia(x, y, r, i, g, { c, b: 'noite', e: 2 }) +
        (s ? txt(x + r * 0.62 * Math.sin(m), y - r * 0.62 * Math.cos(m) + t * 0.36, s, { t }) : '')
      )
    })
    .join('')
}

// ── Sólidos ─────────────────────────────────────────────────────────────────────────────────────

/** Bloco retangular visto de quina. (x, y) é o canto de baixo da frente; `f` é a fuga, para trás. */
export function bloco3d(
  x: number,
  y: number,
  w: number,
  h: number,
  f: number,
  o: { c?: Cor; rotulos?: [string, string, string]; escondidas?: boolean; t?: number } = {},
) {
  const [u, v] = [f * 0.72, -f * 0.5]
  const c = o.c ?? 'azulClaro'
  const face = (pts: Ponto[], op = 1) => poli(pts, { c, b: 'noite', e: 2.4, op })
  const t = o.t ?? 17
  return (
    face([
      [x, y],
      [x + w, y],
      [x + w, y - h],
      [x, y - h],
    ]) +
    poli(
      [
        [x, y - h],
        [x + w, y - h],
        [x + w + u, y - h + v],
        [x + u, y - h + v],
      ],
      { c: 'papel', b: 'noite', e: 2.4 },
    ) +
    face([
      [x + w, y],
      [x + w + u, y + v],
      [x + w + u, y - h + v],
      [x + w, y - h],
    ]) +
    poli(
      [
        [x + w, y],
        [x + w + u, y + v],
        [x + w + u, y - h + v],
        [x + w, y - h],
      ],
      { c: 'noite', op: 0.13 },
    ) +
    (o.escondidas
      ? [
          [
            [x, y],
            [x + u, y + v],
          ],
          [
            [x + u, y + v],
            [x + w + u, y + v],
          ],
          [
            [x + u, y + v],
            [x + u, y - h + v],
          ],
        ]
          .map((l) => traco(l as Ponto[], { e: 1.8, b: 'cinza', tracejado: true }))
          .join('')
      : '') +
    (o.rotulos
      ? txt(x + w / 2, y + t + 6, o.rotulos[0], { t }) +
        txt(x - 9, y - h / 2 + t * 0.36, o.rotulos[1], { t, a: 'end' }) +
        txt(x + w + u / 2 + 10, y + v / 2 + t * 0.8, o.rotulos[2], { t, a: 'start' })
      : '')
  )
}
/** Cilindro, cone ou esfera, com o raio e a altura escritos. (x, y) é o centro da base (ou da esfera). */
export function redondo(
  tipo: 'cilindro' | 'cone' | 'esfera',
  x: number,
  y: number,
  r: number,
  h: number,
  o: { c?: Cor; raio?: string; altura?: string; t?: number } = {},
) {
  const c = o.c ?? 'azulClaro'
  const k = r * 0.32
  const t = o.t ?? 17
  const f = { c, b: 'noite' as Cor, e: 2.4 }
  const escondida = (cy: number) =>
    caminho(`M${x - r} ${cy} A${r} ${k} 0 0 1 ${x + r} ${cy}`, {
      b: 'cinza',
      e: 1.8,
      tracejado: true,
    })
  const raio = (cy: number) =>
    o.raio
      ? traco(
          [
            [x, cy],
            [x + r, cy],
          ],
          { e: 2.4, b: 'coral' },
        ) + txt(x + r + 8, cy + t * 0.36, o.raio, { t, c: 'coral', a: 'start' })
      : ''
  const altura = o.altura
    ? traco(
        [
          [x, y],
          [x, y - h],
        ],
        { e: 2, b: 'azul', tracejado: true },
      ) + txt(x - 8, y - h / 2 + t * 0.36, o.altura, { t, c: 'azul', a: 'end' })
    : ''
  if (tipo === 'esfera')
    return (
      circ(x, y, r, f) +
      caminho(`M${x - r} ${y} A${r} ${k} 0 0 0 ${x + r} ${y}`, { b: 'noite', e: 1.8 }) +
      escondida(y) +
      raio(y)
    )
  if (tipo === 'cone')
    return (
      caminho(`M${x - r} ${y} L${x} ${y - h} L${x + r} ${y} A${r} ${k} 0 0 1 ${x - r} ${y} Z`, f) +
      escondida(y) +
      altura +
      raio(y)
    )
  return (
    caminho(
      `M${x - r} ${y} V${y - h} A${r} ${k} 0 0 1 ${x + r} ${y - h} V${y} A${r} ${k} 0 0 1 ${x - r} ${y} Z`,
      f,
    ) +
    caminho(`M${x - r} ${y - h} A${r} ${k} 0 0 0 ${x + r} ${y - h}`, { b: 'noite', e: 2.4 }) +
    escondida(y) +
    altura +
    raio(y)
  )
}
/** Pirâmide de base quadrada. (x, y) é o canto de baixo da frente; `w` é o lado da base. */
export function piramide(
  x: number,
  y: number,
  w: number,
  h: number,
  o: { c?: Cor; rotulos?: [string, string]; t?: number } = {},
) {
  const [u, v] = [w * 0.42, -w * 0.3]
  const topo: Ponto = [x + (w + u) / 2, y + v / 2 - h]
  const t = o.t ?? 17
  const base = (l: Ponto[]) => traco(l, { e: 1.8, b: 'cinza', tracejado: true })
  return (
    poli([[x, y], [x + w, y], topo], { c: o.c ?? 'azulClaro', b: 'noite', e: 2.4 }) +
    poli([[x + w, y], [x + w + u, y + v], topo], { c: o.c ?? 'azulClaro', b: 'noite', e: 2.4 }) +
    poli([[x + w, y], [x + w + u, y + v], topo], { c: 'noite', op: 0.13 }) +
    base([
      [x, y],
      [x + u, y + v],
      [x + w + u, y + v],
    ]) +
    base([[x + u, y + v], topo]) +
    (o.rotulos
      ? txt(x + w / 2, y + t + 6, o.rotulos[0], { t }) +
        traco([topo, [topo[0], y + v / 2]], { e: 2.2, b: 'azul', tracejado: true }) +
        txt(topo[0] - 7, y + v / 2 - h * 0.3, o.rotulos[1], { t, c: 'azul', a: 'end' })
      : '')
  )
}

// ── Contar, conjuntos e lógica ──────────────────────────────────────────────────────────────────

export type No = [rotulo: string, filhos?: No[], cor?: Cor]
/** Árvore de possibilidades, da esquerda para a direita. `w` é a distância entre níveis; `h`, entre folhas. */
export function arvore(x: number, y: number, raiz: No, w = 120, h = 34, t = 16) {
  let folha = 0
  const faz = ([rotulo, filhos, c]: No, n: number): { svg: string; y: number } => {
    const nx = x + n * w
    const feitos = (filhos ?? []).map((f) => faz(f, n + 1))
    const ny = feitos.length ? (feitos[0]!.y + feitos.at(-1)!.y) / 2 : y + folha++ * h
    const l = Math.max(28, rotulo.length * t * 0.58 + 14)
    return {
      y: ny,
      svg:
        feitos
          .map((f) =>
            traco(
              [
                [nx + l / 2, ny],
                [nx + w - 26, f.y],
              ],
              { e: 2, b: 'cinza' },
            ),
          )
          .join('') +
        feitos.map((f) => f.svg).join('') +
        (rotulo
          ? etiqueta(nx, ny, rotulo, { t, w: l, fundo: c ?? (n ? 'azulClaro' : 'amareloClaro') })
          : circ(nx, ny, 5, { c: 'noite' })),
    }
  }
  return faz(raiz, 0).svg
}
/** Dois conjuntos que se cruzam: nomes, quantos só em A, nos dois e só em B, e quantos ficam fora. */
export function conjuntos(
  x: number,
  y: number,
  r: number,
  nomes: [string, string],
  n: [string | number, string | number, string | number],
  fora?: string | number,
  t = 22,
) {
  const d = r * 0.62
  return (
    ret(x - r - d - 26, y - r - 40, 2 * (r + d) + 52, 2 * r + (fora === undefined ? 58 : 74), {
      c: 'papel',
      b: 'linha',
      e: 2,
      r: 10,
    }) +
    circ(x - d, y, r, { c: 'azulClaro', b: 'azul', e: 3, op: 0.8 }) +
    circ(x + d, y, r, { c: 'amareloClaro', b: '#b98900', e: 3, op: 0.75 }) +
    txt(x - d - r * 0.1, y - r - 13, nomes[0], { t: 17, c: 'azul' }) +
    txt(x + d + r * 0.1, y - r - 13, nomes[1], { t: 17, c: '#8a6500' }) +
    [-d - r * 0.35, 0, d + r * 0.35]
      .map((k, i) => txt(x + k, y + t * 0.36, n[i]!, { t }))
      .join('') +
    (fora === undefined
      ? ''
      : txt(x + r + d + 14, y + r + 24, `fora: ${fora}`, { t: 16, a: 'end', c: 'cinza' }))
  )
}
/** Quadro com frases: premissa, passo ou conclusão. A largura é a dada; a altura acompanha as linhas. */
export function quadro(
  x: number,
  y: number,
  w: number,
  ls: string[],
  o: Texto & { fundo?: Cor; b?: Cor; h?: number } = {},
) {
  const t = o.t ?? 17
  const h = o.h ?? ls.length * t * 1.25 + 18
  return (
    ret(x, y, w, h, { c: o.fundo ?? 'papel', b: o.b ?? 'noite', e: 2, r: 9 }) +
    linhas(x + w / 2, y + (h - ls.length * t * 1.25) / 2 + t * 0.93, ls, { p: 700, ...o, t })
  )
}
/** Losango de pergunta do fluxograma. */
export const pergunta = (
  x: number,
  y: number,
  w: number,
  h: number,
  ls: string[],
  o: Texto & { fundo?: Cor } = {},
) => {
  const t = o.t ?? 16
  return (
    poli(
      [
        [x, y - h / 2],
        [x + w / 2, y],
        [x, y + h / 2],
        [x - w / 2, y],
      ],
      { c: o.fundo ?? 'amareloClaro', b: 'noite', e: 2 },
    ) + linhas(x, y - ((ls.length - 1) * t * 1.25) / 2 + t * 0.36, ls, { p: 700, ...o, t })
  )
}
/** Relógio de restos: as casas de 0 a n − 1 numa roda; `marca` pinta as casas dadas. */
export function rodaDeRestos(
  x: number,
  y: number,
  r: number,
  n: number,
  marca: (i: number) => Cor | null = () => null,
  t = 18,
) {
  return (
    circ(x, y, r, { b: 'linha', e: 4 }) +
    Array.from({ length: n }, (_, i) => {
      const g = (i / n) * 2 * Math.PI
      const [a, b] = [x + r * Math.sin(g), y - r * Math.cos(g)]
      return (
        circ(a, b, t * 0.95, { c: marca(i) ?? 'papel', b: 'noite', e: 2 }) +
        txt(a, b + t * 0.36, i, { t })
      )
    }).join('')
  )
}
/** Diagrama de pontos: cada dado é uma bolinha empilhada sobre o valor dele na reta. */
export function pontosNaReta(
  x: number,
  y: number,
  w: number,
  de: number,
  ate: number,
  dados: number[],
  o: { passo?: number; c?: (n: number) => Cor; r?: number } = {},
) {
  const reta = retaReal(x, y, w, de, ate, { passo: o.passo, setas: false })
  const r = o.r ?? 8
  const pilha = new Map<number, number>()
  return (
    reta.svg +
    dados
      .map((d) => {
        const k = pilha.get(d) ?? 0
        pilha.set(d, k + 1)
        return circ(reta.em(d), y - 14 - r - k * (2 * r + 3), r, {
          c: o.c?.(d) ?? 'azul',
          b: 'noite',
          e: 1.5,
        })
      })
      .join('')
  )
}
