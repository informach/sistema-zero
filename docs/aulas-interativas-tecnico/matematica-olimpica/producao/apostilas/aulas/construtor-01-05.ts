import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  type Cor,
  caminho,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  morango,
  poli,
  relogio,
  repetir,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
  unidade,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const CASAS = ['centenas', 'dezenas', 'unidades']
const ROSA = '#f29ac0'
const AZUL = '#7fa9f8'

/** Ficha da gincana, com o valor escrito. */
const ficha = (x: number, y: number, v: 100 | 10 | 1) =>
  circ(x, y, 20, {
    c: v === 100 ? 'verdeClaro' : v === 10 ? 'azulClaro' : 'amarelo',
    b: 'noite',
    e: 2,
  }) + txt(x, y + 6, v, { t: v === 100 ? 15 : 17 })

const min = (h: number, m = 0) => h * 60 + m
type Marca = [quando: number, rotulo: string, dx?: number]
type Pulo = [de: number, ate: number, rotulo: string, cor?: Cor]
/**
 * Linha do tempo na proporção certa. `dx` afasta um rótulo que ficaria em cima do vizinho, e o pulo
 * sem rótulo traz uma casa para preencher.
 */
const linhaDoTempo = (x: number, y: number, w: number, marcas: Marca[], pulos: Pulo[]) => {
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
          ) + txt(X(v) + (dx ?? 0), y + 29, r, { t: 17 }),
      )
      .join('') +
    pulos
      .map(
        ([de, ate, r, c]) =>
          seta(X(de) + 2, y - 11, X(ate) - 2, y - 11, { b: c ?? 'azul', curva: 22 }) +
          (r
            ? txt((X(de) + X(ate)) / 2, y - 42, r, { c: c ?? 'azul', t: 17 })
            : ret((X(de) + X(ate)) / 2 - 26, y - 64, 52, 26, {
                c: 'papel',
                b: c ?? 'azul',
                e: 2,
                r: 6,
              })),
      )
      .join('')
  )
}

const CORES_DA_PULSEIRA = [AZUL, 'verdeClaro', 'amarelo', ROSA]
const micanga = (x: number, y: number, n: number, r: number, cores: Cor[] = CORES_DA_PULSEIRA) =>
  circ(x, y, r, { c: cores[(n - 1) % cores.length], b: 'noite', e: 2 }) +
  txt(x, y + r * 0.34, n, { t: r * 0.95 })

/** Quadradinhos de chocolate, com as primeiras colunas pintadas. */
const chocolate = (x: number, y: number, cols: number, lins: number, l: number, pintadas: number) =>
  repetir(
    cols * lins,
    cols,
    l,
    l,
    (a, b, i) =>
      ret(a + 1.5, b + 1.5, l - 3, l - 3, {
        c: i % cols < pintadas ? '#a5683a' : 'madeiraClara',
        b: 'noite',
        e: 2,
        r: 4,
      }),
    x,
    y,
  )

const lata = (x: number, y: number, w: number, h: number, c: Cor = 'azulClaro') =>
  ret(x, y - h, w, h, { c, b: 'noite', e: 2, r: 4 }) +
  traco(
    [
      [x, y - h * 0.8],
      [x + w, y - h * 0.8],
    ],
    { e: 1.6 },
  ) +
  txt(x + w / 2, y - h * 0.24, '?', { t: Math.min(h * 0.44, w * 0.7) })
/** Pesinhos empilhados a partir do prato, com o centro em `x`. */
const pesos = (x: number, n: number, porLinha: number, l = 11) => {
  const fileiras = Math.ceil(n / porLinha)
  return Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / porLinha)
    const nesta = Math.min(porLinha, n - f * porLinha)
    return unidade(x + ((i % porLinha) - nesta / 2) * l, -(f + 1) * l, l)
  })
    .slice(0, fileiras * porLinha)
    .join('')
}
const abobora = (x: number, y: number, r: number) =>
  traco(
    [
      [x, y - r * 1.8],
      [x + 3, y - r * 2.25],
    ],
    { e: 5, b: 'verde' },
  ) +
  circ(x, y - r * 0.92, r, { c: '#f39a3d', b: 'noite', e: 2 }) +
  caminho(
    `M${x} ${y - r * 1.9} Q${x - r * 0.75} ${y - r * 0.92} ${x} ${y} M${x} ${y - r * 1.9} Q${x + r * 0.75} ${y - r * 0.92} ${x} ${y}`,
    { b: '#b8651c', e: 1.8 },
  )

const FILA: [string, (x: number, y: number) => string][] = [
  [
    'triângulo',
    (x, y) =>
      poli(
        [
          [x, y - 15],
          [x + 16, y + 13],
          [x - 16, y + 13],
        ],
        { c: 'coralClaro', b: 'noite', e: 2 },
      ),
  ],
  ['círculo', (x, y) => circ(x, y, 15, { c: 'azulClaro', b: 'noite', e: 2 })],
  ['estrela', (x, y) => estrela(x, y + 1, 18)],
  ['quadrado', (x, y) => ret(x - 14, y - 14, 28, 28, { c: 'verdeClaro', b: 'noite', e: 2 })],
  [
    'losango',
    (x, y) =>
      poli(
        [
          [x, y - 18],
          [x + 14, y],
          [x, y + 18],
          [x - 14, y],
        ],
        { c: 'roxoClaro', b: 'noite', e: 2 },
      ),
  ],
]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'Números',
    ideia:
      'Cada algarismo vale pela casa em que está. A casa da esquerda é a que vale mais. O zero guarda o lugar da casa vazia.',
    partes: [
      {
        t: 'O zero guarda o lugar',
        antes: [
          'Na gincana, a ficha verde vale 100 pontos, a azul vale 10 e a amarela vale 1. A equipe de Dedé ganhou 4 verdes, nenhuma azul e 6 amarelas. **Que número vai no placar?**',
        ],
        fig: desenho(
          640,
          215,
          'Quatro fichas de cem na casa das centenas, nenhuma ficha na casa das dezenas e seis fichas de um na casa das unidades. Embaixo, os algarismos 4, 0 e 6',
          ...CASAS.map((s, i) => txt(120 + i * 200, 16, s, { t: 17, c: 'cinza' })),
          ...[0, 1].map((i) =>
            traco(
              [
                [220 + i * 200, 6],
                [220 + i * 200, 206],
              ],
              { e: 1.6, b: 'linha' },
            ),
          ),
          repetir(4, 2, 48, 46, (a, b) => ficha(a, b, 100), 96, 48),
          txt(320, 77, 'nenhuma azul', { t: 16, c: 'cinza', p: 700 }),
          repetir(6, 3, 48, 46, (a, b) => ficha(a, b, 1), 472, 48),
          ...[
            [4, 'vale 400', 'verdeClaro'],
            [0, 'vale 0', 'papel'],
            [6, 'vale 6', 'amarelo'],
          ].map(
            ([n, v, c], i) =>
              cartao(72 + i * 200, 134, n!, { c: c as Cor, w: 50, h: 62, t: 32 }) +
              txt(132 + i * 200, 171, v!, { a: 'start', t: 17 }),
          ),
        ),
        depois: [
          'O zero mostra que não há dezena e **guarda o lugar**. Assim o 4 continua valendo 400, e o placar marca **406**. Sem o zero, ficaria 46, um número bem menor.',
        ],
      },
      {
        t: 'O cartão maior na casa que vale mais',
        antes: [
          'Dedé e Debinha querem montar o maior número com as cartas 2, 7 e 5. Dedé testou todas as ordens. Debinha montou uma vez só. **Como ela teve certeza?**',
        ],
        fig: desenho(
          640,
          170,
          'À esquerda, a lista de Dedé com os seis números: 257, 275, 527, 572, 725 e 752. À direita, as cartas de Debinha: 7 na centena, 5 na dezena e 2 na unidade',
          rosto(D, 40, 42, 34, 'azulClaro'),
          ...[257, 275, 527, 572, 725, 752].map((n, i) =>
            etiqueta(128 + (i % 2) * 88, 28 + Math.floor(i / 2) * 46, String(n), {
              t: 21,
              w: 74,
              fundo: n === 752 ? 'amarelo' : 'papel',
            }),
          ),
          txt(172, 164, 'testou as 6 ordens', { t: 16, c: 'cinza' }),
          traco(
            [
              [290, 6],
              [290, 164],
            ],
            { e: 1.6, b: 'linha' },
          ),
          rosto(B, 338, 42, 34, 'coralClaro'),
          ...[7, 5, 2].map(
            (n, i) =>
              txt(424 + i * 84, 16, CASAS[i]!, { t: 15, c: 'cinza' }) +
              cartao(396 + i * 84, 28, n, { c: i ? 'papel' : 'amarelo', w: 56, h: 70, t: 36 }) +
              txt(424 + i * 84, 124, `vale ${n * [100, 10, 1][i]!}`, { t: 16 }),
          ),
          txt(508, 164, 'pôs cada carta na casa certa', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Os dois acharam **752**. Na casa das centenas, o 7 vale 700. Isso é mais do que tudo o que cabe nas outras duas casas. Por isso, a maior carta vai primeiro, e a menor fica no fim.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somar os algarismos',
      quem: B,
      diz: 'Fiz 199: 1 + 9 + 9 = 19. Dedé fez 405: 4 + 0 + 5 = 9. Ganhei!',
      fig: desenho(
        640,
        140,
        'Quadro com as casas de 199 e de 405. O 1 de 199 vale 100 e o 4 de 405 vale 400',
        tabela(
          40,
          4,
          [120, 100, 100, 100],
          [
            ['', ...CASAS],
            ['Debinha', 1, 9, 9],
            ['Dedé', 4, 0, 5],
          ],
          { h: 42, t: 18, marca: (l, c) => (l && c === 1 ? 'amarelo' : null) },
        ),
        txt(480, 74, 'o 1 vale 100', { t: 18, a: 'start' }),
        txt(480, 116, 'o 4 vale 400', { t: 18, a: 'start', c: 'azul' }),
      ),
      p: [
        'A soma esquece que cada algarismo vale pela **casa** em que está.',
        'Para comparar, olhe primeiro a casa da esquerda. Debinha tem 1 centena, e Dedé tem 4. Então **405** é maior, e quem ganhou foi Dedé.',
      ],
    },
    lembre: 'Para comparar, comece pela casa que vale mais: a da esquerda.',
    vez: [
      {
        p: 'Na gincana, a equipe de Debinha ganhou estas fichas. Que número vai no placar?',
        fig: desenho(
          600,
          60,
          'Três fichas de cem e duas fichas de dez',
          ...[100, 100, 100, 10, 10].map((v, i) => ficha(168 + i * 62, 30, v as 100 | 10)),
        ),
        onde: 'Pontos:',
        r: 'São 3 centenas, 2 dezenas e nenhuma unidade: **320**. O zero guarda a casa das unidades.',
      },
      {
        p: 'Use uma vez cada carta: 8, 0 e 5. Monte o maior e o menor número de três algarismos. O zero não pode ficar na casa das centenas.',
        onde: 'Maior e menor:',
        r: 'No maior, a carta 8 vai na centena, depois 5 e 0: **850**. No menor, a menor centena possível é 5, depois 0 e 8: **508**.',
      },
      {
        p: 'Dedé tem 289 figurinhas, e Debinha tem 310. Dedé disse: “Tenho mais, porque 8 e 9 são maiores”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** A casa da esquerda decide. Debinha tem 3 centenas, e Dedé tem 2. Por isso, 310 é maior que 289.',
      },
    ],
    jogo: ['basico', 'Três cartas, o maior número'],
  },
  {
    titulo: 'Tempo, unidades e escalas',
    assunto: 'Tempo',
    ideia:
      'Para saber quanto tempo passou, ande até a próxima hora cheia. Depois junte as horas inteiras e os minutos que faltam. Cada hora tem 60 minutos.',
    partes: [
      {
        t: 'Primeiro até a hora cheia',
        antes: [
          'O treino de Dedé começa às 2h40 da tarde e termina às 4h15. Contar minuto por minuto cansa. É mais fácil parar nas **horas cheias**, como 3h e 4h. **Quanto dura o treino?**',
        ],
        fig: desenho(
          640,
          230,
          'Linha do tempo de 2h40 a 4h15, com três pulos: 20 minutos até as 3h, 60 minutos até as 4h e 15 minutos até as 4h15. Embaixo, um relógio em 2h40 e outro em 4h15',
          linhaDoTempo(
            60,
            72,
            520,
            [
              [min(2, 40), '2h40'],
              [min(3), '3h'],
              [min(4), '4h'],
              [min(4, 15), '4h15'],
            ],
            [
              [min(2, 40), min(3), '20 min'],
              [min(3), min(4), '60 min', 'verde'],
              [min(4), min(4, 15), '15 min', 'coral'],
            ],
          ),
          relogio(60, 166, 48, 2, 40),
          relogio(580, 166, 48, 4, 15),
          etiqueta(320, 160, '20 + 60 + 15 = 95 minutos', { t: 20, fundo: 'amareloClaro' }),
        ),
        depois: [
          'São três pulos: 20 minutos até as 3h, 60 minutos até as 4h e mais 15. Juntos, dão **95 minutos**. Separe 60 minutos para formar 1 hora e sobram 35: **1 hora e 35 minutos**.',
        ],
      },
      {
        t: 'Dois caminhos, o mesmo tempo',
        antes: [
          'Debinha saiu de bicicleta às 4h35 e voltou às 6h05. Dedé e Debinha fizeram pulos diferentes na linha do tempo. **Os dois chegam ao mesmo resultado?**',
        ],
        fig: desenho(
          640,
          220,
          'Duas linhas do tempo de 4h35 a 6h05. Na de Dedé, os pulos são de 25, 60 e 5 minutos. Na de Debinha, os pulos são de 60 e 30 minutos',
          rosto(D, 40, 50, 32, 'azulClaro'),
          linhaDoTempo(
            116,
            62,
            490,
            [
              [min(4, 35), '4h35'],
              [min(5), '5h'],
              [min(6), '6h', -12],
              [min(6, 5), '6h05', 12],
            ],
            [
              [min(4, 35), min(5), '25 min'],
              [min(5), min(6), '60 min', 'verde'],
              [min(6), min(6, 5), '5 min', 'coral'],
            ],
          ),
          rosto(B, 40, 168, 32, 'coralClaro'),
          linhaDoTempo(
            116,
            180,
            490,
            [
              [min(4, 35), '4h35'],
              [min(5, 35), '5h35'],
              [min(6, 5), '6h05', 12],
            ],
            [
              [min(4, 35), min(5, 35), '60 min', 'verde'],
              [min(5, 35), min(6, 5), '30 min', 'coral'],
            ],
          ),
        ),
        depois: [
          'Dedé: 25 + 60 + 5 = **90 minutos**. Debinha: 60 + 30 = **90 minutos**. O começo e o fim são os mesmos, então o tempo também é. Escolha o caminho que deixa a conta mais fácil.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: setenta minutos não cabem numa hora',
      quem: D,
      diz: 'Das 9h50 às 11h20: 1\u00a0120 − 950 = 170. Dá 1 hora e 70 minutos!',
      fig: desenho(
        640,
        120,
        'Linha do tempo de 9h50 a 11h20, com pulos de 10, 60 e 20 minutos',
        linhaDoTempo(
          60,
          66,
          520,
          [
            [min(9, 50), '9h50', -8],
            [min(10), '10h', 6],
            [min(11), '11h'],
            [min(11, 20), '11h20'],
          ],
          [
            [min(9, 50), min(10), '10 min'],
            [min(10), min(11), '60 min', 'verde'],
            [min(11), min(11, 20), '20 min', 'coral'],
          ],
        ),
      ),
      p: [
        'Setenta minutos já passam de uma hora. Na conta de Dedé, cada hora valeu 100 minutos, mas ela só tem **60**.',
        'Na linha do tempo: 10 + 60 + 20 = 90 minutos. São **1 hora e 30 minutos**.',
      ],
    },
    lembre: 'Deu mais de 59 minutos? Separe 60 e forme mais uma hora.',
    vez: [
      {
        p: 'Um filme vai das 7h45 às 9h10. Complete os pulos. Quantos minutos ele dura?',
        fig: desenho(
          600,
          100,
          'Linha do tempo de 7h45 a 9h10, com três pulos para completar',
          linhaDoTempo(
            60,
            64,
            470,
            [
              [min(7, 45), '7h45', -4],
              [min(8), '8h'],
              [min(9), '9h'],
              [min(9, 10), '9h10', 8],
            ],
            [
              [min(7, 45), min(8), ''],
              [min(8), min(9), '', 'verde'],
              [min(9), min(9, 10), '', 'coral'],
            ],
          ),
        ),
        onde: 'Minutos:',
        r: 'São 15 minutos até as 8h, 60 até as 9h e mais 10: **85 minutos**, ou 1 hora e 25 minutos.',
      },
      {
        p: 'A aula de violão começa às 3h20 e dura 75 minutos. A que horas ela termina?',
        onde: 'Termina às:',
        r: 'Com 60 minutos, chega às 4h20. Faltam 15 minutos: a aula termina às **4h35**.',
      },
      {
        p: 'Um passeio foi das 8h40 às 10h25. Debinha disse: “1 hora e 45 minutos”. Dedé disse: “105 minutos”. Quem acertou? Por quê?',
        linhas: 2,
        r: '**Os dois.** Os pulos são 20 + 60 + 25 = 105 minutos. Separando 60 minutos para formar 1 hora, sobram 45. É o mesmo tempo, dito de dois jeitos.',
      },
    ],
    jogo: ['basico', 'Treino antes e depois das dez'],
  },
  {
    titulo: 'Padrões em números, tabelas e desenhos',
    assunto: 'Padrões',
    ideia:
      'Quando uma fila se repete, ache o bloco que volta sempre e pule de bloco em bloco. O que sobra mostra quem está na posição que você procura.',
    partes: [
      {
        t: 'Pular de bloco em bloco',
        antes: [
          'Debinha faz uma pulseira sempre na mesma ordem: azul, verde, amarela e rosa. Essas 4 cores são o **bloco** que se repete. **De que cor vai ser a miçanga 18?**',
        ],
        fig: desenho(
          640,
          230,
          'Dezoito miçangas numeradas, em blocos de quatro. Os blocos terminam em 4, 8, 12 e 16. Sobram as miçangas 17, azul, e 18, verde. Embaixo, o bloco: azul, verde, amarela e rosa',
          traco(
            [
              [8, 50],
              [632, 50],
            ],
            { b: 'cinza', e: 3 },
          ),
          ...Array.from({ length: 18 }, (_, i) =>
            micanga(26 + i * 34.6, 50, i + 1, i === 17 ? 19 : 16),
          ),
          seta(26 + 17 * 34.6, 6, 26 + 17 * 34.6, 26, { b: 'coral' }),
          ...[0, 1, 2, 3].map((b) =>
            chave(12 + b * 138.4, 144 + b * 138.4 - 10, 76, `até o ${(b + 1) * 4}`, { t: 17 }),
          ),
          chave(566, 632, 76, 'sobram 2', { t: 17, c: 'coral' }),
          txt(150, 178, 'o bloco:', { t: 18, a: 'end' }),
          ...['azul', 'verde', 'amarela', 'rosa'].map(
            (s, i) =>
              circ(206 + i * 104, 172, 25, {
                c: CORES_DA_PULSEIRA[i],
                b: i === 1 ? 'coral' : 'noite',
                e: i === 1 ? 4 : 2,
              }) +
              txt(206 + i * 104, 179, `${i + 1}ª`, { t: 20 }) +
              txt(206 + i * 104, 220, s, { t: 17, c: i === 1 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'Pule de 4 em 4: 4, 8, 12, 16. O próximo pulo já passaria do 18. Do 16 até o 18, **sobram 2** miçangas. A segunda do bloco é a verde. Então a miçanga 18 é **verde**.',
        ],
      },
      {
        t: 'Quando não sobra nada',
        antes: [
          'E a miçanga 20? Debinha pulou de bloco em bloco: 4, 8, 12, 16, 20. Não sobrou nenhuma. **A miçanga 20 é a primeira ou a última do bloco?**',
        ],
        fig: desenho(
          640,
          180,
          'Cinco blocos de quatro miçangas, com um pulo para cada bloco. O quinto bloco termina na miçanga 20, que é rosa',
          ...[0, 1, 2, 3, 4].map(
            (b) =>
              seta(b ? 110 + (b - 1) * 127 + 5 : 8, 78, 110 + b * 127 - 5, 78, {
                curva: 26,
                b: b === 4 ? 'coral' : 'azul',
              }) +
              txt(b ? 47 + b * 127 : 59, 28, (b + 1) * 4, {
                t: 22,
                c: b === 4 ? 'coral' : 'azul',
              }) +
              ret(6 + b * 127, 86, 120, 50, {
                c: b === 4 ? 'amareloClaro' : 'papel',
                b: b === 4 ? 'coral' : 'cinza',
                e: 2,
                r: 10,
              }) +
              [1, 2, 3, 4]
                .map((k) => micanga(22 + b * 127 + (k - 1) * 29.4, 111, b * 4 + k, 13.4))
                .join('') +
              txt(66 + b * 127, 160, `bloco ${b + 1}`, { t: 17, c: b === 4 ? 'coral' : 'cinza' }),
          ),
        ),
        depois: [
          'O 20 fecha o quinto bloco. Então a miçanga 20 é a **última** do bloco, a rosa. Dedé contou de uma em uma e se perdeu duas vezes. Pular blocos é mais rápido e mais seguro.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: sobra zero não é o começo',
      quem: D,
      diz: 'Livro 15? Pulei 3, 6, 9, 12, 15. Não sobrou, volta ao começo: azul!',
      fig: desenho(
        640,
        150,
        'Estante com livros numerados de 1 a 16, na ordem azul, vermelho e verde. O livro 15 é verde e fecha o quinto bloco. O 16 é azul',
        ...Array.from({ length: 16 }, (_, i) => {
          const x = 20 + i * 34 + Math.floor(i / 3) * 10
          return (
            ret(x, i === 14 ? 14 : 24, 30, i === 14 ? 86 : 76, {
              c: [AZUL, '#f08a7c', 'verdeClaro'][i % 3],
              b: 'noite',
              e: i === 14 ? 3.4 : 2,
              r: 4,
            }) + txt(x + 15, 70, i + 1, { t: 17 })
          )
        }),
        ret(8, 101, 624, 9, { c: 'madeira', b: 'noite', e: 2, r: 3 }),
        ...[1, 2, 3, 4, 5].map((b) =>
          txt(69 + (b - 1) * 112, 138, `bloco ${b}`, { t: 17, c: b === 5 ? 'verde' : 'cinza' }),
        ),
        txt(20 + 15 * 34 + 50 + 15, 138, 'bloco 6', { t: 17, c: 'azul' }),
      ),
      p: [
        'Os livros vão na ordem azul, vermelho e verde. O 15 **fecha** o quinto bloco, então ele é o último do bloco: **verde**.',
        'O azul é o livro 16, que começa o bloco seguinte.',
      ],
    },
    lembre: 'Não sobrou nada? A posição é a última do bloco.',
    vez: [
      {
        p: 'Esta fila repete sempre as mesmas 5 figuras. Qual figura fica na posição 17?',
        fig: desenho(
          600,
          70,
          'Fila com triângulo, círculo, estrela, quadrado e losango, que se repetem, numeradas de 1 a 10',
          ...Array.from(
            { length: 10 },
            (_, i) =>
              FILA[i % 5]![1](40 + i * 52, 24) + txt(40 + i * 52, 64, i + 1, { t: 16, c: 'cinza' }),
          ),
          txt(568, 30, '…', { t: 26 }),
        ),
        onde: 'Figura:',
        r: 'O bloco tem 5 figuras. Pule: 5, 10, 15. Sobram 2, e a segunda figura do bloco é o **círculo**.',
      },
      {
        p: 'Na mesma fila, qual figura fica na posição 30?',
        onde: 'Figura:',
        r: 'Pulando de 5 em 5, o 30 fecha um bloco. Não sobra nada, então é a última figura do bloco: o **losango**.',
      },
      {
        p: 'Um colar repete vermelha, branca e preta. Dedé disse: “A miçanga 21 é vermelha”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Pulando de 3 em 3, o 21 fecha um bloco. Então a miçanga 21 é a última do bloco, a **preta**. A vermelha é a 22.',
      },
    ],
    jogo: ['intermediario', 'Depois do vinte vem quem?'],
  },
  {
    titulo: 'Frações com um inteiro de referência',
    assunto: 'Frações',
    ideia:
      'Uma fração sempre fala de um inteiro. Antes de calcular, pergunte: metade de quê? Quando uma parte sai, o que sobra vira o novo inteiro.',
    partes: [
      {
        t: 'Metade de quê?',
        antes: [
          'Dedé e Debinha ganharam uma barra de chocolate cada um. Cada um comeu **metade** da sua. Metade é uma de 2 partes iguais. **Os dois comeram a mesma quantidade?**',
        ],
        fig: desenho(
          640,
          190,
          'A barra de Dedé tem 8 quadradinhos, com 4 pintados. A barra de Debinha tem 18 quadradinhos, com 9 pintados',
          rosto(D, 36, 80, 32, 'azulClaro'),
          chocolate(84, 40, 4, 2, 40, 2),
          txt(164, 160, 'metade de 8 = 4', { t: 18 }),
          rosto(B, 316, 80, 32, 'coralClaro'),
          chocolate(364, 20, 6, 3, 40, 3),
          txt(484, 160, 'metade de 18 = 9', { t: 18 }),
        ),
        depois: [
          'Os dois comeram metade, mas Debinha comeu mais, porque a barra **inteira** dela é maior. Com **um terço** é do mesmo jeito: corte o inteiro em 3 partes iguais e pegue uma. Um terço da barra de Debinha são 6 quadradinhos.',
        ],
      },
      {
        t: 'O resto vira o novo inteiro',
        antes: [
          'Debinha tem 15 morangos. Ela usa um terço no bolo. Depois usa metade **do que sobrou** no suco. **Quantos morangos ficam na travessa?**',
        ],
        fig: desenho(
          640,
          210,
          'Em cima, 15 morangos em três grupos de 5, e um grupo vai para o bolo. Embaixo, os 10 que sobraram em dois grupos de 5: um vai para o suco e o outro fica',
          ...[0, 1, 2].map(
            (g) =>
              ret(120 + g * 170, 6, 160, 50, {
                c: g ? 'papel' : 'coralClaro',
                b: 'noite',
                e: 2,
                r: 10,
              }) +
              Array.from({ length: 5 }, (_, i) => morango(142 + g * 170 + i * 29, 30, 10)).join(''),
          ),
          txt(104, 38, '15', { t: 24, a: 'end' }),
          txt(200, 80, 'bolo: 5', { t: 17, c: 'coral' }),
          chave(294, 616, 64, 'sobram 10: o novo inteiro', { t: 17 }),
          ...[0, 1].map(
            (g) =>
              ret(290 + g * 170, 124, 160, 50, {
                c: g ? 'verdeClaro' : 'amareloClaro',
                b: 'noite',
                e: 2,
                r: 10,
              }) +
              Array.from({ length: 5 }, (_, i) => morango(312 + g * 170 + i * 29, 148, 10)).join(
                '',
              ),
          ),
          txt(274, 156, '10', { t: 24, a: 'end' }),
          txt(370, 198, 'suco: 5', { t: 17, c: '#8a6500' }),
          txt(540, 198, 'ficam 5', { t: 17, c: 'verde' }),
        ),
        depois: [
          'Um terço de 15 são 5, e sobram 10. Agora o inteiro é **10**, e não mais 15. Metade de 10 são 5. Ficam **5 morangos**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o terço era do resto',
      quem: D,
      diz: 'Colei metade das 30 figurinhas. Um terço de 30 é 10: dou 10!',
      fig: desenho(
        640,
        140,
        'Uma barra de 30 figurinhas. Metade, 15, já foi colada. As 15 que sobraram estão em três grupos de 5, e um grupo vai para Debinha',
        ret(20, 34, 300, 52, { c: 'linha', b: 'noite', e: 2 }),
        txt(170, 67, 'coladas: 15', { t: 19 }),
        ...[0, 1, 2].map(
          (i) =>
            ret(320 + i * 100, 34, 100, 52, {
              c: i ? 'papel' : 'coralClaro',
              b: 'noite',
              e: 2,
            }) + txt(370 + i * 100, 67, '5', { t: 22 }),
        ),
        chave(24, 616, 28, '30 figurinhas do começo', { t: 17, acima: true, c: 'cinza' }),
        chave(324, 616, 92, 'sobraram 15: o inteiro agora', { t: 17 }),
      ),
      p: [
        'Dedé quer dar um terço **do que sobrou**. Depois de colar metade, sobraram 15 figurinhas. O terço é desses 15.',
        '15 em 3 grupos iguais dá **5** em cada um. Ele dá 5 para Debinha e fica com 10.',
      ],
    },
    lembre: 'A cada passo, pergunte de novo: qual é o inteiro agora?',
    vez: [
      {
        p: 'Pinte metade da barra. Depois, risque um terço do que sobrou. Quantos quadradinhos ficam em branco?',
        fig: desenho(
          600,
          80,
          'Barra de 24 quadradinhos, em duas linhas de 12',
          repetir(
            24,
            12,
            38,
            38,
            (a, b) => ret(a, b, 38, 38, { c: 'papel', b: 'noite', e: 2 }),
            72,
            2,
          ),
        ),
        onde: 'Em branco:',
        r: 'Metade de 24 são 12, e sobram 12. Um terço de 12 são 4. Ficam em branco 12 − 4 = **8 quadradinhos**.',
      },
      {
        p: 'Debinha tinha 36 adesivos e usou um terço. Do que sobrou, deu um terço para Dedé. Com quantos ela ficou?',
        onde: 'Adesivos:',
        r: 'Um terço de 36 são 12, e sobram 24. Um terço de 24 são 8. Ela ficou com 24 − 8 = **16 adesivos**.',
      },
      {
        p: 'Um terço de 12 bolas e metade de 8 bolas são a mesma quantidade? Por quê?',
        linhas: 2,
        r: '**Sim.** Um terço de 12 são 4, e metade de 8 também são 4. As frações são diferentes, mas os inteiros também são.',
      },
    ],
    jogo: ['intermediario', 'Um terço do que sobrou'],
  },
  {
    titulo: 'Igualdades que se mantêm',
    assunto: 'Balanças',
    ideia:
      'Balança reta quer dizer pesos iguais. Se você tira o mesmo dos dois lados, ela continua reta. Assim dá para descobrir um peso escondido.',
    partes: [
      {
        t: 'Tirar o mesmo dos dois lados',
        antes: [
          'Num prato, Debinha pôs 3 latinhas iguais e 2 pesinhos. No outro, pôs 20 pesinhos. A balança ficou reta. **O que ela pode tirar sem entortar a balança?**',
        ],
        fig: desenho(
          640,
          216,
          'À esquerda, uma balança reta com 3 latinhas e 2 pesinhos de um lado e 20 pesinhos do outro. À direita, a mesma balança depois de tirar 2 pesinhos de cada lado: 3 latinhas e 18 pesinhos',
          balanca(
            152,
            76,
            [0, 1, 2].map((i) => lata(-57 + i * 32, 0, 30, 58)).join('') + pesos(49, 2, 1, 14),
            pesos(0, 20, 7, 15),
            0,
            86,
            92,
          ),
          balanca(
            488,
            76,
            [0, 1, 2].map((i) => lata(-47 + i * 32, 0, 30, 58)).join(''),
            pesos(0, 18, 7, 15),
            0,
            86,
            92,
          ),
          seta(302, 76, 336, 76, { b: 'coral', e: 4 }),
          txt(62, 106, '3 latinhas + 2', { t: 17 }),
          txt(238, 106, '20', { t: 20 }),
          txt(402, 106, '3 latinhas', { t: 17 }),
          txt(574, 106, '18', { t: 20 }),
          txt(152, 200, 'antes', { t: 17, c: 'cinza' }),
          txt(488, 200, 'sem 2 pesinhos de cada lado', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Se tirar 2 pesinhos de um lado só, ela entorta. Se tirar **2 de cada lado**, ela continua reta. É como um cabo de guerra empatado: sai uma pessoa de cada time, e continua empatado.',
        ],
      },
      {
        t: 'Repartir e conferir',
        antes: [
          'Agora, 3 latinhas iguais pesam o mesmo que 18 pesinhos. Dedé foi chutando: 5 é pouco, 7 é muito. Debinha repartiu os 18 em 3 grupos iguais. **Quanto pesa cada latinha?**',
        ],
        fig: desenho(
          640,
          200,
          'Três latinhas, cada uma igual a um grupo de 6 pesinhos. Embaixo, a conferência: 6 mais 6 mais 6 mais 2 é igual a 20',
          ...[0, 1, 2].map(
            (g) =>
              lata(8 + g * 218, 98, 58, 90) +
              txt(86 + g * 218, 62, '=', { t: 30 }) +
              repetir(6, 3, 30, 30, (a, b) => unidade(a, b, 27), 106 + g * 218, 24) +
              txt(150 + g * 218, 108, '6 pesinhos', { t: 17, c: 'cinza' }),
          ),
          etiqueta(320, 164, 'Conferir: 6 + 6 + 6 + 2 = 20', {
            t: 20,
            w: 310,
            fundo: 'verdeClaro',
          }),
          certo(498, 164, 15),
        ),
        depois: [
          '18 ÷ 3 = 6, então cada latinha pesa **6 pesinhos**. Para ter certeza, volte à balança do começo: 3 latinhas de 6 são 18, e mais 2 são 20. É igual ao outro prato!',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: tirar de um lado só',
      quem: D,
      diz: 'Tirei os 3 pesos das abóboras. As 2 abóboras pesam 17 quilos!',
      fig: desenho(
        640,
        180,
        'À esquerda, a balança torta: 2 abóboras contra 17 pesos de um quilo. À direita, a balança reta: 2 abóboras e 14 pesos',
        balanca(152, 84, abobora(-24, 0, 23) + abobora(24, 0, 23), pesos(0, 17, 9, 12), 1, 86, 50),
        balanca(488, 84, abobora(-24, 0, 23) + abobora(24, 0, 23), pesos(0, 14, 7, 12), 0, 86, 50),
        txt(238, 126, '17 kg', { t: 17 }),
        txt(574, 110, '14 kg', { t: 17 }),
        errado(44, 154),
        txt(64, 160, 'tirou 3 de um lado só', { t: 17, a: 'start', c: 'coral' }),
        certo(372, 154),
        txt(392, 160, 'tirou 3 dos dois lados', { t: 17, a: 'start', c: 'verde' }),
      ),
      p: [
        'No começo, 2 abóboras e 3 quilos equilibravam 17 quilos. Dedé tirou 3 de **um lado só**, e a balança entortou.',
        'Tirando 3 do outro prato também, ficam 14 quilos: **7 quilos** em cada abóbora.',
      ],
    },
    lembre: 'O que sai de um prato tem de sair do outro também.',
    vez: [
      {
        p: 'A balança está reta. Os 4 potes são iguais. Quantos pesinhos pesa cada pote?',
        fig: desenho(
          600,
          120,
          'Balança reta com 4 potes e 1 pesinho de um lado e 13 pesinhos do outro',
          balanca(
            300,
            56,
            [0, 1, 2, 3].map((i) => lata(-57 + i * 25, 0, 23, 42, 'coralClaro')).join('') +
              pesos(50, 1, 1, 14),
            pesos(0, 13, 7, 15),
            0,
            150,
            46,
          ),
          txt(150, 82, '4 potes + 1 pesinho', { t: 17 }),
          txt(450, 82, '13 pesinhos', { t: 17 }),
        ),
        onde: 'Cada pote:',
        r: 'Tire 1 pesinho de cada lado: 4 potes pesam 12 pesinhos. 12 ÷ 4 = **3 pesinhos** em cada pote.',
      },
      {
        p: 'Cinco sacos iguais e mais 4 quilos pesam o mesmo que 29 quilos. Quantos quilos pesa cada saco?',
        onde: 'Quilos:',
        r: 'Tire 4 quilos dos dois lados: os 5 sacos pesam 25 quilos. 25 ÷ 5 = **5 quilos**. Conferindo: 5 sacos de 5 são 25, e mais 4 são 29.',
      },
      {
        p: 'A balança está reta. Num prato, 1 caixa e 6 pesinhos. No outro, 2 caixas iguais a essa. Quanto pesa cada caixa? Por quê?',
        linhas: 2,
        r: 'Tire **uma caixa de cada lado**, e a balança continua reta. Sobram 6 pesinhos num prato e 1 caixa no outro. Cada caixa pesa **6 pesinhos**.',
      },
    ],
    jogo: ['basico', 'Caixas dos dois lados'],
  },
]
