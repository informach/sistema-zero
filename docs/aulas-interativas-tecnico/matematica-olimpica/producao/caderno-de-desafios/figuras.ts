/**
 * Os desenhos das rodadas novas do Construtor (jogos 26 a 39) no papel. São feitos com as peças das
 * apostilas, sem os botões da tela, e nunca mostram a resposta: a reta vem sem as marcas, a barra vem
 * sem pintar, e a malha traz só a metade do espelho.
 */
import {
  type Cor,
  caminho,
  circ,
  desenho,
  malha,
  moeda,
  nota,
  poli,
  regua,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../apostilas/pecas'

const W = 420
const ROSA = '#d6337c'
const gira = (x: number, y: number, dentro: string, resto: string) =>
  `<g transform="translate(${x} ${y}) ${resto}">${dentro}</g>`

/** Fração em pé, com o traço no meio. */
const fracao = (x: number, y: number, n: number, d: number, t = 21) =>
  txt(x, y - t * 0.32, n, { t }) +
  traco(
    [
      [x - t * 0.62, y],
      [x + t * 0.62, y],
    ],
    { e: 2.4 },
  ) +
  txt(x, y + t * 0.98, d, { t })

/** Uma reta de `de` a `ate`, com cada inteiro cortado em `d` partes. */
function umaReta(x: number, y: number, w: number, de: number, ate: number, d: number) {
  const n = (ate - de) * d
  const X = (i: number) => x + (i / n) * w
  return (
    traco(
      [
        [x - 12, y],
        [x + w + 12, y],
      ],
      { e: 3 },
    ) +
    Array.from({ length: n + 1 }, (_, i) => {
      const inteiro = i % d === 0
      const h = inteiro ? 11 : 7
      return (
        traco(
          [
            [X(i), y - h],
            [X(i), y + h],
          ],
          { e: inteiro ? 3.4 : 2 },
        ) + (inteiro ? txt(X(i), y + 34, de + i / d, { t: 21 }) : '')
      )
    }).join('')
  )
}
export const reta = (de: number, ate: number, d: number, quais: string) =>
  desenho(
    W,
    100,
    `Reta de ${de} a ${ate}, com cada inteiro cortado em ${d} partes. ${quais}`,
    umaReta(24, 44, 372, de, ate, d),
  )
/** Uma reta para cada fração, com a fração ao lado. */
export const retas = (de: number, ate: number, fs: [number, number][]) =>
  desenho(
    W,
    fs.length * 72,
    `Uma reta de ${de} a ${ate} para cada fração: ${fs.map(([n, d]) => `${n}/${d}`).join(', ')}`,
    ...fs.map(
      ([n, d], i) => fracao(26, 28 + i * 72, n, d, 20) + umaReta(76, 24 + i * 72, 320, de, ate, d),
    ),
  )
/** Barras do mesmo tamanho, cortadas e sem pintar. */
export const barras = (fs: [number, number][]) =>
  desenho(
    W,
    fs.length * 62 + 6,
    `Barras do mesmo tamanho, sem pintar: ${fs.map(([n, d]) => `${n}/${d}, em ${d} partes`).join('; ')}`,
    ...fs.map(
      ([n, d], i) =>
        fracao(26, 32 + i * 62, n, d, 20) +
        Array.from({ length: d }, (_, k) =>
          ret(66 + (k * 342) / d, 10 + i * 62, 342 / d, 42, { c: 'papel', b: 'noite', e: 2 }),
        ).join(''),
    ),
  )

/** Barras iguais: quantas partes cada um tem. */
export const partes = (ls: [string, number][], total: string, vale = '') => {
  const maior = Math.max(...ls.map(([, n]) => n))
  const l = Math.min(66, 282 / maior)
  return desenho(
    W,
    ls.length * 50 + (total ? 34 : 6),
    `${ls.map(([nome, n]) => `${nome}: ${n} ${n > 1 ? 'partes' : 'parte'}`).join('; ')}. ${total}`,
    ...ls.map(
      ([nome, n], i) =>
        txt(112, 32 + i * 50, nome, { a: 'end', t: 19 }) +
        Array.from({ length: n }, (_, k) =>
          ret(124 + k * l, 6 + i * 50, l, 38, { c: 'azulClaro', b: 'noite', e: 2 }),
        ).join('') +
        (vale && !i ? txt(124 + l / 2, 32, vale, { t: 20 }) : ''),
    ),
    total ? txt(124, ls.length * 50 + 24, total, { a: 'start', t: 19, c: 'azul' }) : '',
  )
}

/** Saco aberto, com as bolinhas empilhadas de baixo para cima. */
export function sacoCom(bolas: Cor[], alt: string) {
  const porLinha = 4
  return desenho(
    200,
    150,
    alt,
    caminho(
      'M34 10 C22 60 6 104 24 130 Q34 144 60 144 H140 Q166 144 176 130 C194 104 178 60 166 10 Z',
      {
        c: 'madeiraClara',
        b: 'noite',
        e: 3,
      },
    ),
    caminho('M30 10 H170', { b: 'noite', e: 7 }),
    ...bolas.map((c, i) => {
      const fila = Math.floor(i / porLinha)
      const n = Math.min(porLinha, bolas.length - fila * porLinha)
      return circ(100 + ((i % porLinha) - (n - 1) / 2) * 34, 122 - fila * 34, 14.5, {
        c,
        b: 'noite',
        e: 2.4,
      })
    }),
  )
}
/** Roleta de partes iguais; as `azuis` primeiras (alternadas) vêm pintadas. */
export function roleta(n: number, azuis: number[] = []) {
  const [cx, cy, r] = [100, 108, 84]
  const p = (i: number): [number, number] => [
    cx + r * Math.sin((i * 2 * Math.PI) / n),
    cy - r * Math.cos((i * 2 * Math.PI) / n),
  ]
  return desenho(
    200,
    200,
    `Roleta com ${n} partes iguais${azuis.length ? `, ${azuis.length} azuis` : ', sem pintar'}`,
    ...Array.from({ length: n }, (_, i) => {
      const [a, b] = p(i)
      const [c, d] = p(i + 1)
      return caminho(`M${cx} ${cy} L${a} ${b} A${r} ${r} 0 0 1 ${c} ${d} Z`, {
        c: azuis.includes(i) ? 'azul' : 'papel',
        b: 'noite',
        e: 2.4,
      })
    }),
    poli(
      [
        [cx - 11, 4],
        [cx + 11, 4],
        [cx, 28],
      ],
      { c: 'coral', b: 'noite', e: 2 },
    ),
  )
}
export function pizzas(quantas: number, fatias: number) {
  const r = quantas > 3 ? 38 : 54
  const passo = r * 2 + 10
  return desenho(
    quantas * passo + 6,
    r * 2 + 10,
    `${quantas} pizzas, cada uma cortada em ${fatias} fatias iguais`,
    ...Array.from({ length: quantas }, (_, i) => {
      const cx = r + 5 + i * passo
      const cy = r + 5
      return (
        circ(cx, cy, r, { c: 'madeira', b: 'noite', e: 2 }) +
        circ(cx, cy, r * 0.84, { c: 'amareloClaro' }) +
        Array.from({ length: fatias }, (_, k) => {
          const g = (k * 2 * Math.PI) / fatias
          return traco(
            [
              [cx, cy],
              [cx + r * Math.sin(g), cy - r * Math.cos(g)],
            ],
            { e: 2 },
          )
        }).join('')
      )
    }),
  )
}

/** Mapa com o caminho em linha reta e a régua embaixo, a partir do zero. */
export const mapa = (cm: number, escala: string, de: string, ate: string) => {
  const u = 58
  return desenho(
    W,
    184,
    `Mapa na escala ${escala}. O caminho vai de ${de} até ${ate}, com uma régua embaixo`,
    ret(4, 4, 412, 116, { c: '#eaf5dc', b: 'linha', e: 2, r: 12 }),
    txt(18, 30, `Escala ${escala}`, { a: 'start', t: 19 }),
    traco(
      [
        [34, 88],
        [34 + cm * u, 88],
      ],
      { e: 6, b: 'coral' },
    ),
    circ(34, 88, 8, { c: 'amarelo', b: 'noite', e: 2.4 }),
    circ(34 + cm * u, 88, 8, { c: 'amarelo', b: 'noite', e: 2.4 }),
    txt(24, 66, de, { a: 'start', t: 18 }),
    txt(34 + cm * u, 66, ate, { t: 18, a: cm > 4 ? 'end' : 'middle' }),
    regua(34, 128, 0, 6, u, { h: 48, t: 18 }),
  )
}
/** Mapa de casas, com o lago no meio do caminho. */
export const mapaDeCasas = () => {
  const l = 46
  const casa = (c: number, r: number): [number, number] => [4 + c * l, 4 + r * l]
  const desenha = {
    casa: (x: number, y: number) =>
      ret(x + 11, y + 21, 24, 18, { c: 'amareloClaro', b: 'noite', e: 2 }) +
      poli(
        [
          [x + 6, y + 22],
          [x + 23, y + 7],
          [x + 40, y + 22],
        ],
        { c: 'coral', b: 'noite', e: 2 },
      ),
    livro: (x: number, y: number) =>
      poli(
        [
          [x + 23, y + 14],
          [x + 40, y + 9],
          [x + 40, y + 34],
          [x + 23, y + 39],
          [x + 6, y + 34],
          [x + 6, y + 9],
        ],
        { c: 'papel', b: 'noite', e: 2 },
      ) +
      traco(
        [
          [x + 23, y + 14],
          [x + 23, y + 39],
        ],
        { e: 2 },
      ),
    lago: (x: number, y: number) =>
      ret(x + 5, y + 9, 36, 28, { c: '#6cc6ee', b: 'noite', e: 2, r: 14 }),
  }
  const [a, b, c] = [casa(0, 3), casa(4, 1), casa(2, 2)]
  const legenda = (i: number, d: string, nome: string) =>
    gira(290, 14 + i * 58, d, '') + txt(344, 44 + i * 58, nome, { a: 'start', t: 18 })
  return desenho(
    W + 20,
    192,
    'Mapa de 6 colunas e 4 linhas. A casa fica na primeira coluna, embaixo. A biblioteca fica 4 casas à direita e 2 acima. O lago está no meio',
    malha(4, 4, 6, 4, l),
    desenha.casa(...a),
    desenha.livro(...b),
    desenha.lago(...c),
    legenda(0, desenha.casa(0, 0), 'casa'),
    legenda(1, desenha.livro(0, 0), 'biblioteca'),
    legenda(2, desenha.lago(0, 0), 'lago'),
  )
}

/** Quadriculado com uma figura, para ampliar ou reduzir ao lado. */
export function noQuadriculado(cols: number, lins: number, f: [number, number][], alt: string) {
  const l = Math.min(30, 410 / cols)
  return desenho(
    cols * l + 8,
    lins * l + 8,
    alt,
    Array.from({ length: cols * lins }, (_, i) =>
      ret(4 + (i % cols) * l, 4 + Math.floor(i / cols) * l, l, l, {
        c: 'papel',
        b: '#aebbd2',
        e: 1.3,
      }),
    ).join(''),
    poli(
      f.map(([x, y]) => [4 + x * l, 4 + y * l]),
      { c: 'azulClaro', b: 'azul', e: 3.4 },
    ),
  )
}
/** A foto de `w` por `h`: a mesma casinha, esticada junto com o papel. */
const foto = (x: number, y: number, w: number, h: number, u: number) =>
  gira(
    x,
    y,
    ret(0, 0, 100, 100, { c: '#cfeafb', b: 'noite', e: 3 }) +
      circ(80, 20, 10, { c: 'amarelo' }) +
      ret(1, 72, 98, 27, { c: '#9ed88f' }) +
      ret(28, 48, 36, 32, { c: 'amareloClaro', b: 'noite', e: 2 }) +
      poli(
        [
          [20, 50],
          [46, 24],
          [72, 50],
        ],
        { c: 'coral', b: 'noite', e: 2 },
      ),
    `scale(${(w * u) / 100} ${(h * u) / 100})`,
  )
export function fotos(
  original: [number, number],
  copias: [number, number][],
  u: number,
  alt: string,
) {
  const todas = [original, ...copias]
  const alto = Math.max(...todas.map(([, h]) => h)) * u
  let x = 6
  const partesDaFoto = todas.map(([w, h], i) => {
    const s =
      foto(x, 6 + alto - h * u, w, h, u) +
      txt(x + (w * u) / 2, alto + 30, i ? 'ABCD'[i - 1] : '1ª', { t: 20, c: i ? 'azul' : 'noite' })
    x += w * u + (i ? 16 : 30)
    return s
  })
  return desenho(x, alto + 38, alt, ...partesDaFoto)
}

/** Malha pintada, com o espelho (`v` em pé, `h` deitado). */
export function malhaCom(
  cols: number,
  lins: number,
  casas: number[],
  eixos: 'v' | 'h' | 'vh' | '',
  alt: string,
) {
  const l = Math.min(34, 200 / lins)
  const linha = (a: [number, number], b: [number, number]) => traco([a, b], { b: ROSA, e: 5 })
  return desenho(
    cols * l + 20,
    lins * l + 20,
    alt,
    malha(10, 10, cols, lins, l, (c, r) => (casas.includes(r * cols + c) ? 'azul' : null)),
    eixos.includes('v')
      ? linha([10 + (cols * l) / 2, 4], [10 + (cols * l) / 2, 16 + lins * l])
      : '',
    eixos.includes('h')
      ? linha([4, 10 + (lins * l) / 2], [16 + cols * l, 10 + (lins * l) / 2])
      : '',
  )
}
const bandeirinha = () =>
  traco(
    [
      [0, -34],
      [0, 34],
    ],
    { e: 5 },
  ) +
  poli(
    [
      [0, -34],
      [32, -22],
      [0, -10],
    ],
    { c: 'coral', b: 'noite', e: 2.4 },
  )
const JEITO = {
  desliza: '',
  espelha: 'scale(-1 1)',
  gira: 'rotate(180)',
  quarto: 'rotate(90)',
} as const
/** Pares de antes e depois: a primeira bandeira está sempre em pé. */
export const movimentos = (casos: (keyof typeof JEITO)[]) => {
  const colunas = casos.length > 3 ? 2 : 3
  const [w, h] = [170, 118]
  return desenho(
    colunas * w,
    Math.ceil(casos.length / colunas) * h,
    `${casos.length} pares de bandeiras, antes e depois do movimento`,
    ...casos.map((j, i) => {
      const x = (i % colunas) * w
      const y = Math.floor(i / colunas) * h
      const depois = { desliza: 118, espelha: 146, gira: 146, quarto: 126 }[j]
      return (
        ret(x + 4, y + 4, w - 8, h - 8, { c: 'papel', b: 'cinza', e: 2, r: 10 }) +
        txt(x + 20, y + 30, 'ABCD'[i] ?? '', { t: 23, c: 'azul' }) +
        gira(x + 38, y + 66, bandeirinha(), '') +
        seta(x + 66, y + 80, x + 84, y + 80, { b: 'cinza' }) +
        gira(x + depois, y + 66, bandeirinha(), JEITO[j])
      )
    }),
  )
}

/** Moldes de quadrados, com a letra de cada um. */
export function moldes(ms: [number, number][][]) {
  const l = ms.length > 2 ? 32 : 38
  let x = 6
  const alto = Math.max(...ms.flat().map(([, b]) => b + 1)) * l
  const desenhos = ms.map((m, i) => {
    const largo = Math.max(...m.map(([a]) => a + 1)) * l
    const s =
      m
        .map(([a, b]) => ret(x + a * l, 6 + b * l, l, l, { c: 'azulClaro', b: 'noite', e: 2.4 }))
        .join('') + txt(x + largo / 2, alto + 32, 'ABC'[i] ?? '', { t: 21, c: 'azul' })
    x += largo + 26
    return s
  })
  return desenho(x - 20, alto + 42, `${ms.length} moldes com 6 quadrados iguais`, ...desenhos)
}

type P = [number, number]
/** Sólido em arame: as arestas escondidas vêm tracejadas. */
const arame = (w: number, h: number, alt: string, faces: P[][], vistas: P[][], ocultas: P[][]) =>
  desenho(
    w,
    h,
    alt,
    ...faces.map((f) => poli(f, { c: 'azulClaro' })),
    ...ocultas.map((o) => traco(o, { e: 2.6, b: 'azul', tracejado: true })),
    ...vistas.map((v) => traco(v, { e: 3.4 })),
    ...[...new Set([...vistas, ...ocultas].flat().map(String))].map((p) => {
      const [x, y] = p.split(',').map(Number) as P
      return circ(x, y, 5, { c: 'coral', b: 'noite', e: 1.6 })
    }),
  )
export function solido(qual: 'caixa' | 'piramide4' | 'piramide3' | 'prisma6') {
  const escondidas = 'As linhas escondidas são tracejadas'
  if (qual === 'caixa') {
    const [a, b, c, d]: P[] = [
      [10, 62],
      [190, 62],
      [190, 180],
      [10, 180],
    ]
    const [e, f, g, h]: P[] = [
      [76, 12],
      [256, 12],
      [256, 130],
      [76, 130],
    ]
    return arame(
      268,
      192,
      `Uma caixa. ${escondidas}`,
      [[a, e, f, g, c, d]],
      [
        [a, b],
        [b, c],
        [c, d],
        [d, a],
        [a, e],
        [e, f],
        [f, b],
        [f, g],
        [g, c],
      ],
      [
        [e, h],
        [h, g],
        [h, d],
      ],
    )
  }
  if (qual === 'piramide4') {
    const [a, b, c, d, topo]: P[] = [
      [12, 180],
      [180, 180],
      [256, 126],
      [88, 126],
      [134, 12],
    ]
    return arame(
      270,
      192,
      `Uma pirâmide de base quadrada. ${escondidas}`,
      [[a, topo, c, b]],
      [
        [a, b],
        [b, c],
        [a, topo],
        [b, topo],
        [c, topo],
      ],
      [
        [a, d],
        [d, c],
        [d, topo],
      ],
    )
  }
  if (qual === 'piramide3') {
    const [a, b, c, topo]: P[] = [
      [12, 158],
      [130, 182],
      [240, 128],
      [124, 12],
    ]
    return arame(
      254,
      194,
      `Uma pirâmide de base triangular. ${escondidas}`,
      [[a, topo, c, b]],
      [
        [a, b],
        [b, c],
        [a, topo],
        [b, topo],
        [c, topo],
      ],
      [[a, c]],
    )
  }
  const base = (cy: number): P[] =>
    Array.from({ length: 6 }, (_, k) => [
      Math.round(130 + 116 * Math.cos((k * Math.PI) / 3)),
      Math.round(cy + 36 * Math.sin((k * Math.PI) / 3)),
    ])
  const cima = base(42)
  const baixo = base(156)
  const lado = (v: P[], i: number): P[] => [v[i] as P, v[(i + 1) % 6] as P]
  const pe = (i: number): P[] => [cima[i] as P, baixo[i] as P]
  return arame(
    260,
    200,
    `Um prisma com bases de seis lados. ${escondidas}`,
    [[cima[3], cima[4], cima[5], cima[0], baixo[0], baixo[1], baixo[2], baixo[3]] as P[]],
    [0, 1, 2, 3, 4, 5]
      .map((i) => lado(cima, i))
      .concat(
        [0, 1, 2].map((i) => lado(baixo, i)),
        [pe(0), pe(1), pe(2), pe(3)],
      ),
    [3, 4, 5].map((i) => lado(baixo, i)).concat([pe(4), pe(5)]),
  )
}

/** Termômetro de 0 a 40 °C, com um risco por grau. */
export function termometro(graus: number) {
  const [x, topo, h] = [74, 16, 178]
  const Y = (v: number) => topo + h - (v / 40) * h
  return desenho(
    170,
    228,
    `Termômetro de 0 a 40 graus Celsius, marcando ${graus}`,
    ret(x - 13, topo - 9, 26, h + 20, { c: 'papel', b: 'noite', e: 3, r: 13 }),
    circ(x, topo + h + 16, 19, { c: 'coral', b: 'noite', e: 3 }),
    ret(x - 7, Y(graus), 14, topo + h + 10 - Y(graus), { c: 'coral' }),
    ...Array.from({ length: 41 }, (_, v) =>
      traco(
        [
          [x + 15, Y(v)],
          [x + (v % 10 ? (v % 5 ? 22 : 28) : 34), Y(v)],
        ],
        { e: v % 5 ? 1.2 : 2.6 },
      ),
    ),
    ...Array.from({ length: 5 }, (_, i) =>
      txt(x + 40, Y(i * 10) + 8, i * 10, { a: 'start', t: 23 }),
    ),
    txt(32, 34, '°C', { t: 21, c: 'cinza' }),
  )
}
export const tabelaCom = (larguras: number[], ls: (string | number)[][], alt: string, t = 19) =>
  desenho(
    larguras.reduce((a, b) => a + b, 8),
    ls.length * 36 + 8,
    alt,
    tabela(4, 4, larguras, ls, {
      h: 36,
      t,
      marca: (l, c) => (l && !c ? '#eef3ff' : null),
    }),
  )
/** Eixos prontos, sem as marcas: a pessoa desenha o gráfico. */
export function eixos(horas: string[], max: number, passo: number, unidade: string) {
  const [x, y, w, h] = [48, 26, 356, 150]
  return desenho(
    W,
    206,
    `Gráfico vazio, de 0 a ${max} ${unidade}, com ${horas.join(', ')}`,
    txt(6, 14, unidade, { a: 'start', t: 16, c: 'cinza' }),
    ...Array.from({ length: max / passo + 1 }, (_, i) => {
      const v = y + h - ((i * passo) / max) * h
      return (
        traco(
          [
            [x, v],
            [x + w, v],
          ],
          { e: i ? 1.2 : 3, b: i ? '#aebbd2' : 'noite' },
        ) + txt(x - 8, v + 5, i * passo, { a: 'end', t: 15, c: 'texto' })
      )
    }),
    ...horas.map((r, i) => {
      const c = x + ((i + 0.5) / horas.length) * w
      return (
        traco(
          [
            [c, y],
            [c, y + h],
          ],
          { e: 1.2, b: '#aebbd2' },
        ) + txt(c, y + h + 24, r, { t: 18 })
      )
    }),
  )
}
export const cartoes = (ns: number[]) =>
  desenho(
    ns.length * 76 + 4,
    92,
    `Cartões com os algarismos ${ns.join(', ')}`,
    ...ns.map(
      (n, i) =>
        ret(6 + i * 76, 6, 62, 80, { c: 'papel', b: 'azul', e: 4, r: 12 }) +
        txt(37 + i * 76, 62, n, { t: 46, p: 900 }),
    ),
  )
export const dinheiro = () =>
  desenho(
    330,
    70,
    'Uma nota de 2 reais e moedas de 1 real, 50 centavos e 10 centavos',
    nota(6, 8, 'R$ 2', 'azulClaro', 108),
    moeda(156, 35, 'R$ 1', 28),
    moeda(226, 35, '50', 26),
    moeda(292, 35, '10', 24),
  )
