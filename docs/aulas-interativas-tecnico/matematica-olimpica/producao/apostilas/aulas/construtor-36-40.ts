import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  type Cor,
  caixa,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  malha,
  poli,
  repetir,
  ret,
  rosto,
  seta,
  traco,
  txt,
} from '../pecas'
import type { Ponto } from '../pecas-avancadas'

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

// ── Aula 36 ─────────────────────────────────────────────────────────────────────────────────────

const mochila = (x: number, y: number) =>
  caminho(`M${x - 11} ${y + 6} q0 -16 11 -16 q11 0 11 16`, { b: 'noite', e: 4 }) +
  caminho(
    `M${x - 27} ${y + 66} V${y + 26} Q${x - 27} ${y + 4} ${x} ${y + 4} Q${x + 27} ${y + 4} ${x + 27} ${y + 26} V${y + 66} Z`,
    { c: 'coralClaro', b: 'noite', e: 2.2 },
  ) +
  ret(x - 18, y + 36, 36, 22, { c: 'papel', b: 'noite', e: 1.8, r: 4 })

type Marca = [quando: number, rotulo: string, dx?: number]
type Pulo = [de: number, ate: number, rotulo: string, cor?: Cor]
/** Linha de gramas na proporção certa. `dx` afasta um rótulo que ficaria em cima do vizinho. */
const linha = (x: number, y: number, w: number, marcas: Marca[], pulos: Pulo[]) => {
  const [ini, fim] = [marcas[0]![0], marcas.at(-1)![0]]
  const X = (v: number) => x + ((v - ini) / (fim - ini)) * w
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
        ([v, r, dx]) =>
          traco(
            [
              [X(v), y - 8],
              [X(v), y + 8],
            ],
            { e: 3 },
          ) + txt(X(v) + (dx ?? 0), y + 29, r, { t: 18 }),
      )
      .join('') +
    pulos
      .map(
        ([de, ate, r, c]) =>
          seta(X(de) + 2, y - 11, X(ate) - 2, y - 11, { b: c ?? 'azul', curva: 22 }) +
          txt((X(de) + X(ate)) / 2, y - 42, r, { c: c ?? 'azul', t: 18 }),
      )
      .join('')
  )
}

// ── Aula 37 ─────────────────────────────────────────────────────────────────────────────────────

/** A ponta de uma torre: duas metades de quadradinho, uma virada para a outra. */
const ponta = (x: number, y: number, l: number) =>
  poli(
    [
      [x, y + l],
      [x + l, y],
      [x + l, y + l],
    ],
    { c: 'amarelo', b: 'noite', e: 2 },
  ) +
  poli(
    [
      [x + l, y],
      [x + 2 * l, y + l],
      [x + l, y + l],
    ],
    { c: '#ffe08a', b: 'noite', e: 2 },
  )
const muda = (x: number, y: number) =>
  traco(
    [
      [x, y + 9],
      [x, y - 2],
    ],
    { b: 'verde', e: 2.4 },
  ) +
  caminho(`M${x} ${y} q-10 -2 -10 -10 q10 0 10 10 M${x} ${y} q10 -2 10 -10 q-10 0 -10 10`, {
    c: '#5cb879',
    b: 'verde',
    e: 1.4,
  })

// ── Aulas 38 e 39 ───────────────────────────────────────────────────────────────────────────────

const perimetro = (a: number, b: number) => 2 * (a + b)
type Passo = [dx: number, dy: number]
const CORES: Cor[] = ['azul', 'coral', 'verde', '#e0a100', 'roxo', '#b06a2c']
/** Dá a volta a partir de (x, y) e devolve os cantos. Cada passo anda só para um lado, em metros. */
const cantos = (x: number, y: number, l: number, volta: Passo[]): Ponto[] => {
  const p: Ponto[] = [[x, y]]
  for (const [dx, dy] of volta.slice(0, -1)) {
    const [a, b] = p.at(-1)!
    p.push([a + dx * l, b + dy * l])
  }
  return p
}
const medida = ([dx, dy]: Passo) => Math.abs(dx + dy)
/**
 * Os lados da volta, com a medida por fora. A volta anda no sentido do relógio, e `desvio` empurra
 * o número ao longo do lado, para longe do vizinho.
 */
const lados = (p: Ponto[], volta: Passo[], cores: Cor[] | null, t = 20, desvio: number[] = []) =>
  volta
    .map((passo, i) => {
      const [a, b] = [p[i]!, p[(i + 1) % p.length]!]
      const m = medida(passo)
      const [ux, uy] = [Math.sign(passo[0]), Math.sign(passo[1])]
      const c = cores?.[i] ?? 'noite'
      const d = desvio[i] ?? 0
      const [mx, my] = [(a[0] + b[0]) / 2 + ux * d, (a[1] + b[1]) / 2 + uy * d]
      return (
        traco([a, b], { e: cores ? 6 : 3, b: c }) +
        txt(mx + uy * 17, my - ux * 16 + t * 0.36, m, { t, c })
      )
    })
    .join('')
const PALCO: Passo[] = [
  [2, 0],
  [0, 3],
  [3, 0],
  [0, 1],
  [-5, 0],
  [0, -4],
]
const JARDIM: Passo[] = [
  [7, 0],
  [0, 2],
  [-4, 0],
  [0, 3],
  [-3, 0],
  [0, -5],
]
const somaAte = (volta: Passo[], i: number) =>
  volta.slice(0, i + 1).reduce((s, p) => s + medida(p), 0)
const bandeirinha = (x: number, y: number) =>
  traco(
    [
      [x, y],
      [x, y - 34],
    ],
    { e: 3 },
  ) +
  poli(
    [
      [x, y - 34],
      [x - 24, y - 26],
      [x, y - 18],
    ],
    { c: 'amarelo', b: 'noite', e: 2 },
  )
const florzinha = (x: number, y: number) =>
  Array.from({ length: 5 }, (_, i) => {
    const g = (i * 2 * Math.PI) / 5 - Math.PI / 2
    return circ(x + 6 * Math.cos(g), y + 6 * Math.sin(g), 4.6, { c: 'coral' })
  }).join('') + circ(x, y, 4, { c: 'amarelo' })
/** Canteiro de `a` linhas por `b`, apoiado em `chao`, com uma flor em cada quadradinho. */
const canteiro = (x: number, chao: number, a: number, b: number, l: number) =>
  malha(x, chao - a * l, b, a, l, () => '#e8f5ec') +
  Array.from({ length: a * b }, (_, i) =>
    florzinha(x + ((i % b) + 0.5) * l, chao - (Math.floor(i / b) + 0.5) * l),
  ).join('') +
  ret(x, chao - a * l, b * l, a * l, { b: 'madeira', e: 5 })
/** Os quadradinhos da beirada, na ordem da volta, a partir do canto de cima à esquerda. */
const beirada = (cols: number, lins: number): Ponto[] => [
  ...Array.from({ length: cols }, (_, i): Ponto => [i, 0]),
  ...Array.from({ length: lins - 1 }, (_, i): Ponto => [cols - 1, i + 1]),
  ...Array.from({ length: cols - 1 }, (_, i): Ponto => [cols - 2 - i, lins - 1]),
  ...Array.from({ length: lins - 2 }, (_, i): Ponto => [0, lins - 2 - i]),
]
/** Retângulo de quadradinhos com a fita em volta. */
const comFita = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  c: Cor = 'azulClaro',
) => malha(x, y, cols, lins, l, () => c) + ret(x, y, cols * l, lins * l, { b: 'coral', e: 4 })

// ── Aula 40 ─────────────────────────────────────────────────────────────────────────────────────

/** Pacote de figurinhas fechado, com as bordas de picote. */
const pacote = (x: number, y: number, c: Cor, dentro: string) => {
  const [w, h, n] = [84, 116, 7]
  const dente = (i: number, base: number, s: 1 | -1): Ponto => [
    x - w / 2 + (i * w) / (n * 2),
    base + (i % 2 ? -7 * s : 0),
  ]
  return (
    poli(
      [
        ...Array.from({ length: n * 2 + 1 }, (_, i) => dente(i, y + 7, 1)),
        ...Array.from({ length: n * 2 + 1 }, (_, i) => dente(n * 2 - i, y + h - 7, -1)),
      ],
      { c, b: 'noite', e: 2.2 },
    ) + dentro
  )
}
const brilhante = (x: number, y: number) =>
  ret(x - 21, y - 27, 42, 54, { c: 'amareloClaro', b: 'noite', e: 2, r: 5 }) +
  estrela(x, y, 14, 'amarelo')
const dino = (x: number, y: number) =>
  caminho(
    `M${x - 34} ${y + 8} Q${x - 22} ${y - 8} ${x - 6} ${y - 8} Q${x + 8} ${y - 8} ${x + 12} ${y - 22} Q${x + 16} ${y - 34} ${x + 30} ${y - 30} Q${x + 36} ${y - 24} ${x + 24} ${y - 21} Q${x + 24} ${y + 2} ${x + 14} ${y + 8} V${y + 22} H${x + 6} V${y + 12} H${x - 8} V${y + 22} H${x - 16} V${y + 8} Q${x - 24} ${y + 4} ${x - 34} ${y + 8} Z`,
    { c: VERDE, b: 'noite', e: 2 },
  ) + circ(x + 24, y - 27, 2, { c: 'noite' })
const planeta = (x: number, y: number) =>
  circ(x, y, 20, { c: '#f6b26b', b: 'noite', e: 2 }) +
  caminho(
    `M${x - 19} ${y - 6} Q${x - 42} ${y + 14} ${x} ${y + 7} Q${x + 42} ${y - 4} ${x + 19} ${y - 9}`,
    { b: 'noite', e: 4 },
  )
/** Capa de livro com a etiqueta verde colada embaixo. */
const livro = (x: number, y: number, c: Cor, figura: string) =>
  ret(x - 48, y, 96, 126, { c, b: 'noite', e: 2, r: 6 }) +
  traco(
    [
      [x - 38, y + 2],
      [x - 38, y + 124],
    ],
    { e: 1.6 },
  ) +
  figura +
  ret(x - 24, y + 92, 58, 22, { c: 'verde', b: 'noite', e: 2, r: 4 })
const JANELAS = { colunas: 4, andares: 2, apagada: 2 }
/** O prédio da frente: só a janela `apagada`, no andar do alto, está escura. */
const predio = (x: number, y: number) =>
  ret(x, y, 196, 124, { c: '#c9ced8', b: 'noite', e: 2.4, r: 4 }) +
  Array.from({ length: JANELAS.colunas * JANELAS.andares }, (_, i) =>
    ret(
      x + 14 + (i % JANELAS.colunas) * 44,
      y + 14 + Math.floor(i / JANELAS.colunas) * 52,
      34,
      40,
      { c: i === JANELAS.apagada ? 'noite' : 'amarelo', b: 'noite', e: 2, r: 3 },
    ),
  ).join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'A unidade importa: quilo, litro e metro',
    assunto: 'Medidas',
    ideia:
      'Só dá para comparar medidas que estão na mesma unidade. Lembre: 1 quilo são 1.000 gramas, 1 litro são 1.000 mL e 1 quilômetro são 1.000 metros.',
    partes: [
      {
        t: 'Tudo na mesma unidade',
        antes: [
          'A mochila de Dedé pode pesar até 5 kg. A balança mostrou 4.200 g. Zappy se assustou: 4.200 é muito mais que 5! **A mochila passou do limite?**',
        ],
        fig: desenho(
          640,
          226,
          'Em cima, o limite de 5 quilos em 5 pedaços de 1.000 gramas. No meio, a mochila com 4.200 gramas, e mais 800 gramas para chegar aos 5.000. Embaixo, as igualdades do litro, do quilômetro, do metro e do centímetro',
          chave(84, 624, 32, 'limite: 5 kg = 5.000 g', { t: 18, acima: true }),
          barra(
            84,
            40,
            38,
            Array.from({ length: 5 }, () => [108, '1.000 g', 'azulClaro']),
            { t: 17 },
          ),
          mochila(38, 92),
          barra(84, 98, 38, [[453.6, '4.200 g', 'coralClaro']], { t: 19 }),
          ret(537.6, 98, 86.4, 38, { c: 'papel', b: 'verde', e: 2.4, tracejado: true }),
          txt(581, 123, '800 g', { t: 17, c: 'verde' }),
          txt(310, 160, 'a mochila', { t: 17, c: 'cinza' }),
          txt(581, 160, 'ainda faltam', { t: 17, c: 'verde' }),
          ...['1 L = 1.000 mL', '1 km = 1.000 m', '1 m = 100 cm', '1 cm = 10 mm'].map((s, i) =>
            etiqueta(82 + i * 159, 202, s, { t: 17, w: 150, fundo: 'amareloClaro' }),
          ),
        ),
        depois: [
          'Um número está em quilos, e o outro, em gramas. Ponha os dois em gramas: 5 kg são 5.000 g. Como 4.200 é menos que 5.000, a mochila **não passou**. Ainda faltam **800 g**.',
        ],
      },
      {
        t: 'Completar até o limite',
        antes: [
          'No hortifrúti, a cesta de Debinha aguenta 4 kg. Ela já pôs 3.450 g de frutas e quer pôr mais. **Quantos gramas ainda cabem?**',
        ],
        fig: desenho(
          640,
          200,
          'Linha de 3.450 a 4.000 gramas com dois pulos: mais 50 até 3.500 e mais 500 até 4.000. Embaixo, a conta de Debinha, 50 mais 500, e a de Dedé, 4.000 menos 3.450: as duas dão 550',
          linha(
            62,
            74,
            510,
            [
              [3450, '3.450 g', -18],
              [3500, '3.500 g', 26],
              [4000, '4.000 g'],
            ],
            [
              [3450, 3500, '+ 50', 'coral'],
              [3500, 4000, '+ 500'],
            ],
          ),
          rosto(B, 40, 166, 28, 'coralClaro'),
          etiqueta(180, 166, '50 + 500 = 550', { t: 19, w: 200, fundo: 'coralClaro' }),
          rosto(D, 344, 166, 28, 'azulClaro'),
          etiqueta(502, 166, '4.000 − 3.450 = 550', { t: 19, w: 240 }),
        ),
        depois: [
          'Primeiro, 4 kg são 4.000 g. Debinha completou até o limite: mais 50, chega a 3.500; mais 500, chega a 4.000. Dedé fez a conta de menos. Os dois acharam **550 g**. Uma maçã pesa perto de 150 g: cabem umas 3.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o quilo que sumiu',
      quem: B,
      diz: 'O gatinho pesa 1 kg e 50 g. Na ficha, são 150 gramas!',
      fig: desenho(
        640,
        128,
        'À esquerda, 1 quilo, que são 1.000 gramas, e mais 50 gramas. Embaixo, 150 gramas está errado e 1.050 gramas está certo. À direita, o número 1.050 nas casas, com o zero na casa das centenas',
        ret(20, 14, 200, 36, { c: 'azulClaro', b: 'noite', e: 2 }),
        txt(120, 38, '1 kg = 1.000 g', { t: 18 }),
        ret(220, 14, 10, 36, { c: 'coral', b: 'noite', e: 2 }),
        txt(240, 38, '+ 50 g', { t: 18, a: 'start', c: 'coral' }),
        errado(34, 98, 13),
        txt(54, 105, '150 g', { t: 20, a: 'start' }),
        certo(154, 98, 13),
        txt(174, 105, '1.050 g', { t: 20, a: 'start', c: 'verde' }),
        divisa(322, 6, 122),
        ...['milhar', 'centena', 'dezena', 'unidade'].map((s, i) => {
          const x = 380 + i * 74
          return (
            txt(x, 24, s, { t: 16, c: 'cinza' }) +
            ret(x - 35, 34, 70, 48, {
              c: i === 1 ? 'amarelo' : 'papel',
              b: 'noite',
              e: 2,
              r: 6,
            }) +
            txt(x, 68, '1050'[i]!, { t: 28 })
          )
        }),
        txt(454, 110, 'o zero guarda a casa', { t: 17 }),
      ),
      p: [
        'Debinha esqueceu o quilo. São 1.000 g mais 50 g: **1.050 g**.',
        'O **zero** fica na casa das centenas. Pense também no peso: 150 g é só uma maçã!',
      ],
    },
    lembre: 'Antes de comparar ou somar, ponha tudo na mesma unidade.',
    vez: [
      {
        p: 'Quantos gramas pesam estes três pacotes juntos?',
        fig: desenho(
          600,
          70,
          'Três pacotes: um de 2 quilos, um de 1 quilo e um de 250 gramas',
          ...(
            [
              ['2 kg', 66],
              ['1 kg', 52],
              ['250 g', 34],
            ] as const
          ).map(
            ([s, h], i) =>
              ret(150 + i * 110, 68 - h, 82, h, {
                c: i < 2 ? 'madeiraClara' : 'amareloClaro',
                b: 'noite',
                e: 2.2,
                r: 6,
              }) + txt(191 + i * 110, 68 - h / 2 + 7, s, { t: 19 }),
          ),
        ),
        onde: 'Gramas:',
        r: '2.000 + 1.000 + 250 = **3.250 g**.',
      },
      {
        p: 'Uma jarra de 2 litros já tem 1.280 mL de suco. Quantos mL ainda cabem?',
        onde: 'Cabem:',
        r: '2 litros são 2.000 mL. Mais 20, chega a 1.300. Mais 700, chega a 2.000. Cabem **720 mL**.',
      },
      {
        p: 'Um caminho tem 3 km, e outro tem 2.900 m. Dedé disse: “O segundo é mais comprido”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Na mesma unidade, 3 km são 3.000 m. Como 3.000 é mais que 2.900, o primeiro é mais comprido.',
      },
    ],
    jogo: ['basico', 'Gramas e quilogramas'],
  },
  {
    titulo: 'Área: quantos quadradinhos cobrem',
    assunto: 'Área',
    ideia:
      'Área é quantos quadradinhos cobrem a figura por dentro. Conte linhas iguais. Duas metades fazem um inteiro. Se falta um pedaço, ache o todo e tire o pedaço.',
    partes: [
      {
        t: 'Linhas iguais e metades',
        antes: [
          'A turma de Dedé vai cobrir um castelo no mural com quadradinhos. A parede tem 4 linhas de 5. Nas pontas das torres, os quadradinhos estão cortados ao meio. **Quantos são ao todo?**',
        ],
        fig: desenho(
          640,
          222,
          'Castelo com uma parede de 4 linhas de 5 quadradinhos e duas torres de ponta. Cada ponta tem duas metades de quadradinho. Ao lado de cada linha, a conta que vai juntando: 5, 10, 15 e 20',
          malha(24, 50, 5, 4, 42, () => 'azulClaro'),
          ponta(24, 8, 42),
          ponta(24 + 3 * 42, 8, 42),
          ...[5, 10, 15, 20].map(
            (n, i) =>
              seta(246, 71 + i * 42, 274, 71 + i * 42, { b: 'cinza', e: 3 }) +
              txt(300, 78 + i * 42, n, { t: 21, c: n === 20 ? 'azul' : 'noite' }),
          ),
          divisa(338, 8, 216),
          ponta(362, 14, 42),
          txt(466, 44, '=', { t: 26 }),
          ret(486, 14, 42, 42, { c: 'amarelo', b: 'noite', e: 2 }),
          txt(362, 84, '2 metades são 1 inteiro', { t: 17, a: 'start' }),
          etiqueta(486, 114, 'parede: 4 × 5 = 20', { t: 18, w: 250 }),
          etiqueta(486, 156, 'pontas: 4 metades = 2', { t: 18, w: 250, fundo: 'amareloClaro' }),
          etiqueta(486, 200, '20 + 2 = 22', { t: 21, w: 250, fundo: 'verdeClaro' }),
        ),
        depois: [
          'Não precisa contar um por um. Junte as linhas iguais: 5, 10, 15, 20. As 4 metades das pontas fazem 2 inteiros. A **área** do castelo é de 20 + 2 = **22 quadradinhos**.',
        ],
      },
      {
        t: 'Primeiro o todo, depois o pedaço',
        antes: [
          'Debinha e Dedé vão pintar um muro com 4 linhas de 8 quadradinhos. No canto há uma janela de 2 por 2, que não leva tinta. **Quantos quadradinhos eles vão pintar?**',
        ],
        fig: desenho(
          640,
          180,
          'Muro de 4 linhas de 8 quadradinhos, com uma janela de 2 por 2 no canto de cima. Ao lado, as contas do muro todo, da janela e do que sobra',
          malha(24, 6, 8, 4, 42, () => 'coralClaro'),
          ret(276, 6, 84, 84, { c: '#dff0ff', b: 'noite', e: 4 }),
          traco(
            [
              [318, 6],
              [318, 90],
            ],
            { e: 3 },
          ),
          traco(
            [
              [276, 48],
              [360, 48],
            ],
            { e: 3 },
          ),
          etiqueta(506, 30, 'muro: 4 × 8 = 32', { t: 18, w: 220 }),
          etiqueta(506, 86, 'janela: 2 × 2 = 4', { t: 18, w: 220 }),
          etiqueta(506, 142, '32 − 4 = 28', { t: 21, w: 220, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Debinha achou o muro todo e tirou a janela. Dedé contou linha por linha: 6 + 6 + 8 + 8. Os dois acharam **28**. Um muro sem janela, com 4 linhas de 7, também tem 28!',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somar os lados não dá a área',
      quem: D,
      diz: 'O canteiro tem 3 linhas de 8. 3 + 8 = 11: preciso de 11 mudas!',
      fig: desenho(
        640,
        140,
        'Canteiro com 3 linhas de 8 quadradinhos, uma muda em cada quadradinho. Dois lados da borda estão marcados: 8 em cima e 3 ao lado',
        malha(150, 26, 8, 3, 37, () => 'madeiraClara'),
        ...Array.from({ length: 24 }, (_, i) =>
          muda(168.5 + (i % 8) * 37, 46 + Math.floor(i / 8) * 37),
        ),
        traco(
          [
            [150, 137],
            [150, 26],
            [446, 26],
          ],
          { b: 'coral', e: 6 },
        ),
        txt(298, 16, '8', { t: 20, c: 'coral' }),
        txt(130, 88, '3', { t: 20, c: 'coral' }),
        ...[8, 16, 24].map((n, i) =>
          txt(474, 52 + i * 37, n, { t: 20, c: n === 24 ? 'verde' : 'noite' }),
        ),
      ),
      p: [
        '3 + 8 só junta o tamanho de dois lados do canteiro.',
        'As mudas ficam por dentro. São 3 linhas de 8: 8, 16, **24 mudas**.',
      ],
    },
    lembre: 'Área é por dentro: conte linhas iguais. Não some os lados.',
    vez: [
      {
        p: 'Quantos quadradinhos do piso não estão embaixo da mesa?',
        fig: desenho(
          600,
          116,
          'Piso de 4 linhas de 9 quadradinhos, com uma mesa no meio que cobre 2 linhas de 3 quadradinhos',
          malha(174, 2, 9, 4, 28),
          ret(258, 30, 84, 56, { c: 'madeira', b: 'noite', e: 3 }),
          ...[1, 2].map((i) =>
            traco(
              [
                [258 + i * 28, 30],
                [258 + i * 28, 86],
              ],
              { e: 1, b: '#b98044' },
            ),
          ),
          traco(
            [
              [258, 58],
              [342, 58],
            ],
            { e: 1, b: '#b98044' },
          ),
          etiqueta(300, 58, 'mesa', { t: 16, fundo: 'papel' }),
        ),
        onde: 'Quadradinhos:',
        r: 'O piso todo tem 4 × 9 = 36. A mesa cobre 2 × 3 = 6. Sobram 36 − 6 = **30 quadradinhos**.',
      },
      {
        p: 'Uma bandeira tem 18 quadradinhos inteiros e 6 metades. Qual é a área dela?',
        onde: 'Quadradinhos:',
        r: 'Duas metades fazem 1 inteiro, então 6 metades fazem 3. A área é de 18 + 3 = **21 quadradinhos**.',
      },
      {
        p: 'Um jardim tem 5 linhas de 4 quadradinhos, com uma flor em cada um. Debinha disse: “São 9 flores”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Ela somou 5 + 4, que são dois lados. Por dentro há 5 linhas de 4: 5 × 4 = **20 flores**.',
      },
    ],
    jogo: ['basico', 'Chão com um canto faltando'],
  },
  {
    titulo: 'Perímetro: a volta da figura',
    assunto: 'Perímetro',
    ideia:
      'Perímetro é a medida da volta toda. Escolha um canto, some lado por lado e pare no mesmo canto. Figuras com a mesma volta podem ter áreas diferentes.',
    partes: [
      {
        t: 'Dar a volta sem pular nenhum lado',
        antes: [
          'O palco de Debinha tem a forma de um L. Ela vai pôr luzinhas na beirada, em toda a volta. **Quantos metros de luzinhas ela vai usar?**',
        ],
        fig: desenho(
          640,
          216,
          'Palco em L com os seis lados coloridos: 2, 3, 3, 1, 5 e 4 metros. Ao lado, a volta esticada numa barra, com os totais 2, 5, 8, 9, 14 e 18',
          ...(() => {
            const p = cantos(56, 40, 36, PALCO)
            return [poli(p, { c: 'madeiraClara' }), lados(p, PALCO, CORES), bandeirinha(56, 38)]
          })(),
          seta(270, 112, 296, 112, { b: 'cinza', e: 3 }),
          txt(470, 62, 'a volta esticada', { t: 18, c: 'cinza' }),
          barra(
            308,
            80,
            40,
            PALCO.map((p, i): [number, string, Cor] => [
              medida(p) * 18,
              '',
              (
                [
                  'azulClaro',
                  'coralClaro',
                  'verdeClaro',
                  'amarelo',
                  'roxoClaro',
                  'madeira',
                ] as Cor[]
              )[i]!,
            ]),
          ),
          ...PALCO.map((p, i) => {
            const fim = somaAte(PALCO, i)
            return (
              txt(308 + (fim - medida(p) / 2) * 18, 107, medida(p), { t: 18 }) +
              txt(308 + fim * 18, 144, fim, { t: 17, c: i === 5 ? 'verde' : 'cinza' })
            )
          }),
          etiqueta(470, 186, `perímetro: ${somaAte(PALCO, 5)} m`, { t: 20, fundo: 'verdeClaro' }),
        ),
        depois: [
          'Comece na bandeirinha e vá somando: 2, 5, 8, 9, 14, **18 metros**. Essa volta se chama **perímetro**. Cuidado com o degrau do L: ali são dois lados, um que desce e um que vai para o lado.',
        ],
      },
      {
        t: 'A mesma volta, áreas diferentes',
        antes: [
          'Dedé tem 14 metros de cerca para um canteiro de flores. Ele pode fazer 1 por 6, 2 por 5 ou 3 por 4. **A volta é igual. Cabem as mesmas flores?**',
        ],
        fig: desenho(
          640,
          184,
          'Três canteiros com 14 metros de volta: 1 por 6, com 6 flores; 2 por 5, com 10 flores; e 3 por 4, com 12 flores',
          ...(
            [
              [1, 6, 110],
              [2, 5, 328],
              [3, 4, 534],
            ] as [number, number, number][]
          ).flatMap(([a, b, x]) => [
            canteiro(x - b * 16, 106, a, b, 32),
            txt(x, 138, `${b} + ${a} + ${b} + ${a} = ${perimetro(a, b)} m`, { t: 17 }),
            txt(x, 170, `${a * b} flores`, { t: 20, c: a === 3 ? 'verde' : 'azul' }),
          ]),
        ),
        depois: [
          'Não! Por dentro, a terra muda: 6, 10 e **12 quadradinhos**. O canteiro de 3 por 4 leva mais flores. Duas figuras podem ter o **mesmo perímetro** e **áreas diferentes**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar os quadrados da beirada',
      quem: D,
      diz: 'São 12 quadrados na beirada: 12 metros de tela para o cercado!',
      fig: desenho(
        640,
        128,
        'O cercado de 5 por 3 quadrados. À esquerda, os 12 quadrados da beirada com números. À direita, os quatro lados com as medidas 5, 3, 5 e 3, e um canto pintado com os seus dois lados',
        malha(32, 20, 5, 3, 29, (c, l) => (l === 1 && c > 0 && c < 4 ? 'papel' : 'coralClaro')),
        ...beirada(5, 3).map(([c, l], i) => txt(46.5 + c * 29, 40 + l * 29, i + 1, { t: 16 })),
        errado(212, 63, 13),
        txt(232, 70, '12 m', { t: 20, a: 'start' }),
        divisa(306, 6, 122),
        malha(362, 20, 5, 3, 29, (c, l) => (c === 0 && l === 0 ? 'amarelo' : 'papel')),
        ret(362, 20, 145, 87, { b: 'coral', e: 5 }),
        txt(434, 13, '5', { t: 18, c: 'coral' }),
        txt(524, 70, '3', { t: 18, c: 'coral' }),
        txt(434, 126, '5', { t: 18, c: 'coral' }),
        txt(345, 70, '3', { t: 18, c: 'coral' }),
        certo(562, 63, 13),
        txt(582, 70, '16 m', { t: 20, a: 'start', c: 'verde' }),
      ),
      p: [
        'A tela passa pelos **lados**: 5 + 3 + 5 + 3 = **16 metros**.',
        'O quadrado do canto, em amarelo, tem 2 lados na volta. Dedé contou só 1.',
      ],
    },
    lembre: 'Perímetro é a volta: some os lados, e não os quadradinhos.',
    vez: [
      {
        p: 'Qual é o perímetro deste jardim, em metros?',
        fig: desenho(
          600,
          122,
          'Jardim em L com seis lados: 7, 2, 4, 3, 3 e 5 metros',
          ...(() => {
            const p = cantos(240, 22, 16, JARDIM)
            return [poli(p, { c: 'verdeClaro' }), lados(p, JARDIM, null, 18, [0, 0, -16, 8])]
          })(),
        ),
        onde: 'Metros:',
        r: 'Comece num canto e dê a volta: 7 + 2 + 4 + 3 + 3 + 5 = **24 m**.',
      },
      {
        p: 'Com 14 quadradinhos, dá para fazer 1 fila de 14 ou 2 filas de 7. Qual tem o menor perímetro?',
        onde: 'O menor:',
        r: 'Uma fila de 14 tem 14 + 1 + 14 + 1 = 30. Com **2 filas de 7**, são 7 + 2 + 7 + 2 = **18**, que é menos.',
      },
      {
        p: 'Um piso mede 6 m por 4 m. Debinha contou 16 quadrados de 1 m na beirada e disse: “São 16 m de volta”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** O perímetro soma os lados: 6 + 4 + 6 + 4 = **20 m**. Cada quadrado do canto tem 2 lados na volta.',
      },
    ],
    jogo: ['basico', 'Cartão baixinho e comprido'],
  },
  {
    titulo: 'Como saber que não existe escolha melhor',
    assunto: 'Melhor escolha',
    ideia:
      'Para ter certeza de que uma escolha é a melhor, faça a lista de todas, em ordem, e compare uma por uma.',
    partes: [
      {
        t: 'Olhar todas as escolhas',
        antes: [
          'Dedé vai pôr 18 fotos quadradas no mural, formando um retângulo. Depois, vai passar uma fita em volta, no **perímetro**. **Que formato gasta menos fita?**',
        ],
        fig: desenho(
          640,
          206,
          'Três retângulos com 18 fotos: 1 linha de 18, com perímetro 38; 2 linhas de 9, com perímetro 22; e 3 linhas de 6, com perímetro 18',
          ...(
            [
              [1, 18, 8],
              [2, 9, 60],
              [3, 6, 132],
            ] as [number, number, number][]
          ).flatMap(([a, b, y]) => [
            comFita(10, y, b, a, 21, a === 3 ? 'verdeClaro' : 'azulClaro'),
            txt(406, y + a * 10.5 + 7, `${b} + ${a} + ${b} + ${a} = ${perimetro(a, b)}`, {
              t: 19,
              a: 'start',
              c: a === 3 ? 'verde' : 'noite',
            }),
          ]),
          txt(154, 171, 'o menor perímetro', { t: 18, a: 'start', c: 'verde' }),
        ),
        depois: [
          'Faça a lista pelo número de linhas: 1, 2, 3. Com 4 ou 5 linhas, sobram fotos. Agora compare os perímetros: 38, 22 e 18. O menor é **18**, com 3 linhas de 6. Só dá para afirmar isso depois de olhar todas.',
        ],
      },
      {
        t: 'Quando a lista termina',
        antes: [
          'Debinha quer arrumar 15 vasinhos em fileiras iguais. Dedé fez 5 fileiras de 3 e depois 1 fileira de 15, sem ordem. **Como saber se faltou algum jeito?**',
        ],
        fig: desenho(
          640,
          190,
          'Os 15 vasinhos em 1 fileira de 15, 3 fileiras de 5 e 5 fileiras de 3. Com 2 fileiras sobra 1, e com 4 fileiras sobram 3. O de 5 fileiras é o de 3 fileiras virado',
          ...(
            [
              [1, 15, 14, 'fileira'],
              [2, 7, 246, 'fileiras'],
              [3, 5, 372, 'fileiras'],
              [4, 3, 476, 'fileiras'],
              [5, 3, 574, 'fileiras'],
            ] as [number, number, number, string][]
          ).flatMap(([f, n, x, s]) => {
            const sobra = 15 - f * n
            const cx = x + ((n - 1) * 14) / 2
            return [
              txt(cx, 18, `${f} ${s}`, { t: 16 }),
              repetir(
                f * n,
                n,
                14,
                15,
                (a, b) => bola(a, b, 6, sobra ? 'linha' : f === 5 ? 'verdeClaro' : VERDE),
                x,
                42,
              ),
              ...(sobra
                ? [
                    repetir(sobra, 5, 14, 0, (a, b) => bola(a, b, 6, 'coral'), x, 42 + f * 15 + 6),
                    errado(cx, 144, 12),
                    txt(cx, 180, sobra > 1 ? `sobram ${sobra}` : `sobra ${sobra}`, {
                      t: 16,
                      c: 'coral',
                    }),
                  ]
                : [
                    certo(cx, 144, 12),
                    txt(cx, 180, f === 5 ? 'virado' : `${f} × ${n}`, {
                      t: 16,
                      c: f === 5 ? 'cinza' : 'verde',
                    }),
                  ]),
            ]
          }),
        ),
        depois: [
          'Debinha testou em ordem: 1, 2, 3, 4 e 5 fileiras. O de 5 fileiras é o de 3 × 5 **virado**. Quando os retângulos se repetem virados, a lista terminou. São só dois: **1 × 15 e 3 × 5**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: parar cedo demais',
      quem: B,
      diz: 'Com 36 placas, 4 linhas de 9 dão 26 metros. Já é o menor!',
      fig: desenho(
        640,
        128,
        'A lista de Debinha: 1 por 36, com perímetro 74; 2 por 18, com 40; 3 por 12, com 30; e 4 por 9, com 26. Com 5 linhas sobra uma placa. O que faltava é 6 por 6, com perímetro 24',
        ...(
          [
            [1, 36],
            [2, 18],
            [3, 12],
          ] as [number, number][]
        ).map(([a, b], i) =>
          txt(20, 34 + i * 30, `${a} × ${b}: ${perimetro(a, b)}`, { t: 18, a: 'start' }),
        ),
        comFita(166, 32, 9, 4, 15),
        txt(233, 120, `4 × 9: ${perimetro(4, 9)}`, { t: 18 }),
        malha(364, 6, 7, 5, 15, () => 'linha'),
        ret(364, 81, 15, 15, { c: 'coral', b: 'cinza', e: 1.4 }),
        txt(416, 120, '5: sobra 1', { t: 18, c: 'coral' }),
        comFita(522, 4, 6, 6, 15, 'verdeClaro'),
        txt(567, 120, `6 × 6: ${perimetro(6, 6)}`, { t: 18, c: 'verde' }),
      ),
      p: [
        'Faltava testar mais. Com 5 linhas, sobra 1 placa. Com 6 linhas, fecha: **24 metros**.',
        'O próximo que fecha é o 9 × 4, que é o 4 × 9 virado. Agora, sim, a lista terminou.',
      ],
    },
    lembre: 'Faça a lista em ordem e só pare quando ela começar a se repetir.',
    vez: [
      {
        p: 'Cada lado de quadradinho mede 1 metro. Qual é o perímetro?',
        fig: desenho(
          600,
          74,
          'Um retângulo de 3 linhas com 7 quadradinhos em cada uma',
          malha(216, 2, 7, 3, 23, () => 'azulClaro'),
        ),
        onde: 'Metros:',
        r: '7 + 3 + 7 + 3 = **20 metros**.',
      },
      {
        p: 'Liste os retângulos com 20 quadradinhos. Qual deles tem o menor perímetro?',
        onde: 'Lista e menor:',
        r: 'A lista é 1 × 20, 2 × 10 e 4 × 5. Os perímetros são 42, 24 e 18. O menor é o de **4 × 5**.',
      },
      {
        p: 'Com 16 quadradinhos, Debinha listou só 1 × 16 e 2 × 8. A lista está completa? Por quê?',
        linhas: 2,
        r: '**Não.** Com 3 linhas não fecha, mas com 4 linhas fecha: falta o **4 × 4**.',
      },
    ],
    jogo: ['intermediario', 'O retângulo de menor contorno'],
  },
  {
    titulo: 'Certezas, contraexemplos e o não',
    assunto: 'Lógica',
    ideia:
      'Uma regra com “todo” vale para cada um daquele tipo. Um contraexemplo derruba a frase. O contrário de “todos” é “pelo menos um não”.',
    partes: [
      {
        t: 'Uma regra que vale para cada um',
        antes: [
          'Na banca, a placa diz: **todo pacote azul tem uma figurinha brilhante**. Dedé pegou um pacote azul e um verde, ainda fechados. **De qual ele tem certeza?**',
        ],
        fig: desenho(
          640,
          166,
          'Um pacote azul com uma figurinha brilhante dentro, marcado com certeza, e um pacote verde com um ponto de interrogação',
          pacote(92, 22, AZUL, brilhante(92, 80)),
          txt(160, 62, 'pacote azul', { t: 20, a: 'start' }),
          certo(173, 92, 13),
          txt(195, 99, 'tem brilhante', { t: 18, a: 'start', c: 'verde' }),
          divisa(330, 8, 158),
          pacote(414, 22, VERDE, txt(414, 95, '?', { t: 44 })),
          txt(482, 62, 'pacote verde', { t: 20, a: 'start' }),
          txt(482, 92, 'não dá', { t: 18, a: 'start', c: 'cinza' }),
          txt(482, 115, 'para saber', { t: 18, a: 'start', c: 'cinza' }),
        ),
        depois: [
          'Do azul. A regra diz “todo”, então vale para **esse pacote também**. Sobre os verdes, a regra não diz nada: pode ter uma brilhante, e pode não ter.',
        ],
      },
      {
        t: 'Um contraexemplo derruba a frase',
        antes: [
          'Na biblioteca, a regra é: **todo livro de dinossauro tem etiqueta verde**. Debinha virou: “todo livro de etiqueta verde é de dinossauro”. **A frase virada vale?**',
        ],
        fig: desenho(
          640,
          194,
          'Dois livros de dinossauro com etiqueta verde e um livro de planetas, também com etiqueta verde',
          livro(84, 6, 'azulClaro', dino(90, 50)),
          livro(204, 6, 'coralClaro', dino(210, 50)),
          txt(144, 160, 'de dinossauro:', { t: 18 }),
          txt(144, 184, 'todos têm etiqueta verde', { t: 18, c: 'verde' }),
          divisa(306, 8, 186),
          livro(388, 6, 'roxoClaro', planeta(394, 44)),
          txt(388, 160, 'de planetas:', { t: 18 }),
          txt(388, 184, 'verde também', { t: 18, c: 'verde' }),
          etiqueta(544, 68, 'contraexemplo', { t: 18, fundo: 'amarelo' }),
        ),
        depois: [
          'Não. Dedé achou um livro de planetas com etiqueta verde. Ele é um **contraexemplo**: um só já derruba a frase virada. A regra da biblioteca ainda vale: ela não diz que **só** os de dinossauro têm etiqueta verde.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o contrário não é nenhum',
      quem: D,
      diz: 'Se não são todas, então nenhuma janela está acesa!',
      fig: desenho(
        640,
        136,
        'Um prédio com 8 janelas: 7 acesas e 1 apagada, no andar do alto. Ao lado, a frase errada, nenhuma está acesa, e a frase certa, pelo menos uma não está acesa',
        predio(24, 6),
        txt(262, 34, '7 janelas acesas e 1 apagada', { t: 18, a: 'start', c: 'cinza' }),
        errado(275, 71, 13),
        txt(297, 78, '“Nenhuma está acesa.”', { t: 19, a: 'start' }),
        certo(275, 111, 13),
        txt(297, 118, '“Pelo menos uma não está acesa.”', { t: 19, a: 'start' }),
      ),
      p: [
        'Debinha disse: “Todas as janelas estão acesas”. A frase é falsa: uma está apagada.',
        'Mas há 7 acesas bem ali! O certo é: **pelo menos uma não está**. Isso quer dizer uma ou mais.',
      ],
    },
    lembre: 'Para derrubar um “todo”, basta um caso que não combina.',
    vez: [
      {
        p: 'Toda caixa azul tem uma estrela dentro. Em quais caixas há estrela com certeza?',
        fig: desenho(
          600,
          72,
          'Cinco caixas fechadas: A azul, B amarela, C rosa, D azul e E verde',
          ...['A', 'B', 'C', 'D', 'E'].map((s, i) =>
            caixa(62 + i * 100, 4, 76, 62, [AZUL, 'amarelo', 'coralClaro', AZUL, VERDE][i], s),
          ),
        ),
        onde: 'Caixas:',
        r: 'Nas caixas **A e D**, que são azuis. Das outras, a regra não diz nada.',
      },
      {
        p: 'Dedé disse: “Todo bicho que voa é ave”. Qual destes bichos derruba a frase: pombo, morcego ou galinha?',
        onde: 'Bicho:',
        r: 'O **morcego**: ele voa e não é ave. O pombo e a galinha são aves, então não derrubam a frase.',
      },
      {
        p: 'Debinha tem 9 bonés. A frase “todos são vermelhos” é falsa. Dá para dizer que nenhum é vermelho? Por quê?',
        linhas: 2,
        r: '**Não.** Só dá para dizer que pelo menos um não é vermelho. Os outros ainda podem ser.',
      },
    ],
    jogo: ['intermediario', 'Listrado é sempre triângulo?'],
  },
]
