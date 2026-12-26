import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  certo,
  circ,
  desenho,
  errado,
  etiqueta,
  linhas,
  poli,
  repetir,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { angulo, fatia, type Ponto, quadro, regular } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const
const P2 = { b: 'noite', e: 2 } as const
const TONS: Cor[] = ['azulClaro', 'verdeClaro', 'amareloClaro', 'coralClaro', 'roxoClaro']

/** Polígono com as diagonais de um canto (o de número 0, pintado) e, se pedir, os triângulos numerados. */
const poligono = (pts: Ponto[], numeros = true, cores = true) => {
  const [c, ...resto] = pts as [Ponto, ...Ponto[]]
  return (
    resto
      .slice(0, -1)
      .map((p, i) => {
        const q = resto[i + 1]!
        // O número fica mais perto do lado de fora, onde o triângulo é mais largo.
        const m = [0, 1].map((k) => c[k]! * 0.22 + p[k]! * 0.39 + q[k]! * 0.39)
        return (
          (cores ? poli([c, p, q], { c: TONS[i % TONS.length], b: 'noite', e: 1.8 }) : '') +
          (numeros ? txt(m[0]!, m[1]! + 5, i + 1, { t: 15 }) : '')
        )
      })
      .join('') +
    poli(pts, { b: 'noite', e: 3 }) +
    circ(c[0], c[1], 9, { c: 'amarelo', ...P2 })
  )
}
/** Quadrado mágico: um número por casa, com a cor de cada fila. */
const magico = (
  x: number,
  y: number,
  l: number,
  nums: (number | string)[][],
  cor: (li: number, c: number) => Cor = () => 'papel',
) =>
  nums
    .flatMap((fila, li) =>
      fila.map(
        (n, c) =>
          ret(x + c * l, y + li * l, l, l, { c: cor(li, c), ...P2 }) +
          txt(x + (c + 0.5) * l, y + (li + 0.5) * l + l * 0.16, n, { t: l * 0.46 }),
      ),
    )
    .join('')
const MURAL = [
  [7, 0, 5],
  [2, 4, 6],
  [3, 8, 1],
]
/**
 * A máquina de dois passos: número, operação, número, operação, número. Na `volta`, as setas andam
 * para a esquerda. `null` deixa o lugar vazio, para escrever.
 */
const maquina = (
  x: number,
  y: number,
  w: number,
  itens: (string | null)[],
  o: { volta?: boolean; op?: Cor; t?: number; ponta?: Cor } = {},
) => {
  const p = w / 4
  const t = o.t ?? 21
  const meio = (i: number) => (i % 2 ? 36 : 24)
  return (
    itens
      .slice(1)
      .map((_, i) => {
        const [a, b] = [x + i * p + meio(i) + 5, x + (i + 1) * p - meio(i + 1) - 5]
        return o.volta ? seta(b, y, a, y, { b: 'coral' }) : seta(a, y, b, y, { b: 'azul' })
      })
      .join('') +
    itens
      .map((s, i) =>
        i % 2
          ? ret(x + i * p - 36, y - 22, 72, 44, { c: o.op ?? 'azulClaro', r: 9, ...P2 }) +
            txt(x + i * p, y + t * 0.36, s ?? '', { t })
          : circ(x + i * p, y, 24, {
              c:
                s === null
                  ? 'papel'
                  : i === (o.volta ? 0 : 4)
                    ? (o.ponta ?? 'amareloClaro')
                    : 'papel',
              ...P2,
            }) + (s ? txt(x + i * p, y + t * 0.36, s, { t: s.length > 2 ? t * 0.85 : t }) : ''),
      )
      .join('')
  )
}

const decagono = regular(140, 116, 108, 10)
const hexagono = regular(112, 112, 100, 6)
/** Triângulo com ângulos de 50° e 60° na base e 70° no alto. */
const tri = (x: number, y: number, w: number): [Ponto, Ponto, Ponto] => {
  const g = (n: number) => Math.tan((n * Math.PI) / 180)
  const h = w / (1 / g(50) + 1 / g(60))
  return [
    [x, y],
    [x + w, y],
    [x + h / g(50), y - h],
  ]
}
const [t1, t2, t3] = tri(352, 122, 168)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Dividir em etapas e interpretar o resto',
    assunto: 'Divisão com resto',
    ideia:
      'Para dividir, tire primeiro os **grupos grandes** e depois os menores. Pare quando não couber mais nenhum grupo: o que sobra é o **resto**.',
    partes: [
      {
        t: 'Grupos grandes primeiro',
        antes: [
          'O clube de robótica recebeu **683 parafusos**, e cada kit leva **4**. **Quantos kits completos dá para montar, e quantos parafusos sobram?**',
        ],
        fig: desenho(
          640,
          232,
          'Barra de 683 parafusos cortada em 400, para 100 kits, 280, para 70 kits, e 3 que sobram. Embaixo, 683 é igual a 4 vezes 170 mais 3, com o que cada número conta',
          barra(20, 26, 50, [
            [400 * 0.85, '100 kits: 400', 'azulClaro'],
            [280 * 0.85, '70 kits: 280', 'verdeClaro'],
            [3 * 0.85, '', 'coral'],
          ]),
          txt(620, 18, 'sobram 3', { t: 18, c: 'coral', a: 'end' }),
          ...(
            [
              ['683', 96, 'o total', 'noite'],
              ['4', 252, 'em cada kit', 'noite'],
              ['170', 392, 'os kits', 'azul'],
              ['3', 534, 'o resto', 'coral'],
            ] as const
          ).map(
            ([n, x, s, c]) =>
              txt(x, 154, n, { t: 40, c }) +
              traco(
                [
                  [x, 166],
                  [x, 188],
                ],
                { e: 2.5, b: c },
              ) +
              txt(x, 210, s, { t: 19, c }),
          ),
          ...(
            [
              ['=', 178],
              ['×', 306],
              ['+', 476],
            ] as const
          ).map(([s, x]) => txt(x, 152, s, { t: 34, c: 'cinza' })),
        ),
        depois: [
          '100 kits usam 400 parafusos, e sobram 283. Mais 100 não cabem, mas 70 cabem: usam 280, e sobram 3. Com 3 não dá para montar outro kit. São **170 kits**, e o resto é **3**. Tudo isso cabe numa linha só: a conta do desenho.',
        ],
      },
      {
        t: 'Um resto grande demais',
        antes: [
          'São **530 garrafinhas** em caixas de **9**. Dedé e Debinha encheram 50 caixas e depois mais algumas, mas chegaram a sobras diferentes. **Qual sobra pode ser o resto?**',
        ],
        fig: desenho(
          640,
          226,
          'Na conta de Dedé, 50 caixas e mais 7 deixam 17 garrafinhas: ainda enchem uma caixa de 9. Na de Debinha, 50 caixas e mais 8 deixam 8 garrafinhas, que não enchem outra caixa',
          ...(
            [
              [16, 'Dedé', [7, 63, 17]],
              [346, 'Debinha', [8, 72, 8]],
            ] as [number, string, number[]][]
          ).map(
            ([x, nome, l], i) =>
              txt(x + 139, 18, nome, { t: 19 }) +
              tabela(
                x,
                28,
                [80, 114, 84],
                [['caixas', 'garrafinhas', 'sobram'], [50, 450, 80], l],
                {
                  h: 32,
                  t: 17,
                  marca: (li, c) =>
                    li === 2 && c === 2 ? (i ? 'verdeClaro' : 'coralClaro') : null,
                },
              ) +
              ret(x, 140, 278, 32, { c: 'papel', b: 'cinza', e: 2, r: 8, tracejado: true }) +
              repetir(
                Math.min(l[2]!, 9),
                9,
                30,
                0,
                (a, b) => circ(a, b, 11, { c: i ? 'verdeClaro' : 'coralClaro', ...P2 }),
                x + 19,
                156,
              ) +
              (i
                ? ''
                : repetir(
                    8,
                    8,
                    30,
                    0,
                    (a, b) => circ(a, b, 11, { c: 'papel', ...P2 }),
                    x + 19,
                    192,
                  )) +
              txt(x + 139, 228, i ? 'falta 1 para outra caixa' : 'cabe mais 1 caixa de 9', {
                t: 18,
                c: i ? 'verde' : 'coral',
              }),
          ),
        ),
        depois: [
          'A de Debinha. As 17 de Dedé ainda enchem uma caixa: 17 − 9 = 8. Por isso, o resto é sempre **menor que o tamanho do grupo**. São **58 caixas**, e o resto é **8**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o zero que sumiu',
      quem: D,
      diz: 'Em 1\u00a0647 ÷ 8, o 16 dá 2, e o 47 dá 5. São 25 grupos!',
      fig: desenho(
        600,
        134,
        'À esquerda, 25 grupos de 8 usam só 200 peças. À direita, 200 grupos usam 1 600 peças e 5 grupos usam 40: são 205 grupos e sobram 7',
        quadro(8, 14, 212, ['25 grupos de 8', 'usam só 200 peças'], { t: 18, fundo: 'coralClaro' }),
        errado(114, 98, 14),
        tabela(
          262,
          4,
          [92, 100, 92],
          [
            ['grupos', 'peças', 'sobram'],
            [200, '1\u00a0600', 47],
            [5, 40, 7],
          ],
          { h: 32, t: 18 },
        ),
        txt(404, 126, '200 + 5 = 205 grupos', { t: 19, c: 'verde' }),
        certo(528, 119, 12),
      ),
      p: [
        'O 16 de 1\u00a0647 são 16 **centenas**, ou 1\u00a0600 peças. Elas formam 200 grupos, e não 2.',
        'Com mais 5 grupos, são **205**, e o resto é 7. Confira: 8 × 205 + 7 = 1\u00a0647.',
      ],
    },
    lembre: 'O resto é sempre menor que o grupo. Se não for, cabe mais um grupo.',
    vez: [
      {
        p: 'Uma gráfica tem 754 folhas e faz blocos de 6 folhas. Quantos blocos completos ela faz, e quantas folhas sobram?',
        fig: desenho(
          600,
          84,
          'Tabela vazia com blocos, folhas usadas e folhas que sobram, para tirar os grupos por etapas',
          tabela(
            60,
            2,
            [150, 180, 150],
            [
              ['blocos', 'folhas usadas', 'sobram'],
              [' ', ' ', ' '],
              [' ', ' ', ' '],
            ],
            { h: 26, t: 17 },
          ),
        ),
        onde: 'Blocos e sobra:',
        r: '100 blocos usam 600, e sobram 154. Mais 25 usam 150, e sobram 4. São **125 blocos**, e sobram **4 folhas**. Confira: 6 × 125 + 4 = 754.',
      },
      {
        p: 'Para 1\u00a0000 figurinhas em pacotes de 12, alguém anotou: “82 pacotes, resto 16”. Conserte a resposta.',
        onde: 'O certo é:',
        r: '16 é maior que 12, então cabe mais um pacote: 16 − 12 = 4. O certo é **83 pacotes, resto 4**. Confira: 12 × 83 + 4 = 1\u00a0000.',
      },
      {
        p: 'Quais restos podem aparecer numa divisão por 5? Por que 5 e 6 não podem? Explique.',
        linhas: 2,
        r: 'Podem aparecer **0, 1, 2, 3 e 4**. Se sobrassem 5 ou 6, ainda daria para formar mais um grupo de 5, e a divisão não teria terminado.',
      },
    ],
    jogo: ['basico', 'Quantos setes completos?'],
  },
  {
    titulo: 'Lados, cantos e decomposições de polígonos',
    assunto: 'Polígonos',
    ideia:
      'De um canto, as diagonais cortam o polígono em triângulos: **2 a menos que os lados**. Como cada triângulo soma **180°**, dá para somar os ângulos sem medir.',
    partes: [
      {
        t: 'Triângulos a partir de um canto',
        antes: [
          'O emblema de Dedé tem 10 lados: é um **decágono**. Ele apostou em 10 triângulos, um para cada lado. **Quanto somam os 10 ângulos de dentro, sem medir um por um?**',
        ],
        fig: desenho(
          640,
          234,
          'Decágono com um canto amarelo e as diagonais que saem dele: oito triângulos numerados. Ao lado, a soma dos ângulos de um triângulo, 180 graus, e a conta 8 vezes 180',
          poligono(decagono),
          etiqueta(456, 30, '10 lados e 8 triângulos', { t: 19, fundo: 'azulClaro' }),
          ...(() => {
            const [a, b, c] = tri(300, 156, 116)
            return [
              angulo(a, b, c, '', { r: 22 }),
              angulo(b, a, c, '', { r: 22 }),
              angulo(c, a, b, '', { r: 22 }),
              poli([a, b, c], { b: 'noite', e: 2.6 }),
            ]
          })(),
          txt(436, 110, 'os 3 ângulos', { t: 19, a: 'start' }),
          txt(436, 134, 'juntos: 180°', { t: 19, a: 'start' }),
          etiqueta(456, 206, '8 × 180° = 1\u00a0440°', { t: 21, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Do canto amarelo saem diagonais para todos os cantos que não são vizinhos dele. Aparecem **8** triângulos, e não 10. Juntos, os ângulos deles cobrem exatamente os do emblema: 8 × 180°\u00a0=\u00a0**1\u00a0440°**.',
        ],
      },
      {
        t: 'A tabela e o porquê',
        antes: [
          'Dedé fez uma tabela e viu um padrão: os triângulos são sempre **2 a menos** que os lados. Cinco casos deram certo. **Isso prova que vale para qualquer número de lados?**',
        ],
        fig: desenho(
          640,
          226,
          'Hexágono com quatro triângulos. Os dois lados que encostam no canto amarelo estão em vermelho. Tabela: 4 lados, 2 triângulos; 5 e 3; 6 e 4; 8 e 6; 10 e 8',
          poligono(hexagono),
          ...[1, 5].map((i) => traco([hexagono[0]!, hexagono[i]!], { b: 'coral', e: 7 })),
          circ(hexagono[0]![0], hexagono[0]![1], 9, { c: 'amarelo', ...P2 }),
          tabela(
            236,
            10,
            [114, 54, 54, 54, 54, 54],
            [
              ['lados', 4, 5, 6, 8, 10],
              ['triângulos', 2, 3, 4, 6, 8],
            ],
            { h: 36, t: 18, marca: (_, c) => (c === 3 ? 'amareloClaro' : null) },
          ),
          traco(
            [
              [242, 124],
              [274, 124],
            ],
            { b: 'coral', e: 7 },
          ),
          linhas(290, 120, ['2 lados encostam no canto:', 'não ganham triângulo próprio'], {
            t: 18,
            a: 'start',
          }),
          traco(
            [
              [242, 184],
              [274, 184],
            ],
            { b: 'noite', e: 4 },
          ),
          linhas(290, 180, ['os outros 4 lados:', 'um triângulo para cada'], {
            t: 18,
            a: 'start',
          }),
        ),
        depois: [
          'Ainda não: são só cinco casos. Debinha achou o **porquê** no desenho. Cada triângulo tem um lado do polígono só dele. Os **2 lados que encostam no canto** ficam sem triângulo próprio, com qualquer número de lados.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: 180° é do triângulo, não do canto',
      quem: D,
      diz: 'São 10 cantos de 180° cada um. A soma dá 1\u00a0800°!',
      fig: desenho(
        600,
        150,
        'À esquerda, um ângulo de 180 graus é uma linha reta, sem canto. À direita, um triângulo com ângulos de 50, 60 e 70 graus, que juntos somam 180',
        fatia(140, 92, 40, -90, 90, { c: 'coralClaro', b: 'coral', e: 2 }),
        traco(
          [
            [30, 92],
            [250, 92],
          ],
          { e: 3.5 },
        ),
        circ(140, 92, 6, { c: 'noite' }),
        txt(140, 40, '180°', { t: 19 }),
        txt(140, 128, 'uma reta, sem canto', { t: 18 }),
        errado(262, 58),
        angulo(t1, t2, t3, '50°', { r: 28, fundo: 'azulClaro', c: 'azul' }),
        angulo(t2, t1, t3, '60°', { r: 28, fundo: 'azulClaro', c: 'azul' }),
        angulo(t3, t1, t2, '70°', { r: 24, fundo: 'azulClaro', c: 'azul' }),
        poli([t1, t2, t3], { b: 'noite', e: 3 }),
        txt(436, 146, '50° + 60° + 70° = 180°', { t: 18 }),
        certo(560, 58),
      ),
      p: [
        '180° é a soma dos **três** ângulos de um triângulo, e não o tamanho de um canto. Um ângulo de 180° nem formaria canto: é uma reta.',
        'Conte os triângulos, e não os cantos: 8 × 180°\u00a0=\u00a0**1\u00a0440°**.',
      ],
    },
    lembre: 'Triângulos = lados − 2. Cada triângulo soma 180°.',
    vez: [
      {
        p: 'Trace as diagonais do canto amarelo. Quanto somam os ângulos de dentro deste polígono de 7 lados?',
        fig: desenho(
          600,
          124,
          'Polígono de 7 lados com um canto amarelo, sem as diagonais',
          poli(regular(300, 66, 58, 7), { c: 'azulClaro', b: 'noite', e: 3 }),
          circ(300, 8, 7, { c: 'amarelo', ...P2 }),
        ),
        onde: 'Soma:',
        r: 'São 7 − 2 = 5 triângulos, e 5 × 180°\u00a0=\u00a0**900°**.',
      },
      {
        p: 'Os ângulos de dentro de um polígono somam 1\u00a0620°. Quantos lados ele tem?',
        onde: 'Lados:',
        r: '1\u00a0620 ÷ 180 = 9 triângulos. Os lados são 2 a mais: **11 lados**.',
      },
      {
        p: 'Três ângulos de um quadrilátero (4 lados) medem 90°, 110° e 75°. Quanto mede o quarto? Explique de onde vem a soma.',
        linhas: 2,
        r: 'Uma diagonal corta o quadrilátero em 2 triângulos, então os quatro ângulos somam 2 × 180° = 360°. O quarto mede 360° − 275°\u00a0=\u00a0**85°**.',
      },
    ],
    jogo: ['basico', 'Oito lados cortados em triângulos'],
  },
  {
    titulo: 'Somar linhas, colunas e diagonais sem tentar às cegas',
    assunto: 'Quadrados mágicos',
    ideia:
      'Num quadrado mágico, linhas, colunas e diagonais têm a mesma soma. Para achá-la, some **todos** os números e reparta pelas três linhas.',
    partes: [
      {
        t: 'A soma de todos, repartida',
        antes: [
          'No desafio do mural entram os números de **0 a 8**, um em cada casa. Debinha ia chutando, e cada troca desmanchava outra linha. **Dá para saber a soma antes de preencher?**',
        ],
        fig: desenho(
          640,
          206,
          'A soma de 0 a 8 é 36, repartida em três partes de 12. No quadrado, as linhas 7, 0, 5; 2, 4, 6; e 3, 8, 1 somam 12 cada uma',
          txt(176, 34, '0+1+2+3+4+5+6+7+8 = 36', { t: 20 }),
          barra(
            26,
            58,
            48,
            [
              [100, '12', 'azulClaro'],
              [100, '12', 'verdeClaro'],
              [100, '12', 'amareloClaro'],
            ],
            { t: 22 },
          ),
          txt(176, 140, '36 ÷ 3 = 12', { t: 22, c: 'azul' }),
          txt(176, 166, 'para cada linha', { t: 19, c: 'azul' }),
          magico(392, 16, 56, MURAL, (li) => TONS[li]!),
          ...[0, 1, 2].map((i) => txt(570, 51 + i * 56, '= 12', { t: 21, a: 'start', c: 'azul' })),
        ),
        depois: [
          'Dá. As três linhas juntas usam **todos** os números, uma vez cada um. A soma de todos é 36, e as três linhas somam igual: 36 ÷ 3\u00a0=\u00a0**12** para cada uma. Sabendo disso, com 7 e 5 numa linha já se descobre que falta o 0.',
        ],
      },
      {
        t: 'Se cada número cresce',
        antes: [
          'Agora o quadrado usa os números de **4 a 12**. Dedé notou que cada número do mural cresceu\u00a04. **Quanto cresce a soma de cada linha?**',
        ],
        fig: desenho(
          640,
          206,
          'O quadrado de 0 a 8, de soma 12, e o de 4 a 12, de soma 24. Na primeira linha, 7, 0 e 5 viram 11, 4 e 9',
          magico(40, 8, 48, MURAL, (li) => (li ? 'papel' : 'amareloClaro')),
          txt(196, 40, '= 12', { t: 21, a: 'start', c: 'azul' }),
          seta(258, 80, 350, 80, { b: 'coral', e: 4 }),
          txt(304, 62, '+4 em cada', { t: 17, c: 'coral' }),
          magico(
            380,
            8,
            48,
            MURAL.map((l) => l.map((n) => n + 4)),
            (li) => (li ? 'papel' : 'amareloClaro'),
          ),
          txt(536, 40, '= 24', { t: 21, a: 'start', c: 'azul' }),
          txt(320, 190, 'em cada linha: 4 + 4 + 4 = 12 a mais', { t: 20 }),
        ),
        depois: [
          'Cresce **12**, e não 4, porque a linha tem três números, e cada um cresceu 4. A soma vai de 12 para **24**. Debinha conferiu somando tudo: de 4 a 12 dá 72, e 72 ÷ 3 = 24. A conta dela serve sempre. O atalho dele, só quando todos crescem igual.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: uma linha certa é só um caso',
      quem: B,
      diz: '7 + 0 + 5 = 12. Se uma linha deu certo, o quadrado está pronto!',
      fig: desenho(
        600,
        136,
        'Quadrado com as linhas 7, 0, 5; 1, 2, 3; e 4, 6, 8. As somas são 12, 6 e 18',
        magico(
          70,
          6,
          42,
          [
            [7, 0, 5],
            [1, 2, 3],
            [4, 6, 8],
          ],
          (li) => (li ? 'coralClaro' : 'verdeClaro'),
        ),
        ...[12, 6, 18].map(
          (s, i) =>
            txt(208, 34 + i * 42, `= ${s}`, { t: 20, a: 'start' }) +
            (i ? errado(272, 27 + i * 42, 12) : certo(272, 27, 12)),
        ),
        quadro(330, 26, 250, ['As três juntas somam 36,', 'mas não repartidas igual.'], {
          t: 18,
          fundo: 'amareloClaro',
        }),
      ),
      p: [
        'A conta 36 ÷ 3 = 12 diz quanto **cada** linha precisa somar. Aqui, só a primeira chegou lá.',
        'Antes de dizer que está pronto, confira as **três linhas, as três colunas e as duas diagonais**.',
      ],
    },
    lembre: 'Some todos os números e divida por 3: essa é a soma de cada linha.',
    vez: [
      {
        p: 'Um quadrado mágico 3 × 3 usa os números de 2 a 10, um em cada casa. Quanto soma cada linha?',
        onde: 'Cada linha:',
        r: 'De 2 a 10, a soma é 54, e 54 ÷ 3\u00a0=\u00a0**18**.',
      },
      {
        p: 'Este quadrado mágico usa os números de 3 a 11. Ache a soma de cada linha e complete as casas.',
        fig: desenho(
          600,
          120,
          'Quadrado mágico para completar: 8 no alto à esquerda, 7 no centro e 5 no meio à direita',
          magico(
            246,
            4,
            37,
            [
              [8, ' ', ' '],
              [' ', 7, 5],
              [' ', ' ', ' '],
            ],
            (li, c) => ((li === 0 && c === 0) || (li === 1 && c > 0) ? 'papel' : 'amareloClaro'),
          ),
        ),
        onde: 'Cada linha:',
        r: 'De 3 a 11, a soma é 63, e 63 ÷ 3\u00a0=\u00a0**21**. As linhas são **8, 3, 10**; **9, 7, 5**; e **4, 11, 6**.',
      },
      {
        p: 'Num quadrado mágico 3 × 3, cada linha soma 30. Somando 6 a cada número, quanto passa a somar cada linha? Ele continua mágico? Explique.',
        linhas: 2,
        r: 'Cada linha tem três números, então cresce 3 × 6 = 18 e passa a somar **48**. **Continua mágico**: linhas, colunas e diagonais têm três números cada uma e crescem igual.',
      },
    ],
    jogo: ['basico', 'Qual é a soma mágica?'],
  },
  {
    titulo: 'Seguir, desfazer e explicar um procedimento',
    assunto: 'Desfazer passos',
    ideia:
      'Para voltar ao começo, desfaça cada passo com a **operação inversa**, do último para o primeiro. Somar se desfaz tirando; multiplicar, dividindo.',
    partes: [
      {
        t: 'Do último passo para o primeiro',
        antes: [
          'Num jogo, um poder multiplica os pontos por 3 e depois dá um bônus de 4. O placar de Dedé marcou **25**. **Quantos pontos ele tinha antes do poder?**',
        ],
        fig: desenho(
          640,
          214,
          'Na ida, um número desconhecido passa por vezes 3 e mais 4 e chega a 25. Na volta, 25 menos 4 é 21, e 21 dividido por 3 é 7',
          txt(20, 53, 'ida', { t: 19, a: 'start', c: 'azul' }),
          maquina(120, 46, 480, ['?', '× 3', '', '+ 4', '25']),
          txt(20, 171, 'volta', { t: 19, a: 'start', c: 'coral' }),
          maquina(120, 164, 480, ['7', '÷ 3', '21', '− 4', '25'], {
            volta: true,
            op: 'coralClaro',
            ponta: 'amarelo',
          }),
          ...[240, 480].map((x) =>
            traco(
              [
                [x, 72],
                [x, 138],
              ],
              { e: 2, b: 'cinza', tracejado: true },
            ),
          ),
        ),
        depois: [
          'O bônus foi o último passo, então ele sai primeiro: 25 − 4 = 21. Depois, 21 ÷ 3\u00a0=\u00a0**7**. É como meia e tênis: quem calçou a meia e depois o tênis tira primeiro o tênis. Confira na ida: 7 × 3 = 21, e 21 + 4 = 25.',
        ],
      },
      {
        t: 'Testar entradas ou desfazer',
        antes: [
          'Outra máquina soma 2 e depois multiplica por 4. Saiu **36**. Dedé testou entradas numa tabela. Debinha desfez do último passo para o primeiro. **Quem está no melhor caminho?**',
        ],
        fig: desenho(
          640,
          206,
          'Tabela de Dedé: entrada 6 dá 32 e entrada 7 dá 36. Volta de Debinha: 36 dividido por 4 é 9, e 9 menos 2 é 7',
          txt(98, 20, 'a tabela de Dedé', { t: 18, c: 'cinza' }),
          tabela(
            18,
            38,
            [80, 80],
            [
              ['entrada', 'saída'],
              [6, 32],
              [7, 36],
            ],
            { h: 48, t: 18, marca: (l) => (l === 2 ? 'amareloClaro' : null) },
          ),
          txt(420, 20, 'a volta de Debinha', { t: 18, c: 'cinza' }),
          maquina(250, 76, 340, ['?', '+ 2', '', '× 4', '36'], { t: 20 }),
          maquina(250, 158, 340, ['7', '− 2', '9', '÷ 4', '36'], {
            t: 20,
            volta: true,
            op: 'coralClaro',
            ponta: 'amarelo',
          }),
        ),
        depois: [
          'Os dois chegam a **7**. A tabela acha testando, mas fica longa quando os números crescem. Desfazer vai direto, desde que a ordem esteja certa: o × 4 foi o último, então sai primeiro.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: a ordem de desfazer',
      quem: B,
      diz: 'Desfaço na mesma ordem: 36 − 2 = 34, e 34 ÷ 4 = 8,5.',
      fig: desenho(
        600,
        132,
        'Conferindo na ida: 8,5 mais 2 é 10,5, vezes 4 é 42, e não 36. Já 7 mais 2 é 9, vezes 4 é 36',
        maquina(40, 32, 440, ['8,5', '+ 2', '10,5', '× 4', '42'], { t: 20, ponta: 'coralClaro' }),
        errado(530, 32, 14),
        maquina(40, 98, 440, ['7', '+ 2', '9', '× 4', '36'], { t: 20, ponta: 'verdeClaro' }),
        certo(530, 98, 14),
      ),
      p: [
        'Confira passando a resposta pela máquina: 8,5 dá 42, e não 36. A conta desfez o **primeiro** passo antes do último.',
        'Comece pelo × 4: 36 ÷ 4 = 9, e 9 − 2\u00a0=\u00a0**7**.',
      ],
    },
    lembre: 'Desfaça do último para o primeiro. Depois confira na ida.',
    vez: [
      {
        p: 'Uma máquina multiplica por 5 e depois soma 8. Saiu 73. Qual foi a entrada?',
        fig: desenho(
          600,
          60,
          'Máquina com a entrada vazia, vezes 5, um lugar vazio, mais 8 e a saída 73',
          maquina(80, 28, 440, [null, '× 5', null, '+ 8', '73']),
        ),
        onde: 'Entrada:',
        r: '73 − 8 = 65, e 65 ÷ 5\u00a0=\u00a0**13**. Confira: 13 × 5 = 65, e 65 + 8 = 73.',
      },
      {
        p: 'Zappy pensou num número, somou 4, multiplicou por 3 e tirou 7. Deu 38. Que número era?',
        onde: 'Número:',
        r: 'De trás para a frente: 38 + 7 = 45, 45 ÷ 3 = 15 e 15 − 4\u00a0=\u00a0**11**.',
      },
      {
        p: 'A máquina A soma 5 e depois dobra. A máquina B dobra e depois soma 5. Com a mesma entrada, a saída é igual? Teste e explique.',
        linhas: 3,
        r: '**Não.** Com 4, A dá 4 + 5 = 9 e 9 × 2 = 18. B dá 4 × 2 = 8 e 8 + 5 = 13. Em A, o 5 também é dobrado; em B, não. Por isso, a saída de A é sempre 5 a mais.',
      },
    ],
    jogo: ['basico', 'Saiu vinte, entrou quanto?'],
  },
]
