import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  circ,
  desenho,
  estrela,
  etiqueta,
  linhas,
  malha,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { angulo, fatia, type Ponto, plano, quadro, regular, solucao } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const

/** As cores da fita de LED, na ordem do bloco, com a cor do número que fica legível em cima. */
const LED: [Cor, Cor][] = [
  ['azul', 'papel'],
  ['verde', 'papel'],
  ['roxo', 'papel'],
  ['amarelo', 'noite'],
]
/** Um bloco da fita: quatro luzes a partir do segundo `n`. As que ainda não acenderam ficam vazias. */
const blocoLed = (x: number, y: number, n: number, nome: string, acesas = 4) =>
  ret(x, y, 190, 50, { c: 'papel', b: 'cinza', e: 2, r: 14 }) +
  txt(x + 95, y - 9, nome, { t: 16, c: 'cinza' }) +
  LED.map(([c, l], i) =>
    i < acesas
      ? circ(x + 26 + i * 46, y + 25, 19, { c, b: 'noite', e: 2 }) +
        txt(x + 26 + i * 46, y + 31, n + i, { t: 18, c: l })
      : circ(x + 26 + i * 46, y + 25, 19, { b: 'linha', e: 2, tracejado: true }),
  ).join('')

/** O quadrado de `n` por `n` desenhado no lado que vai de `p` a `q`, para fora, com a área escrita no meio. */
const noLado = (p: Ponto, q: Ponto, n: number, c: Cor) => {
  const u: Ponto = [(q[0] - p[0]) / n, (q[1] - p[1]) / n]
  const em = (a: number, b: number): Ponto => [
    p[0] + a * u[0] + b * u[1],
    p[1] + a * u[1] - b * u[0],
  ]
  const [mx, my] = em(n / 2, n / 2)
  return (
    poli([em(0, 0), em(n, 0), em(n, n), em(0, n)], { c, b: 'noite', e: 2 }) +
    Array.from({ length: n - 1 }, (_, i) => i + 1)
      .map(
        (i) =>
          traco([em(i, 0), em(i, n)], { e: 1, b: 'cinza' }) +
          traco([em(0, i), em(n, i)], { e: 1, b: 'cinza' }),
      )
      .join('') +
    circ(mx, my, 17, { c: 'papel', b: 'noite', e: 2 }) +
    txt(mx, my + 7, n * n, { t: 19 })
  )
}

/** Número que fica sobre a malha: um fundo liso esconde as linhas dela atrás do texto. */
const naMalha = (x: number, y: number, s: number, t: number, c: Cor) => {
  const w = String(s).length * t * 0.6 + 4
  return (
    ret(x - w / 2, y - t * 0.45, w, t * 0.9, { c: 'fundo', r: 3 }) +
    txt(x, y + t * 0.36, s, { t, c })
  )
}

/** O centro do círculo que cabe num triângulo: o melhor lugar para escrever um número nele. */
const meio = (a: Ponto, b: Ponto, c: Ponto): Ponto => {
  const d = (p: Ponto, q: Ponto) => Math.hypot(p[0] - q[0], p[1] - q[1])
  const [i, j, k] = [d(b, c), d(a, c), d(a, b)]
  const s = i + j + k
  return [(i * a[0] + j * b[0] + k * c[0]) / s, (i * a[1] + j * b[1] + k * c[1]) / s]
}
/** Todas as diagonais de um polígono. */
const diagonais = (v: Ponto[]) =>
  v.flatMap((p, i) => v.slice(i + 2, i ? undefined : -1).map((q) => [p, q]))

/** Malha recortada: `dentro` diz quais casas existem. A borda é traçada lado por lado. */
const recorte = (
  x: number,
  y: number,
  cols: number,
  lins: number,
  l: number,
  dentro: (c: number, r: number) => boolean,
  corDoLado: (c: number, r: number, de: 'c' | 'b' | 'e' | 'd') => Cor = () => 'azul',
) => {
  const existe = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < lins && dentro(c, r)
  const casas = Array.from({ length: cols * lins }, (_, i): [number, number] => [
    i % cols,
    Math.floor(i / cols),
  ]).filter(([c, r]) => existe(c, r))
  const lados = casas.flatMap(([c, r]) => {
    const [a, b] = [x + c * l, y + r * l]
    const todos: [boolean, 'c' | 'b' | 'e' | 'd', Ponto, Ponto][] = [
      [existe(c, r - 1), 'c', [a, b], [a + l, b]],
      [existe(c, r + 1), 'b', [a, b + l], [a + l, b + l]],
      [existe(c - 1, r), 'e', [a, b], [a, b + l]],
      [existe(c + 1, r), 'd', [a + l, b], [a + l, b + l]],
    ]
    return todos.filter(([vizinha]) => !vizinha).map(([, s, p, q]) => ({ c, r, s, p, q }))
  })
  return {
    area: casas.length,
    contorno: lados.length,
    svg:
      casas
        .map(([c, r]) => ret(x + c * l, y + r * l, l, l, { c: 'azulClaro', b: 'papel', e: 1.5 }))
        .join('') +
      lados.map((s) => traco([s.p, s.q], { e: 5, b: corDoLado(s.c, s.r, s.s) })).join(''),
  }
}
const palco = recorte(20, 28, 8, 6, 27, () => true)
/** O recorte da escada: duas colunas do meio, nas duas fileiras da frente. */
const naEscada = (c: number, r: number) => c > 2 && c < 5 && r > 3
const comEscada = recorte(
  390,
  28,
  8,
  6,
  27,
  (c, r) => !naEscada(c, r),
  (c, r, de) =>
    (r > 3 && ((c === 2 && de === 'd') || (c === 5 && de === 'e'))) ||
    (r === 3 && c > 2 && c < 5 && de === 'b')
      ? 'coral'
      : 'azul',
)
const quarto = (x: number, y: number) => recorte(x, y, 9, 5, 27, (c, r) => !(c > 4 && r < 2))

const octogono = (x: number, y: number) => regular(x, y, 98, 8, 22.5)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Do desenho à generalização',
    assunto: 'Padrões',
    ideia:
      'Quando um padrão se repete, ache o **bloco**. Depois divida a posição pelo tamanho do bloco e olhe a **sobra**: ela diz o lugar dentro dele.',
    partes: [
      {
        t: 'A cor do segundo 50',
        antes: [
          'A fita de LED de Dedé troca de cor a cada segundo, sempre nesta ordem: azul, verde, roxo e amarelo. **Que cor vai estar acesa no segundo 50?**',
        ],
        fig: desenho(
          640,
          236,
          'Os blocos de quatro luzes: 1 a 4, 5 a 8, 9 a 12 e, bem depois, 45 a 48. O bloco 13 começa no 49, e o 50 é a segunda luz dele. Embaixo, 50 = 12 × 4 + 2',
          ...[1, 2, 3].map((b) => blocoLed(16 + (b - 1) * 206, 24, b * 4 - 3, `bloco ${b}`)),
          txt(110, 142, '…', { t: 34, c: 'cinza' }),
          blocoLed(222, 108, 45, 'bloco 12'),
          blocoLed(428, 108, 49, 'bloco 13', 2),
          seta(500, 186, 500, 162, { b: 'coral' }),
          txt(516, 184, 'verde', { t: 18, a: 'start', c: 'coral' }),
          ...(
            [
              ['50', 'segundo'],
              ['=', ''],
              ['12', 'blocos'],
              ['×', ''],
              ['4', 'cores'],
              ['+', ''],
              ['2', 'sobra'],
            ] as const
          ).map(
            ([s, r], i) =>
              txt(50 + i * 62, 210, s, { t: 26, c: r === 'sobra' ? 'coral' : 'noite' }) +
              (r ? txt(50 + i * 62, 233, r, { t: 16, c: 'cinza' }) : ''),
          ),
        ),
        depois: [
          'Os blocos fecham no 4, no 8, no 12… e o bloco 12 fecha no 48. Sobram **2** segundos: é a segunda cor do bloco, o **verde**. Quem decide é a sobra, e não o 50 ser um número redondo.',
        ],
      },
      {
        t: 'Quando não sobra nada',
        antes: [
          'No ônibus da excursão, 5 músicas se repetem, sempre na mesma ordem. A viagem dura 35 músicas. **Qual delas toca por último?**',
        ],
        fig: desenho(
          640,
          190,
          'Tabela com as músicas 1 a 5 nas colunas e as posições 1 a 35 nas linhas. A última coluna tem 5, 10 e 35',
          tabela(
            10,
            4,
            [80, 80, 80, 80, 80],
            [
              ['música 1', 'música 2', 'música 3', 'música 4', 'música 5'],
              [1, 2, 3, 4, 5],
              [6, 7, 8, 9, 10],
              ['…', '…', '…', '…', '…'],
              [31, 32, 33, 34, 35],
            ],
            {
              h: 37,
              t: 17,
              marca: (l, c) =>
                l === 4 && c === 4 ? 'amarelo' : l && c === 4 ? 'amareloClaro' : null,
            },
          ),
          txt(434, 58, '35 = 7 × 5 + 0', { t: 24, a: 'start' }),
          ...linhas(434, 94, ['7 blocos inteiros,', 'e não sobra nada:', 'o bloco fechou.'], {
            t: 18,
            a: 'start',
            p: 700,
          }),
        ),
        depois: [
          'Cada múltiplo de 5 fecha um bloco. Como 35 = 7 × 5, toca a última do bloco: a **música 5**. Sobra zero não é “música zero”. Quer dizer **bloco completo**, e a posição é a última dele.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: par não decide',
      quem: D,
      diz: 'O dia 2 foi de defesa. O dia 28 também é par: vai ser defesa!',
      fig: desenho(
        640,
        184,
        'Os dias em colunas de saque, defesa e ataque: 1, 2, 3; 4, 5, 6; e assim até 25, 26, 27; o 28 cai no saque',
        tabela(
          60,
          2,
          [92, 92, 92],
          [
            ['saque', 'defesa', 'ataque'],
            [1, 2, 3],
            [4, 5, 6],
            ['…', '…', '…'],
            [25, 26, 27],
            [28, '', ''],
          ],
          {
            h: 30,
            t: 18,
            marca: (l, c) => (l === 5 && !c ? 'verdeClaro' : l === 2 && !c ? 'amarelo' : null),
          },
        ),
        txt(376, 84, 'o 4 é par, e é saque', { t: 18, a: 'start' }),
        txt(376, 142, '28 = 9 × 3 + 1', { t: 20, a: 'start' }),
        txt(376, 170, 'sobra 1: o primeiro do bloco', { t: 18, a: 'start' }),
      ),
      p: [
        'O bloco tem **3** treinos: saque, defesa e ataque. Par ou ímpar só decide em bloco de 2. O dia 27 fecha 9 blocos, e o 28 abre outro: **saque**.',
        'O dia 4 é par e também foi de saque: um contraexemplo.',
      ],
    },
    lembre: 'Divida pelo tamanho do bloco. Sobra 0 é o último lugar do bloco.',
    vez: [
      {
        p: 'A fila repete um bloco de 5 figuras. Que figura está na posição 43?',
        fig: desenho(
          600,
          66,
          'Dez figuras numeradas: quadrado, quadrado, círculo, estrela, triângulo, e de novo as mesmas cinco',
          ...Array.from({ length: 10 }, (_, i) => {
            const x = 30 + i * 58
            const f = i % 5
            const o = { c: 'azulClaro', b: 'noite', e: 2 } as const
            return (
              (f < 2
                ? ret(x - 15, 4, 30, 30, o)
                : f === 2
                  ? circ(x, 19, 16, o)
                  : f === 3
                    ? estrela(x, 20, 18, 'azulClaro')
                    : poli(
                        [
                          [x, 3],
                          [x + 18, 34],
                          [x - 18, 34],
                        ],
                        o,
                      )) + txt(x, 58, i + 1, { t: 17 })
            )
          }),
        ),
        onde: 'Figura:',
        r: '43 = 8 × 5 + 3. Depois de 8 blocos inteiros, é a terceira figura do bloco: o **círculo**.',
      },
      {
        p: 'Hoje é quarta-feira. Que dia da semana será daqui a 100 dias?',
        onde: 'Dia:',
        r: 'A semana é um bloco de 7 dias: 100 = 14 × 7 + 2. São 14 semanas inteiras e mais 2 dias: **sexta-feira**.',
      },
      {
        p: 'As letras se repetem: A, B, C, A, B, C… Debinha diz que as posições 30, 60 e 90 têm a mesma letra. Ela está certa? Que letra é? Explique.',
        linhas: 2,
        r: '**Sim, é a letra C.** O bloco tem 3 letras, e 30, 60 e 90 são múltiplos de 3. Não sobra nada: as três posições fecham um bloco.',
      },
    ],
    jogo: ['basico', 'As contas verdes do colar'],
  },
  {
    titulo: 'Pontos e movimentos no plano',
    assunto: 'Coordenadas',
    ideia:
      'No ponto **(3, 4)**, o primeiro número diz quanto andar para a direita, e o segundo, quanto subir. Ir reto é mais curto que andar pelas linhas.',
    partes: [
      {
        t: 'O voo do drone',
        antes: [
          'O drone de Debinha sai da base, no ponto (0, 0), e vai até a casa, no ponto (3, 4). Um robô iria pelas linhas: 3 + 4 = 7 quadrados. **E o drone, que voa reto?**',
        ],
        fig: (() => {
          const g = plano(40, 26, 42, [0, 0], [3, 4])
          const u = 20
          const [a, b, c]: Ponto[] = [
            [420, 162],
            [420 + 3 * u, 162],
            [420 + 3 * u, 162 - 4 * u],
          ]
          return desenho(
            640,
            230,
            'À esquerda, a malha com o caminho do robô, 3 para a direita e 4 para cima, e a reta do drone, com 5. À direita, quadrados de 9, 16 e 25 nos lados do mesmo triângulo',
            g.svg,
            g.linha(
              [
                [0, 0],
                [3, 0],
                [3, 4],
              ],
              { b: 'coral', e: 5 },
            ),
            g.linha(
              [
                [0, 0],
                [3, 4],
              ],
              { b: 'azul', e: 5 },
            ),
            g.ponto(0, 0, ''),
            g.ponto(3, 4, 'casa (3, 4)', 'coral', 12, 5),
            txt(g.em(1.5, 0)[0], g.em(0, 0)[1] - 9, '3', { t: 20, c: 'coral' }),
            txt(g.em(3, 0)[0] + 13, g.em(0, 2.5)[1] + 7, '4', { t: 20, c: 'coral' }),
            naMalha(g.em(1.875, 0)[0] - 21, g.em(0, 2.5)[1], 5, 22, 'azul'),
            noLado(b, a, 3, 'coralClaro'),
            noLado(c, b, 4, 'coralClaro'),
            noLado(a, c, 5, 'azulClaro'),
            poli([a, b, c], { c: 'amarelo', b: 'noite', e: 2.5 }),
            txt(570, 214, '9 + 16 = 25', { t: 20 }),
          )
        })(),
        depois: [
          'Medido com um barbante, o voo tem **5** quadrados. Agora desenhe um quadrado em cada lado: 9 + 16 = 25, e 25 é 5 × 5. Isso funciona em **todo triângulo com um canto reto**.',
        ],
      },
      {
        t: 'O mesmo triângulo, maior',
        antes: [
          'No jogo de Dedé, um dragão voa reto do castelo, no ponto (0, 0), até a torre, no ponto (6, 8). **Quantos quadrados tem esse voo?**',
        ],
        fig: (() => {
          const g = plano(34, 26, 22, [0, 0], [6, 8])
          return desenho(
            640,
            226,
            'Na malha, o triângulo pequeno de lados 3, 4 e 5 dentro do grande, de lados 6, 8 e 10. Ao lado, as contas de Debinha e de Dedé',
            g.svg,
            g.area(
              [
                [0, 0],
                [6, 0],
                [6, 8],
              ],
              { c: 'amareloClaro' },
            ),
            g.area([
              [0, 0],
              [3, 0],
              [3, 4],
            ]),
            g.ponto(0, 0, ''),
            g.ponto(6, 8, 'torre (6, 8)', 'coral', 11, 4),
            txt(g.em(3, 0)[0] + 10, g.em(0, 2.5)[1] + 6, '4', { t: 17 }),
            txt(g.em(1.8, 0)[0], g.em(0, 0)[1] - 5, '3', { t: 17 }),
            naMalha(g.em(1.875, 0)[0] - 17, g.em(0, 2.5)[1], 5, 17, 'azul'),
            txt(g.em(4.6, 0)[0], g.em(0, 0)[1] - 5, '6', { t: 19 }),
            txt(g.em(6, 0)[0] + 11, g.em(0, 4.5)[1] + 6, '8', { t: 19 }),
            naMalha(g.em(4.125, 0)[0] - 23, g.em(0, 5.5)[1], 10, 19, 'azul'),
            quadro(300, 34, 330, ['Debinha: 6 × 6 + 8 × 8', '36 + 64 = 100, e 100 = 10 × 10'], {
              t: 18,
              fundo: 'papel',
            }),
            quadro(300, 122, 330, ['Dedé: 3, 4 e 5 viram 6, 8 e 10', 'tudo × 2'], {
              t: 18,
              fundo: 'amareloClaro',
            }),
          )
        })(),
        depois: [
          'Os dois acharam **10**. O jeito de Debinha serve para qualquer triângulo com um canto reto. O de Dedé é um atalho: só vale quando um triângulo é a **ampliação** do outro.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a vareta da pipa grande',
      quem: B,
      diz: 'Dobrei a pipa, e a área fica 4 vezes maior. A vareta também: 2 metros!',
      fig: desenho(
        640,
        170,
        'Pipa pequena com vareta de 50 centímetros. Na pipa de tamanho dobrado cabem quatro das pequenas, e a vareta tem 100 centímetros',
        ret(90, 36, 48, 64, { c: 'amareloClaro', b: 'noite', e: 2.5 }),
        traco(
          [
            [90, 100],
            [138, 36],
          ],
          { e: 5, b: 'coral' },
        ),
        txt(150, 74, '50 cm', { t: 18, a: 'start', c: 'coral' }),
        ret(330, 4, 96, 128, { c: 'amareloClaro', b: 'noite', e: 2.5 }),
        traco(
          [
            [378, 4],
            [378, 132],
          ],
          { e: 2, b: 'cinza', tracejado: true },
        ),
        traco(
          [
            [330, 68],
            [426, 68],
          ],
          { e: 2, b: 'cinza', tracejado: true },
        ),
        traco(
          [
            [330, 132],
            [426, 4],
          ],
          { e: 5, b: 'coral' },
        ),
        circ(378, 68, 6, { c: 'noite' }),
        txt(440, 48, '50 + 50 = 100 cm', { t: 18, a: 'start', c: 'coral' }),
        txt(440, 104, 'cabem 4 pequenas', { t: 18, a: 'start' }),
      ),
      p: [
        'Numa ampliação, **todo comprimento dobra junto**: a largura, a altura e a vareta de canto a canto. A vareta nova mede 100 cm, que é **1 metro**.',
        'Quem fica 4 vezes maior é o papel, porque ele cobre uma área.',
      ],
    },
    lembre: 'Tudo dobrou de tamanho? Comprimento × 2, área × 4.',
    vez: [
      {
        p: 'Marque A (1, 1) e B (5, 4). De A até B, quantos quadrados tem o caminho mais curto pelas linhas? E o caminho em linha reta?',
        fig: (() => {
          const g = plano(200, 18, 21, [0, 0], [9, 4])
          return desenho(
            600,
            126,
            'Malha de 0 a 9 para a direita e de 0 a 4 para cima, vazia',
            g.svg,
          )
        })(),
        onde: 'Pelas linhas e em reta:',
        r: 'São 4 para a direita e 3 para cima: **7 quadrados** pelas linhas. Em reta, 16 + 9 = 25, que é 5 × 5: **5 quadrados**.',
      },
      {
        p: 'A escada dos bombeiros encosta na parede a 12 m de altura. O pé dela fica a 9 m da parede. Quantos metros tem a escada?',
        onde: 'Metros:',
        r: 'É o triângulo de lados 3, 4 e 5 com tudo vezes 3: 9, 12 e **15 metros**. Confira: 81 + 144 = 225, que é 15 × 15.',
      },
      {
        p: 'Um cartaz de 20 cm por 30 cm é ampliado para 60 cm por 90 cm. O contorno fica quantas vezes maior? E a área? Explique.',
        linhas: 2,
        r: 'Cada lado foi multiplicado por 3, e o contorno também: **3 vezes**. No cartaz grande cabem 3 fileiras de 3 cartazes pequenos: a área fica **9 vezes** maior.',
      },
    ],
    jogo: ['basico', 'Falta um canto do retângulo'],
  },
  {
    titulo: 'Relações geométricas que explicam a figura',
    assunto: 'Ângulos',
    ideia:
      'Os três ângulos de um triângulo somam sempre **180°**. Corte uma figura em triângulos, a partir de um canto só, e você descobre a soma dos ângulos dela.',
    partes: [
      {
        t: 'Medir ou provar',
        antes: [
          'O escudo do time de Debinha tem 4 lados e 4 cantos diferentes. Dedé mediu os cantos com o transferidor e somou 362°. **É essa a soma exata?**',
        ],
        fig: (() => {
          const tri: Ponto[] = [
            [16, 150],
            [176, 150],
            [66, 30],
          ]
          const cores: Cor[] = ['amarelo', 'coralClaro', 'verdeClaro']
          const g = (v: Ponto, p: Ponto, q: Ponto) => {
            const a = Math.atan2(p[1] - v[1], p[0] - v[0]) - Math.atan2(q[1] - v[1], q[0] - v[0])
            const d = Math.abs((a * 180) / Math.PI)
            return d > 180 ? 360 - d : d
          }
          const [p, q, r] = tri as [Ponto, Ponto, Ponto]
          const graus = [g(p, q, r), g(r, p, q), g(q, p, r)]
          const ordem = [0, 2, 1]
          let i = -90
          const [a, b, c, d]: Ponto[] = [
            [400, 158],
            [600, 128],
            [560, 18],
            [424, 42],
          ]
          return desenho(
            640,
            206,
            'Os três cantos de um triângulo, postos lado a lado, formam uma linha reta de 180 graus. Ao lado, o escudo cortado por uma diagonal em dois triângulos de 180 graus',
            poli(tri, { c: 'papel', b: 'noite', e: 2.5 }),
            angulo(p, q, r, '', { r: 30, fundo: cores[0], c: 'noite' }),
            angulo(q, p, r, '', { r: 30, fundo: cores[1], c: 'noite' }),
            angulo(r, p, q, '', { r: 30, fundo: cores[2], c: 'noite' }),
            ...graus.map((v, k) => {
              const s = fatia(272, 150, 38, i, i + v, { c: cores[ordem[k]!], b: 'noite', e: 2 })
              i += v
              return s
            }),
            traco(
              [
                [214, 150],
                [330, 150],
              ],
              { e: 3 },
            ),
            txt(272, 100, '180°', { t: 20 }),
            txt(172, 192, 'os 3 cantos formam uma reta', { t: 17 }),
            poli([a!, b!, c!], { c: 'azulClaro', b: 'noite', e: 2.5 }),
            poli([a!, c!, d!], { c: 'amareloClaro', b: 'noite', e: 2.5 }),
            traco([a!, c!], { e: 5, b: 'coral' }),
            txt(532, 112, '180°', { t: 20 }),
            txt(452, 74, '180°', { t: 20 }),
            txt(500, 192, '180° + 180° = 360°', { t: 18 }),
          )
        })(),
        depois: [
          'A diagonal corta o escudo em 2 triângulos, e os cantos deles formam os 4 cantos do escudo: **360°**. Toda medida tem um errinho de leitura: medir chega perto, e a diagonal **prova**.',
        ],
      },
      {
        t: 'De um canto só',
        antes: [
          'A placa de pare tem 8 lados. Debinha traçou diagonais de todos os cantos e perdeu a conta. Dedé usou **um canto só**. **Quanto somam os 8 ângulos?**',
        ],
        fig: (() => {
          const e = octogono(150, 100)
          const f = octogono(480, 100)
          return desenho(
            640,
            226,
            'Dois octógonos. No primeiro, todas as diagonais se cruzam. No segundo, as diagonais de um canto só formam seis triângulos numerados',
            poli(e, { c: 'papel', b: 'noite', e: 3 }),
            ...diagonais(e).map((d) => traco(d as Ponto[], { e: 1.6, b: 'cinza' })),
            txt(150, 222, 'de todos: um emaranhado', { t: 17 }),
            ...[1, 2, 3, 4, 5, 6].map((i) => {
              const t: [Ponto, Ponto, Ponto] = [f[0]!, f[i]!, f[i + 1]!]
              const [x, y] = meio(...t)
              return (
                poli(t, { c: i % 2 ? 'azulClaro' : 'papel', b: 'noite', e: 2.5 }) +
                txt(x, y + 6, i, { t: 17 })
              )
            }),
            circ(f[0]![0], f[0]![1], 9, { c: 'amarelo', b: 'noite', e: 2 }),
            txt(480, 222, 'de um canto só: 6 triângulos', { t: 17 }),
          )
        })(),
        depois: [
          'Os 6 triângulos de um canto só ficam lado a lado, e os cantos deles formam os da placa: 6 × 180° = **1 080°**. No emaranhado, há ângulos no meio, onde não existe canto.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a volta do meio',
      quem: D,
      diz: 'Do centro saem 10 triângulos: os cantos somam 10 × 180° = 1 800°!',
      fig: (() => {
        const v = regular(120, 68, 66, 10, 18)
        return desenho(
          640,
          168,
          'Piso de dez lados com dez triângulos que se encontram no centro. No meio, uma volta de 360 graus',
          ...v.map((p, i) =>
            poli([[120, 68], p, v[(i + 1) % 10]!], {
              c: i % 2 ? 'papel' : 'azulClaro',
              b: 'noite',
              e: 2,
            }),
          ),
          circ(120, 68, 20, { b: 'coral', e: 5 }),
          seta(262, 68, 150, 68, { b: 'coral' }),
          txt(268, 62, 'a volta', { t: 17, a: 'start', c: 'coral' }),
          txt(268, 84, 'do meio', { t: 17, a: 'start', c: 'coral' }),
          solucao(
            346,
            16,
            284,
            ['10 × 180° = 1 800°', 'No meio, uma volta: 360°', '1 800° − 360° = 1 440°'],
            { t: 18 },
          ),
        )
      })(),
      p: [
        'O piso do coreto tem 10 lados, e o centro não é canto dele. As pontas do meio somam uma volta inteira, **360°**, que não faz parte da conta.',
        'Tirando a volta, ficam **1 440°**. De um canto só, 8 triângulos dão o mesmo: 8 × 180°.',
      ],
    },
    lembre: 'De um canto só: conte os triângulos e multiplique por 180°.',
    vez: [
      {
        p: 'Trace as diagonais que saem do canto A. Quantos triângulos aparecem? Quanto somam os 6 ângulos da figura?',
        fig: (() => {
          const v: Ponto[] = [
            [204, 60],
            [258, 8],
            [350, 4],
            [414, 42],
            [384, 92],
            [268, 98],
          ]
          return desenho(
            600,
            124,
            'Figura de seis lados, com um canto marcado com a letra A',
            poli(v, { c: 'azulClaro', b: 'noite', e: 3 }),
            circ(204, 60, 7, { c: 'coral', b: 'noite', e: 2 }),
            txt(188, 68, 'A', { t: 20, a: 'end' }),
          )
        })(),
        onde: 'Triângulos e soma:',
        r: 'Aparecem **4 triângulos**. A soma é **4 × 180° = 720°**.',
      },
      {
        p: 'Três ângulos de uma figura de 4 lados medem 90°, 75° e 110°. Quanto mede o outro?',
        onde: 'Ângulo:',
        r: 'Os quatro somam 360°. Os três dados somam 90° + 75° + 110° = 275°. Falta 360° − 275° = **85°**.',
      },
      {
        p: 'Uma placa tem 12 lados iguais. Quantos triângulos saem de um canto só? Por que são sempre 2 a menos que o número de lados?',
        linhas: 2,
        r: 'Saem **10 triângulos**. Cada triângulo usa um lado da placa como base. Só os 2 lados que tocam o canto escolhido não servem de base: 12 − 2 = 10.',
      },
    ],
    jogo: ['intermediario', 'Cada ângulo do hexágono'],
  },
  {
    titulo: 'Área e perímetro são perguntas diferentes',
    assunto: 'Área e contorno',
    ideia:
      'A **área** conta o que cabe por dentro. O **perímetro**, ou contorno, mede a borda. São perguntas diferentes: uma pode diminuir enquanto a outra aumenta.',
    partes: [
      {
        t: 'Menos palco, mais fita',
        antes: [
          'O palco tem 8 placas por 6, com uma fita de LED em toda a borda. A escada vai ficar num recorte de 2 por 2, no meio da frente. **O palco perde placas. A fita também diminui?**',
        ],
        fig: desenho(
          640,
          236,
          'O palco inteiro, com área 48 e contorno 28. O palco com o recorte da escada, com área 44 e contorno 32: dois lados saem da frente e seis entram no recorte',
          txt(128, 16, 'sem a escada', { t: 17 }),
          palco.svg,
          txt(128, 216, `placas: 8 × 6 = ${palco.area}`, { t: 17 }),
          txt(128, 238, `lados na borda: ${palco.contorno}`, { t: 17, c: 'azul' }),
          txt(498, 16, 'com a escada', { t: 17 }),
          comEscada.svg,
          traco(
            [
              [474, 190],
              [522, 190],
            ],
            { e: 3, b: 'cinza', tracejado: true },
          ),
          txt(481, 170, '2', { t: 18, c: 'coral' }),
          txt(498, 158, '2', { t: 18, c: 'coral' }),
          txt(515, 170, '2', { t: 18, c: 'coral' }),
          txt(498, 216, `placas: 48 − 4 = ${comEscada.area}`, { t: 17 }),
          txt(498, 238, `lados na borda: 28 − 2 + 6 = ${comEscada.contorno}`, {
            t: 17,
            c: 'coral',
          }),
          seta(268, 109, 356, 109, { b: 'noite' }),
        ),
        depois: [
          'A área diminuiu: de 48 para **44** placas. Mas a borda perdeu 2 lados na frente e ganhou 6 em volta do recorte. A fita **aumentou** de 28 para **32** lados de placa.',
        ],
      },
      {
        t: 'Dividir ou completar',
        antes: [
          'O quarto de Dedé é um retângulo de 9 placas por 5, sem um canto de 4 por 2, onde fica o armário. **Quantas placas cobrem o piso?**',
        ],
        fig: desenho(
          640,
          190,
          'O piso em L duas vezes. Dedé cortou em dois retângulos, de 10 e de 27 placas. Debinha completou o retângulo de 45 e tirou 8',
          quarto(30, 24).svg,
          traco(
            [
              [30, 78],
              [165, 78],
            ],
            { e: 5, b: 'coral' },
          ),
          etiqueta(97, 51, '5 × 2 = 10', { t: 17, fundo: 'papel' }),
          etiqueta(151, 119, '9 × 3 = 27', { t: 17, fundo: 'papel' }),
          txt(151, 184, 'Dedé: 10 + 27 = 37', { t: 19 }),
          quarto(367, 24).svg,
          malha(502, 24, 4, 2, 27, () => 'coralClaro'),
          etiqueta(556, 51, '4 × 2 = 8', { t: 17, fundo: 'papel', w: 94 }),
          etiqueta(470, 119, '9 × 5 = 45', { t: 17, fundo: 'papel' }),
          txt(488, 184, 'Debinha: 45 − 8 = 37', { t: 19 }),
        ),
        depois: [
          'Os dois jeitos dão **37 placas**, e um confere o outro. Completar e tirar é mais rápido quando falta um retângulo só. Dividir ajuda quando não há o que completar.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a borda que muda de lugar',
      quem: B,
      diz: 'A borda tinha 180 cm. O canto que tirei tinha 40. Ficaram 140 cm!',
      fig: desenho(
        640,
        170,
        'Placa de 50 por 40 centímetros sem um canto de 10 por 10. Dois trechos de 10 saem de fora, e dois trechos de 10 aparecem no recorte',
        poli(
          [
            [130, 6],
            [258, 6],
            [258, 38],
            [290, 38],
            [290, 134],
            [130, 134],
          ],
          { c: 'madeiraClara', b: 'azul', e: 5 },
        ),
        traco(
          [
            [258, 6],
            [290, 6],
            [290, 38],
          ],
          { e: 3, b: 'cinza', tracejado: true },
        ),
        traco(
          [
            [258, 6],
            [258, 38],
            [290, 38],
          ],
          { e: 6, b: 'coral' },
        ),
        txt(118, 76, '40 cm', { t: 17, a: 'end' }),
        txt(210, 124, '50 cm', { t: 17 }),
        txt(249, 28, '10', { t: 17, c: '#a83324', a: 'end' }),
        txt(274, 58, '10', { t: 17, c: '#a83324' }),
        txt(350, 30, 'saem 10 + 10 cm', { t: 18, a: 'start', c: 'cinza' }),
        txt(350, 64, 'entram 10 + 10 cm', { t: 18, a: 'start', c: 'coral' }),
        txt(350, 108, 'a borda: 180 − 20 + 20 = 180 cm', { t: 18, a: 'start' }),
      ),
      p: [
        'Quando o canto do quadro de cortiça sai, dois trechos da borda somem, e dois do mesmo tamanho aparecem. A borda só **muda de lugar**: continua com **180 cm**.',
        'Quem diminuiu foi a área: 10 × 10 = 100 cm^{2} a menos.',
      ],
    },
    lembre: 'Área: o que cabe por dentro. Contorno: a volta toda pela borda.',
    vez: [
      {
        p: 'Qual é a área da figura, em quadradinhos? E o contorno, em lados de quadradinho?',
        fig: desenho(
          600,
          108,
          'Figura de 7 quadradinhos por 4, sem dois quadradinhos vizinhos no meio do lado de cima',
          recorte(216, 4, 7, 4, 25, (c, r) => !(r === 0 && (c === 2 || c === 3))).svg,
        ),
        onde: 'Área e contorno:',
        r: 'Área: 7 × 4 − 2 = **26 quadradinhos**. Contorno: o retângulo tem 22 lados. Saem 2, e entram 4 em volta do recorte: **24 lados**.',
      },
      {
        p: 'Um jardim de 12 m por 7 m perdeu um canto de 3 m por 2 m. Quantos metros de cerca dão a volta nele? E qual é a área?',
        onde: 'Cerca e área:',
        r: 'Ao tirar um canto, a borda só muda de lugar: 12 + 7 + 12 + 7 = **38 m**. Área: 12 × 7 − 3 × 2 = 84 − 6 = **78 m^{2}**.',
      },
      {
        p: 'Cada um tirou 1 quadradinho de uma folha de 6 por 5. Para Dedé, o contorno não mudou. Para Debinha, aumentou 2 lados. De onde cada um tirou? Explique.',
        linhas: 2,
        r: 'Dedé tirou de um **canto**: saem 2 lados e entram 2. Debinha tirou do **meio de um lado**: sai 1 e entram 3, ou seja, 2 a mais.',
      },
    ],
    jogo: ['basico', 'Contorno da sala recortada'],
  },
]
