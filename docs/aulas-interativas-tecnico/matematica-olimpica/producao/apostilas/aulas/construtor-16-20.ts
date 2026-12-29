import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  carrinho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  linhas,
  moeda,
  morango,
  poli,
  repetir,
  ret,
  rosto,
  saco,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { fatia, fracao, retaReal } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const AZUL = '#7fa9f8'
const ROSA = '#f29ac0'
const UVA = '#a98be0'
const LIMAO = '#a9dc8a'
const LARANJA = '#ffb27a'
const LISO = { b: 'noite', e: 2 } as const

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
        r: 4,
        ...LISO,
      }),
    x,
    y,
  )
/** Bandeirinha fincada na reta. */
const bandeirinha = (x: number, y: number, c: Cor = 'coral', h = 36) =>
  traco(
    [
      [x, y],
      [x, y - h],
    ],
    { e: 3 },
  ) +
  poli(
    [
      [x, y - h],
      [x + 22, y - h + 8],
      [x, y - h + 16],
    ],
    { c, ...LISO },
  )
/**
 * Reta do 0 até `ate`, com cada inteiro cortado em `n` partes iguais. Cada bandeira diz quantas partes
 * conta e, se quiser, a fração do lado dela.
 */
const pista = (
  x: number,
  y: number,
  w: number,
  n: number,
  bandeiras: { k: number; c?: Cor; fracao?: boolean }[],
  ate = 1,
) => {
  const X = (k: number) => x + (k / (n * ate)) * w
  return (
    traco(
      [
        [x, y],
        [x + w, y],
      ],
      { e: 4 },
    ) +
    Array.from(
      { length: n * ate + 1 },
      (_, k) =>
        traco(
          [
            [X(k), y - 8],
            [X(k), y + 8],
          ],
          { e: k % n ? 2.4 : 4 },
        ) + (k % n ? '' : txt(X(k), y + 27, k / n, { t: 17 })),
    ).join('') +
    bandeiras
      .map(
        (b) =>
          bandeirinha(X(b.k), y, b.c) +
          (b.fracao ? fracao(X(b.k) + 38, y - 27, b.k, n, { t: 18 }) : ''),
      )
      .join('')
  )
}
/** Barra cortada em `n` partes iguais, com as primeiras `k` pintadas. */
const partida = (
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  k: number,
  c: Cor,
  resto: Cor = 'papel',
) =>
  Array.from({ length: n }, (_, i) =>
    ret(x + (i * w) / n, y, w / n, h, { c: i < k ? c : resto, ...LISO }),
  ).join('')
const emPe = (x: number, y1: number, y2: number, c: Cor = 'coral') =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { b: c, e: 2.6, tracejado: true },
  )
const balaozinho = (x: number, y: number, c: Cor) =>
  traco(
    [
      [x, y + 8],
      [x, y + 18],
    ],
    { e: 1.4, b: 'cinza' },
  ) + circ(x, y, 7.6, { c, b: 'noite', e: 1.6 })
/** Uma casa do número, com o nome em cima e o algarismo embaixo. */
const casa = (x: number, y: number, w: number, nome: string, algarismo: number, c: Cor) =>
  ret(x, y, w, 30, { c, ...LISO }) +
  txt(x + w / 2, y + 21, nome, { t: 16 }) +
  ret(x, y + 30, w, 52, { c: 'papel', ...LISO }) +
  txt(x + w / 2, y + 69, algarismo, { t: 36 })
const PINTAS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
}
const dado = (x: number, y: number, l: number, n: number) =>
  ret(x, y, l, l, { c: 'papel', r: 8, ...LISO }) +
  PINTAS[n]!.map(([a, b]) =>
    circ(x + l / 2 + a * l * 0.26, y + l / 2 + b * l * 0.26, l * 0.09, { c: 'noite' }),
  ).join('')
const picole = (x: number, y: number, c: Cor) =>
  ret(x - 4, y + 44, 8, 24, { c: 'madeiraClara', r: 3, ...LISO }) +
  ret(x - 16, y, 32, 50, { c, r: 13, ...LISO })
/** Os dois lados da moeda do sorteio. */
const lado = (x: number, y: number, s: string, r = 28, c: Cor = 'amarelo') =>
  circ(x, y, r, { c, ...LISO }) +
  circ(x, y, r * 0.82, { b: '#b98900', e: 1.4 }) +
  txt(x, y + (s === '?' ? 10 : 5), s, { t: s === '?' ? 28 : 15 })

const UVAS = 5
const LIMOES = 2
/** As fatias da roda que têm estrela, contando a partir do alto. */
const COM_ESTRELA = [1, 4]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Fração: metade de quê?',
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
          'Os dois comeram metade. Mas Debinha comeu mais, porque a barra **inteira** dela é maior. **Um terço** funciona do mesmo jeito: corte o inteiro em 3 partes iguais e pegue uma. Um terço da barra de Debinha são 6 quadradinhos.',
        ],
      },
      {
        t: 'O resto vira o novo inteiro',
        antes: [
          'Debinha tem 15 morangos. Primeiro, ela usa um terço no bolo. Depois, usa metade **do que sobrou** no suco. **Quantos morangos ficam na travessa?**',
        ],
        fig: desenho(
          640,
          210,
          'Em cima, 15 morangos em três grupos de 5, e um grupo vai para o bolo. Embaixo, os 10 que sobraram em dois grupos de 5: um vai para o suco e o outro fica',
          ...[0, 1, 2].map(
            (g) =>
              ret(120 + g * 170, 6, 160, 50, { c: g ? 'papel' : 'coralClaro', r: 10, ...LISO }) +
              Array.from({ length: 5 }, (_, i) => morango(142 + g * 170 + i * 29, 30, 10)).join(''),
          ),
          txt(104, 38, '15', { t: 24, a: 'end' }),
          txt(200, 80, 'bolo: 5', { t: 17, c: 'coral' }),
          chave(294, 616, 64, 'sobram 10: o novo inteiro', { t: 17 }),
          ...[0, 1].map(
            (g) =>
              ret(290 + g * 170, 124, 160, 50, {
                c: g ? 'verdeClaro' : 'amareloClaro',
                r: 10,
                ...LISO,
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
      diz: 'Prendi metade dos 30 balões. Um terço de 30 é 10: toma 10, Debinha!',
      fig: desenho(
        640,
        150,
        'Trinta balões em fila. Quinze estão na parede. Os 15 que sobraram estão em três grupos de 5, e um grupo vai para Debinha',
        ret(20, 34, 300, 66, { c: 'linha', ...LISO }),
        ...Array.from({ length: 15 }, (_, i) =>
          balaozinho(20 + (i + 0.5) * 20, 50, [AZUL, 'amarelo', 'coral'][i % 3]!),
        ),
        txt(170, 92, 'na parede: 15', { t: 17 }),
        ...[0, 1, 2].map(
          (g) =>
            ret(320 + g * 100, 34, 100, 66, { c: g ? 'papel' : 'coralClaro', ...LISO }) +
            Array.from({ length: 5 }, (_, i) =>
              balaozinho(320 + g * 100 + (i + 0.5) * 20, 50, [AZUL, 'amarelo', 'coral'][i % 3]!),
            ).join('') +
            txt(370 + g * 100, 92, g ? '5' : 'Debinha: 5', { t: g ? 17 : 15.5 }),
        ),
        chave(24, 616, 28, '30 balões do começo', { t: 17, acima: true, c: 'cinza' }),
        chave(324, 616, 106, 'sobraram 15: o inteiro agora', { t: 17 }),
      ),
      p: [
        'Dedé quer dar um terço **do que sobrou**. Metade foi para a parede, e sobraram 15 balões. O terço é desses 15.',
        '15 em 3 grupos iguais dá **5** em cada um. Debinha fica com 5 balões, e sobram 10.',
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
          repetir(24, 12, 38, 38, (a, b) => ret(a, b, 38, 38, { c: 'papel', ...LISO }), 72, 2),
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
        p: 'Um terço de 21 bolas e metade de 14 bolas são a mesma quantidade? Por quê?',
        linhas: 2,
        r: '**Sim.** Um terço de 21 são 7, e metade de 14 também são 7. As frações são diferentes, mas os inteiros também são.',
      },
    ],
    jogo: ['intermediario', 'Um terço do que sobrou'],
  },
  {
    titulo: 'Frações na reta',
    assunto: 'Frações',
    ideia:
      'Cada fração tem um lugar na reta. O número de baixo diz em quantas partes iguais o inteiro foi cortado. O de cima diz quantas partes você conta.',
    partes: [
      {
        t: 'A pista cortada em partes iguais',
        antes: [
          'Dedé vai correr 1 quilômetro. Na reta, a largada é o 0, e a chegada é o 1. Cada pista foi cortada em partes iguais. **O que fica mais perto da largada: {{1|3}} ou {{1|5}}?**',
        ],
        fig: desenho(
          640,
          230,
          'Três retas iguais, do 0 ao 1. A primeira está cortada em 2 partes, com a bandeira em um meio. A segunda, em 3, com a bandeira em um terço. A terceira, em 5, com bandeiras em um quinto e em dois quintos',
          ...[2, 3, 5].map(
            (n, i) =>
              txt(8, 50 + i * 76, `${n} partes`, { t: 17, a: 'start', c: 'cinza' }) +
              pista(
                110,
                44 + i * 76,
                500,
                n,
                n === 5
                  ? [
                      { k: 1, fracao: true },
                      { k: 2, fracao: true, c: AZUL },
                    ]
                  : [{ k: 1, fracao: true }],
              ),
          ),
        ),
        depois: [
          'A bandeira de {{1|5}} fica mais perto: quanto mais partes, menor é cada uma. O número de baixo é o **denominador**, que conta as partes do inteiro. O de cima é o **numerador**, que conta as suas partes. Para {{2|5}}, ande duas partes.',
        ],
      },
      {
        t: 'Dividir tortas e passar do inteiro',
        antes: [
          'Debinha vai dividir **2 tortas** em partes iguais com Dedé e Zappy. São 3 amigos. Ela corta cada torta em 3 partes iguais e dá uma fatia de cada. **Quanto cada um recebe?**',
        ],
        fig: desenho(
          640,
          210,
          'Duas tortas cortadas em 3 fatias iguais, uma para cada amigo. Dedé, Debinha e Zappy recebem dois terços cada um. Embaixo, uma reta do 0 ao 2 cortada em terços, com bandeiras em dois terços e em quatro terços',
          ...[54, 168].flatMap((x) =>
            (['azulClaro', 'coralClaro', 'amareloClaro'] as const).map((c, i) =>
              fatia(x, 54, 48, i * 120, i * 120 + 120, { c, ...LISO }),
            ),
          ),
          seta(228, 54, 266, 54, { b: 'cinza' }),
          ...(
            [
              [D, 'azulClaro'],
              [B, 'coralClaro'],
              ['zappy', 'amareloClaro'],
            ] as const
          ).map(([quem, c], i) => {
            const x = 302 + i * 118
            return (
              rosto(quem, x, 32, 24, c) +
              circ(x + 54, 32, 24, { b: 'cinza', e: 1.6, tracejado: true }) +
              fatia(x + 54, 32, 24, 0, 120, { c, ...LISO }) +
              fatia(x + 54, 32, 24, 120, 240, { c, ...LISO }) +
              fracao(x + 27, 82, 2, 3, { t: 19 })
            )
          }),
          pista(
            60,
            176,
            520,
            3,
            [
              { k: 2, fracao: true },
              { k: 4, fracao: true, c: AZUL },
            ],
            2,
          ),
        ),
        depois: [
          'Cada amigo recebe 2 fatias de {{1|3}}. Então 2 ÷ 3 = {{2|3}} de torta. E {{4|3}}? Três terços completam 1 torta, e o quarto terço começa outra. Na reta, a bandeira passa do 1.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: número maior embaixo, pedaço maior?',
      quem: B,
      diz: 'Quero o pedaço mais comprido. 7 é mais que 4: quero {{1|7}}!',
      fig: desenho(
        640,
        124,
        'Duas fitas do mesmo tamanho. A azul está cortada em 4 partes iguais, com uma acesa. A rosa está cortada em 7, com uma acesa. A parte azul é mais comprida',
        partida(40, 6, 560, 48, 4, 1, AZUL, '#dfe9fd'),
        fracao(110, 30, 1, 4, { t: 20 }),
        partida(40, 70, 560, 48, 7, 1, ROSA, '#fde3ee'),
        fracao(80, 94, 1, 7, { t: 20 }),
      ),
      p: [
        'O número de baixo não é o tamanho do pedaço. Ele diz em quantas partes a fita foi cortada. Com o mesmo inteiro, **menos partes dão pedaços maiores**.',
        'Então {{1|4}} é maior que {{1|7}}. Debinha trocou e levou o pedaço da fita azul.',
      ],
    },
    lembre: 'Com o mesmo inteiro, quanto mais partes, menor é cada uma.',
    vez: [
      {
        p: 'Que fração a bandeira marca?',
        fig: desenho(
          600,
          70,
          'Reta do 0 ao 1 cortada em 8 partes iguais, com uma bandeira na quinta marca depois do 0',
          pista(50, 42, 500, 8, [{ k: 5 }]),
        ),
        onde: 'Fração:',
        r: 'O inteiro foi cortado em 8 partes iguais. Do 0 até a bandeira são 5 partes: **{{5|8}}**.',
      },
      {
        p: 'São 3 pães compridos, todos iguais, para 5 crianças. Cada uma recebe a mesma quantidade. Quanto cada uma recebe?',
        onde: 'Cada uma:',
        r: 'Corte cada pão em 5 partes iguais e dê uma parte de cada pão. São 3 partes de {{1|5}}: 3 ÷ 5 = **{{3|5}} de pão**.',
      },
      {
        p: 'Ponha em ordem, da menor para a maior: {{1|6}}, {{7|6}} e {{1|9}}. Por quê?',
        linhas: 2,
        r: '**{{1|9}}, {{1|6}} e {{7|6}}**. Com 9 partes, cada uma é menor que com 6. E {{7|6}} passa do 1, porque 6 sextos já fazem o inteiro.',
      },
    ],
    jogo: ['basico', 'O sapo entre o zero e o um'],
  },
  {
    titulo: 'Frações com o mesmo valor',
    assunto: 'Frações equivalentes',
    ideia:
      'Frações equivalentes têm nomes diferentes e o mesmo tamanho. Para comparar duas frações, corte os dois inteiros em pedaços iguais.',
    partes: [
      {
        t: 'O mesmo pedaço, com outros nomes',
        antes: [
          'Dedé e Debinha ganharam sanduíches do mesmo tamanho. O de Dedé foi cortado em 2 partes, e ele comeu 1. O de Debinha foi cortado em 4, e ela comeu 2. **Quem comeu mais?**',
        ],
        fig: desenho(
          640,
          190,
          'Três barras do mesmo tamanho. Na primeira, 1 de 2 partes pintada. Na segunda, 2 de 4. Na terceira, 4 de 8. A parte pintada termina na mesma linha nas três',
          rosto(D, 58, 32, 24, 'azulClaro'),
          partida(110, 10, 400, 44, 2, 1, 'madeira'),
          fracao(550, 32, 1, 2),
          rosto(B, 58, 94, 24, 'coralClaro'),
          partida(110, 72, 400, 44, 4, 2, 'madeira'),
          fracao(550, 94, 2, 4),
          linhas(54, 150, ['cada quarto', 'ao meio'], { t: 16, c: 'cinza' }),
          partida(110, 134, 400, 44, 8, 4, 'madeira'),
          fracao(550, 156, 4, 8),
          emPe(310, 0, 188),
        ),
        depois: [
          'Ninguém: as duas partes pintadas vão até o mesmo lugar. Corte cada quarto ao meio. As partes da barra dobram e as pintadas também: é {{4|8}}. São **frações equivalentes**: mudam de nome, mas não de tamanho.',
        ],
      },
      {
        t: 'Cortar igual para comparar',
        antes: [
          'No passeio de bicicleta, as garrafinhas eram iguais. Dedé bebeu {{1|2}} da água, e Debinha bebeu {{3|5}}. Os pedaços têm tamanhos diferentes. **Quem bebeu mais?**',
        ],
        fig: desenho(
          640,
          200,
          'A barra de Dedé, com 1 de 2 partes pintada, vira uma barra com 5 de 10. A de Debinha, com 3 de 5 partes pintadas, vira uma barra com 6 de 10',
          ...(
            [
              [D, 'azulClaro', 1, 2, AZUL],
              [B, 'coralClaro', 3, 5, ROSA],
            ] as const
          ).map(([quem, fundo, a, b, c], i) => {
            const y = 8 + i * 102
            return (
              rosto(quem, 30, y + 20, 24, fundo) +
              partida(70, y, 230, 40, b, a, c) +
              fracao(185, y + 65, a, b, { t: 20 }) +
              seta(314, y + 20, 350, y + 20, { b: 'cinza' }) +
              partida(364, y, 230, 40, 10, (a * 10) / b, c) +
              fracao(479, y + 65, (a * 10) / b, 10, { t: 20 })
            )
          }),
        ),
        depois: [
          'Corte cada metade em 5 e cada quinto em 2. Agora as duas barras têm 10 partes iguais, e é só contar: {{5|10}} para Dedé e {{6|10}} para Debinha. **Debinha bebeu mais.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: mais um em cima e mais um embaixo',
      quem: D,
      diz: 'Somei 1 em cima e 1 embaixo: {{2|5}} virou {{3|6}}. É a mesma quantidade!',
      fig: desenho(
        640,
        178,
        'Três barras iguais e uma linha no meio delas. Debinha pintou 2 de 5 partes e parou antes da linha. Dedé pintou 3 de 6 e chegou na linha. Na barra de 10 partes, 4 pintadas param no mesmo lugar que as de Debinha',
        txt(310, 12, 'metade', { t: 16, c: 'coral' }),
        rosto(B, 62, 40, 19, 'coralClaro'),
        partida(110, 21, 400, 38, 5, 2, ROSA),
        fracao(545, 40, 2, 5, { t: 19 }),
        rosto(D, 62, 92, 19, 'azulClaro'),
        partida(110, 73, 400, 38, 6, 3, AZUL),
        fracao(545, 92, 3, 6, { t: 19 }),
        errado(590, 92, 12),
        partida(110, 125, 400, 38, 10, 4, ROSA),
        fracao(545, 144, 4, 10, { t: 19 }),
        certo(590, 144, 12),
        emPe(310, 18, 172),
      ),
      p: [
        'Debinha pintou {{2|5}} de um painel. No outro painel, igual, {{3|6}} chega certinho na metade. Já {{2|5}} termina antes. Então Dedé pintou mais.',
        'Para mudar só o nome, corte todas as partes do mesmo jeito: {{2|5}} = {{4|10}}.',
      ],
    },
    lembre: 'Cortar todas as partes do mesmo jeito muda o nome, e não o tamanho.',
    vez: [
      {
        p: 'Corte cada parte em 3 pedaços iguais. Que fração fica pintada?',
        fig: desenho(
          600,
          54,
          'Barra cortada em 4 partes iguais, com 1 pintada',
          partida(60, 4, 480, 46, 4, 1, LARANJA),
        ),
        onde: 'Fração:',
        r: 'Eram 4 partes, com 1 pintada. Agora são 12, com 3 pintadas: **{{3|12}}**, do mesmo tamanho que {{1|4}}.',
      },
      {
        p: 'Dedé encheu {{1|3}} do balde dele. Debinha encheu {{2|5}} de um balde igual. Quem encheu mais?',
        onde: 'Quem:',
        r: 'Corte cada terço em 5 e cada quinto em 3: são 15 partes iguais. Dedé tem {{5|15}}, e Debinha, {{6|15}}. **Debinha** encheu mais.',
      },
      {
        p: 'As frações {{3|4}} e {{4|5}} são equivalentes? Por quê?',
        linhas: 2,
        r: '**Não.** Com 20 partes iguais, {{3|4}} é {{15|20}}, e {{4|5}} é {{16|20}}. Somar 1 em cima e 1 embaixo mudou o tamanho.',
      },
    ],
    jogo: ['basico', 'Chocolates do mesmo tamanho'],
  },
  {
    titulo: 'Números com vírgula',
    assunto: 'Décimos e centésimos',
    ideia:
      'Antes da vírgula ficam os inteiros. Depois dela, os décimos e os centésimos. Para comparar, olhe casa por casa, a partir dos inteiros.',
    partes: [
      {
        t: 'Décimos e centésimos de um real',
        antes: [
          'Debinha contou **R$ 4,35** no cofrinho. Um real vira 10 moedas de 10 centavos: cada uma é um **décimo** do real. Em 100 partes, cada uma é um **centésimo**: 1 centavo. **Quantos décimos tem esse dinheiro?**',
        ],
        fig: desenho(
          640,
          180,
          'O número 4,35 nas casas: 4 inteiros, 3 décimos e 5 centésimos. Embaixo, 4 moedas de 1 real, 3 moedas de 10 centavos e 5 moedas de 1 centavo',
          casa(35, 6, 170, 'inteiros', 4, 'amarelo'),
          casa(235, 6, 170, 'décimos', 3, ROSA),
          casa(435, 6, 170, 'centésimos', 5, LARANJA),
          txt(220, 80, ',', { t: 44, c: 'coral' }),
          ...Array.from({ length: 4 }, (_, i) => moeda(120 + (i - 1.5) * 40, 116, '1', 18)),
          ...Array.from({ length: 3 }, (_, i) => moeda(320 + (i - 1) * 38, 116, '10', 16)),
          ...Array.from({ length: 5 }, (_, i) => moeda(520 + (i - 2) * 30, 116, '1', 13)),
          txt(120, 158, 'moedas de 1 real', { t: 16 }),
          txt(320, 158, 'de 10 centavos', { t: 16 }),
          txt(520, 158, 'de 1 centavo', { t: 16 }),
        ),
        depois: [
          'São **3 décimos**, que valem 30 centavos. E mais 5 centésimos, que valem 5 centavos. O zero no fim não muda o valor: 0,8 e 0,80 são iguais, porque 8 moedas de 10 são 80 centavos.',
        ],
      },
      {
        t: 'Entre o dois e o três',
        antes: [
          'No salto em distância, Dedé pulou **2,7 metros**, e Debinha pulou **2,58 metros**. Do 2 ao 3, a reta tem 10 partes iguais. Cada parte é um décimo. **Quem foi mais longe?**',
        ],
        fig: (() => {
          const r = retaReal(50, 98, 540, 2, 3, { passo: 0.1 })
          return desenho(
            640,
            234,
            'Reta do 2 ao 3 cortada em décimos. Debinha está em 2,58, entre o 2,5 e o 2,6. Dedé está em 2,7. Embaixo, uma tabela: Dedé tem 2 inteiros e 7 décimos; Debinha tem 2 inteiros, 5 décimos e 8 centésimos',
            r.svg,
            ...(
              [
                [B, 2.58, '2,58', 'coralClaro', 'coral'],
                [D, 2.7, '2,7', 'azulClaro', 'azul'],
              ] as const
            ).map(
              ([quem, v, s, fundo, c]) =>
                txt(r.em(v), 14, s, { t: 18, c }) +
                rosto(quem, r.em(v), 42, 21, fundo) +
                seta(r.em(v), 66, r.em(v), 89, { b: c }),
            ),
            tabela(
              110,
              142,
              [100, 100, 100, 120],
              [
                ['', 'inteiros', 'décimos', 'centésimos'],
                ['Dedé', 2, 7, ''],
                ['Debinha', 2, 5, 8],
              ],
              { h: 30, t: 17, marca: (l, c) => (l && c === 2 ? 'amarelo' : null) },
            ),
          )
        })(),
        depois: [
          'Compare casa por casa. Os inteiros empatam: 2 e 2. Nos décimos, 7 é mais que 5. **Dedé foi mais longe.** O lugar do 2,7 fica sete décimos depois do 2.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: ler os centésimos como inteiros',
      quem: D,
      diz: 'Meu carrinho andou 5,12 metros. 12 é mais que 3: ganhei do 5,3!',
      fig: (() => {
        const r = retaReal(60, 104, 520, 5, 5.5, { passo: 0.1 })
        return desenho(
          640,
          140,
          'Fita de medir do 5 ao 5,5. A frente do carrinho de Dedé está em 5,12. A frente do carrinho de Debinha está em 5,3, mais longe',
          r.svg,
          ...(
            [
              [5.12, 'Dedé: 5,12', AZUL, 'azul'],
              [5.3, 'Debinha: 5,3 = 5,30', 'coral', 'coral'],
            ] as const
          ).map(
            ([v, s, c, letra]) =>
              carrinho(r.em(v) - 30, 74, c, 1.25) +
              emPe(r.em(v), 44, 96, letra) +
              txt(r.em(v) - 30, 32, s, { t: 17, c: letra }),
          ),
        )
      })(),
      p: [
        'O carrinho de Debinha andou 5,3 metros. Os inteiros empatam. Nos décimos, Dedé tem 1, e Debinha tem 3. O carrinho **dela** foi mais longe.',
        'Ponha o zero que falta: 5,3 é igual a 5,30. Trinta centésimos são mais que doze.',
      ],
    },
    lembre: 'Primeiro compare os inteiros, depois os décimos, depois os centésimos.',
    vez: [
      {
        p: 'Que número com vírgula a seta marca?',
        fig: (() => {
          const r = retaReal(50, 50, 500, 6, 7, {
            passo: 0.1,
            rotulo: (n) => (Number.isInteger(n) ? String(n) : ' '),
          })
          return desenho(
            600,
            84,
            'Reta do 6 ao 7 cortada em 10 partes iguais, com uma seta na quarta marca depois do 6',
            r.svg,
            seta(r.em(6.4), 6, r.em(6.4), 38, { b: 'coral', e: 4 }),
          )
        })(),
        onde: 'Número:',
        r: 'Do 6 ao 7 são 10 partes iguais. A seta está 4 décimos depois do 6: **6,4**.',
      },
      {
        p: 'Ponha os preços em ordem, do menor para o maior: R$ 3,50, R$ 3,05 e R$ 3,45.',
        onde: 'Ordem:',
        r: 'Os reais empatam. Nos décimos, os algarismos são 5, 0 e 4. A ordem é **R$ 3,05, R$ 3,45 e R$ 3,50**.',
      },
      {
        p: 'Um caracol andou 1,6 metro, e outro andou 1,48 metro. Dedé disse que 1,48 é mais. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Os inteiros empatam e, nos décimos, 6 é mais que 4. Com o zero, 1,6 é 1,60, e 60 centésimos são mais que 48.',
      },
    ],
    jogo: ['basico', 'O cofrinho de centavos'],
  },
  {
    titulo: 'A chance de acontecer',
    assunto: 'Chance',
    ideia:
      'Primeiro, liste tudo o que pode sair. Se as partes são iguais, a chance é uma fração: as partes que servem, entre todas as partes.',
    partes: [
      {
        t: 'Tudo o que pode sair',
        antes: [
          'As 6 faces de um dado são iguais. Por isso, cada número tem a mesma chance. Agora, a caixa: são 5 picolés de uva e 2 de limão. Debinha vai pegar um sem olhar. **Qual sabor tem mais chance de sair?**',
        ],
        fig: desenho(
          640,
          232,
          'Em cima, as seis faces do dado, de 1 a 6. Embaixo, uma caixa com 5 picolés de uva e 2 de limão',
          ...[1, 2, 3, 4, 5, 6].map((n) => dado(40 + (n - 1) * 60, 6, 46, n)),
          linhas(420, 24, ['cada número tem', 'a mesma chance'], { t: 17, a: 'start' }),
          ret(40, 76, 560, 100, { c: 'azulClaro', r: 12, ...LISO }),
          ...Array.from({ length: UVAS + LIMOES }, (_, i) =>
            picole(80 + i * 80, 92, i < UVAS ? UVA : LIMAO),
          ),
          chave(48, 432, 182, `${UVAS} de uva`, { t: 18, c: 'roxo' }),
          chave(448, 592, 182, `${LIMOES} de limão`, { t: 18, c: 'verde' }),
        ),
        depois: [
          '**Uva**: são 5 entre 7 picolés. Mas também pode vir limão. Ter mais chance não é certeza. Certeza seria uma caixa só de uva. E morango é **impossível**, porque não tem nenhum.',
        ],
      },
      {
        t: 'A chance é uma fração',
        antes: [
          'Na quermesse, a roda tem 6 partes iguais, e 2 delas têm uma estrela. Se a seta parar numa estrela, Debinha ganha um brinde. **Qual é a chance de ganhar?**',
        ],
        fig: desenho(
          640,
          214,
          'Roda com 6 partes iguais, 2 delas com estrela, e uma seta no alto. Ao lado, a fração 2 sextos: 2 partes com estrela em cima e 6 partes ao todo embaixo',
          ...Array.from({ length: 6 }, (_, i) => {
            const tem = COM_ESTRELA.includes(i)
            const g = (i * Math.PI) / 3
            return (
              fatia(140, 118, 90, i * 60 - 30, i * 60 + 30, {
                c: tem ? 'amareloClaro' : i % 2 ? 'papel' : 'azulClaro',
                ...LISO,
              }) + (tem ? estrela(140 + 57 * Math.sin(g), 118 - 57 * Math.cos(g), 19) : '')
            )
          }),
          circ(140, 118, 8, { c: 'noite' }),
          poli(
            [
              [126, 4],
              [154, 4],
              [140, 36],
            ],
            { c: 'coral', ...LISO },
          ),
          fracao(340, 116, COM_ESTRELA.length, 6, { t: 56 }),
          seta(396, 82, 372, 82, { b: 'cinza' }),
          txt(406, 88, 'partes com estrela', { t: 18, a: 'start' }),
          seta(396, 152, 372, 152, { b: 'cinza' }),
          txt(406, 158, 'todas as partes', { t: 18, a: 'start' }),
        ),
        depois: [
          'As partes que servem são 2. Ao todo são 6. A chance é de 2 em 6, ou {{2|6}}. Essa conta só vale quando as partes são **iguais**. Se uma parte fosse bem maior, a seta pararia mais vezes nela.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a moeda não se lembra',
      quem: B,
      diz: 'Já deu cara 4 vezes seguidas. Agora tem que dar coroa!',
      fig: desenho(
        640,
        142,
        'Quatro moedas com cara. Na quinta jogada há uma interrogação, com duas setas iguais: uma para cara e outra para coroa, cada uma com a chance de um meio',
        ...Array.from(
          { length: 4 },
          (_, i) =>
            lado(44 + i * 68, 62, 'cara') +
            txt(44 + i * 68, 114, `${i + 1}ª`, { t: 17, c: 'cinza' }),
        ),
        lado(336, 62, '?', 30, 'papel'),
        txt(336, 116, '5ª jogada', { t: 17 }),
        seta(376, 50, 448, 34, { b: 'azul' }),
        seta(376, 76, 448, 92, { b: 'azul' }),
        lado(486, 32, 'cara'),
        fracao(546, 32, 1, 2, { t: 20 }),
        lado(486, 98, 'coroa'),
        fracao(546, 98, 1, 2, { t: 20 }),
      ),
      p: [
        'A moeda não se lembra do que já saiu. Em cada jogada são só 2 faces, cara e coroa. As duas têm a mesma chance: {{1|2}}.',
        'Na quinta jogada, pode dar cara de novo ou pode dar coroa. E deu cara outra vez!',
      ],
    },
    lembre: 'O que já saiu não muda a chance da próxima jogada.',
    vez: [
      {
        p: 'Dedé vai tirar uma bolinha deste saco sem olhar. Qual é a chance de sair uma azul?',
        fig: desenho(
          600,
          110,
          'Saco com 9 bolinhas: 4 azuis, 3 amarelas e 2 brancas',
          saco(300, 6, [AZUL, 'amarelo', AZUL, 'papel', AZUL, 'amarelo', 'amarelo', 'papel', AZUL]),
        ),
        onde: 'Chance:',
        r: 'São 4 bolinhas azuis entre 9 ao todo: **{{4|9}}**.',
      },
      {
        p: 'São 8 cartões iguais, com os números de 1 a 8. Você tira um sem olhar. Qual é a chance de sair um número maior que 5?',
        onde: 'Chance:',
        r: 'Servem o 6, o 7 e o 8. São 3 entre 8 cartões: **{{3|8}}**.',
      },
      {
        p: 'Dedé jogou um dado 3 vezes e saiu 6 nas três. Ele disse: “Agora não sai mais 6”. Ele está certo? Por quê?',
        linhas: 2,
        r: '**Não.** O dado não se lembra do que já saiu. As 6 faces são iguais, e o 6 continua com a chance de {{1|6}}.',
      },
    ],
    jogo: ['basico', 'O saco das surpresas'],
  },
]
