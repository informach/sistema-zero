import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  caminho,
  certo,
  chave,
  circ,
  cubo,
  desenho,
  errado,
  estrela,
  etiqueta,
  malha,
  poli,
  ret,
  rosto,
  seta,
  traco,
  txt,
} from '../pecas'
import { angulo, fatia, iguais, type Ponto, piramide, redondo, regular } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const VERDE = '#8fd4a8'
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

// ── Aula 31 ─────────────────────────────────────────────────────────────────────────────────────

/** O esquadro em L, com o canto em (x, y): um braço para cima e o outro para o lado `s`. */
const esquadro = (x: number, y: number, s: 1 | -1, l = 72, g = 14) =>
  poli(
    [
      [x, y],
      [x + s * l, y],
      [x + s * l, y - g],
      [x + s * g, y - g],
      [x + s * g, y - l],
      [x, y - l],
    ],
    { c: 'amarelo', b: 'noite', e: 2 },
  )
/** Só o arco do canto em `v`, de `de` até `ate` graus, contando do chão à direita para cima. */
const arco = ([x, y]: Ponto, r: number, de: number, ate: number, c: Cor) => {
  const em = (g: number) =>
    `${x + r * Math.cos((g * Math.PI) / 180)} ${y - r * Math.sin((g * Math.PI) / 180)}`
  return caminho(`M${em(de)} A${r} ${r} 0 0 0 ${em(ate)}`, { b: c, e: 5 })
}
const SUBIDA = 30 // graus da rampa
/** A rampa, com a ponta em (x, y) e a subida para a direita. */
const rampa = (x: number, y: number, w: number) =>
  poli(
    [
      [x, y],
      [x + w, y],
      [x + w, y - w * Math.tan((SUBIDA * Math.PI) / 180)],
    ],
    { c: 'madeiraClara', b: 'noite', e: 2.4 },
  )
const chao = (x1: number, x2: number, y: number) =>
  traco(
    [
      [x1, y],
      [x2, y],
    ],
    { e: 4, b: 'cinza' },
  )

/** O quadradinho em cada canto reto da figura. */
const retos = (p: Ponto[], quais = p.map((_, i) => i), r = 20) =>
  quais
    .map((i) =>
      angulo(p[i]!, p[(i + p.length - 1) % p.length]!, p[(i + 1) % p.length]!, '', {
        reto: true,
        r,
      }),
    )
    .join('')
/** Os risquinhos em cada lado: `n[i]` conta os do lado que sai do canto `i`. */
const riscos = (p: Ponto[], n: number[]) =>
  p.map((a, i) => (n[i] ? iguais(a, p[(i + 1) % p.length]!, n[i], 'noite') : '')).join('')
const figura = (p: Ponto[], c: Cor) => poli(p, { c, b: 'noite', e: 3 })
/** Pinta o lado que sai do canto `i`. */
const ladoDe = (p: Ponto[], i: number, b: Cor) =>
  traco([p[i]!, p[(i + 1) % p.length]!], { e: 5.5, b })

const PIPA = [107, 320, 533] as const
const quadrado: Ponto[] = [
  [PIPA[0] - 33, 8],
  [PIPA[0] + 33, 8],
  [PIPA[0] + 33, 74],
  [PIPA[0] - 33, 74],
]
const retangulo: Ponto[] = [
  [PIPA[1] - 56, 12],
  [PIPA[1] + 56, 12],
  [PIPA[1] + 56, 72],
  [PIPA[1] - 56, 72],
]
const losango: Ponto[] = [
  [PIPA[2], 8],
  [PIPA[2] + 60, 41],
  [PIPA[2], 74],
  [PIPA[2] - 60, 41],
]
const paralelogramo: Ponto[] = [
  [PIPA[0] - 34, 122],
  [PIPA[0] + 62, 122],
  [PIPA[0] + 34, 182],
  [PIPA[0] - 62, 182],
]
const trapezio: Ponto[] = [
  [PIPA[1] - 32, 122],
  [PIPA[1] + 32, 122],
  [PIPA[1] + 60, 182],
  [PIPA[1] - 60, 182],
]

/** O quadro de Debinha: quadrado de lado `l`, com o centro em (x, y), girado `g` graus. */
const quadroNaParede = (x: number, y: number, l: number, g: number) => {
  const p = regular(x, y, (l * Math.SQRT2) / 2, 4, 45 + g)
  return figura(p, 'azulClaro') + estrela(x, y, l * 0.2) + riscos(p, [1, 1, 1, 1]) + retos(p)
}

// ── Aula 32 ─────────────────────────────────────────────────────────────────────────────────────

/** As casas pintadas da metade esquerda, linha por linha (a coluna 2 encosta no espelho). */
const ROBO = [[1], [1, 2], [0, 1, 2], [1]]
const PINHEIRO = [[3], [2, 3], [1, 2, 3], [3]]
const espelho = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 5, b: 'coral' },
  )
const olho = (x: number, y: number) =>
  circ(x, y, 9, { c: 'papel', b: 'noite', e: 2 }) + circ(x, y, 3.5, { c: 'noite' })
const robo = (x: number, y: number, l: number, inteiro: boolean) =>
  malha(x, y, 6, 4, l, (c, r) =>
    ROBO[r]!.includes(Math.min(c, 5 - c)) && (inteiro || c < 3) ? (c < 3 ? AZUL : VERDE) : 'papel',
  ) +
  olho(x + 2.5 * l, y + 1.5 * l) +
  (inteiro ? olho(x + 3.5 * l, y + 1.5 * l) : '') +
  (inteiro
    ? [
        [0, 2],
        [2, 3],
      ]
        .flatMap(([r, n]) =>
          Array.from({ length: n! }, (_, i) =>
            [2 - i, 3 + i]
              .map((c) => txt(x + (c + 0.5) * l, y + (r! + 0.5) * l + 7, i + 1, { t: 19 }))
              .join(''),
          ),
        )
        .join('')
    : '') +
  espelho(x + 3 * l, y - 8, y + 4 * l + 8)

/** Vira a figura para o outro lado quando `s` é −1. */
const virado = (x: number, y: number, s: 1 | -1, e: number, dentro: string) =>
  `<g transform="translate(${x} ${y}) scale(${s * e} ${e})">${dentro}</g>`
const peixe = (x: number, y: number, s: 1 | -1, c: Cor) =>
  virado(
    x,
    y,
    s,
    1.5,
    poli(
      [
        [-10, 0],
        [-22, -11],
        [-22, 11],
      ],
      { c, b: 'noite', e: 1.8 },
    ) +
      caminho('M22 0 Q4 -20 -14 0 Q4 20 22 0 Z', { c, b: 'noite', e: 1.8 }) +
      circ(11, -3, 2.2, { c: 'noite' }),
  )
/** Tênis do pé esquerdo visto de cima, com a ponta para o alto. O dedão fica do lado direito. */
const tenis = (x: number, y: number, s: 1 | -1) =>
  virado(
    x,
    y,
    s,
    0.88,
    caminho(
      'M-3 52 C-21 52 -20 32 -18 16 C-16 2 -27 -10 -25 -26 C-22 -46 -2 -56 11 -53 C24 -50 24 -34 21 -20 C18 -5 16 5 16 19 C16 38 14 52 -3 52 Z',
      { c: AZUL, b: 'noite', e: 2.6 },
    ) +
      caminho('M-11 40 C-13 22 -10 14 0 14 C9 14 9 22 7 40 Z', { c: 'papel', b: 'noite', e: 2 }) +
      [-4, 5]
        .map((l) =>
          traco(
            [
              [-14, l],
              [12, l - 3],
            ],
            { e: 2.6, b: 'papel' },
          ),
        )
        .join('') +
      circ(9, -36, 9, { c: 'coral', b: 'noite', e: 1.8 }),
  )

// ── Aula 33 ─────────────────────────────────────────────────────────────────────────────────────

const noArco = (x: number, y: number, r: number, g: number): Ponto => [
  x + r * Math.sin((g * Math.PI) / 180),
  y - r * Math.cos((g * Math.PI) / 180),
]
/** Giro para a direita, de `de` até `ate` graus, contando do alto. */
const giro = (x: number, y: number, r: number, de: number, ate: number, n: number) => {
  const p = Array.from({ length: 13 }, (_, i) => noArco(x, y, r, de + ((ate - de) * i) / 12))
  const [a, b] = [p[10]!, p[12]!]
  const [m, k] = noArco(x, y, r, (de + ate) / 2)
  return (
    traco(p.slice(0, 12), { b: 'azul', e: 4 }) +
    seta(...a, ...b, { b: 'azul', e: 4 }) +
    circ(m, k, 14, { c: 'azul' }) +
    txt(m, k + 6, n, { t: 17, c: 'papel' })
  )
}
/** Círculo partido em quartos, com os primeiros pintados. */
const quartos = (x: number, y: number, r: number, n: number, c: Cor) =>
  circ(x, y, r, { c: 'papel', b: 'noite', e: 2 }) +
  Array.from({ length: n }, (_, i) =>
    fatia(x, y, r, i * 90, (i + 1) * 90, { c, b: 'noite', e: 2 }),
  ).join('') +
  [0, 90].map((g) => traco([noArco(x, y, r, g), noArco(x, y, r, g + 180)], { e: 1.6 })).join('')
/** Roda com a seta: 0 aponta para cima, 1 para a direita, 2 para baixo e 3 para a esquerda. */
const roda = (x: number, y: number, r: number, lado: number | null, fundo: Cor = 'papel') =>
  circ(x, y, r, { c: fundo, b: 'noite', e: 2.4 }) +
  [0, 1, 2, 3]
    .map((i) =>
      traco([noArco(x, y, r * 0.82, i * 90), noArco(x, y, r * 0.96, i * 90)], { b: 'cinza', e: 2 }),
    )
    .join('') +
  (lado === null
    ? ''
    : seta(...noArco(x, y, r * 0.56, lado * 90 + 180), ...noArco(x, y, r * 0.68, lado * 90), {
        b: 'coral',
        e: 5,
      }))
const TOQUES = 11
const CLIQUES = 15

// ── Aula 34 ─────────────────────────────────────────────────────────────────────────────────────

/** Os oito cantos do cubo: os 4 da frente e os 4 de trás. `s` diz para que lado foge o fundo. */
const cantosDoCubo = (x: number, y: number, l: number, s: 1 | -1) => {
  const [u, v] = [s * l * 0.42, -s * l * 0.36]
  const frente: Ponto[] = [
    [x, y],
    [x + l, y],
    [x + l, y - l],
    [x, y - l],
  ]
  return { frente, fundo: frente.map(([a, b]): Ponto => [a + u, b + v]) }
}
const centro = (p: Ponto[]): Ponto => [
  p.reduce((t, q) => t + q[0], 0) / p.length,
  p.reduce((t, q) => t + q[1], 0) / p.length,
]
/** Cubo com três faces à mostra e um número em cada uma. Com `s` −1, ele aparece virado. */
const cuboComFaces = (x: number, y: number, l: number, s: 1 | -1, numeros: number[], c: Cor[]) => {
  const { frente: f, fundo: b } = cantosDoCubo(x, y, l, s)
  const deLado = s === 1 ? [f[1]!, b[1]!, b[2]!, f[2]!] : [f[0]!, b[0]!, b[3]!, f[3]!]
  const deitada = s === 1 ? [f[3]!, f[2]!, b[2]!, b[3]!] : [f[0]!, f[1]!, b[1]!, b[0]!]
  return [f, deitada, deLado]
    .map((p, i) => {
      const [m, n] = centro(p)
      return poli(p, { c: c[i], b: 'noite', e: 2.6 }) + txt(m, n + 7, numeros[i]!, { t: 20 })
    })
    .join('')
}
/** Cubo transparente: as arestas de cima, de baixo e em pé, cada grupo com a sua cor. */
const cuboTransparente = (x: number, y: number, l: number, cores: [Cor, Cor, Cor], e: number) => {
  const { frente: f, fundo: b } = cantosDoCubo(x, y, l, 1)
  const arestas = [
    [f[3], f[2], cores[0]],
    [f[2], b[2], cores[0]],
    [b[2], b[3], cores[0]],
    [b[3], f[3], cores[0]],
    [f[0], f[1], cores[1]],
    [f[1], b[1], cores[1]],
    [b[1], b[0], cores[1], 1],
    [b[0], f[0], cores[1], 1],
    [f[0], f[3], cores[2]],
    [f[1], f[2], cores[2]],
    [b[1], b[2], cores[2]],
    [b[0], b[3], cores[2], 1],
  ] as [Ponto, Ponto, Cor, number?][]
  return (
    poli([f[0]!, f[1]!, b[1]!, b[2]!, b[3]!, f[3]!], { c: '#eef3ff' }) +
    arestas
      .sort((p, q) => (q[3] ?? 0) - (p[3] ?? 0))
      .map(([p, q, c, tras]) => traco([p, q], { b: c, e: tras ? e * 0.75 : e, tracejado: !!tras }))
      .join('')
  )
}
/** A pirâmide aberta: o quadrado no meio e um triângulo em cada lado. `a` é a altura do triângulo. */
const moldeDaPiramide = (x: number, y: number, l: number, a: number) => {
  const q = regular(x, y, (l * Math.SQRT2) / 2, 4, 45)
  const d = l / 2 + a
  const pontas: Ponto[] = [
    [x + d, y],
    [x, y + d],
    [x - d, y],
    [x, y - d],
  ]
  return (
    pontas
      .map((p, i) => {
        const t = [q[i]!, q[(i + 1) % 4]!, p]
        const [m, n] = centro(t)
        return poli(t, { c: 'azulClaro', b: 'noite', e: 2.4 }) + txt(m, n + 6, i + 2, { t: 17 })
      })
      .join('') +
    poli(q, { c: 'amarelo', b: 'noite', e: 2.4 }) +
    txt(x, y + 7, 1, { t: 19 })
  )
}
/** Prisma deitado, com a base da frente à mostra. */
const prisma = (base: Ponto[], [u, v]: Ponto) => {
  const [cx, cy] = centro(base)
  return (
    base
      .map((a, i): [Ponto, Ponto] => [a, base[(i + 1) % base.length]!])
      .filter(([a, b]) => ((a[0] + b[0]) / 2 - cx) * u + ((a[1] + b[1]) / 2 - cy) * v > 1)
      .map(([a, b]) =>
        poli([a, b, [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]], {
          c: 'azulClaro',
          b: 'noite',
          e: 2.2,
        }),
      )
      .join('') + poli(base, { c: 'amarelo', b: 'noite', e: 2.4 })
  )
}
const quadradoDoMolde = (x: number, y: number, l: number, n: number, c: Cor) =>
  ret(x, y, l, l, { c, b: 'noite', e: 2.4 }) + txt(x + l / 2, y + l / 2 + 7, n, { t: 20 })

// ── Aula 35 ─────────────────────────────────────────────────────────────────────────────────────

type Trio = [Cor, Cor, Cor]
const FRENTE: Trio = ['#fff3c9', '#ffd966', '#eebf3a']
const MEIO: Trio = ['#dbe7ff', '#9dbcf7', '#6f9bf0']
const FUNDO: Trio = ['#dcf4e7', '#a3dcbe', '#74c49a']
type Medidas = [cols: number, filas: number, camadas: number]
/** Bloco de cubos visto de quina, com uma cor para cada fila (a primeira é a da frente). */
const bloco = (
  x: number,
  y: number,
  [cols, filas, camadas]: Medidas,
  l: number,
  cores: Trio[] = [FRENTE, MEIO, FUNDO],
) =>
  Array.from({ length: filas }, (_, f) =>
    Array.from({ length: cols }, (_, c) =>
      Array.from({ length: camadas }, (_, k) =>
        cubo(
          x + (c - f) * l * 0.866,
          y + (c + f) * l * 0.5 - k * l,
          l,
          cores[(filas - 1 - f) % cores.length],
        ),
      ).join(''),
    ).join(''),
  ).join('')
const ESPUMA: Medidas = [7, 3, 2]
const LEITE: Medidas = [3, 3, 2]
/** A pilha em degraus: quantos cubos há em cada casa do chão. A primeira casa é a do canto, no fundo. */
const DEGRAUS = [[3, 2, 1], [2], [1]]
const naCamada = (k: number) => DEGRAUS.flat().filter((n) => n > k).length
const CAMADAS: Trio[] = [MEIO, FUNDO, FRENTE]
const pilha = (x: number, y: number, l: number) =>
  DEGRAUS.flatMap((fila, f) =>
    fila.flatMap((n, c) =>
      Array.from({ length: n }, (_, k) =>
        cubo(x + (c - f) * l * 0.866, y + (c + f) * l * 0.5 - k * l, l, CAMADAS[k]),
      ),
    ),
  ).join('')
/** A camada `k` vista de cima. */
const deCima = (x: number, y: number, k: number, l: number) =>
  DEGRAUS.flatMap((fila, f) =>
    fila.map((n, c) =>
      n > k ? ret(x + c * l, y + f * l, l, l, { c: CAMADAS[k]![1], b: 'noite', e: 2 }) : '',
    ),
  ).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Cantos e nomes das figuras',
    assunto: 'Figuras',
    ideia:
      'O esquadro mostra se um canto é reto, menor ou maior que o reto. Os lados e os cantos dão o nome da figura. Linhas que saem de um canto só cortam a figura em triângulos.',
    partes: [
      {
        t: 'O esquadro diz como é o canto',
        antes: [
          'Dedé levou um **esquadro** para a pista de skate. É uma régua com um canto reto, igual ao canto de um livro. Ele encostou o esquadro em três cantos da pista. **Como é cada um?**',
        ],
        fig: desenho(
          640,
          230,
          'O esquadro em três cantos da pista. Entre o poste e o chão, ele encaixa: canto reto. Dentro da rampa, a madeira sobe menos que ele: canto agudo. Fora da rampa, a abertura passa dele: canto obtuso',
          ret(52, 18, 16, 122, { c: 'cinza', b: 'noite', e: 2, r: 3 }),
          chao(22, 186, 142),
          esquadro(70, 139, 1),
          txt(104, 172, 'poste e chão', { t: 17, c: 'cinza' }),
          txt(104, 197, 'reto', { t: 20 }),
          txt(104, 220, 'o esquadro encaixa', { t: 16 }),
          divisa(206, 10, 222),
          rampa(236, 140, 168),
          esquadro(236, 139, 1),
          arco([236, 140], 104, 0, SUBIDA, 'azul'),
          chao(226, 410, 142),
          txt(318, 172, 'dentro da rampa', { t: 17, c: 'cinza' }),
          txt(318, 197, 'agudo', { t: 20, c: 'azul' }),
          txt(318, 220, 'menor que o reto', { t: 16 }),
          divisa(424, 10, 222),
          rampa(536, 140, 92),
          esquadro(536, 139, -1),
          arco([536, 140], 58, SUBIDA, 180, 'coral'),
          chao(440, 632, 142),
          txt(536, 172, 'fora da rampa', { t: 17, c: 'cinza' }),
          txt(536, 197, 'obtuso', { t: 20, c: 'coral' }),
          txt(536, 220, 'maior que o reto', { t: 16 }),
        ),
        depois: [
          'No poste, ele encaixou: é um **ângulo reto**. Dentro da rampa, a madeira fica mais fechada que o esquadro: **ângulo agudo**. Por fora, a abertura passa do esquadro: **ângulo obtuso**.',
        ],
      },
      {
        t: 'O nome vem dos lados e dos cantos',
        antes: [
          'No festival, Dedé e Debinha olham os lados e os cantos de cada pipa. A pipa roxa tem 4 lados iguais e nenhum canto reto. **Qual é o nome dela?**',
        ],
        fig: desenho(
          640,
          246,
          'Seis pipas com os nomes: quadrado, retângulo, losango, paralelogramo, trapézio e hexágono. Há marcas nos cantos retos, nos lados iguais e nos lados paralelos',
          figura(quadrado, 'azulClaro') + riscos(quadrado, [1, 1, 1, 1]) + retos(quadrado),
          txt(PIPA[0], 100, 'quadrado', { t: 18 }),
          figura(retangulo, 'verdeClaro') + riscos(retangulo, [2, 1, 2, 1]) + retos(retangulo),
          txt(PIPA[1], 100, 'retângulo', { t: 18 }),
          figura(losango, 'roxoClaro') + riscos(losango, [1, 1, 1, 1]),
          txt(PIPA[2], 100, 'losango', { t: 18, c: 'roxo' }),
          figura(paralelogramo, 'amareloClaro'),
          ...[0, 2].map((i) => ladoDe(paralelogramo, i, 'azul')),
          ...[1, 3].map((i) => ladoDe(paralelogramo, i, 'coral')),
          txt(PIPA[0], 208, 'paralelogramo', { t: 18 }),
          figura(trapezio, 'coralClaro'),
          ...[0, 2].map((i) => ladoDe(trapezio, i, 'azul')),
          txt(PIPA[1], 208, 'trapézio', { t: 18 }),
          figura(regular(PIPA[2], 152, 36, 6, 30), 'papel'),
          txt(PIPA[2], 208, 'hexágono: 6 lados', { t: 18 }),
          traco(
            [
              [40, 245],
              [40, 224],
              [61, 224],
            ],
            { e: 3 },
          ),
          angulo([40, 224], [61, 224], [40, 245], '', { reto: true, r: 20 }),
          txt(70, 240, 'canto reto', { t: 16, a: 'start', c: 'cinza' }),
          traco(
            [
              [226, 235],
              [264, 235],
            ],
            { e: 3 },
          ),
          iguais([226, 235], [264, 235], 1, 'noite'),
          txt(274, 240, 'lados iguais', { t: 16, a: 'start', c: 'cinza' }),
          ...[229, 241].map((y) =>
            traco(
              [
                [440, y],
                [478, y],
              ],
              { e: 5, b: 'azul' },
            ),
          ),
          txt(488, 240, 'lados paralelos', { t: 16, a: 'start', c: 'cinza' }),
        ),
        depois: [
          'É um **losango**. O quadrado também tem 4 lados iguais, mas com 4 cantos retos. O paralelogramo tem 2 pares de lados **paralelos**, que nunca se encontram. O trapézio só tem 1 par.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: girar não muda o nome',
      quem: B,
      diz: 'O quadro girou e parou numa ponta. Não é mais quadrado!',
      fig: desenho(
        640,
        144,
        'À esquerda, o quadro quadrado antes de girar. À direita, o mesmo quadro parado numa ponta, com 4 lados iguais e 4 cantos retos',
        quadroNaParede(150, 62, 80, 0),
        txt(150, 140, 'antes', { t: 17, c: 'cinza' }),
        seta(248, 62, 320, 62, { b: 'cinza', e: 4, curva: 14 }),
        txt(284, 94, 'girou', { t: 17, c: 'cinza' }),
        quadroNaParede(420, 62, 80, 45),
        txt(420, 140, 'depois', { t: 17, c: 'cinza' }),
        txt(504, 56, '4 lados iguais', { t: 17, a: 'start' }),
        txt(504, 82, '4 cantos retos', { t: 17, a: 'start' }),
      ),
      p: [
        'Só a **posição** mudou. Debinha mediu: os 4 lados têm o mesmo tamanho, e o esquadro encaixa nos 4 cantos.',
        'Quem dá o nome são os lados e os cantos. Ele continua sendo um **quadrado**.',
      ],
    },
    lembre: 'Para dar o nome, olhe os lados e os cantos. A posição não conta.',
    vez: [
      {
        p: 'Risque uma linha do canto amarelo até cada canto que não é vizinho dele. Quantos triângulos aparecem?',
        fig: desenho(
          600,
          124,
          'Uma figura de 7 lados, com um canto marcado de amarelo',
          figura(regular(300, 64, 57, 7), 'papel'),
          circ(300, 64 - 57, 7, { c: 'amarelo', b: 'noite', e: 2 }),
        ),
        onde: 'Triângulos:',
        r: 'Os 2 cantos vizinhos já estão ligados pelos lados. Saem 4 linhas, e aparecem **5 triângulos**.',
      },
      {
        p: 'Que figura tem 4 cantos retos e lados de 6, 3, 6 e 3 cm?',
        onde: 'Nome:',
        r: 'É um **retângulo**: tem 4 cantos retos, e os lados não são todos iguais.',
      },
      {
        p: 'Dedé desenhou uma figura com 4 lados iguais e disse: “É um quadrado, com certeza”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Falta olhar os cantos. Se eles não forem retos, a figura é um losango.',
      },
    ],
    jogo: ['basico', 'Seis cantos, quantos triângulos?'],
  },
  {
    titulo: 'Espelhar e deslizar',
    assunto: 'Espelho',
    ideia:
      'Espelhar vira a figura: cada casa fica do outro lado, com a mesma distância do espelho. Deslizar só muda a figura de lugar, sem girar e sem virar.',
    partes: [
      {
        t: 'A outra metade no espelho',
        antes: [
          'Dedé pintou a metade de um robozinho. A linha do meio é o espelho: o **eixo de simetria**. Contando do espelho, a antena está na 2ª casa, e a mão, na 3ª. **Onde ficam as outras?**',
        ],
        fig: desenho(
          640,
          232,
          'À esquerda, a metade do robozinho numa malha de 6 colunas e 4 linhas. À direita, o robozinho inteiro. As antenas ficam na segunda casa de cada lado do espelho, e as mãos, na terceira',
          txt(136, 16, 'espelho', { t: 17, c: 'coral' }),
          robo(16, 34, 40, false),
          txt(136, 228, 'a metade de Dedé', { t: 17 }),
          seta(284, 114, 340, 114, { b: 'cinza', e: 4 }),
          txt(488, 16, 'espelho', { t: 17, c: 'coral' }),
          robo(368, 34, 40, true),
          txt(488, 228, 'o robozinho inteiro', { t: 17 }),
        ),
        depois: [
          'Conte do espelho para o outro lado, na mesma linha. A outra antena fica na **2ª casa**, e a outra mão, na **3ª**. Cada casa mantém a mesma distância do espelho.',
        ],
      },
      {
        t: 'Deslizar sem girar',
        antes: [
          'No aplicativo, Debinha vê o quarto de cima, dividido em casas. Ela desliza a cama 3 casas para a direita e 2 para baixo. **O travesseiro muda de lado?**',
        ],
        fig: desenho(
          640,
          216,
          'À esquerda, a cama desliza 3 casas para a direita e 2 para baixo, com o travesseiro sempre em cima. À direita, um peixe desliza e olha para o mesmo lado, e outro passa pelo espelho e fica virado',
          malha(10, 8, 7, 5, 40),
          ret(13, 11, 74, 114, { c: '#e9effb', b: 'cinza', e: 2.4, r: 8, tracejado: true }),
          ret(133, 91, 74, 114, { c: AZUL, b: 'noite', e: 2.6, r: 8 }),
          ret(141, 97, 58, 26, { c: 'papel', b: 'noite', e: 2, r: 8 }),
          ret(21, 17, 58, 24, { c: 'papel', b: 'cinza', e: 2, r: 8, tracejado: true }),
          circ(50, 28, 5, { c: 'coral' }),
          seta(50, 28, 170, 28, { b: 'coral', e: 4 }),
          seta(170, 28, 170, 106, { b: 'coral', e: 4 }),
          ...(
            [
              [110, 28, 3],
              [170, 64, 2],
            ] as const
          ).map(
            ([x, y, n]) =>
              circ(x, y, 13, { c: 'papel', b: 'coral', e: 2.4 }) +
              txt(x, y + 7, n, { t: 19, c: 'coral' }),
          ),
          divisa(318, 6, 212),
          peixe(396, 40, 1, 'roxoClaro'),
          seta(446, 40, 494, 40, { b: 'cinza', e: 4 }),
          peixe(546, 40, 1, 'roxoClaro'),
          txt(480, 88, 'deslizou: o mesmo lado', { t: 17 }),
          peixe(410, 148, 1, 'verdeClaro'),
          espelho(476, 116, 180),
          peixe(542, 148, -1, 'verdeClaro'),
          txt(476, 208, 'espelhou: ficou virado', { t: 17 }),
        ),
        depois: [
          'Não. A cama só muda de lugar: não gira e não vira. Esse movimento se chama **translação**. Veja os peixes: quem desliza olha para o mesmo lado, e quem espelha fica **virado**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: copiar para o lado não é espelhar',
      quem: D,
      diz: 'Fiz o tênis esquerdo. Copiei e colei do lado: já tenho o par!',
      fig: desenho(
        640,
        136,
        'À esquerda, o tênis e a cópia que deslizou: os dois têm o dedão à direita. À direita, o tênis e a imagem dele no espelho: os dois têm o dedão perto da linha',
        tenis(92, 50, 1),
        seta(134, 50, 172, 50, { b: 'cinza', e: 4 }),
        tenis(214, 50, 1),
        errado(38, 124, 12),
        txt(56, 130, 'copiou: 2 pés esquerdos', { t: 17, a: 'start' }),
        divisa(308, 6, 132),
        tenis(414, 50, 1),
        espelho(470, 4, 98),
        tenis(526, 50, -1),
        certo(344, 124, 12),
        txt(362, 130, 'espelhou: esquerdo e direito', { t: 17, a: 'start' }),
      ),
      p: [
        'O dedão é a bola vermelha. Na cópia, ele ficou do mesmo lado: dois pés esquerdos.',
        'No espelho, o dedão fica perto da linha dos dois lados. O tênis **vira** e forma o par.',
      ],
    },
    lembre: 'Deslizar só muda o lugar. Espelhar vira a figura.',
    vez: [
      {
        p: 'Pinte a outra metade do pinheiro. Quantas casas você pintou?',
        fig: desenho(
          600,
          130,
          'Malha de 8 colunas e 4 linhas com a linha do espelho no meio. Só a metade esquerda do pinheiro está pintada',
          malha(188, 8, 8, 4, 28, (c, r) => (PINHEIRO[r]!.includes(c) ? VERDE : 'papel')),
          espelho(300, 2, 126),
          txt(166, 60, 'a linha vermelha', { t: 17, a: 'end', c: 'coral' }),
          txt(166, 82, 'é o espelho', { t: 17, a: 'end', c: 'coral' }),
        ),
        onde: 'Casas:',
        r: `Cada casa tem o seu par do outro lado, com a mesma distância do espelho. São 1 + 2 + 3 + 1 = **${PINHEIRO.flat().length} casas**.`,
      },
      {
        p: 'Um peixe olha para a esquerda. Ele desliza 5 casas para a direita. Para que lado ele olha no fim?',
        onde: 'Lado:',
        r: 'Para a **esquerda**. Deslizar muda o lugar, e não vira o peixe.',
      },
      {
        p: 'Dedé desenhou uma seta para a direita. Do outro lado da linha em pé, fez outra seta para a direita. Ele espelhou? Por quê?',
        linhas: 2,
        r: '**Não.** No espelho, a seta fica virada e aponta para a esquerda. A seta de Dedé só deslizou.',
      },
    ],
    jogo: ['basico', 'A borboleta pela metade'],
  },
  {
    titulo: 'Girar em quartos de volta',
    assunto: 'Giros',
    ideia:
      'Quatro quartos de volta fazem uma volta inteira. Só o que sobra das voltas inteiras muda a direção. Girar muda a posição da figura, e não o tamanho.',
    partes: [
      {
        t: 'Quatro quartos fazem uma volta',
        antes: [
          'No meio da quadra, Debinha olha para o placar. A cada apito, ela gira **um quarto de volta** para a direita, no sentido do relógio. **Para onde ela olha depois do quarto apito?**',
        ],
        fig: desenho(
          640,
          230,
          'Debinha no centro da quadra. Os giros 1, 2, 3 e 4 passam pela trave, pela arquibancada, pela porta e voltam ao placar. Ao lado, círculos com 1, 2, 3 e 4 quartos pintados',
          rosto(B, 170, 114, 32, 'coralClaro'),
          ...[0, 1, 2, 3].map((i) => giro(170, 114, 64, i * 90 + 12, i * 90 + 78, i + 1)),
          etiqueta(170, 18, 'placar', { t: 17, fundo: 'amarelo' }),
          etiqueta(292, 114, 'trave', { t: 17, fundo: 'papel' }),
          etiqueta(170, 212, 'arquibancada', { t: 17, fundo: 'papel' }),
          etiqueta(46, 114, 'porta', { t: 17, fundo: 'papel' }),
          ...['1 quarto', 'meia volta', '3 quartos', '1 volta'].map((s, i) => {
            const [x, y] = [430 + (i % 2) * 130, 46 + Math.floor(i / 2) * 116]
            return (
              quartos(x, y, 36, i + 1, i === 3 ? 'amarelo' : 'azulClaro') +
              txt(x, y + 58, s, { t: 17 })
            )
          }),
        ),
        depois: [
          'Ela olha para a trave, a arquibancada, a porta e, no quarto apito, de novo para o **placar**. Quatro quartos fazem **uma volta**. Dois quartos fazem **meia volta**: aí ela fica de costas para o placar.',
        ],
      },
      {
        t: 'Tirar as voltas inteiras',
        antes: [
          `Na quermesse, a seta de uma roda começa para cima. A cada toque do sino, ela gira um quarto de volta para a direita. O sino toca ${TOQUES} vezes. **Para onde ela aponta no fim?**`,
        ],
        fig: desenho(
          640,
          220,
          'Onze toques: quatro fazem uma volta, mais quatro fazem outra volta, e sobram três. Embaixo, a seta sai de cima e passa pela direita, por baixo e pela esquerda',
          ...Array.from({ length: TOQUES }, (_, i) => {
            const x = 66 + i * 46 + Math.floor(i / 4) * 24
            return (
              circ(x, 20, 17, {
                c: i < TOQUES - (TOQUES % 4) ? 'azulClaro' : 'amarelo',
                b: 'noite',
                e: 2,
              }) + txt(x, 26, i + 1, { t: 17 })
            )
          }),
          chave(48, 222, 44, '1 volta', { t: 17 }),
          chave(256, 430, 44, '1 volta', { t: 17 }),
          chave(464, 592, 44, `sobram ${TOQUES % 4}`, { t: 17, c: 'coral' }),
          ...['começo', 'toque 9', 'toque 10', 'toque 11'].map(
            (s, i) =>
              roda(110 + i * 140, 148, 38, i, i === 3 ? 'amareloClaro' : 'papel') +
              (i ? seta(26 + i * 140, 148, 54 + i * 140, 148, { b: 'cinza', e: 3 }) : '') +
              txt(110 + i * 140, 208, s, { t: 17, c: i === 3 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'Debinha juntou os toques: 4 são uma volta, e 8 são duas. A seta está para cima outra vez. Só os **3 que sobram** mudam a direção: direita, embaixo, **esquerda**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: um clique não é uma volta',
      quem: B,
      diz: `Dei corda na caixinha de música: ${CLIQUES} cliques. São ${CLIQUES} voltas!`,
      fig: desenho(
        640,
        140,
        'Quatro círculos partidos em quartos. Os cliques 1 a 4, 5 a 8 e 9 a 12 completam três voltas. Os cliques 13 a 15 pintam três quartos do último círculo',
        ...[0, 1, 2, 3].map((i) => {
          const n = Math.min(4, CLIQUES - i * 4)
          return (
            quartos(92 + i * 152, 44, 40, n, n < 4 ? 'amarelo' : 'azulClaro') +
            Array.from({ length: n }, (_, k) => {
              const [x, y] = noArco(92 + i * 152, 44, 23, 45 + k * 90)
              return txt(x, y + 6, i * 4 + k + 1, { t: 16 })
            }).join('') +
            txt(92 + i * 152, 112, n < 4 ? `${n} quartos` : '1 volta', {
              t: 18,
              c: n < 4 ? 'coral' : 'noite',
            })
          )
        }),
      ),
      p: [
        'Cada clique gira a chave só **um quarto** de volta. São 4 cliques para uma volta inteira.',
        'Junte de 4 em 4: 4, 8, 12. São **3 voltas inteiras**, e sobram 3 cliques, que são 3 quartos de volta.',
      ],
    },
    lembre: 'Junte os quartos de 4 em 4. Cada grupo é uma volta inteira.',
    vez: [
      {
        p: 'A seta gira 6 quartos de volta para a direita. Desenhe a seta no fim.',
        fig: desenho(
          600,
          106,
          'À esquerda, a roda no começo, com a seta para cima. À direita, a roda no fim, vazia',
          roda(200, 42, 38, 0),
          txt(200, 100, 'começo', { t: 17, c: 'cinza' }),
          seta(278, 42, 322, 42, { b: 'cinza', e: 3 }),
          roda(400, 42, 38, null),
          txt(400, 100, 'fim', { t: 17, c: 'cinza' }),
        ),
        onde: 'Aponta para:',
        r: 'Quatro quartos fazem uma volta. Sobram 2, que são meia volta. A seta aponta para **baixo**.',
      },
      {
        p: 'Um tabuleiro tem 4 linhas de 5 quadradinhos. Cada dominó cobre 2, deitado ou em pé. Quantos dominós cobrem tudo?',
        onde: 'Dominós:',
        r: 'São 4 × 5 = 20 quadradinhos, e 20 ÷ 2 = **10 dominós**. Girar o dominó não muda quantos quadradinhos ele cobre.',
      },
      {
        p: 'Uma roda girou 22 quartos de volta. Dedé disse: “Ela parou como começou”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** 20 quartos são 5 voltas inteiras, e sobram 2 quartos. A roda parou meia volta depois do começo.',
      },
    ],
    jogo: ['basico', 'Sete quartos de volta'],
  },
  {
    titulo: 'Prismas, pirâmides, cilindros e cones',
    assunto: 'Sólidos',
    ideia:
      'Cada parte lisa de um sólido é uma face. Duas faces se encontram na aresta, e as arestas se encontram no vértice. A base ajuda a dar o nome do sólido.',
    partes: [
      {
        t: 'Faces, arestas e vértices',
        antes: [
          'Dedé ganhou um dado gigante. Ele tem a forma de um **cubo**, e cada parte lisa é uma **face**. Zappy contou só as que estava vendo: 3. **Quantas faces ele tem ao todo?**',
        ],
        fig: desenho(
          640,
          214,
          'O dado de frente, com as faces 1, 2 e 3, e virado, com as faces 4, 5 e 6. Depois, o cubo com as 12 arestas em três cores e o cubo com os 8 vértices marcados',
          cuboComFaces(22, 112, 76, 1, [1, 2, 3], ['azulClaro', '#eef3ff', AZUL]),
          txt(76, 140, 'de frente', { t: 17, c: 'cinza' }),
          cuboComFaces(202, 86, 76, -1, [4, 5, 6], ['verdeClaro', VERDE, '#e3f6ea']),
          txt(224, 140, 'virado', { t: 17, c: 'cinza' }),
          chave(24, 284, 152, '3 + 3 = 6 faces', { t: 19 }),
          divisa(308, 6, 208),
          cuboTransparente(338, 112, 76, ['azul', 'verde', 'coral'], 5),
          txt(392, 140, '12 arestas', { t: 19 }),
          txt(392, 164, '4 em cima', { t: 16, c: 'azul' }),
          txt(392, 186, '4 embaixo', { t: 16, c: 'verde' }),
          txt(392, 208, '4 em pé', { t: 16, c: 'coral' }),
          cuboTransparente(512, 112, 76, ['cinza', 'cinza', 'cinza'], 3),
          ...(() => {
            const { frente, fundo } = cantosDoCubo(512, 112, 76, 1)
            return [...frente, ...fundo].map(([x, y]) =>
              circ(x, y, 7, { c: 'coral', b: 'noite', e: 1.8 }),
            )
          })(),
          txt(566, 140, '8 vértices', { t: 19 }),
          txt(566, 164, '4 em cima', { t: 16, c: 'cinza' }),
          txt(566, 186, '4 embaixo', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Faltavam as 3 escondidas: são **6 faces**. A linha onde duas faces se encontram é a **aresta**: 4 + 4 + 4 = **12**. A ponta onde as arestas se encontram é o **vértice**: 4 + 4 = **8**.',
        ],
      },
      {
        t: 'O sólido aberto e o nome da base',
        antes: [
          'Debinha escolheu uma caixa em forma de pirâmide. A base é um quadrado. Ela abriu a caixa inteira. O sólido aberto é o **molde**, ou **planificação**. **Que figuras aparecem?**',
        ],
        fig: desenho(
          640,
          216,
          'Uma pirâmide de base quadrada e o molde dela: um quadrado e quatro triângulos. Ao lado, um prisma com um hexágono em cada ponta, um cilindro e um cone',
          piramide(10, 142, 84, 86),
          txt(70, 178, 'pirâmide de', { t: 17 }),
          txt(70, 199, 'base quadrada', { t: 17 }),
          seta(148, 100, 180, 100, { b: 'cinza', e: 4 }),
          moldeDaPiramide(276, 96, 54, 61),
          txt(276, 208, 'o molde: 5 faces', { t: 17 }),
          divisa(384, 6, 212),
          prisma(regular(428, 108, 27, 6, 30), [42, -24]),
          txt(446, 178, 'prisma', { t: 17 }),
          redondo('cilindro', 536, 136, 24, 72),
          txt(536, 178, 'cilindro', { t: 17 }),
          redondo('cone', 606, 136, 24, 80),
          txt(606, 178, 'cone', { t: 17 }),
        ),
        depois: [
          'Aparecem 1 quadrado e 4 triângulos: **5 faces**. A **pirâmide** tem uma base e uma ponta. O **prisma** tem duas bases iguais. Já a lata tem parte curva: é um **cilindro**. O chapéu de festa é um **cone**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: seis quadrados podem não fechar',
      quem: D,
      diz: 'Desenhei seis quadrados numa fila só. São seis: fecha um cubo!',
      fig: desenho(
        640,
        150,
        'À esquerda, uma fila de 6 quadrados: ao dobrar, o 5 cai em cima do 1, e o 6, em cima do 2. À direita, 4 quadrados na fila, um acima e outro abaixo: este molde fecha',
        ...[1, 2, 3, 4, 5, 6].map((n, i) =>
          quadradoDoMolde(28 + i * 38, 43, 38, n, n > 4 ? 'coralClaro' : 'azulClaro'),
        ),
        seta(199, 39, 47, 39, { b: 'coral', e: 3.4, curva: 18 }),
        seta(237, 85, 85, 85, { b: 'coral', e: 3.4, curva: -18 }),
        errado(94, 136, 12),
        txt(114, 142, 'não fecha', { t: 18, a: 'start' }),
        divisa(326, 6, 146),
        ...[1, 2, 3, 4].map((n, i) => quadradoDoMolde(396 + i * 38, 43, 38, n, 'azulClaro')),
        quadradoDoMolde(434, 5, 38, 5, 'verdeClaro'),
        quadradoDoMolde(434, 81, 38, 6, 'verdeClaro'),
        txt(482, 30, 'tampa', { t: 17, a: 'start', c: 'verde' }),
        txt(482, 107, 'fundo', { t: 17, a: 'start', c: 'verde' }),
        certo(432, 136, 12),
        txt(452, 142, 'fecha', { t: 18, a: 'start' }),
      ),
      p: [
        'Na dobra, o 5 cai em cima do 1, e o 6, em cima do 2. Falta tampa e falta fundo.',
        'Com 4 na fila, um acima e outro abaixo, cada face tem o seu lugar. Aí o cubo **fecha**.',
      ],
    },
    lembre: 'Antes de dizer que fecha, imagine a dobra. Cada face tem o seu lugar.',
    vez: [
      {
        p: 'Quantas faces, arestas e vértices tem esta pirâmide?',
        fig: desenho(
          600,
          116,
          'Uma pirâmide de base triangular, com a aresta escondida em tracejado',
          poli(
            [
              [222, 88],
              [326, 110],
              [304, 6],
            ],
            { c: 'azulClaro', b: 'noite', e: 2.6 },
          ),
          poli(
            [
              [326, 110],
              [380, 72],
              [304, 6],
            ],
            { c: AZUL, b: 'noite', e: 2.6 },
          ),
          traco(
            [
              [222, 88],
              [380, 72],
            ],
            { b: 'cinza', e: 2, tracejado: true },
          ),
          txt(196, 52, 'a linha pontilhada', { t: 17, a: 'end', c: 'cinza' }),
          txt(196, 74, 'fica atrás', { t: 17, a: 'end', c: 'cinza' }),
        ),
        onde: 'Faces, arestas e vértices:',
        r: 'São 1 base e 3 triângulos que sobem: **4 faces**. São 3 arestas na base e 3 subindo: **6 arestas**. São 3 pontas embaixo e 1 em cima: **4 vértices**.',
      },
      {
        p: 'Um prisma tem bases de 5 lados. Quantas faces ele tem ao todo?',
        onde: 'Faces:',
        r: 'São 2 bases e mais uma face para cada lado da base: 2 + 5 = **7 faces**.',
      },
      {
        p: 'Dedé fez um molde com 5 quadrados e disse: “Dobrando, ele fecha um cubo inteiro”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** O cubo tem 6 faces. Com 5 quadrados, uma face fica aberta.',
      },
    ],
    jogo: ['basico', 'Abra a caixa'],
  },
  {
    titulo: 'Blocos de cubos: o volume',
    assunto: 'Volume',
    ideia:
      'O volume é o espaço que o bloco ocupa. Conte uma camada e veja quantas camadas iguais há. Se as camadas são diferentes, conte cada uma.',
    partes: [
      {
        t: 'Uma camada e quantas camadas',
        antes: [
          'Os cubos de espuma chegaram empilhados num bloco. De frente, Dedé vê 2 fileiras de 7 cubos, uma em cima da outra. São 14. **O bloco tem só 14 cubos?**',
        ],
        fig: desenho(
          640,
          214,
          'O bloco de cubos, com 7 de comprimento, 3 filas e 2 camadas, é igual a uma camada de 21 mais outra camada de 21. A fila da frente é amarela, a do meio é azul e a do fundo é verde',
          bloco(57, 64, ESPUMA, 19),
          txt(196, 84, '=', { t: 30 }),
          bloco(269, 74, [ESPUMA[0], ESPUMA[1], 1], 19),
          txt(408, 84, '+', { t: 30 }),
          bloco(481, 74, [ESPUMA[0], ESPUMA[1], 1], 19),
          txt(90, 176, 'o bloco todo', { t: 17 }),
          txt(302, 176, `uma camada: ${ESPUMA[0] * ESPUMA[1]}`, { t: 17 }),
          txt(514, 176, `outra camada: ${ESPUMA[0] * ESPUMA[1]}`, { t: 17 }),
          ...(
            [
              ['fila da frente: 7', FRENTE],
              ['fila do meio: 7', MEIO],
              ['fila do fundo: 7', FUNDO],
            ] as const
          ).map(
            ([s, c], i) =>
              ret(66 + i * 184, 194, 18, 18, { c: c[1], b: 'noite', e: 1.6, r: 3 }) +
              txt(92 + i * 184, 209, s, { t: 16, a: 'start', c: 'cinza' }),
          ),
        ),
        depois: [
          'Tem mais! Atrás há 2 filas escondidas. Uma **camada** tem 3 filas de 7: 7, 14, 21. São 2 camadas iguais: 21 + 21 = **42 cubos**. Esse é o **volume** do bloco, o espaço que ele ocupa.',
        ],
      },
      {
        t: 'A pilha com degraus',
        antes: [
          'Debinha empilhou cubos em degraus, para os bichos de pelúcia. A pilha tem 3 camadas. **Dá para contar a camada de baixo e multiplicar por 3?**',
        ],
        fig: desenho(
          640,
          204,
          'A pilha em degraus, com uma cor para cada camada. Ao lado, cada camada vista de cima: 5 cubos embaixo, 3 no meio e 1 em cima',
          pilha(112, 104, 30),
          txt(112, 196, 'a pilha', { t: 17 }),
          divisa(228, 6, 200),
          ...['embaixo', 'no meio', 'em cima'].map((s, k) => {
            const x = 262 + k * 130
            return (
              deCima(x, 40, k, 32) +
              txt(x + 48 - k * 16, 20, s, { t: 17 }) +
              txt(x + 48 - k * 16, 166, naCamada(k), { t: 24 })
            )
          }),
          txt(374, 165, '+', { t: 24 }),
          txt(488, 165, '+', { t: 24 }),
          txt(566, 165, `= ${DEGRAUS.flat().reduce((s, n) => s + n, 0)}`, {
            t: 24,
            a: 'start',
            c: 'verde',
          }),
          txt(400, 196, 'as camadas vistas de cima', { t: 17, c: 'cinza' }),
        ),
        depois: [
          'Aqui não dá: as camadas são **diferentes**. Cada uma tem a sua conta: 5 + 3 + 1 = **9 cubos**. Os cubos escondidos também contam, porque seguram os de cima.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: as caixas de trás também contam',
      quem: B,
      diz: 'De frente, vejo 2 fileiras de 3 caixas de leite. São só 6 caixas!',
      fig: desenho(
        640,
        140,
        'À esquerda, o que Debinha vê de frente: 2 fileiras de 3 caixas. À direita, a pilha inteira vista de quina, com 3 filas de 3 caixas em cada uma das 2 camadas',
        malha(80, 18, LEITE[0], LEITE[2], 38, () => FRENTE[1]),
        txt(137, 134, 'de frente: 6', { t: 17, c: 'coral' }),
        seta(260, 56, 330, 56, { b: 'cinza', e: 4 }),
        bloco(456, 64, LEITE, 21),
        txt(456, 134, `a pilha toda: ${LEITE[0] * LEITE[1] * LEITE[2]}`, { t: 17, c: 'verde' }),
      ),
      p: [
        'Debinha só contou as caixas que **aparecem** de frente. Atrás há mais 2 filas iguais, escondidas.',
        'Cada camada tem 3 filas de 3: 3, 6, 9. Com 2 camadas, são 9 + 9 = **18 caixas**.',
      ],
    },
    lembre: 'Conte uma camada inteira. Depois veja quantas camadas iguais há.',
    vez: [
      {
        p: 'Este bloco é cheio por dentro. Quantos cubinhos há numa camada? E no bloco todo?',
        fig: desenho(
          600,
          110,
          'Bloco com 4 cubinhos de comprimento, 2 de largura e 3 de altura',
          bloco(284, 70, [4, 2, 3], 17.5, [MEIO]),
        ),
        onde: 'Camada e bloco:',
        r: 'Uma camada tem 2 filas de 4: **8 cubinhos**. São 3 camadas: 8 + 8 + 8 = **24 cubinhos**.',
      },
      {
        p: 'Uma pilha em degraus tem 8 cubos embaixo, 6 no meio e 2 em cima. Qual é o volume da pilha?',
        onde: 'Cubos:',
        r: 'As camadas são diferentes, então some cada uma: 8 + 6 + 2 = **16 cubos**.',
      },
      {
        p: 'Uma pilha tem 3 camadas. Cada camada tem 5 filas de 4 potes. De frente, Dedé vê 12 potes e diz: “São 12”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Ele só contou os da frente. Uma camada tem 5 × 4 = 20 potes. As 3 camadas têm 20 + 20 + 20 = **60 potes**.',
      },
    ],
    jogo: ['basico', 'O bloco de dois andares'],
  },
]
