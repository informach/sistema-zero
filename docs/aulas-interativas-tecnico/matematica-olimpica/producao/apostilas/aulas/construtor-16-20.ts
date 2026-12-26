import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  bola,
  type Cor,
  caminho,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  malha,
  poli,
  repetir,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, conjuntos } from '../pecas-avancadas'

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

/** Bolinhas empilhadas a partir do chão `y`, com o centro em `x`. */
const montinho = (
  x: number,
  y: number,
  n: number,
  porLinha: number,
  r: number,
  c: (i: number) => Cor,
) =>
  Array.from({ length: n }, (_, i) => {
    const f = Math.floor(i / porLinha)
    const nesta = Math.min(porLinha, n - f * porLinha)
    return circ(x + ((i % porLinha) - (nesta - 1) / 2) * r * 2.1, y - r - f * r * 2.05, r, {
      c: c(i),
      b: 'noite',
      e: 1.6,
    })
  }).join('')
const saquinho = (x: number, y: number) =>
  caminho(
    `M${x - 9} ${y - 32} Q${x - 24} ${y - 14} ${x - 18} ${y} H${x + 18} Q${x + 24} ${y - 14} ${x + 9} ${y - 32} L${x + 13} ${y - 41} H${x - 13} Z`,
    { c: 'madeiraClara', b: 'noite', e: 2 },
  ) +
  traco(
    [
      [x - 10, y - 32],
      [x + 10, y - 32],
    ],
    { e: 3, b: 'coral' },
  ) +
  txt(x, y - 8, '?', { t: 19 })

const coracao = (x: number, y: number, e = 1) =>
  caminho(
    `M${x} ${y + 15 * e} C${x - 32 * e} ${y - 6 * e} ${x - 14 * e} ${y - 24 * e} ${x} ${y - 8 * e} C${x + 14 * e} ${y - 24 * e} ${x + 32 * e} ${y - 6 * e} ${x} ${y + 15 * e} Z`,
    { c: 'coral', b: 'noite', e: 2 },
  )
const sol = (x: number, y: number, e = 1) =>
  Array.from({ length: 8 }, (_, i) => {
    const g = (i * Math.PI) / 4
    return traco(
      [
        [x + 13 * e * Math.cos(g), y + 13 * e * Math.sin(g)],
        [x + 18 * e * Math.cos(g), y + 18 * e * Math.sin(g)],
      ],
      { e: 3, b: '#d79b00' },
    )
  }).join('') + circ(x, y, 10 * e, { c: 'amarelo', b: 'noite', e: 2 })
type Icone = (x: number, y: number, e?: number) => string
/** Uma pista: ícones somados, o sinal de igual e o total. */
const pista = (x: number, y: number, icones: Icone[], total: string) =>
  icones
    .map((f, i) => f(x + i * 58, y, 1) + (i ? txt(x + i * 58 - 29, y + 7, '+', { t: 20 }) : ''))
    .join('') + txt(x + (icones.length - 1) * 58 + 28, y + 7, `= ${total}`, { t: 20, a: 'start' })

const brigadeiro = (x: number, y: number) =>
  poli(
    [
      [x - 13, y + 1],
      [x + 13, y + 1],
      [x + 9, y + 13],
      [x - 9, y + 13],
    ],
    { c: 'coralClaro', b: 'noite', e: 1.6 },
  ) +
  circ(x, y - 2, 11, { c: '#8a5a34', b: 'noite', e: 1.6 }) +
  [
    [-4, -6],
    [4, -4],
    [-1, 1],
  ]
    .map(([a, b]) => circ(x + a!, y + b!, 1.5, { c: 'amareloClaro' }))
    .join('')
const pipoca = (x: number, y: number) =>
  [-7, 0, 7]
    .map((d) => circ(x + d, y - 10, 5, { c: 'amareloClaro', b: 'noite', e: 1.4 }))
    .join('') +
  poli(
    [
      [x - 11, y - 8],
      [x + 11, y - 8],
      [x + 8, y + 11],
      [x - 8, y + 11],
    ],
    { c: 'coralClaro', b: 'noite', e: 1.6 },
  ) +
  traco(
    [
      [x, y - 7],
      [x, y + 10],
    ],
    { e: 3, b: 'coral' },
  )
/** Caixa aberta com as peças dentro; `falta` deixa o lugar vazio marcado. */
const guarda = (
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  porLinha: number,
  passo: number,
  peca: (a: number, b: number) => string,
  sobra = false,
) =>
  ret(x, y, w, h, {
    c: sobra ? 'amareloClaro' : 'papel',
    b: sobra ? 'coral' : 'noite',
    e: 2.4,
    r: 8,
    tracejado: sobra,
  }) +
  repetir(
    n,
    porLinha,
    passo,
    passo,
    (a, b) => peca(a, b),
    x + w / 2 - ((porLinha - 1) * passo) / 2,
    y + h / 2 - passo / 2 + 1,
  )

/** Ficha do jogo de tabuleiro: verde 100, azul 10, amarela 1. */
const ficha = (x: number, y: number, v: 100 | 10 | 1, r = 13, sai = false) =>
  circ(x, y, r, {
    c: v === 100 ? 'verdeClaro' : v === 10 ? 'azulClaro' : 'amarelo',
    b: sai ? 'coral' : 'noite',
    e: sai ? 3 : 1.8,
  }) + txt(x, y + r * 0.34, v, { t: v === 100 ? r * 0.8 : r })
const fichas = (cx: number, y: number, n: number, v: 100 | 10 | 1, porLinha = 6, passo = 29) =>
  repetir(
    n,
    porLinha,
    passo,
    passo,
    (a, b) => ficha(a, b, v),
    cx - ((Math.min(n, porLinha) - 1) * passo) / 2,
    y,
  )
/** Os números novos, pequenos, em cima de cada casa da conta armada. */
const depoisDaTroca = (x: number, y: number, t: number, casas: (number | '')[]) =>
  casas
    .map((n, i) =>
      n === ''
        ? ''
        : txt(x - (casas.length - 1 - i) * t * 0.72, y - t * (n > 9 ? 1.02 : 0.98), n, {
            t: Math.max(16, t * (n > 9 ? 0.5 : 0.56)),
            c: 'coral',
          }),
    )
    .join('')
const casas = (x: number, y: number, n: number[], marca: (i: number) => boolean) =>
  tabela(x, y, [46, 46, 46], [['C', 'D', 'U'], n], {
    h: 34,
    t: 19,
    marca: (l, c) => (l && marca(c) ? 'amarelo' : null),
  })

/** Retângulo cortado em dezenas e unidades. `mostra` diz quais dos quatro pedaços já foram contados. */
const cortado = (
  x: number,
  y: number,
  [a, b]: [number, number],
  [c, d]: [number, number],
  px: number,
  py: number,
  mostra: [boolean, boolean, boolean, boolean],
  t = 19,
) => {
  const cores: Cor[] = ['azulClaro', 'amareloClaro', 'verdeClaro', 'roxoClaro']
  const pedaco = (i: number, x1: number, y1: number, w: number, h: number) =>
    ret(x1, y1, w * px, h * py, {
      c: mostra[i] ? cores[i] : 'papel',
      b: mostra[i] ? 'noite' : 'coral',
      e: 2.2,
      tracejado: !mostra[i],
    }) +
    txt(x1 + (w * px) / 2, y1 + (h * py) / 2 + t * 0.36, mostra[i] ? w * h : '?', {
      t,
      c: mostra[i] ? 'noite' : 'coral',
    })
  return (
    pedaco(0, x, y, a, c) +
    pedaco(1, x + a * px, y, b, c) +
    pedaco(2, x, y + c * py, a, d) +
    pedaco(3, x + a * px, y + c * py, b, d) +
    txt(x + (a * px) / 2, y - 8, a, { t: 17, c: 'azul' }) +
    txt(x + (a + b / 2) * px, y - 8, b, { t: 17, c: 'azul' }) +
    txt(x - 10, y + (c * py) / 2 + 6, c, { t: 17, a: 'end', c: 'azul' }) +
    txt(x - 10, y + (c + d / 2) * py + 6, d, { t: 17, a: 'end', c: 'azul' })
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Conjuntos que se sobrepõem',
    assunto: 'Conjuntos',
    ideia:
      'Quem faz as duas coisas está nos dois grupos. No desenho, fica no meio dos dois aros e é contado uma vez só.',
    partes: [
      {
        t: 'Quem está nos dois fica no meio',
        antes: [
          'Na sala de Debinha, 9 colegas fazem natação, 7 fazem judô, e 4 fazem as duas coisas. **Quantos colegas fazem pelo menos uma das duas?**',
        ],
        fig: desenho(
          640,
          216,
          'Dois aros que se cruzam. Só na natação há 5 bolinhas, no meio há 4 e só no judô há 3. Ao lado, as contas: 9 menos 4 são 5, e 7 menos 4 são 3',
          conjuntos(160, 122, 76, ['natação: 9', 'judô: 7'], ['', '', '']),
          repetir(5, 2, 25, 25, (a, b) => bola(a, b, 9, AZUL), 65, 97),
          repetir(4, 2, 23, 25, (a, b) => bola(a, b, 9, VERDE), 149, 110),
          repetir(3, 2, 25, 25, (a, b) => bola(a, b, 9, 'amarelo'), 226, 110),
          ...(
            [
              [AZUL, 'só natação: 9 − 4 = 5'],
              [VERDE, 'as duas coisas: 4'],
              ['amarelo', 'só judô: 7 − 4 = 3'],
            ] as [Cor, string][]
          ).map(
            ([c, s], i) =>
              bola(362, 38 + i * 40, 11, c) + txt(384, 45 + i * 40, s, { t: 19, a: 'start' }),
          ),
          etiqueta(482, 176, '5 + 4 + 3 = 12', { t: 22, w: 250, fundo: 'amarelo' }),
        ),
        depois: [
          'Comece pelo meio: os 4 que fazem as duas coisas. Dos 9 da natação, sobram 5. Dos 7 do judô, sobram 3. São **12 colegas**, e cada um aparece uma vez só no desenho.',
        ],
      },
      {
        t: 'O meio não conta duas vezes',
        antes: [
          'Nas férias, 8 colegas leram gibi, 6 leram aventura, e 3 leram os dois. Dedé somou 8 + 6 = 14. **São mesmo 14 colegas?**',
        ],
        fig: desenho(
          640,
          214,
          'À esquerda, a fila de 8 do gibi e a fila de 6 da aventura, com as mesmas 3 pessoas marcadas nas duas filas: 14 menos 3 são 11. À direita, os aros com 5, 3 e 3, que somam 11',
          rosto(D, 28, 30, 26, 'azulClaro'),
          txt(64, 37, '8 + 6 = 14', { t: 19, a: 'start' }),
          repetir(
            8,
            8,
            26,
            0,
            (a, b, i) => bola(a + (i > 4 ? 10 : 0), b, 11, i < 5 ? AZUL : VERDE),
            20,
            90,
          ),
          txt(244, 96, 'gibi: 8', { t: 17, a: 'start' }),
          repetir(
            6,
            6,
            26,
            0,
            (a, b, i) => bola(a + (i > 2 ? 10 : 0), b, 11, i < 3 ? VERDE : 'amarelo'),
            160,
            130,
          ),
          txt(134, 136, 'aventura: 6', { t: 17, a: 'end' }),
          ret(143, 71, 86, 78, { b: 'coral', e: 3, r: 12, tracejado: true }),
          txt(188, 172, 'os mesmos 3!', { t: 17, c: 'coral' }),
          txt(160, 204, '14 − 3 = 11', { t: 20, c: 'verde' }),
          divisa(352, 8, 206),
          rosto(B, 392, 30, 26, 'coralClaro'),
          txt(428, 37, '5 + 3 + 3 = 11', { t: 19, a: 'start', c: 'verde' }),
          conjuntos(500, 154, 46, ['gibi', 'aventura'], [5, 3, 3], undefined, 20),
        ),
        depois: [
          'Não. Os 3 que leram os dois entraram no 8 e também no 6. Dedé tirou os 3 uma vez: 14 − 3 = 11. Debinha contou só gibi, os dois e só aventura. Deu o mesmo: **11 colegas**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o 13 já tem os 3 do meio',
      quem: D,
      diz: '13 de boné, 11 de óculos e 3 com os dois: 13 + 11 + 3 = 27!',
      fig: desenho(
        640,
        140,
        'À esquerda, os aros errados com 13, 3 e 11. À direita, os aros certos com 10, 3 e 8, que somam 21',
        conjuntos(110, 80, 40, ['boné', 'óculos'], [13, 3, 11], undefined, 18),
        errado(196, 16, 13),
        seta(222, 78, 268, 78, { b: 'cinza', e: 4 }),
        conjuntos(384, 80, 40, ['boné', 'óculos'], [10, 3, 8], undefined, 18),
        certo(470, 16, 13),
        txt(556, 72, '10 + 3 + 8', { t: 19 }),
        txt(556, 100, '= 21', { t: 21, c: 'verde' }),
      ),
      p: [
        'Quem usa os dois **já está** no 13 e também no 11. Dedé contou os 3 de novo.',
        'Só boné: 13 − 3 = 10. Só óculos: 11 − 3 = 8. Ao todo, são **21 pessoas**.',
      ],
    },
    lembre: 'Comece pelo meio. Depois conte só um, só o outro, e some tudo.',
    vez: [
      {
        p: 'Quantas crianças jogam vôlei? E quantas jogam pelo menos um dos dois?',
        fig: desenho(
          600,
          88,
          'Dois aros que se cruzam: 6 só no futebol, 2 nos dois e 5 só no vôlei',
          circ(274, 44, 42, { c: 'azulClaro', b: 'azul', e: 3, op: 0.8 }),
          circ(326, 44, 42, { c: 'amareloClaro', b: '#b98900', e: 3, op: 0.75 }),
          ...[6, 2, 5].map((n, i) => txt(258 + i * 42, 51, n, { t: 21 })),
          txt(220, 50, 'futebol', { t: 18, a: 'end', c: 'azul' }),
          txt(380, 50, 'vôlei', { t: 18, a: 'start', c: '#8a6500' }),
        ),
        onde: 'Vôlei e total:',
        r: 'No aro do vôlei há 2 + 5 = **7 crianças**. Ao todo, são 6 + 2 + 5 = **13 crianças**.',
      },
      {
        p: 'Na turma, 10 gostam de uva, 7 gostam de caju, e 4 gostam das duas frutas. Quantos gostam de pelo menos uma?',
        onde: 'Colegas:',
        r: 'Só uva: 10 − 4 = 6. Só caju: 7 − 4 = 3. Ao todo, 6 + 4 + 3 = **13 colegas**.',
      },
      {
        p: 'Na sala, 9 têm gato, 8 têm cachorro, e 5 têm os dois. Debinha disse: “São 17 colegas com bicho”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** Ela contou duas vezes os 5 que têm os dois. São 17 − 5 = **12 colegas**.',
      },
    ],
    jogo: ['basico', 'A criança que faz os dois'],
  },
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Enigmas',
    ideia:
      'Num código, desenhos iguais valem sempre o mesmo número. Tire o que você já conhece, reparta o que sobra e confira.',
    partes: [
      {
        t: 'Tirar o que você já conhece',
        antes: [
          'A balança está em equilíbrio. Num prato há 2 saquinhos iguais e 5 bolinhas. No outro, 19 bolinhas. **Quantas bolinhas há em cada saquinho?**',
        ],
        fig: desenho(
          640,
          206,
          'Primeira balança: 2 saquinhos e 5 bolinhas de um lado, 19 bolinhas do outro. Segunda balança, sem as 5 bolinhas de cada lado: 2 saquinhos de um lado e 14 bolinhas do outro',
          balanca(
            146,
            88,
            saquinho(-36, 0) + saquinho(6, 0) + montinho(44, 0, 5, 2, 6.5, () => 'coralClaro'),
            montinho(0, 0, 19, 7, 6.5, (i) => (i < 14 ? AZUL : 'coralClaro')),
            0,
            82,
            66,
          ),
          txt(146, 178, 'tire 5 de cada lado', { t: 18, c: 'coral' }),
          txt(146, 200, '19 − 5 = 14', { t: 18 }),
          seta(298, 84, 334, 84, { b: 'cinza', e: 4 }),
          balanca(
            494,
            88,
            saquinho(-23, 0) + saquinho(23, 0),
            montinho(0, 0, 14, 7, 6.5, () => AZUL),
            0,
            82,
            66,
          ),
          txt(494, 178, 'reparta em 2', { t: 18, c: 'azul' }),
          txt(494, 200, '14 ÷ 2 = 7', { t: 18 }),
        ),
        depois: [
          'Tire 5 bolinhas **dos dois lados**, e a balança continua em equilíbrio. Ficam 2 saquinhos de um lado e 14 bolinhas do outro: **7 em cada saquinho**. Confira no começo: 7 + 7 + 5 = 19.',
        ],
      },
      {
        t: 'Comece pela pista mais simples',
        antes: [
          'Debinha trouxe um bilhete secreto. Cada desenho esconde um número. São duas pistas para descobrir e uma para conferir. **Por qual pista vale a pena começar?**',
        ],
        fig: desenho(
          640,
          196,
          'Pista 1: coração mais coração é igual a 12, então o coração vale 6. Pista 2: coração mais sol é igual a 10, então o sol vale 4. Para conferir: sol mais sol mais coração é igual a 14',
          ...[0, 1, 2].map((i) =>
            ret(4, 4 + i * 64, 632, 56, { c: 'papel', b: 'linha', e: 2, r: 10 }),
          ),
          txt(20, 39, 'pista 1', { t: 17, a: 'start', c: 'cinza' }),
          pista(136, 33, [coracao, coracao], '12'),
          seta(336, 32, 372, 32, { b: 'cinza' }),
          txt(388, 39, '12 ÷ 2 = 6', { t: 19, a: 'start' }),
          coracao(536, 33, 0.9),
          txt(562, 40, 'vale 6', { t: 19, a: 'start', c: 'azul' }),
          txt(20, 103, 'pista 2', { t: 17, a: 'start', c: 'cinza' }),
          pista(136, 97, [coracao, sol], '10'),
          seta(336, 96, 372, 96, { b: 'cinza' }),
          txt(388, 103, '10 − 6 = 4', { t: 19, a: 'start' }),
          sol(536, 97, 0.95),
          txt(562, 104, 'vale 4', { t: 19, a: 'start', c: 'azul' }),
          txt(20, 167, 'conferir', { t: 17, a: 'start', c: 'cinza' }),
          pista(136, 161, [sol, sol, coracao], '14'),
          seta(336, 160, 372, 160, { b: 'cinza' }),
          txt(388, 167, '4 + 4 + 6 = 14', { t: 19, a: 'start' }),
          certo(568, 160, 14),
        ),
        depois: [
          'Pela pista 1, que só tem **um tipo de desenho**. Dois corações valem 12, então cada um vale **6**. Agora a pista 2 fica fácil: o sol vale **4**. No fim, confira os valores em todas as pistas.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: servir em uma pista não basta',
      quem: D,
      diz: 'Coração 5 e sol 5: 5 + 5 = 10, como na pista 2. Achei!',
      fig: desenho(
        640,
        112,
        'Com coração 5 e sol 5, a pista 2 dá certo, porque 5 mais 5 são 10. Mas a pista 1 dá errado, porque 5 mais 5 são 10, e não 12',
        pista(60, 26, [coracao, sol], '10'),
        seta(258, 25, 294, 25, { b: 'cinza' }),
        txt(312, 33, '5 + 5 = 10', { t: 19, a: 'start' }),
        certo(436, 26, 14),
        txt(464, 33, 'serve', { t: 18, a: 'start', c: 'verde' }),
        pista(60, 84, [coracao, coracao], '12'),
        seta(258, 83, 294, 83, { b: 'cinza' }),
        txt(312, 91, '5 + 5 = 10', { t: 19, a: 'start' }),
        errado(436, 84, 14),
        txt(464, 91, 'não dá 12', { t: 18, a: 'start', c: 'coral' }),
      ),
      p: [
        'Dedé chutou os dois números de uma vez. Servem na pista 2, mas não na pista 1.',
        'O valor certo serve em **todas** as pistas: o coração vale **6**, e o sol vale **4**.',
      ],
    },
    lembre: 'Comece pela pista mais simples e confira os valores em todas.',
    vez: [
      {
        p: 'As duas caixas têm a mesma quantidade de bolinhas. Quantas há em cada uma?',
        fig: desenho(
          600,
          96,
          'Balança em equilíbrio: 2 caixas e 3 bolinhas de um lado, 11 bolinhas do outro',
          balanca(
            300,
            46,
            [-36, 2]
              .map(
                (x) =>
                  ret(x - 17, -30, 34, 30, { c: 'azulClaro', b: 'noite', e: 2, r: 4 }) +
                  txt(x, -9, '?', { t: 18 }),
              )
              .join('') + montinho(40, 0, 3, 2, 7, () => 'amarelo'),
            montinho(0, 0, 11, 6, 7, () => 'amarelo'),
            0,
            90,
            46,
          ),
        ),
        onde: 'Em cada caixa:',
        r: 'Tire 3 dos dois lados: 11 − 3 = 8. Reparta em 2: 8 ÷ 2 = **4 bolinhas**. Confira: 4 + 4 + 3 = 11.',
      },
      {
        p: 'Pistas: estrela + estrela = 16 e estrela + lua = 11. Quanto vale cada desenho?',
        onde: 'Estrela e lua:',
        r: 'A pista só com estrelas é a mais simples: 16 ÷ 2 = 8. A **estrela vale 8**. A **lua vale** 11 − 8 = **3**.',
      },
      {
        p: 'Pistas: casa + casa = 10 e casa + barco = 12. Dedé disse: “Casa vale 4, e barco vale 8”. Ele acertou? Por quê?',
        linhas: 2,
        r: '**Não.** 4 + 8 = 12 serve na segunda pista, mas 4 + 4 = 8 não serve na primeira. A casa vale 5, e o barco vale 7.',
      },
    ],
    jogo: ['intermediario', 'O peso escondido'],
  },
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Divisão com sobra',
    ideia:
      'Quando a divisão tem sobra, volte à pergunta. É ela que decide se a sobra fica de fora ou se precisa de mais um lugar.',
    partes: [
      {
        t: 'A sobra também precisa de lugar',
        antes: [
          'Na festa junina, Debinha vai guardar 23 brigadeiros. Em cada caixinha cabem 4. **Quantas caixinhas ela vai usar para guardar todos?**',
        ],
        fig: desenho(
          640,
          172,
          'Cinco caixinhas cheias, com 4 brigadeiros em cada uma, contadas 4, 8, 12, 16 e 20. A sexta caixinha guarda os 3 que sobraram',
          ...[0, 1, 2, 3, 4, 5].map(
            (i) =>
              guarda(8 + i * 106, 8, 92, 82, i < 5 ? 4 : 3, 2, 34, brigadeiro, i === 5) +
              txt(54 + i * 106, 114, i < 5 ? (i + 1) * 4 : 'os 3', {
                t: 19,
                c: i < 5 ? 'azul' : 'coral',
              }),
          ),
          chave(8, 524, 124, '5 caixinhas cheias', { t: 17 }),
          txt(584, 138, 'que', { t: 17, c: 'coral' }),
          txt(584, 159, 'sobraram', { t: 17, c: 'coral' }),
        ),
        depois: [
          'De 4 em 4: 4, 8, 12, 16, 20. São 5 caixinhas cheias, e sobram 3 brigadeiros. Eles não podem ficar de fora. A sobra ganha mais uma caixinha, mesmo sem encher: **6 caixinhas**.',
        ],
      },
      {
        t: 'A pergunta decide o que fazer com a sobra',
        antes: [
          'Dedé tem 29 saquinhos de pipoca. Em cada cesta cabem 6. Ele vai levar só cestas cheias para o palco. Depois, vai guardar tudo. **A resposta é a mesma?**',
        ],
        fig: desenho(
          640,
          206,
          'Quatro cestas cheias, com 6 saquinhos em cada uma, e uma quinta cesta com os 5 que sobraram. Para o palco são 4 cestas. Para guardar tudo são 5 cestas',
          chave(8, 502, 34, 'para o palco: 4 cestas cheias', { t: 18, acima: true }),
          ...[0, 1, 2, 3, 4].map((i) =>
            guarda(8 + i * 128, 46, 110, 82, i < 4 ? 6 : 5, 3, 32, pipoca, i === 4),
          ),
          ...[0, 1, 2, 3, 4].map((i) =>
            txt(63 + i * 128, 150, i < 4 ? (i + 1) * 6 : 'sobram 5', {
              t: 18,
              c: i < 4 ? 'azul' : 'coral',
            }),
          ),
          chave(8, 630, 160, 'para guardar tudo: 5 cestas', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Não. De 6 em 6: 6, 12, 18, 24. São 4 cestas cheias, e sobram 5 saquinhos. Para o palco vão **4 cestas**, e a sobra espera. Para guardar tudo, a sobra precisa de mais uma: **5 cestas**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a peça que ficou de fora',
      quem: B,
      diz: 'São 31 peças, 5 por caixa. Dá 6 e sobra 1: preciso de 6 caixas!',
      fig: desenho(
        640,
        90,
        'Seis caixas cheias, com 5 peças em cada uma, e uma sétima caixa para a peça que sobrou',
        ...[0, 1, 2, 3, 4, 5, 6].map(
          (i) =>
            ret(8 + i * 91, 6, 78, 50, {
              c: i < 6 ? 'papel' : 'amareloClaro',
              b: i < 6 ? 'noite' : 'coral',
              e: 2.4,
              r: 7,
              tracejado: i === 6,
            }) +
            montinho(47 + i * 91, 52, i < 6 ? 5 : 1, 3, 9, () => (i < 6 ? AZUL : 'coral')) +
            txt(47 + i * 91, 82, i + 1, { t: 18, c: i < 6 ? 'azul' : 'coral' }),
        ),
      ),
      p: [
        'A conta está certa: 6 × 5 = 30, e sobra 1. Mas a pergunta era guardar **todas** as peças.',
        'A peça que sobrou também precisa de lugar. São **7 caixas**.',
      ],
    },
    lembre: 'Sobrou? Leia a pergunta de novo antes de responder.',
    vez: [
      {
        p: 'Cada saco leva 3 laranjas. Quantos sacos ficam cheios? Quantas laranjas sobram?',
        fig: desenho(
          600,
          66,
          'Catorze laranjas soltas, em duas filas de 7',
          repetir(14, 7, 42, 34, (a, b) => bola(a, b, 14, '#f6a04d'), 174, 16),
        ),
        onde: 'Cheios e sobra:',
        r: 'São 14 laranjas. De 3 em 3: 3, 6, 9, 12. Ficam **4 sacos cheios**, e **sobram 2** laranjas.',
      },
      {
        p: 'Num passeio, 38 crianças vão de barco. Em cada barco cabem 6. Quantos barcos levam todas as crianças?',
        onde: 'Barcos:',
        r: 'Seis barcos cheios levam 6 × 6 = 36, e sobram 2 crianças. Elas também vão: **7 barcos**.',
      },
      {
        p: 'Um colar usa 8 contas. Debinha tem 43 contas e disse: “Dá para 6 colares inteiros”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** 5 × 8 = 40, e sobram 3 contas. Com 3 contas não dá um colar inteiro. São **5 colares**.',
      },
    ],
    jogo: ['basico', 'Van para todo mundo'],
  },
  {
    titulo: 'Somar e subtrair entendendo as trocas',
    assunto: 'Subtração',
    ideia:
      'Quando falta numa casa, troque 1 da casa da esquerda por 10 desta casa. O valor continua o mesmo. No fim, confira somando.',
    partes: [
      {
        t: 'Trocar quando falta',
        antes: [
          'Debinha tem 352 pontos em fichas. A verde vale 100, a azul vale 10 e a amarela vale 1. Ela precisa pagar 127. **Como tirar 7 amarelas, se ela só tem 2?**',
        ],
        fig: desenho(
          640,
          206,
          'Em cima, 3 fichas de cem, 5 de dez e 2 de um. Uma ficha de dez vira dez fichas de um. Embaixo, 3 fichas de cem, 4 de dez e 12 de um. À direita, a conta armada: 352 menos 127 é igual a 225',
          ...['centenas', 'dezenas', 'unidades'].map((s, i) =>
            txt([54, 186, 352][i]!, 14, s, { t: 16, c: 'cinza' }),
          ),
          divisa(106, 4, 200),
          divisa(260, 4, 200),
          fichas(54, 44, 3, 100),
          fichas(172, 44, 4, 10, 6, 28),
          ficha(242, 44, 10, 13, true),
          fichas(352, 44, 2, 1),
          seta(242, 64, 300, 118, { b: 'coral', e: 3.4 }),
          txt(310, 82, '1 de 10 vira', { t: 16, a: 'start', c: 'coral' }),
          txt(310, 103, '10 de 1', { t: 16, a: 'start', c: 'coral' }),
          fichas(54, 146, 3, 100),
          fichas(186, 146, 4, 10, 6, 28),
          fichas(352, 138, 12, 1),
          txt(54, 194, 3, { t: 18 }),
          txt(186, 194, 4, { t: 18 }),
          txt(352, 200, 12, { t: 18 }),
          divisa(446, 4, 200),
          depoisDaTroca(584, 76, 36, ['', 4, 12]),
          armada(584, 76, '−', ['352', '127', '225'], { t: 36 }),
        ),
        depois: [
          'Ela troca uma ficha de 10 por dez fichas de 1. O valor não muda. Agora dá para tirar casa por casa: 12 − 7 = 5, 4 − 2 = 2 e 3 − 1 = 2. Ficam **225 pontos**.',
        ],
      },
      {
        t: 'Trocar em cadeia e conferir somando',
        antes: [
          'Agora Debinha tem 304 e precisa pagar 116. Faltam unidades, mas a casa das dezenas está vazia. **De onde vem a troca?**',
        ],
        fig: desenho(
          640,
          216,
          'Três quadros de casas: 3, 0 e 4; depois 2, 10 e 4; depois 2, 9 e 14. Embaixo, a conta 304 menos 116 é igual a 188 e a conferência 188 mais 116 é igual a 304',
          casas(4, 8, [3, 0, 4], (i) => i === 0),
          casas(251, 8, [2, 10, 4], (i) => i === 1),
          casas(498, 8, [2, 9, 14], (i) => i === 2),
          ...['de 100', 'de 10'].flatMap((s, i) => [
            txt(196 + i * 247, 22, `1 ${s}`, { t: 16, c: 'coral' }),
            seta(154 + i * 247, 40, 240 + i * 247, 40, { b: 'coral', e: 3.4 }),
            txt(196 + i * 247, 68, `10 ${['de 10', 'de 1'][i]}`, { t: 16, c: 'coral' }),
          ]),
          depoisDaTroca(210, 128, 30, [2, 9, 14]),
          armada(210, 128, '−', ['304', '116', '188'], { t: 30 }),
          seta(280, 160, 346, 160, { b: 'cinza', e: 4 }),
          txt(313, 142, 'conferir', { t: 16, c: 'cinza' }),
          armada(478, 128, '+', ['188', '116', '304'], { t: 30, c: 'verde' }),
          certo(526, 198, 14),
        ),
        depois: [
          'Vem das centenas. Uma de 100 vira dez de 10, e uma dessas vira dez de 1. Tire casa por casa: 14 − 6 = 8, 9 − 1 = 8 e 2 − 1 = 1. Ficam **188**. Dedé somou de volta, 188 + 116, e chegou aos 304 do começo.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: tirar o menor do maior em cada casa',
      quem: D,
      diz: '4\u00a0006 − 1\u00a0756: tirei o menor do maior em cada casa. Deu 3\u00a0750!',
      fig: desenho(
        640,
        128,
        'Três contas. A de Dedé: 4\u00a0006 menos 1\u00a0756, com o resultado errado 3\u00a0750. A conferência: 3\u00a0750 mais 1\u00a0756 dá 5\u00a0506. A conta certa: 2\u00a0250',
        armada(150, 46, '−', ['4006', '1756', '3750'], { t: 26, c: 'coral' }),
        errado(182, 110, 13),
        armada(350, 46, '+', ['3750', '1756', '5506'], { t: 26, c: 'coral' }),
        txt(310, 12, 'conferindo', { t: 16, c: 'cinza' }),
        errado(382, 110, 13),
        depoisDaTroca(550, 46, 26, [3, 9, 10, '']),
        armada(550, 46, '−', ['4006', '1756', '2250'], { t: 26, c: 'verde' }),
        certo(582, 110, 13),
      ),
      p: [
        'Em duas casas, ele fez 5 − 0 e 7 − 0, ao contrário. Somando de volta, não fecha.',
        'Troque em cadeia, a partir do 4. A conta certa dá **2\u00a0250**.',
      ],
    },
    lembre: 'Faltou? Troque 1 da esquerda por 10. Depois confira somando.',
    vez: [
      {
        p: 'Debinha tem estas fichas e paga 38 pontos. Com quantos pontos ela fica?',
        fig: desenho(
          600,
          44,
          'Duas fichas de 100, quatro fichas de 10 e cinco fichas de 1',
          ...[100, 100, 10, 10, 10, 10, 1, 1, 1, 1, 1].map((v, i) =>
            ficha(70 + i * 40 + (i > 1 ? 24 : 0) + (i > 5 ? 24 : 0), 22, v as 100 | 10 | 1, 17),
          ),
        ),
        onde: 'Pontos:',
        r: 'São 245 pontos. Troque uma ficha de 10: 15 − 8 = 7 e 3 − 3 = 0. Ela fica com **207 pontos**.',
      },
      {
        p: 'Faça 503 − 247. Depois confira somando.',
        onde: 'Conta e conferência:',
        r: '503 − 247 = **256**. Conferindo: 256 + 247 = 503.',
      },
      {
        p: 'Dedé fez 620 − 385 e achou 365. Ele conferiu: 365 + 385 = 750. A conta de Dedé está certa? Por quê?',
        linhas: 2,
        r: '**Não.** A soma precisava voltar aos 620 do começo, e deu 750. Com as trocas, o certo é **235**.',
      },
    ],
    jogo: ['intermediario', 'Dois zeros no meio da conta'],
  },
  {
    titulo: 'Multiplicação pela decomposição dos fatores',
    assunto: 'Multiplicação',
    ideia:
      'Um retângulo grande pode ser cortado em pedaços fáceis de contar. Depois, some todos os pedaços, sem esquecer nenhum.',
    partes: [
      {
        t: 'Cortar para contar',
        antes: [
          'Debinha plantou 7 fileiras de alface, com 16 mudas em cada uma. Contar uma por uma ia demorar. **Quantas mudas ela plantou?**',
        ],
        fig: desenho(
          640,
          210,
          'Um retângulo de 7 fileiras e 16 colunas, cortado em 10 colunas e 6 colunas. O primeiro pedaço tem 70 e o segundo tem 42',
          chave(34, 264, 32, '10', { t: 19, acima: true }),
          chave(270, 408, 32, '6', { t: 19, acima: true, c: 'verde' }),
          malha(34, 40, 10, 7, 23, () => 'azulClaro'),
          malha(270, 40, 6, 7, 23, () => 'verdeClaro'),
          txt(18, 128, 7, { t: 19 }),
          etiqueta(149, 121, '70', { t: 22, fundo: 'papel', w: 58 }),
          etiqueta(339, 121, '42', { t: 22, fundo: 'papel', w: 58 }),
          txt(528, 72, '7 × 10 = 70', { t: 20, c: 'azul' }),
          txt(528, 108, '7 × 6 = 42', { t: 20, c: 'verde' }),
          etiqueta(528, 154, '70 + 42 = 112', { t: 20, w: 200, fundo: 'amarelo' }),
        ),
        depois: [
          'Ela cortou o 16 em 10 e 6. São 7 fileiras de 10, que dão 70, e 7 fileiras de 6, que dão 42. Ao todo, **112 mudas**. O corte não tirou nem repetiu nenhuma.',
        ],
      },
      {
        t: 'Quatro pedaços que se somam',
        antes: [
          'Um painel tem 23 azulejos de largura e 14 de altura. Dedé contou fileira por fileira e se perdeu na quinta. **Como deixar a conta mais fácil?**',
        ],
        fig: desenho(
          640,
          206,
          'Um retângulo de 23 por 14 cortado em quatro pedaços: 20 vezes 10 são 200, 3 vezes 10 são 30, 20 vezes 4 são 80 e 3 vezes 4 são 12',
          cortado(40, 30, [20, 3], [10, 4], 15, 12, [true, true, true, true], 20),
          ...[
            ['20 × 10 = 200', 'azulClaro'],
            ['3 × 10 = 30', 'amareloClaro'],
            ['20 × 4 = 80', 'verdeClaro'],
            ['3 × 4 = 12', 'roxoClaro'],
          ].map(([s, c], i) => etiqueta(518, 26 + i * 38, s!, { t: 18, w: 190, fundo: c as Cor })),
          txt(518, 190, 'soma: 322', { t: 22 }),
        ),
        depois: [
          'Debinha cortou os dois lados em dezenas e unidades: 20 e 3, 10 e 4. São sempre **quatro pedaços**. Uma conta difícil virou quatro contas fáceis: 200 + 30 + 80 + 12 = **322 azulejos**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: faltaram dois pedaços',
      quem: D,
      diz: '26 × 15: 20 × 10 = 200 e 6 × 5 = 30. Dá 230!',
      fig: desenho(
        640,
        136,
        'Um retângulo de 26 por 15 cortado em quatro pedaços. Só o de 200 e o de 30 foram contados. Os outros dois têm um ponto de interrogação',
        cortado(60, 26, [20, 6], [10, 5], 10.5, 7, [true, false, false, true], 18),
        txt(400, 58, '6 × 10 = 60', { t: 19, a: 'start', c: 'coral' }),
        txt(400, 90, '20 × 5 = 100', { t: 19, a: 'start', c: 'coral' }),
      ),
      p: [
        'Dedé fez só dezena com dezena e unidade com unidade. Olhe o desenho: são **quatro** pedaços, e ele esqueceu dois.',
        'Junte todos: 200 + 60 + 100 + 30 = **390**.',
      ],
    },
    lembre: 'Cortou os dois lados? Confira se você somou os quatro pedaços.',
    vez: [
      {
        p: 'O corte separa as colunas em 10 e 3. Quantos quadradinhos há ao todo?',
        fig: desenho(
          600,
          92,
          'Um retângulo de 6 linhas, cortado em 10 colunas azuis e 3 colunas verdes',
          malha(200, 4, 10, 6, 14, () => 'azulClaro'),
          malha(346, 4, 3, 6, 14, () => 'verdeClaro'),
        ),
        onde: 'Quadradinhos:',
        r: 'São 6 linhas: 6 × 10 = 60 e 6 × 3 = 18. Ao todo, 60 + 18 = **78 quadradinhos**.',
      },
      {
        p: 'Um teatro tem 32 fileiras com 12 cadeiras em cada uma. Quantas cadeiras são?',
        onde: 'Cadeiras:',
        r: '30 × 10 = 300, 2 × 10 = 20, 30 × 2 = 60 e 2 × 2 = 4. Somando: **384 cadeiras**.',
      },
      {
        p: 'Para fazer 24 × 13, Debinha somou 200 + 40 + 60 = 300. Está certo? Por quê?',
        linhas: 2,
        r: '**Não.** Falta um pedaço: 4 × 3 = 12. O certo é 300 + 12 = **312**.',
      },
    ],
    jogo: ['basico', 'Primeiro vinte, depois sete'],
  },
]
