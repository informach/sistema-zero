import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  caminho,
  cartao,
  circ,
  desenho,
  linhas,
  poli,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, angulo, type Ponto, regular, retaReal, solucao } from '../pecas-avancadas'

/** Pasta de papel, com a aba no alto. */
const pasta = (x: number, y: number, w: number, h: number, c: Cor) =>
  caminho(`M${x} ${y + 12} V${y} H${x + w * 0.36} L${x + w * 0.44} ${y + 12} Z`, {
    c,
    b: 'noite',
    e: 2,
  }) + ret(x, y + 12, w, h - 12, { c, b: 'noite', e: 2, r: 4 })
/** Folha de nota fiscal; vazia quando `cheia` é falso. */
const notaFiscal = (x: number, y: number, cheia: boolean) =>
  ret(x, y, 22, 30, {
    c: cheia ? 'papel' : 'none',
    b: cheia ? 'noite' : 'coral',
    e: 1.8,
    r: 2,
    tracejado: !cheia,
  }) +
  (cheia
    ? [9, 15, 21]
        .map((d) =>
          traco(
            [
              [x + 5, y + d],
              [x + 17, y + d],
            ],
            { e: 1.6, b: 'cinza' },
          ),
        )
        .join('')
    : '')
/** Van vista de lado, com as pessoas que leva escritas. */
const van = (x: number, y: number, n: number, c: Cor) =>
  caminho(
    `M${x} ${y + 24} V${y + 5} Q${x} ${y} ${x + 5} ${y} H${x + 38} L${x + 50} ${y + 12} V${y + 24} Z`,
    {
      c,
      b: 'noite',
      e: 1.8,
    },
  ) +
  [12, 39].map((d) => circ(x + d, y + 25, 5, { c: 'noite' })).join('') +
  txt(x + 21, y + 18, n, { t: 16 })

const TRIO: [Cor, Cor][] = [
  ['azulClaro', 'azul'],
  ['amareloClaro', '#b98900'],
  ['verdeClaro', 'verde'],
]
/** Os três ângulos de um triângulo pintados. */
const cantos = (t: [Ponto, Ponto, Ponto], cores: [Cor, Cor][], r = 24) =>
  t
    .map((v, i) =>
      angulo(v, t[(i + 1) % 3]!, t[(i + 2) % 3]!, '', {
        r,
        fundo: cores[i]![0],
        c: cores[i]![1],
      }),
    )
    .join('')
const medida = (v: Ponto, a: Ponto, b: Ponto) => {
  const g = Math.abs(Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0]))
  return Math.min(g, 2 * Math.PI - g)
}
/** Os mesmos três ângulos lado a lado, apoiados numa reta: meia volta. */
const meiaVolta = (o: Ponto, t: [Ponto, Ponto, Ponto], cores: [Cor, Cor][], r = 40) => {
  const em = (g: number): Ponto => [o[0] - 60 * Math.cos(g), o[1] - 60 * Math.sin(g)]
  let g = 0
  return (
    t
      .map((v, i) => {
        const i0 = g
        g += medida(v, t[(i + 1) % 3]!, t[(i + 2) % 3]!)
        return angulo(o, em(i0), em(g), '', { r, fundo: cores[i]![0], c: cores[i]![1] })
      })
      .join('') +
    traco(
      [
        [o[0] - r - 20, o[1]],
        [o[0] + r + 20, o[1]],
      ],
      { e: 2.6 },
    )
  )
}

const TRI: [Ponto, Ponto, Ponto] = [
  [28, 104],
  [152, 104],
  [66, 14],
]
const CANTEIRO: Ponto[] = [
  [358, 8],
  [462, 74],
  [430, 182],
  [288, 186],
  [250, 82],
]
const DOZE = regular(108, 108, 84, 12)
const PLACA = regular(546, 70, 66, 8, 22.5)

const PRAZOS = [4, 6, 9, 12, 31]
const prazos = retaReal(40, 144, 560, 0, 32, { passo: 10 })
/** Os cinco atendimentos em barras, com a linha da média. O do meio fica em verde. */
const atendimentos = (x: number, ultimo: number) => {
  const dados = [3, 4, 5, 6, ultimo]
  const p = 3.5
  const media = dados.reduce((a, b) => a + b, 0) / 5
  return (
    txt(x, 16, `último: ${ultimo} min`, { t: 17, a: 'start' }) +
    dados
      .map(
        (n, i) =>
          ret(x, 32 + i * 24, n * p, 18, {
            c: i === 2 ? 'verde' : i === 4 ? 'coralClaro' : 'azulClaro',
            b: 'noite',
            e: 1.8,
          }) + txt(x - 8, 47 + i * 24, n, { t: 16, a: 'end', c: i === 2 ? 'verde' : 'noite' }),
      )
      .join('') +
    txt(x - 32, 95, 'mediana', { t: 16, a: 'end', c: 'verde' }) +
    traco(
      [
        [x + media * p, 26],
        [x + media * p, 154],
      ],
      { e: 2.6, b: 'coral', tracejado: true },
    ) +
    txt(x + media * p, 172, `média ${media}`, { t: 17, c: 'coral' })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Dividir em etapas e interpretar o resto',
    assunto: 'Divisão',
    ideia:
      'Dividir é tirar grupos completos e ver o que sobra. Dá para tirar aos poucos: primeiro os grupos grandes, depois os menores. O **resto** é sempre menor que o tamanho do grupo.',
    partes: [
      {
        t: 'Parafusos em pacotes de seis',
        antes: [
          'Chegaram 1 130 parafusos soltos, e André monta pacotes de 6. Ele tira primeiro 100 pacotes, depois 80, depois 8. **Quantos pacotes saem ao todo, e quantos parafusos sobram?**',
        ],
        fig: desenho(
          640,
          190,
          'Barra de 1130 parafusos cortada em 600, 480, 48 e 2. Embaixo, a tabela com cada etapa e o que ainda fica na caixa',
          barra(
            20,
            24,
            40,
            [
              [600 * 0.52, '600 parafusos', 'azulClaro'],
              [480 * 0.52, '480 parafusos', 'verdeClaro'],
              [48 * 0.52, '', 'amareloClaro'],
              [3, '', 'coral'],
            ],
            { t: 18 },
          ),
          txt(596, 17, '48', { t: 16 }),
          txt(626, 50, '2', { t: 18, c: 'coral' }),
          tabela(
            20,
            78,
            [110, 170, 150],
            [
              ['pacotes', 'parafusos', 'ficam na caixa'],
              [100, '6 × 100 = 600', 530],
              [80, '6 × 80 = 480', 50],
              [8, '6 × 8 = 48', 2],
            ],
            {
              h: 27,
              t: 16,
              marca: (l, c) =>
                l === 3 && c === 2
                  ? 'coralClaro'
                  : l && c < 2
                    ? (['azulClaro', 'verdeClaro', 'amareloClaro'] as const)[l - 1]!
                    : null,
            },
          ),
          linhas(546, 116, ['188 pacotes', 'e sobram 2'], { t: 20, c: 'verde' }),
        ),
        depois: [
          'São 100 + 80 + 8 = **188 pacotes**, e sobram **2**. O registro é 1 130 = 6 × 188 + 2. O resto não chega a 6, porque seis parafusos fariam mais um pacote. Em letras, a = b × q + r, com r de 0 até b − 1.',
        ],
      },
      {
        t: 'A vírgula da calculadora e o estoque',
        antes: [
          'Débora arquiva 1 015 notas fiscais em pastas de 8. A calculadora mostra 126,875. **Quantas notas ficam na última pasta, a que não enche?**',
        ],
        fig: desenho(
          640,
          186,
          'O visor com 126,875. O 126 leva às pastas cheias, com 1008 notas. O 0,875 leva à última pasta, com 7 lugares ocupados de 8',
          ret(196, 4, 248, 42, { c: 'noite', r: 8 }),
          txt(320, 33, '1015 ÷ 8 = 126,875', { t: 22, c: 'papel' }),
          seta(330, 50, 178, 78, { b: 'azul' }),
          seta(410, 50, 470, 78, { b: 'coral' }),
          pasta(36, 84, 96, 66, 'madeiraClara'),
          txt(84, 130, '8 notas', { t: 17 }),
          txt(196, 128, '× 126', { t: 24, c: 'azul' }),
          txt(142, 178, '126 × 8 = 1 008 notas', { t: 18 }),
          pasta(356, 84, 246, 66, 'madeiraClara'),
          ...Array.from({ length: 8 }, (_, i) => notaFiscal(368 + i * 28.5, 107, i < 7)),
          txt(480, 178, '7 de 8 lugares: 7 ÷ 8 = 0,875', { t: 18 }),
        ),
        depois: [
          'O 0,875 é um pedaço de pasta, não uma quantidade de notas. Volte ao inteiro: 126 pastas cheias guardam 1 008 notas, e 1 015 − 1 008 = **7 notas**. A calculadora é rápida com números grandes. Tirar grupos, como André fez, mostra de onde vem a sobra.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as vans do treinamento',
      quem: 'debora',
      diz: 'Deu 9, com resto 5. O resto é pequeno: contrato nove vans.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 42,
        'A solução de Débora em três linhas, com a terceira marcada como errada e corrigida. Embaixo, nove vans com 15 pessoas e uma com 5',
        solucao(
          10,
          2,
          620,
          [
            'São 140 pessoas em vans de 15 lugares: 140 = 15 × 9 + 5.',
            'Dá 9 vans cheias, e 5 pessoas ficam de fora.',
            'O resto é pequeno: contrato 9 vans.',
          ],
          { t: 16, errada: 3, nova: 'As 5 pessoas também viajam: contrato 10 vans.' },
        ),
        ...Array.from({ length: 10 }, (_, i) =>
          van(
            20 + i * 61,
            alturaDaSolucao(4, 16) + 8,
            i < 9 ? 15 : 5,
            i < 9 ? 'azulClaro' : 'verdeClaro',
          ),
        ),
      ),
      p: [
        'A divisão está certa: 9 × 15 = 135, e 135 + 5 = 140. A decisão é que falhou, porque as cinco pessoas ficariam na calçada.',
        'Quem decide o que fazer com o resto é a situação. Nas vans, ele pede mais um grupo: **10 vans**. Nos pacotes de parafusos, ele só fica na caixa, porque ali só se vende pacote completo.',
      ],
    },
    lembre: 'O resto é menor que o divisor. Depois da conta, a situação diz o que fazer com ele.',
    vez: [
      {
        p: 'Uma gráfica separa 1 300 folhas em blocos de 9. Quantos blocos completos saem e quantas folhas sobram?',
        linhas: 2,
        r: '100 blocos levam 900; 40, mais 360; 4, mais 36. São **144 blocos e sobram 4 folhas**: 1 300 = 9 × 144 + 4.',
      },
      {
        p: 'As caixas de um depósito foram divididas em pilhas de 5, e a calculadora mostrou 253,6. Quantas caixas ficam fora das pilhas completas? Quantas há ao todo?',
        linhas: 2,
        r: 'O 0,6 é um pedaço de pilha: 0,6 × 5 = **3 caixas** de fora. Ao todo, 253 × 5 + 3 = **1 268 caixas**.',
      },
      {
        p: 'Um elevador leva 12 caixas por viagem. Para 200 caixas, Júlio fez 200 = 12 × 16 + 8 e planejou 16 viagens. Confira a conta e decida quantas são.',
        linhas: 2,
        r: 'A conta fecha: 12 × 16 = 192, e 192 + 8 = 200. Mas as 8 caixas também precisam subir: são **17 viagens**.',
      },
    ],
    jogo: ['basico', 'Vans para todo mundo'],
  },
  {
    titulo: 'Lados, cantos e decomposições de polígonos',
    assunto: 'Polígonos',
    ideia:
      '**Diagonal** é o segmento que liga dois cantos (vértices) não vizinhos. As diagonais de um só canto cortam o polígono em triângulos, dois a menos que os lados. Cada triângulo soma 180°.',
    partes: [
      {
        t: 'Os cantos do canteiro',
        antes: [
          'Uma cliente vai cercar um canteiro de 5 lados. Juntos, os três ângulos de um triângulo dão meia volta: 180°. André traça as diagonais do canto de cima. **Quanto somam os 5 ângulos?**',
        ],
        fig: desenho(
          640,
          194,
          'Um triângulo com os três ângulos pintados e os mesmos ângulos juntos em meia volta. Ao lado, o canteiro de cinco lados cortado em três triângulos',
          poli(TRI, { c: 'papel', b: 'noite', e: 2.4 }),
          cantos(TRI, TRIO),
          poli(TRI, { b: 'noite', e: 2.4 }),
          meiaVolta([90, 172], TRI, TRIO, 38),
          txt(90, 192, 'meia volta: 180°', { t: 16 }),
          ...[1, 2, 3].map((i) => {
            const t: [Ponto, Ponto, Ponto] = [CANTEIRO[0]!, CANTEIRO[i]!, CANTEIRO[i + 1]!]
            const [c, b] = TRIO[i - 1]!
            return (
              poli(t, { c, b: 'papel', e: 2 }) +
              cantos(
                t,
                [
                  ['papel', b],
                  ['papel', b],
                  ['papel', b],
                ],
                21,
              )
            )
          }),
          poli(CANTEIRO, { b: 'noite', e: 3 }),
          ...[2, 3].map((i) =>
            traco([CANTEIRO[0]!, CANTEIRO[i]!], { e: 2.6, b: 'coral', tracejado: true }),
          ),
          txt(420, 98, '180°', { t: 17 }),
          txt(358, 150, '180°', { t: 17 }),
          txt(296, 100, '180°', { t: 17 }),
          linhas(560, 82, ['3 triângulos', '3 × 180° = 540°'], { t: 18, c: 'verde' }),
        ),
        depois: [
          'Dá **540°**. Cada triângulo usa um lado que não toca o canto escolhido, e só 2 lados tocam nele. Com n lados, são n − 2 triângulos, e a soma é (n − 2) × 180°. Vale no polígono **convexo**, sem canto para dentro.',
        ],
      },
      {
        t: 'Desenhar ou usar a fórmula',
        antes: [
          'No simulado: quanto somam os ângulos de dentro de um polígono convexo de 12 lados? André desenha; Débora usa a fórmula. **E com 100 lados?**',
        ],
        fig: desenho(
          640,
          212,
          'Polígono de 12 lados cortado em 10 triângulos numerados. Ao lado, a tabela com 3, 4, 5, 12 e n lados, os triângulos e a soma',
          ...Array.from({ length: 10 }, (_, k) => {
            const [a, b] = [DOZE[k + 1]!, DOZE[k + 2]!]
            const [mx, my] = [(a[0] + b[0]) / 2 - 108, (a[1] + b[1]) / 2 - 108]
            return (
              poli([DOZE[0]!, a, b], { c: k % 2 ? 'papel' : 'azulClaro', b: 'coral', e: 1.8 }) +
              txt(108 + mx * 1.18, 114 + my * 1.18, k + 1, { t: 16, c: 'azul' })
            )
          }),
          poli(DOZE, { b: 'noite', e: 2.8 }),
          circ(DOZE[0]![0], DOZE[0]![1], 5.5, { c: 'coral' }),
          txt(436, 28, 'um lado a mais, um triângulo a mais: + 180°', { t: 16, c: 'verde' }),
          tabela(
            236,
            46,
            [84, 46, 46, 46, 58, 116],
            [
              ['lados', 3, 4, 5, 12, 'n'],
              ['triângulos', 1, 2, 3, 10, 'n − 2'],
              ['soma', '180°', '360°', '540°', '1 800°', '(n − 2) × 180°'],
            ],
            {
              h: 34,
              t: 15,
              marca: (l, c) => (c === 4 ? 'amarelo' : l && !c ? 'fundo' : null),
            },
          ),
          txt(436, 184, '100 lados: 98 × 180° = 17 640°', { t: 19 }),
        ),
        depois: [
          'Os dois acham 10 triângulos e **1 800°**. O desenho mostra por que a conta vale e serve para conferir num polígono pequeno. Com 100 lados, a fórmula responde **17 640°** sem desenhar 98 triângulos. Ela vale de 3 lados em diante.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a moldura da placa',
      quem: 'andre',
      diz: 'A volta inteira tem 360 graus. Divido pelos 8 cantos da placa.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 8,
        'A solução de André em três linhas, com a segunda marcada como errada e corrigida. Ao lado, a placa de 8 lados com 135 graus por dentro e 45 por fora',
        solucao(
          6,
          2,
          424,
          [
            'A placa tem 8 lados e 8 cantos iguais.',
            'Os 8 cantos de dentro somam 360°.',
            '360° ÷ 8 = 45° em cada canto.',
          ],
          { t: 16, errada: 2, nova: 'São 6 triângulos: 6 × 180° = 1 080°.' },
        ),
        poli(PLACA, { c: 'amareloClaro', b: 'noite', e: 2.6 }),
        (() => {
          const [a, v, b] = [PLACA[4]!, PLACA[3]!, PLACA[2]!]
          const fora: Ponto = [v[0] + (v[0] - a[0]) * 0.9, v[1]]
          return (
            traco([v, fora], { e: 2.2, b: 'cinza', tracejado: true }) +
            angulo(v, a, b, '', { r: 22 }) +
            angulo(v, b, fora, '', { r: 26, c: 'azul', fundo: 'azulClaro' }) +
            txt(v[0] - 16, v[1] - 28, '135°', { t: 17, c: 'coral', a: 'end' }) +
            txt(v[0] + 30, v[1] - 12, '45°', { t: 17, c: 'azul', a: 'start' })
          )
        })(),
      ),
      p: [
        '360° é a soma dos giros de quem anda em volta da placa: em cada canto, a pessoa vira 45°. O ângulo de dentro é outro: 180° − 45° = 135°.',
        'Pelos triângulos dá o mesmo: 1 080° ÷ 8 = **135°**. O desenho também avisa: 45° é um canto fechado, e os da placa são bem abertos.',
      ],
    },
    lembre: 'n lados, n − 2 triângulos, 180° em cada um. Os 360° são a soma dos giros **de fora**.',
    vez: [
      {
        p: 'Um polígono convexo tem 9 lados. Quantos triângulos as diagonais de um só canto formam? Quanto somam os ângulos de dentro?',
        r: 'São 9 − 2 = 7 triângulos, e 7 × 180° = **1 260°**.',
      },
      {
        p: 'Um terreno convexo de 4 lados tem três ângulos medidos. Quanto mede o quarto?',
        fig: desenho(
          600,
          122,
          'Terreno de quatro lados com ângulos de 85, 110 e 95 graus; o quarto está com interrogação',
          (() => {
            // De A para D, para C e para B, com os ângulos de 85°, 110° e 95°; o último fica com 70°.
            const g = (n: number) => (n * Math.PI) / 180
            const A: Ponto = [180, 112]
            const D: Ponto = [A[0] + 96 * Math.cos(g(85)), A[1] - 96 * Math.sin(g(85))]
            const rumoDC = 85 - (180 - 110)
            const [dx, dy] = [Math.cos(g(rumoDC)), -Math.sin(g(rumoDC))]
            const DC = 176
            const C: Ponto = [D[0] + DC * dx, D[1] + DC * dy]
            const rumoCB = rumoDC - (180 - 95)
            const k = (A[1] - C[1]) / -Math.sin(g(rumoCB))
            const B: Ponto = [C[0] + k * Math.cos(g(rumoCB)), A[1]]
            return (
              poli([A, B, C, D], { c: 'verdeClaro', b: 'noite', e: 2.6 }) +
              angulo(A, B, D, '85°', { r: 18 }) +
              angulo(D, A, C, '110°', { r: 18 }) +
              angulo(C, D, B, '95°', { r: 18 }) +
              angulo(B, C, A, '?', { r: 18, fundo: 'papel' })
            )
          })(),
        ),
        r: 'Dois triângulos somam 2 × 180° = 360°. O quarto mede 360° − (85° + 110° + 95°) = **70°**.',
      },
      {
        p: 'Os ângulos de dentro de um polígono convexo somam 1 440°. Júlio diz: “1 440 ÷ 180 = 8, então ele tem 8 lados”. Confira e corrija.',
        linhas: 2,
        r: 'A conta dá 8 **triângulos**, não 8 lados. Os lados são dois a mais: **10 lados**. Conferindo: (10 − 2) × 180° = 1 440°.',
      },
    ],
    jogo: ['basico', 'Polígono fatiado em triângulos'],
  },
  {
    titulo: 'Média, mediana e conclusões sustentadas pelos dados',
    assunto: 'Média e mediana',
    ideia:
      'A **média** é o total repartido em partes iguais. A **mediana** é o valor do meio, com os dados em ordem. Um valor muito alto puxa a média e quase não mexe na mediana.',
    partes: [
      {
        t: 'O prazo típico dos clientes',
        antes: [
          'Cinco clientes levaram 4, 31, 9, 12 e 6 dias para pagar. O chefe de Débora quer o prazo típico. A média é 62 ÷ 5 = 12,4 dias. **Por que quase todos pagaram antes disso?**',
        ],
        fig: desenho(
          640,
          206,
          'Os cinco prazos em ordem, com o 9 no meio, e os mesmos prazos numa reta de 0 a 32, com a mediana em 9 e a média em 12,4',
          ...PRAZOS.map((n, i) =>
            cartao(194 + i * 52, 4, n, {
              w: 44,
              h: 40,
              t: 22,
              c: i === 2 ? 'verdeClaro' : 'papel',
            }),
          ),
          txt(182, 31, 'dois antes', { t: 17, a: 'end', p: 700 }),
          txt(462, 31, 'dois depois', { t: 17, a: 'start', p: 700 }),
          prazos.svg,
          ...PRAZOS.map(
            (n) =>
              circ(prazos.em(n), 126, 11, {
                c: n === 9 ? 'verde' : n === 31 ? 'coral' : 'azul',
                b: 'noite',
                e: 1.6,
              }) + txt(prazos.em(n), 108, n, { t: 16 }),
          ),
          seta(194 + 126, 48, prazos.em(9) + 8, 88, { b: 'verde' }),
          txt(prazos.em(9) + 106, 82, 'mediana: 9 dias', { t: 17, a: 'start', c: 'verde' }),
          seta(prazos.em(12.4), 182, prazos.em(12.4), 154, { b: 'coral' }),
          txt(prazos.em(12.4), 200, 'média: 12,4 dias', { t: 17, c: 'coral' }),
        ),
        depois: [
          'O cliente de 31 dias puxa a média. Em ordem, o do meio é o 9: dois pagaram antes e dois, depois. A mediana é **9 dias**. Com um sexto cliente, de 10 dias, há dois no meio, 9 e 10, e a mediana é a média deles: 9,5 dias.',
        ],
      },
      {
        t: 'A média, a mediana e o cliente do cartão',
        antes: [
          'Na loja, cinco atendimentos levaram 3, 4, 5, 6 e 32 minutos, o último com problema no cartão. **E se ele tivesse levado 62 minutos?**',
        ],
        fig: desenho(
          640,
          180,
          'Barras dos cinco atendimentos nos dois casos. Com 32 minutos no último, a média é 10; com 62, é 16. A mediana é 5 nos dois',
          atendimentos(116, 32),
          atendimentos(410, 62),
          traco(
            [
              [290, 10],
              [290, 170],
            ],
            { e: 1.6, b: 'linha' },
          ),
        ),
        depois: [
          'O total passa de 50 para 80 minutos, e a média, de **10** para **16**. A mediana continua **5**: o do meio não mudou. Cada medida responde a uma pergunta. A média carrega o total e ajuda a escalar o caixa. A mediana mostra quanto um cliente costuma esperar.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a linha do meio da planilha',
      quem: 'debora',
      diz: 'São cinco prazos. O do meio é o da terceira linha da planilha.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Os prazos, na ordem alfabética dos clientes: 6, 12, 31, 4 e 9.',
            'São 5 valores; o do meio é o terceiro desta lista.',
            'A mediana é 31 dias.',
            'Digo ao chefe que o prazo típico é de um mês.',
          ],
          { t: 16, errada: 2, nova: 'Primeiro, em ordem: 4, 6, 9, 12 e 31. O terceiro é 9.' },
        ),
      ),
      p: [
        'O meio que importa é o dos **valores em ordem**, não o da planilha. O resultado já avisava: 31 é o maior prazo de todos, e a mediana precisa ter dois clientes de cada lado.',
        'Em ordem, o terceiro valor é **9 dias**. Trocar as linhas da planilha de lugar não muda os prazos; por isso, também não pode mudar a mediana.',
      ],
    },
    lembre: 'Mediana: primeiro a ordem, depois o meio. Média: some tudo e reparta igual.',
    vez: [
      {
        p: 'Cinco corridas de aplicativo custaram R$ 14, R$ 9, R$ 40, R$ 12 e R$ 15. Ache a média e a mediana.',
        onde: 'Média e mediana:',
        r: 'Média: 90 ÷ 5 = **R$ 18**. Em ordem, 9, 12, 14, 15 e 40: mediana **R$ 14**.',
      },
      {
        p: 'Seis contas de luz, em reais: 96, 88, 120, 90, 104 e 92. Qual é a mediana?',
        r: 'Em ordem: 88, 90, 92, 96, 104 e 120. Os dois do meio são 92 e 96: (92 + 96) ÷ 2 = **R$ 94**.',
      },
      {
        p: 'Cinco aluguéis: R$ 900, R$ 950, R$ 1 000, R$ 1 050 e R$ 3 600. O anúncio diz: “aluguel médio de R$ 1 500”. A conta está certa? Ela mostra o aluguel típico?',
        linhas: 2,
        r: 'A conta está certa: 7 500 ÷ 5 = 1 500. Mas só um apartamento custa isso ou mais. O de R$ 3 600 puxou a média; a mediana, **R$ 1 000**, mostra melhor o típico.',
      },
    ],
    jogo: ['basico', 'Cinco salários, um bem maior'],
  },
  {
    titulo: 'Sinais, frações e operações com significado',
    assunto: 'Soma e diferença',
    ideia:
      'Quando você sabe a soma e a diferença de duas partes, **tire a diferença** do total: o que fica se divide em duas partes iguais. Depois, devolva a diferença à parte maior.',
    partes: [
      {
        t: 'A tábua cortada em duas',
        antes: [
          'Um cliente quer uma tábua de 320 cm cortada em duas peças, uma com 80 cm a mais que a outra. **Onde André marca o corte?**',
        ],
        fig: desenho(
          640,
          184,
          'A tábua de 320 centímetros com o corte em 200. Embaixo, as duas peças como barras: a maior tem 120 e mais 80; a menor, 120',
          barra(30, 14, 42, [
            [200 * 1.8, '200 cm', 'madeiraClara'],
            [120 * 1.8, '120 cm', 'madeira'],
          ]),
          traco(
            [
              [30 + 200 * 1.8, 2],
              [30 + 200 * 1.8, 68],
            ],
            { e: 3, b: 'coral', tracejado: true },
          ),
          txt(30 + 200 * 1.8, 86, 'corte', { t: 16, c: 'coral' }),
          txt(84, 122, 'maior', { t: 17, a: 'end' }),
          barra(92, 98, 36, [
            [120 * 1.5, '120', 'azulClaro'],
            [80 * 1.5, '80', 'coralClaro'],
          ]),
          txt(84, 168, 'menor', { t: 17, a: 'end' }),
          barra(92, 144, 36, [[120 * 1.5, '120', 'azulClaro']]),
          linhas(526, 118, ['320 − 80 = 240', '240 ÷ 2 = 120', '120 + 80 = 200'], { t: 18 }),
        ),
        depois: [
          'Sem os 80 da diferença, as peças ficam iguais: **120 cm** cada. A maior recebe os 80 de volta: **200 cm**. Em letras, x + y = 320 e x − y = 80. Se a diferença passasse da soma, y sairia negativo: num saldo de conta isso existe; numa tábua, não.',
        ],
      },
      {
        t: 'Testar pares ou usar a fórmula',
        antes: [
          'Um curso foi pago em duas parcelas que somam R$ 290; a primeira é R$ 50 maior. André testa pares. Débora parte da metade. **Quanto foi a primeira?**',
        ],
        fig: desenho(
          640,
          172,
          'À esquerda, a tabela de pares que somam 290 até a diferença 50. À direita, a metade, 145, com 25 a menos de um lado e 25 a mais do outro',
          rosto('andre', 30, 32, 22),
          tabela(
            62,
            10,
            [66, 66, 88],
            [['1ª', '2ª', 'diferença'], ...[150, 160, 170].map((a) => [a, 290 - a, a - (290 - a)])],
            { h: 34, t: 17, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          rosto('debora', 330, 32, 22),
          txt(484, 38, '290 ÷ 2 = 145', { t: 19 }),
          traco(
            [
              [350, 112],
              [618, 112],
            ],
            { e: 3 },
          ),
          ...[120, 145, 170].map(
            (n, i) =>
              traco(
                [
                  [364 + i * 120, 104],
                  [364 + i * 120, 120],
                ],
                { e: 3 },
              ) + txt(364 + i * 120, 142, n, { t: 20, c: i === 1 ? 'noite' : 'verde' }),
          ),
          seta(478, 98, 370, 98, { curva: 12 }),
          seta(490, 98, 598, 98, { curva: 12 }),
          txt(424, 74, '− 25', { t: 18, c: 'azul' }),
          txt(544, 74, '+ 25', { t: 18, c: 'azul' }),
          txt(364, 164, '2ª parcela', { t: 16, p: 700 }),
          txt(604, 164, '1ª parcela', { t: 16, p: 700 }),
        ),
        depois: [
          'Os dois acham **R$ 170**. Subir 25 de um lado e descer 25 do outro mantém a soma e abre a diferença de 50. Com soma S e diferença D, o maior é {{S + D|2}}, e o menor, {{S − D|2}}, para quaisquer valores. Testar pares só ajuda com números pequenos.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as contas do mercado',
      quem: 'debora',
      diz: 'Metade de 640 é 320. Março teve 120 a mais: 440.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Débora em três linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Março e abril somam R$ 640. Metade: 320.',
            'Março teve 120 a mais que abril: 320 + 120 = 440.',
            'Abril: 640 − 440 = 200.',
          ],
          { t: 16, errada: 2, nova: 'A diferença também se reparte: 320 + 60 = 380.' },
        ),
      ),
      p: [
        'O par 440 e 200 soma 640, mas a diferença dá 240, o dobro da pedida. Quando março sobe 120 a partir da metade, abril desce 120 também.',
        'Basta mover 60 de cada lado: março, **R$ 380**; abril, **R$ 260**. Confira nas duas condições: 380 + 260 = 640 e 380 − 260 = 120.',
      ],
    },
    lembre: 'O maior é metade da soma **mais metade** da diferença. Confira a soma e a diferença.',
    vez: [
      {
        p: 'Duas caixas pesam juntas 54 kg. Uma pesa 8 kg a mais que a outra. Quanto pesa cada uma?',
        linhas: 2,
        r: '54 − 8 = 46, e 46 ÷ 2 = 23. As caixas pesam **23 kg e 31 kg**.',
      },
      {
        p: 'Duas pessoas dividiram um serviço de R$ 1 250. Uma recebeu R$ 150 a mais que a outra. Quanto recebeu cada uma?',
        linhas: 2,
        r: '(1 250 + 150) ÷ 2 = **R$ 700**, e (1 250 − 150) ÷ 2 = **R$ 550**. A soma dá 1 250, e a diferença, 150.',
      },
      {
        p: 'Os saldos de duas contas somam R$ 30, e um tem R$ 70 a mais que o outro. Ache os dois. Daria para cortar assim um cabo de 30 m? Explique.',
        linhas: 2,
        r: '(30 + 70) ÷ 2 = 50 e (30 − 70) ÷ 2 = −20: saldos de **R$ 50 e −R$ 20**. No cabo não dá, porque nenhum pedaço mede −20 m: a diferença passa da soma.',
      },
    ],
    jogo: ['basico', 'Soma dezesseis, diferença seis'],
  },
]
