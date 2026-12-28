import type { AulaDoAluno } from '../modelo'
import {
  barra,
  boneco,
  type Cor,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  moeda,
  nota,
  poli,
  repetir,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const ROSA = '#f29ac0'
const LARANJA = '#ffb27a'
const LIMAO = '#a9dc8a'
const LISO = { b: 'noite', e: 2 } as const

const CASAS: [string, Cor][] = [
  ['inteiros', 'amarelo'],
  ['décimos', ROSA],
  ['centésimos', LARANJA],
]
/**
 * Conta nas casas: cada linha traz os três algarismos. `virgulas` diz depois de que casa a vírgula de
 * cada linha foi escrita (0, depois dos inteiros); a última linha é o resultado, embaixo do traço.
 */
const contaNasCasas = (
  x: number,
  y: number,
  w: number,
  h: number,
  ls: (number | string)[][],
  virgulas: number[],
  o: { resultado?: Cor; torta?: boolean } = {},
) =>
  CASAS.map(
    ([nome, c], i) =>
      ret(x + i * w, y, w, 26, { c, ...LISO }) +
      txt(x + (i + 0.5) * w, y + 19, nome, { t: w < 90 ? 14 : 15 }) +
      ret(x + i * w, y + 26, w, h * ls.length, { c: 'papel', b: 'cinza', e: 1.4 }),
  ).join('') +
  ls
    .map((l, k) => {
      const fim = k === ls.length - 1
      const base = y + 26 + k * h + h / 2 + 9
      const cor: Cor = fim ? (o.resultado ?? 'azul') : 'noite'
      return (
        l.map((v, i) => txt(x + (i + 0.5) * w, base, v, { t: 26, c: cor })).join('') +
        txt(x + (virgulas[k]! + 1) * w - 12, base, ',', {
          t: 30,
          c: o.torta && !fim && virgulas[k] ? 'coral' : cor,
        })
      )
    })
    .join('') +
  txt(x - 16, y + 26 + (ls.length - 1.5) * h + 8, '+', { t: 24 }) +
  traco(
    [
      [x - 24, y + 26 + (ls.length - 1) * h],
      [x + 3 * w, y + 26 + (ls.length - 1) * h],
    ],
    { e: 3 },
  )

const copo = (x: number, y: number, h = 44, c: Cor = 'amareloClaro') =>
  poli(
    [
      [x - h * 0.32, y],
      [x + h * 0.32, y],
      [x + h * 0.24, y + h],
      [x - h * 0.24, y + h],
    ],
    { c: 'papel', ...LISO },
  ) +
  poli(
    [
      [x - h * 0.29, y + h * 0.26],
      [x + h * 0.29, y + h * 0.26],
      [x + h * 0.23, y + h - 2],
      [x - h * 0.23, y + h - 2],
    ],
    { c },
  )
/** Moeda de 50 centavos, prateada, para não parecer a de 1 real. */
const cinquenta = (x: number, y: number, r = 16) =>
  circ(x, y, r, { c: 'linha', ...LISO }) + txt(x, y + r * 0.34, '50', { t: r * 0.9 })
const concha = (x: number, y: number, r = 10) =>
  caminho(
    `M${x - r * 0.35} ${y + r} L${x - r} ${y - r * 0.1} Q${x - r * 0.9} ${y - r} ${x} ${y - r} Q${x + r * 0.9} ${y - r} ${x + r} ${y - r * 0.1} L${x + r * 0.35} ${y + r} Z`,
    { c: 'coralClaro', b: 'noite', e: 1.6 },
  ) +
  [-0.45, 0, 0.45]
    .map((k) =>
      traco(
        [
          [x + k * r * 0.4, y + r * 0.8],
          [x + k * r * 1.3, y - r * 0.6],
        ],
        { e: 1.2, b: 'coral' },
      ),
    )
    .join('')
const muda = (x: number, y: number) =>
  traco(
    [
      [x, y + 12],
      [x, y - 2],
    ],
    { e: 2.6, b: 'verde' },
  ) +
  caminho(`M${x} ${y} q-3 -11 -9 -10 q0 9 9 10 Z M${x} ${y} q3 -11 9 -10 q0 9 -9 10 Z`, {
    c: LIMAO,
    b: 'verde',
    e: 1.4,
  })
/** Barras iguais em fila, com `n` coisinhas dentro de cada uma e o número embaixo delas. */
const barras = (
  x: number,
  y: number,
  w: number,
  h: number,
  quantas: number,
  c: Cor,
  n: number,
  peca: (a: number, b: number) => string,
) =>
  Array.from(
    { length: quantas },
    (_, k) =>
      ret(x + k * w, y, w, h, { c, ...LISO }) +
      Array.from({ length: n }, (_, i) =>
        peca(x + k * w + ((i + 0.75) * w) / (n + 0.5), y + h / 2),
      ).join(''),
  ).join('')
/** Pastel de feira: o retângulo com a borda marcada pelo garfo. */
const pastel = (x: number, y: number) =>
  ret(x - 28, y - 18, 56, 36, { c: 'madeiraClara', r: 5, ...LISO }) +
  ret(x - 21, y - 11, 42, 22, { c: 'madeira', r: 4 }) +
  [-1, 1]
    .flatMap((l) => [
      ...[-20, -12, -4, 4, 12, 20].map((d) =>
        traco(
          [
            [x + d, y + l * 16],
            [x + d, y + l * 13],
          ],
          { e: 1.6, b: 'madeira' },
        ),
      ),
      ...[-7, 0, 7].map((d) =>
        traco(
          [
            [x + l * 26, y + d],
            [x + l * 23, y + d],
          ],
          { e: 1.6, b: 'madeira' },
        ),
      ),
    ])
    .join('')
const limao = (x: number, y: number, r = 11) =>
  circ(x, y, r, { c: LIMAO, ...LISO }) +
  poli(
    [
      [x + r * 0.9, y - 4],
      [x + r * 1.5, y],
      [x + r * 0.9, y + 4],
    ],
    { c: LIMAO, b: 'noite', e: 1.6 },
  )
const garrafinha = (x: number, y: number, h = 34) =>
  ret(x - h * 0.1, y, h * 0.2, h * 0.2, { c: 'azul', b: 'noite', e: 1.6 }) +
  ret(x - h * 0.2, y + h * 0.2, h * 0.4, h * 0.8, { c: 'azulClaro', b: 'noite', e: 1.8, r: 4 })

const PRECO = 7.25
const PAGOU = 10
/** Os pulos do troco: de onde sai, onde chega e o que cai na mesa. */
const PULOS = [7.25, 7.5, 8, 10]
const real = (n: number) => n.toFixed(2).replace('.', ',')

/** Barra de porcentagem em 10 colunas, com as primeiras pintadas. */
const colunas = (
  x: number,
  y: number,
  w: number,
  h: number,
  valor: string,
  pintadas: number,
  t = 16,
) =>
  barra(
    x,
    y,
    h,
    Array.from({ length: 10 }, (_, i) => [w / 10, valor, i < pintadas ? 'amarelo' : 'azulClaro']),
    { t },
  )

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Somar e tirar com vírgula: o troco',
    assunto: 'Compras e troco',
    ideia:
      'Ponha vírgula embaixo de vírgula e some cada casa com a sua. Dez décimos viram um inteiro. O troco é o que falta do preço até o dinheiro entregue.',
    partes: [
      {
        t: 'Vírgula embaixo de vírgula',
        antes: [
          'Na padaria, Dedé escolheu um lanche de **R$ 4,50** e um suco de **R$ 2,75**. **Quanto dá a compra?** Some cada casa com a sua. Comece pela direita.',
        ],
        fig: desenho(
          640,
          176,
          'A conta 4,50 mais 2,75 nas casas dos inteiros, dos décimos e dos centésimos, com uma vírgula embaixo da outra. O resultado é 7,25. Ao lado, as três somas, da direita para a esquerda',
          contaNasCasas(
            40,
            24,
            92,
            40,
            [
              [4, 5, 0],
              [2, 7, 5],
              [7, 2, 5],
            ],
            [0, 0, 0],
          ),
          circ(86, 11, 10, { c: 'coral' }),
          txt(86, 17, '1', { t: 16, c: 'papel' }),
          txt(100, 17, 'veio da troca', { t: 15, c: 'coral', a: 'start' }),
          ...(
            [
              ['centésimos: 0 + 5 = 5', LARANJA],
              ['décimos: 5 + 7 = 12', ROSA],
              ['inteiros: 1 + 4 + 2 = 7', 'amarelo'],
            ] as const
          ).map(([s, c], i) => {
            const y = [42, 86, 148][i]!
            return ret(344, y - 17, 284, 34, { c, r: 9 }) + txt(486, y + 6, s, { t: 18 })
          }),
          txt(486, 122, '12 décimos = 1 inteiro e 2 décimos', { t: 16, c: 'coral' }),
        ),
        depois: [
          'Doze décimos não cabem numa casa só. Dez deles viram 1 inteiro, e ficam 2 décimos. A compra dá **R$ 7,25**. A vírgula só mostra onde os inteiros terminam.',
        ],
      },
      {
        t: 'O troco é o que falta',
        antes: [
          'A compra deu R$ 7,25. Dedé entregou uma nota de R$ 10. **Quanto ele recebe de troco?** Vá completando, do preço até o 10.',
        ],
        fig: (() => {
          const X = (v: number) => 40 + ((v - PRECO) / (PAGOU - PRECO)) * 560
          return desenho(
            640,
            190,
            'Reta de 7,25 até 10, com três pulos: mais 25 centavos chega a 7,50, mais 50 centavos chega a 8 e mais 2 reais chega a 10. Embaixo de cada pulo, o dinheiro: uma moeda de 25, uma moeda de 50 e uma nota de 2. O troco é 2,75',
            traco(
              [
                [26, 74],
                [614, 74],
              ],
              { e: 3 },
            ),
            ...PULOS.map(
              (v) =>
                traco(
                  [
                    [X(v), 66],
                    [X(v), 82],
                  ],
                  { e: 3 },
                ) + txt(X(v), 104, v === 7.25 || v === 7.5 ? real(v) : v, { t: 17 }),
            ),
            ...PULOS.slice(1).map((v, i) => {
              const de = PULOS[i]!
              return (
                seta(X(de) + 2, 63, X(v) - 2, 63, { b: 'azul', curva: 18 }) +
                txt((X(de) + X(v)) / 2, 36, `+ ${real(v - de)}`, { t: 16, c: 'azul' })
              )
            }),
            moeda((X(7.25) + X(7.5)) / 2, 142, '25', 20),
            cinquenta((X(7.5) + X(8)) / 2, 142, 20),
            nota((X(8) + X(10)) / 2 - 122, 120, 2, 'azulClaro', 88),
            etiqueta((X(8) + X(10)) / 2 + 76, 142, 'troco: R$ 2,75', { t: 19, fundo: 'amarelo' }),
          )
        })(),
        depois: [
          '25 centavos: chegou a R$ 7,50. Mais 50 centavos: R$ 8. Mais R$ 2: R$ 10. O troco é de **R$ 2,75**. A conta de menos dá o mesmo: 10,00 − 7,25 = 2,75.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a vírgula ficou torta',
      quem: D,
      diz: 'Encostei à direita 1,25 e 3,5 metros e somei: 1,60 metro!',
      fig: desenho(
        640,
        150,
        'À esquerda, a conta torta: o 3 ficou embaixo dos décimos e o 5 embaixo dos centésimos, e deu 1,60. À direita, a conta certa, com vírgula embaixo de vírgula: 1,25 mais 3,50 são 4,75',
        contaNasCasas(
          34,
          4,
          84,
          36,
          [
            [1, 2, 5],
            ['', 3, 5],
            [1, 6, 0],
          ],
          [0, 1, 0],
          { resultado: 'coral', torta: true },
        ),
        errado(300, 118, 13),
        contaNasCasas(
          370,
          4,
          80,
          36,
          [
            [1, 2, 5],
            [3, 5, 0],
            [4, 7, 5],
          ],
          [0, 0, 0],
          { resultado: 'verde' },
        ),
        certo(626, 118, 13),
      ),
      p: [
        'Dedé juntou duas fitas. Uma já tem mais de 3 metros: o total não pode ser 1,60. Ele somou décimos com centésimos.',
        'Vírgula embaixo de vírgula. No lugar vazio vai um zero: 1,25 + 3,50 = **4,75 metros**.',
      ],
    },
    lembre: 'Vírgula embaixo de vírgula. No lugar vazio, escreva um zero.',
    vez: [
      {
        p: 'Some R$ 5,60 e R$ 1,85. Complete a conta.',
        fig: desenho(
          600,
          130,
          'Conta nas casas dos inteiros, décimos e centésimos: 5,60 mais 1,85, com o resultado vazio',
          contaNasCasas(
            170,
            4,
            92,
            32,
            [
              [5, 6, 0],
              [1, 8, 5],
              ['', '', ''],
            ],
            [0, 0, 0],
          ),
        ),
        onde: 'Dá:',
        r: 'Centésimos: 0 + 5 = 5. Décimos: 6 + 8 = 14, que são 1 inteiro e 4 décimos. Inteiros: 1 + 5 + 1 = 7. Dá **R$ 7,45**.',
      },
      {
        p: 'Um caderno custa R$ 6,40. Debinha entrega uma nota de R$ 10. Quanto ela recebe de troco?',
        onde: 'Troco:',
        r: 'De R$ 6,40 até R$ 7 faltam 60 centavos. De R$ 7 até R$ 10 faltam R$ 3. O troco é de **R$ 3,60**.',
      },
      {
        p: 'Dedé somou 2,4 metros com 1,35 metro e achou 1,59. Por que não pode ser? Quanto dá?',
        linhas: 2,
        r: 'Só a primeira medida já passa de 2 metros. Com vírgula embaixo de vírgula, 2,40 + 1,35 = **3,75 metros**.',
      },
    ],
    jogo: ['basico', 'O caixa da cantina'],
  },
  {
    titulo: 'Multiplicar e dividir com vírgula',
    assunto: 'Dinheiro',
    ideia:
      'Para multiplicar, faça primeiro os reais e depois os centavos. Para dividir, troque o real que sobra por moedas menores e continue repartindo.',
    partes: [
      {
        t: 'Vezes e dividir com centavos',
        antes: [
          'São 3 sucos de R$ 4,50. **Quanto dá ao todo?** Depois, 4 amigos repartem R$ 14 em partes iguais. **Quanto fica com cada um?**',
        ],
        fig: desenho(
          640,
          238,
          'Em cima, 3 copos de suco de 4,50: 3 vezes 4 são 12, 3 vezes 50 centavos são 1,50, e tudo dá 13,50. Embaixo, 4 amigos, cada um com 3 moedas de 1 real e 1 moeda de 50 centavos',
          ...[0, 1, 2].map(
            (i) => copo(48 + i * 62, 4, 46, LARANJA) + txt(48 + i * 62, 72, '4,50', { t: 17 }),
          ),
          etiqueta(318, 18, '3 × 4 = 12', { t: 18, w: 200 }),
          etiqueta(318, 58, '3 × 0,50 = 1,50', { t: 18, w: 200 }),
          seta(428, 38, 464, 38, { b: 'cinza' }),
          etiqueta(544, 38, 'R$ 13,50', { t: 21, w: 136, fundo: 'amarelo' }),
          traco(
            [
              [10, 94],
              [630, 94],
            ],
            { e: 1.6, b: 'linha' },
          ),
          ...[0, 1, 2, 3].map((i) => {
            const x = 85 + i * 156
            return (
              ret(x - 72, 106, 144, 124, { c: 'papel', b: 'linha', e: 2, r: 10 }) +
              boneco(x, 112, 44) +
              [0, 1, 2].map((k) => moeda(x - 48 + k * 32, 178, '1', 14)).join('') +
              cinquenta(x + 48, 178, 14) +
              txt(x, 220, 'R$ 3,50', { t: 18, c: 'verde' })
            )
          }),
        ),
        depois: [
          'Os sucos dão 12 + 1,50 = **R$ 13,50**. Na divisão, R$ 3 para cada um são R$ 12, e sobram R$ 2. Eles viram 4 moedas de 50 centavos, uma para cada amigo. Cada um fica com **R$ 3,50**.',
        ],
      },
      {
        t: 'À vista ou em parcelas?',
        antes: [
          'Debinha viu um capacete de R$ 42 **à vista**, que é pagar tudo de uma vez. Ou 3 **parcelas** de R$ 15, uma por mês. **De que jeito ela paga menos?**',
        ],
        fig: desenho(
          640,
          150,
          'Uma barra de 42 reais, à vista. Embaixo, três parcelas de 15 reais, que juntas passam um pedacinho da primeira barra: 3 reais a mais',
          txt(20, 20, 'à vista', { t: 17, a: 'start' }),
          barra(20, 28, 38, [[42 * 12.6, 'R$ 42', 'verdeClaro']], { t: 19 }),
          txt(20, 92, '3 parcelas', { t: 17, a: 'start' }),
          barra(
            20,
            100,
            38,
            [0, 1, 2].map(() => [15 * 12.6, 'R$ 15', 'azulClaro']),
            { t: 19 },
          ),
          ret(20 + 42 * 12.6, 101, 3 * 12.6 - 1, 36, { c: 'coralClaro' }),
          traco(
            [
              [20 + 42 * 12.6, 68],
              [20 + 42 * 12.6, 138],
            ],
            { b: 'coral', e: 2.6, tracejado: true },
          ),
          txt(20 + 43.5 * 12.6, 160, 'R$ 3 a mais', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Some todas as parcelas: 15 + 15 + 15 = 45. São R$ 3 a mais. **À vista**, ela paga menos. E uma pergunta vem antes da conta: eu preciso mesmo disso? Debinha precisa, porque o capacete antigo quebrou.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o real que sobrou',
      quem: D,
      diz: 'R$ 5 para cada um. O real que sobrou vai para o cofrinho. Pronto!',
      fig: desenho(
        640,
        140,
        'Onze moedas de 1 real: 5 para Dedé, 5 para Debinha e uma no meio. A do meio vira duas moedas de 50 centavos, uma para cada lado',
        rosto(D, 34, 40, 24, 'azulClaro'),
        ...Array.from({ length: 5 }, (_, i) => moeda(82 + i * 38, 40, '1', 17)),
        rosto(B, 606, 40, 24, 'coralClaro'),
        ...Array.from({ length: 5 }, (_, i) => moeda(406 + i * 38, 40, '1', 17)),
        moeda(320, 28, '1', 21),
        seta(306, 54, 274, 84, { b: 'cinza' }),
        seta(334, 54, 366, 84, { b: 'cinza' }),
        cinquenta(262, 100, 17),
        cinquenta(378, 100, 17),
        etiqueta(152, 100, '5 + 0,50 = R$ 5,50', { t: 17, w: 174, fundo: 'azulClaro' }),
        etiqueta(488, 100, '5 + 0,50 = R$ 5,50', { t: 17, w: 174, fundo: 'coralClaro' }),
      ),
      p: [
        'Dedé e Debinha ganharam R$ 11 e vão dividir em partes iguais. O real que sobrou vira 2 moedas de 50 centavos: uma para cada um.',
        'Cada um fica com **R$ 5,50**. Confira juntando: 5,50 + 5,50 = 11. Não sobrou nada.',
      ],
    },
    lembre: 'O real que sobra vira centavos e ainda dá para repartir.',
    vez: [
      {
        p: 'Um pão de queijo custa R$ 2,50. Quanto custam 5 pães de queijo?',
        onde: 'Custam:',
        r: '5 × 2 = 10, e 5 × 50 centavos são R$ 2,50. Ao todo, 10 + 2,50 = **R$ 12,50**.',
      },
      {
        p: 'Reparta R$ 26 em partes iguais entre 4 amigos. Quanto fica com cada um?',
        fig: desenho(
          600,
          80,
          'Vinte e seis moedas de 1 real, em duas filas de 13',
          repetir(26, 13, 42, 38, (a, b) => moeda(a, b, '1', 16), 48, 20),
        ),
        onde: 'Cada um:',
        r: 'R$ 6 para cada um são R$ 24, e sobram R$ 2. Eles viram 4 moedas de 50 centavos. Cada um fica com **R$ 6,50**.',
      },
      {
        p: 'Um jogo custa R$ 50 à vista ou 4 parcelas de R$ 14. Dedé disse que as parcelas saem mais baratas. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** As 4 parcelas juntas dão 4 × 14 = R$ 56. São R$ 6 a mais que à vista. Dedé olhou uma parcela só.',
      },
    ],
    jogo: ['basico', 'Suco para todo mundo'],
  },
  {
    titulo: 'Por cento: uma parte de quê?',
    assunto: 'Por cento',
    ideia:
      'Por cento quer dizer **de cada cem**. 100% é o inteiro, 50% é a metade, e 25% é um quarto. Antes de calcular, pergunte: por cento de quê?',
    partes: [
      {
        t: 'Por cento é parte do inteiro',
        antes: [
          'O quebra-cabeça de Dedé e Debinha tem **400 peças**: isso é 100%. No aplicativo aparece: 50% montado. **Quantas peças são 50%? E 75%? E 10%?**',
        ],
        fig: desenho(
          640,
          220,
          'Três barras iguais de 400 peças. A primeira, em 2 partes de 200, com uma pintada: 50%. A segunda, em 4 partes de 100, com três pintadas: 75%. A terceira, em 10 partes de 40, com uma pintada: 10%',
          chave(90, 630, 32, '100% = 400 peças', { t: 17, acima: true, c: 'cinza' }),
          txt(74, 63, '50%', { t: 20, a: 'end' }),
          barra(
            90,
            38,
            38,
            [0, 1].map((i) => [270, '200', i ? 'papel' : 'amarelo']),
            { t: 18 },
          ),
          txt(74, 119, '75%', { t: 20, a: 'end' }),
          barra(
            90,
            94,
            38,
            [0, 1, 2, 3].map((i) => [135, '100', i < 3 ? 'amarelo' : 'papel']),
            { t: 18 },
          ),
          txt(74, 175, '10%', { t: 20, a: 'end' }),
          barra(
            90,
            150,
            38,
            Array.from({ length: 10 }, (_, i) => [54, '40', i ? 'papel' : 'amarelo']),
            { t: 18 },
          ),
        ),
        depois: [
          '50% é a metade: **200 peças**. 25% é um quarto: 100 peças. Então 75% são três quartos: **300 peças**. Para 10%, corte em 10 partes e pegue uma: **40 peças**.',
        ],
      },
      {
        t: 'O inteiro mudou',
        antes: [
          'A escola de Dedé tinha 500 tampinhas, e a coleção aumentou 20%. Depois, 25% das tampinhas foram para a reciclagem. **Esses 25% são de 500 ou da quantidade nova?**',
        ],
        fig: desenho(
          640,
          214,
          'Três barras. A primeira vale 500, em 10 partes de 50, com duas pintadas. A segunda vale 500 mais 100, que são 600. A terceira são os 600 em 4 partes de 150: uma sai e três ficam, que são 450',
          txt(8, 30, 'começo:', { t: 17, a: 'start' }),
          txt(8, 50, '500', { t: 17, a: 'start', c: 'cinza' }),
          colunas(118, 14, 420, 38, '50', 2),
          txt(8, 90, '+ 20%:', { t: 17, a: 'start' }),
          txt(8, 110, '600', { t: 17, a: 'start', c: 'cinza' }),
          barra(
            118,
            74,
            38,
            [
              [420, '500', 'azulClaro'],
              [84, '+ 100', 'amarelo'],
            ],
            { t: 18 },
          ),
          txt(8, 150, '− 25%:', { t: 17, a: 'start' }),
          txt(8, 170, '450', { t: 17, a: 'start', c: 'cinza' }),
          barra(
            118,
            134,
            38,
            Array.from({ length: 4 }, (_, i) => [126, '150', i < 3 ? 'verdeClaro' : 'coralClaro']),
            { t: 18 },
          ),
          chave(118, 496, 176, 'ficam 450', { t: 17, c: 'verde' }),
          txt(559, 194, 'saem', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Da nova. 10% de 500 são 50, e 20% são 100: agora são 600. Depois do aumento, **o inteiro é 600**. Um quarto de 600 são 150. Saem 150 e ficam **450 tampinhas**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: subiu e desceu igual?',
      quem: B,
      diz: 'O estojo de R$ 80 subiu 25% e desceu 25%: voltou a R$ 80!',
      fig: desenho(
        640,
        118,
        'Duas barras. Na primeira, 80 reais em 4 partes de 20, mais 20 do aumento, que dão 100. Na segunda, 100 reais em 4 partes de 25: uma sai e ficam 75',
        barra(
          40,
          8,
          38,
          Array.from({ length: 5 }, (_, i) => [
            84,
            i < 4 ? '20' : '+ 20',
            i < 4 ? 'azulClaro' : 'amarelo',
          ]),
          { t: 17 },
        ),
        txt(476, 34, 'foi para R$ 100', { t: 17, a: 'start' }),
        barra(
          40,
          68,
          38,
          Array.from({ length: 4 }, (_, i) => [
            105,
            i < 3 ? '25' : '− 25',
            i < 3 ? 'verdeClaro' : 'coralClaro',
          ]),
          { t: 17 },
        ),
        txt(476, 94, 'ficou em R$ 75', { t: 17, a: 'start', c: 'verde' }),
      ),
      p: [
        'O aumento é um quarto de 80: R$ 20. O preço foi para R$ 100, e o inteiro mudou.',
        'O desconto é um quarto de **100**: R$ 25. O estojo ficou por **R$ 75**. Um quarto de 100 é maior que um quarto de 80.',
      ],
    },
    lembre: 'Antes de cada conta, pergunte: qual é o inteiro agora?',
    vez: [
      {
        p: 'A barra toda vale 90 figurinhas. Quantas figurinhas vale a parte amarela?',
        fig: desenho(
          600,
          48,
          'Uma barra cortada em 10 colunas iguais, com 3 colunas amarelas',
          colunas(60, 4, 480, 40, '', 3),
        ),
        onde: 'Figurinhas:',
        r: 'Cada parte é 10%: 90 ÷ 10 = 9. São 3 partes amarelas, 30%: 9 + 9 + 9 = **27 figurinhas**.',
      },
      {
        p: 'Um pote tinha 200 botões e aumentou 10%. Depois, saíram 25% dos botões. Quantos ficaram?',
        onde: 'Botões:',
        r: '10% de 200 são 20: o pote foi para 220. Um quarto de 220 são 55. Ficaram 220 − 55 = **165 botões**.',
      },
      {
        p: 'Uma bicicleta custava R$ 300. O preço subiu 10% e depois desceu 10%. Ela voltou a custar R$ 300? Por quê?',
        linhas: 2,
        r: '**Não.** Ela subiu R$ 30 e foi para R$ 330. O desconto é de 10% de 330, que são R$ 33. Ela ficou por **R$ 297**.',
      },
    ],
    jogo: ['basico', 'Dez por cento, uma fatia fina'],
  },
  {
    titulo: 'Dobro, triplo e partes diferentes',
    assunto: 'Dobro e triplo',
    ideia:
      'O dobro são 2 barras iguais, e o triplo são 3. Para repartir, conte quantas barras iguais há ao todo. Só depois divida.',
    partes: [
      {
        t: 'Dobro e triplo em barras',
        antes: [
          'Na praia, Dedé achou **5 conchas**. Debinha achou o **dobro**. A prima deles achou o **triplo** do que Dedé achou. Uma barra vale as 5 conchas de Dedé. **Quantas conchas cada menina achou?**',
        ],
        fig: desenho(
          640,
          184,
          'Dedé tem 1 barra de 5 conchas. Debinha tem 2 barras iguais, que são 10. A prima tem 3 barras iguais, que são 15',
          ...(
            [
              ['Dedé', 1, 'azulClaro'],
              ['Debinha', 2, 'amareloClaro'],
              ['prima', 3, 'verdeClaro'],
            ] as const
          ).map(([nome, k, c], i) => {
            const y = 6 + i * 60
            return (
              txt(88, y + 30, nome, { t: 18, a: 'end' }) +
              barras(104, y, 150, 48, k, c, 5, concha) +
              etiqueta(104 + k * 150 + 36, y + 24, String(k * 5), { t: 22, w: 48, fundo: 'papel' })
            )
          }),
        ),
        depois: [
          'Debinha tem 5 + 5 = **10** conchas. A prima tem 5 + 5 + 5 = **15**. Dobro não é somar 2, e triplo não é somar 3. É pegar a **mesma quantidade** 2 ou 3 vezes.',
        ],
      },
      {
        t: 'Repartir quando um tem o dobro',
        antes: [
          'Na horta há **21 mudas** para plantar. Debinha vai plantar o **dobro** de Dedé. **Quantas mudas cada um planta?** Olhe as barras antes de fazer a conta.',
        ],
        fig: desenho(
          640,
          176,
          'Uma barra de Dedé e duas barras iguais de Debinha, com 7 mudas em cada uma. As 3 barras juntas são 21 mudas',
          ...(
            [
              ['Dedé', 1, 'azulClaro'],
              ['Debinha', 2, 'amareloClaro'],
            ] as const
          ).map(([nome, k, c], i) => {
            const y = 6 + i * 66
            return (
              txt(88, y + 32, nome, { t: 18, a: 'end' }) +
              barras(104, y, 180, 50, k, c, 7, muda) +
              etiqueta(104 + k * 180 + 38, y + 25, String(k * 7), { t: 22, w: 48, fundo: 'papel' })
            )
          }),
          txt(320, 158, '3 barras iguais: 21 ÷ 3 = 7 em cada uma', { t: 18, c: 'azul' }),
        ),
        depois: [
          'São 3 barras iguais ao todo, e cada uma vale 7. Dedé planta **7** mudas. Debinha planta 7 + 7 = **14**. Confira: 14 é o dobro de 7, e 7 + 14 = 21.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: metade e depois o dobro',
      quem: B,
      diz: 'Metade para cada um: 15 e 15. O dobro de 15 é 30: fico com 30!',
      fig: desenho(
        640,
        132,
        'À esquerda, 15 contas de Dedé e 30 de Debinha dão 45 contas, mais do que existem. À direita, 3 barras de 10: uma de Dedé e duas de Debinha, 30 contas',
        barra(40, 8, 34, [[15 * 7, '15', 'azulClaro']], { t: 18 }),
        barra(
          40,
          50,
          34,
          [
            [15 * 7, '15', 'amareloClaro'],
            [15 * 7, '15', 'amareloClaro'],
          ],
          { t: 18 },
        ),
        txt(145, 114, '15 + 30 = 45 contas', { t: 18, c: 'coral' }),
        errado(262, 108, 13),
        barra(400, 8, 34, [[10 * 7, '10', 'azulClaro']], { t: 18 }),
        barra(
          400,
          50,
          34,
          [
            [10 * 7, '10', 'amareloClaro'],
            [10 * 7, '10', 'amareloClaro'],
          ],
          { t: 18 },
        ),
        txt(470, 114, '10 + 20 = 30 contas', { t: 18, c: 'verde' }),
        certo(588, 108, 13),
        ...[8, 50].flatMap((y, i) => [
          rosto(i ? B : D, 16, y + 17, 15, i ? 'amareloClaro' : 'azulClaro'),
          rosto(i ? B : D, 376, y + 17, 15, i ? 'amareloClaro' : 'azulClaro'),
        ]),
      ),
      p: [
        'São 30 contas para 2 pulseiras, e a de Debinha leva o dobro de contas. Com 15 e 30, seriam 45, e só há 30.',
        'Comece pelas barras: 1 de Dedé e 2 de Debinha. 30 ÷ 3 = 10. Dedé fica com **10**, e Debinha, com **20**.',
      ],
    },
    lembre: 'Primeiro conte as barras iguais. Só depois reparta o total.',
    vez: [
      {
        p: 'Dedé tem 8 bolinhas. Debinha tem o triplo. Quantas bolinhas Debinha tem?',
        onde: 'Bolinhas:',
        r: 'O triplo são 3 barras de 8: 8 + 8 + 8 = **24 bolinhas**.',
      },
      {
        p: 'Reparta 36 adesivos. Debinha fica com o dobro de Dedé. Escreva quanto vale cada barra.',
        fig: desenho(
          600,
          96,
          'Uma barra vazia de Dedé e duas barras vazias, do mesmo tamanho, de Debinha',
          txt(120, 28, 'Dedé', { t: 18, a: 'end' }),
          barra(136, 2, 40, [[140, '', 'papel']]),
          txt(120, 78, 'Debinha', { t: 18, a: 'end' }),
          barra(136, 52, 40, [
            [140, '', 'papel'],
            [140, '', 'papel'],
          ]),
          txt(520, 54, '36 ao todo', { t: 18, c: 'azul' }),
        ),
        onde: 'Dedé e Debinha:',
        r: 'São 3 barras iguais: 36 ÷ 3 = 12. Dedé fica com **12** adesivos, e Debinha, com 12 + 12 = **24**.',
      },
      {
        p: 'São 40 cartas, e Debinha fica com o triplo de Dedé. Dedé disse: “Fico com 20, a metade”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** As partes são diferentes. São 1 barra de Dedé e 3 de Debinha: 40 ÷ 4 = 10. Dedé fica com **10**, e Debinha, com **30**.',
      },
    ],
    jogo: ['basico', 'O dobro do tesouro'],
  },
  {
    titulo: 'Receita para mais gente',
    assunto: 'Receitas e preços',
    ideia:
      'Primeiro, ache quanto vale para uma parte menor. Depois, multiplique. E pergunte sempre: se eu dobrar um, o outro dobra?',
    partes: [
      {
        t: 'Primeiro uma parte, depois todas',
        antes: [
          'Na feira, 4 pastéis custam **R$ 28**. Dedé e Debinha vão levar 7. **Quanto custam 7 pastéis?** Ajuda saber primeiro o preço de um.',
        ],
        fig: desenho(
          640,
          216,
          'Em cima, 4 pastéis por 28 reais: dividindo por 4, um pastel custa 7 reais. Embaixo, 7 pastéis em fila, com o total crescendo de 7 em 7 até 49',
          ...[0, 1, 2, 3].map((i) => pastel(44 + i * 64, 24)),
          chave(20, 260, 44, 'R$ 28', { t: 20 }),
          seta(288, 24, 388, 24, { b: 'cinza' }),
          txt(338, 14, '÷ 4', { t: 18, c: 'cinza' }),
          pastel(430, 24),
          etiqueta(520, 24, 'R$ 7', { t: 21, w: 84, fundo: 'amarelo' }),
          txt(8, 128, '7 pastéis: 7 × 7', { t: 17, a: 'start', c: 'cinza' }),
          ...Array.from(
            { length: 7 },
            (_, i) =>
              pastel(50 + i * 90, 160) +
              txt(50 + i * 90, 206, (i + 1) * 7, {
                t: i === 6 ? 24 : 20,
                c: i === 6 ? 'verde' : 'azul',
              }),
          ),
        ),
        depois: [
          'Divida para achar um: 28 ÷ 4 = 7. Cada pastel custa R$ 7. Depois, multiplique para chegar a sete: 7 × 7 = 49. Sete pastéis custam **R$ 49**.',
        ],
      },
      {
        t: 'Nem tudo cresce junto',
        antes: [
          'O coral de Debinha tem 5 pessoas e canta uma música de 3 minutos. No sábado, vão ser 10 pessoas. **A música vai levar 6 minutos?**',
        ],
        fig: desenho(
          640,
          184,
          'Com 5 pessoas, a música leva 3 minutos e são 5 garrafinhas. Com 10 pessoas, a música leva os mesmos 3 minutos e são 10 garrafinhas',
          txt(126, 16, 'pessoas', { t: 17, c: 'cinza' }),
          txt(336, 16, 'música', { t: 17, c: 'cinza' }),
          txt(526, 16, 'garrafinhas', { t: 17, c: 'cinza' }),
          ...[5, 10].flatMap((n, i) => {
            const y = 30 + i * 80
            return [
              ret(6, y - 4, 628, 70, { c: 'papel', b: 'linha', e: 2, r: 10 }),
              txt(30, y + 38, n, { t: 24, c: 'azul' }),
              ...Array.from({ length: n }, (_, k) => boneco(62 + k * 21, y + 8, 44)),
              etiqueta(336, y + 31, '3 minutos', { t: 18, w: 112, fundo: 'amareloClaro' }),
              txt(420, y + 38, n, { t: 24, c: 'azul' }),
              ...Array.from({ length: n }, (_, k) => garrafinha(450 + k * 18.5, y + 14, 36)),
            ]
          }),
        ),
        depois: [
          'Não: todos cantam **ao mesmo tempo**. São os mesmos 3 minutos. Já a água cresce: é uma garrafinha por pessoa, e 5 viram 10. Então, pergunte: se eu dobrar um, o outro dobra?',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somou em vez de multiplicar',
      quem: D,
      diz: 'São 4 limões para 8 copos. Para 10 copos, 2 a mais: 6 limões!',
      fig: desenho(
        640,
        120,
        'Quatro pares de copos, com um limão em cada par: é a receita. Mais um par de copos, com mais um limão',
        ...Array.from({ length: 5 }, (_, i) => {
          const x = 72 + i * 122 + (i === 4 ? 8 : 0)
          return (
            ret(x - 54, 4, 108, 84, { c: i === 4 ? 'amareloClaro' : 'papel', r: 10, ...LISO }) +
            limao(x, 20) +
            copo(x - 23, 38, 42, LIMAO) +
            copo(x + 23, 38, 42, LIMAO)
          )
        }),
        txt(255, 112, 'receita: 8 copos, 4 limões', { t: 17 }),
        txt(568, 112, 'mais 1 limão', { t: 17, c: '#8a6500' }),
      ),
      p: [
        'Com 6 limões, a limonada fica mais azeda. Olhe de perto: é **1 limão para cada 2 copos**.',
        'Dois copos a mais são só mais um par: 1 limão a mais. Dez copos pedem **5 limões**.',
      ],
    },
    lembre: 'Ache primeiro a parte menor. Depois veja quantas vezes ela cabe.',
    vez: [
      {
        p: 'Três cadernos iguais custam R$ 24. Quanto custam 5 cadernos?',
        onde: 'Custam:',
        r: 'Um caderno custa 24 ÷ 3 = R$ 8. Cinco cadernos custam 5 × 8 = **R$ 40**.',
      },
      {
        p: 'Nesta receita de panquecas, tudo cresce junto. Complete a tabela.',
        fig: desenho(
          600,
          106,
          'Tabela: 8 panquecas pedem 2 ovos e 6 colheres de farinha. Faltam os ovos e a farinha para 4 e para 20 panquecas',
          tabela(
            70,
            3,
            [190, 90, 90, 90],
            [
              ['panquecas', 8, 4, 20],
              ['ovos', 2, '', ''],
              ['colheres de farinha', 6, '', ''],
            ],
            { h: 33, t: 18, marca: (l, c) => (l && c > 1 ? 'amareloClaro' : null) },
          ),
        ),
        onde: 'Para 20:',
        r: '4 panquecas são a metade de 8: **1 ovo e 3 colheres**. 20 panquecas são 5 vezes 4: **5 ovos e 15 colheres**.',
      },
      {
        p: 'Uma camiseta seca no varal em 2 horas. Debinha pendura 4 camisetas iguais ao mesmo tempo. Em quanto tempo elas secam? Por quê?',
        linhas: 2,
        r: 'Em **2 horas**. Todas secam ao mesmo tempo. Mais camisetas não fazem o tempo crescer.',
      },
    ],
    jogo: ['basico', 'Duas claras, seis escuras'],
  },
]
