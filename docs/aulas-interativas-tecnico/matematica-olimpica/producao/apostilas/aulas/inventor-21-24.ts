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
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, conjuntos, quadro } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const
const P2 = { b: 'noite', e: 2 } as const

/** Duas barras: a do maior é a do menor mais um pedaço com a diferença. `u` são os pontos por unidade. */
const duasBarras = (
  x: number,
  y: number,
  u: number,
  nomes: [string, string],
  menor: number,
  diferenca: number,
  rotulos: [string, string],
  h = 38,
) =>
  nomes.map((n, i) => txt(x - 10, y + i * (h + 10) + h / 2 + 6, n, { t: 18, a: 'end' })).join('') +
  barra(x, y, h, [
    [menor * u, rotulos[0], 'azulClaro'],
    [diferenca * u, rotulos[1], 'amarelo'],
  ]) +
  barra(x, y + h + 10, h, [[menor * u, rotulos[0], 'azulClaro']])

/** Dois aros que se cruzam, com os nomes do lado de fora e o espaço para escrever dentro. */
const aros = (x: number, y: number, r: number, nomes: [string, string]) =>
  [-1, 1]
    .map(
      (s, i) =>
        circ(x + s * r * 0.62, y, r, {
          c: i ? 'amareloClaro' : 'azulClaro',
          b: i ? '#b98900' : 'azul',
          e: 3,
          op: 0.75,
        }) +
        txt(x + s * (r * 1.62 + 12), y + 6, nomes[i]!, {
          t: 18,
          a: i ? 'start' : 'end',
          c: i ? '#8a6500' : 'azul',
        }),
    )
    .join('')

const TONS: Cor[] = ['azulClaro', 'verdeClaro', 'amareloClaro', 'coralClaro']
/**
 * Retângulo de (a + b) por (c + d), cortado nos quatro pedaços e com as medidas certas: `u` pontos por
 * unidade. `rotulos` na ordem a × c, a × d, b × c, b × d; o pedaço com `null` fica em branco.
 */
const retangulo = (
  x: number,
  y: number,
  u: number,
  [a, b, c, d]: [number, number, number, number],
  rotulos: (string | null)[],
  o: { t?: number; malha?: boolean; medidas?: boolean } = {},
) => {
  const partes = [
    [x, y, a, c],
    [x, y + c * u, a, d],
    [x + a * u, y, b, c],
    [x + a * u, y + c * u, b, d],
  ] as const
  return (
    partes
      .map(([px, py, w, h], i) =>
        ret(px, py, w * u, h * u, { c: rotulos[i] === null ? 'papel' : TONS[i] }),
      )
      .join('') +
    (o.malha === false
      ? ''
      : Array.from({ length: a + b - 1 }, (_, i) =>
          traco(
            [
              [x + (i + 1) * u, y],
              [x + (i + 1) * u, y + (c + d) * u],
            ],
            { e: 0.7, b: 'linha' },
          ),
        ).join('') +
        Array.from({ length: c + d - 1 }, (_, i) =>
          traco(
            [
              [x, y + (i + 1) * u],
              [x + (a + b) * u, y + (i + 1) * u],
            ],
            { e: 0.7, b: 'linha' },
          ),
        ).join('')) +
    partes
      .map(
        ([px, py, w, h], i) =>
          ret(px, py, w * u, h * u, P2) +
          (rotulos[i]
            ? // Um pedaço liso atrás do número, para a malha não passar por cima dele.
              ret(
                px + (w * u) / 2 - rotulos[i]!.length * (o.t ?? 18) * 0.33,
                py + (h * u) / 2 + 7 - (o.t ?? 18) * 0.9,
                rotulos[i]!.length * (o.t ?? 18) * 0.66,
                (o.t ?? 18) * 1.05,
                { c: TONS[i] },
              ) + txt(px + (w * u) / 2, py + (h * u) / 2 + 6, rotulos[i]!, { t: o.t ?? 18 })
            : ''),
      )
      .join('') +
    (o.medidas === false
      ? ''
      : txt(x + (a * u) / 2, y - 8, a, { t: 18, c: 'azul' }) +
        txt(x + (a + b / 2) * u, y - 8, b, { t: 18, c: 'azul' }) +
        txt(x - 9, y + (c * u) / 2 + 6, c, { t: 18, c: 'azul', a: 'end' }) +
        txt(x - 9, y + (c + d / 2) * u + 6, d, { t: 18, c: 'azul', a: 'end' }))
  )
}

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Sinais, frações e operações com significado',
    assunto: 'Soma e diferença',
    ideia:
      'Quando você sabe a **soma** e a **diferença** de dois números, tire a diferença primeiro: as duas partes ficam iguais. Depois reparta e devolva a diferença ao maior.',
    partes: [
      {
        t: 'Duas condições ao mesmo tempo',
        antes: [
          'O 6º A e o 6º B fizeram juntos **19 gols**, e o A fez **5 a mais**. Debinha pensou na metade de 19 e tentou 10 e 9. **A tentativa passa nas duas condições?**',
        ],
        fig: desenho(
          640,
          226,
          'Barras: a do 6º A é a do 6º B mais um pedaço de 5. Contas: 19 menos 5 é 14, 14 dividido por 2 é 7, 7 mais 5 é 12. Na tabela, 10 e 9 falha na diferença, e 12 e 7 passa nas duas',
          duasBarras(76, 6, 24, ['6º A', '6º B'], 7, 5, ['7', '5']),
          linhas(400, 28, ['19 − 5 = 14', '14 ÷ 2 = 7 para cada', '7 + 5 = 12 para o A'], {
            t: 20,
            a: 'start',
          }),
          tabela(
            28,
            120,
            [180, 202, 202],
            [
              ['tentativa', 'a soma é 19?', 'a diferença é 5?'],
              ['10 e 9', '19', '1'],
              ['12 e 7', '19', '5'],
            ],
            { h: 34, t: 18, marca: (l, c) => (l === 1 && c === 2 ? 'coralClaro' : null) },
          ),
          certo(348, 171, 11),
          errado(550, 171, 11),
          certo(348, 205, 11),
          certo(550, 205, 11),
        ),
        depois: [
          'Não: 10 − 9 = 1. Nas barras, a do A é a do B mais um pedaço de 5. Tirando os 5, sobram 14 gols em duas barras iguais: **7** para cada. Devolva os 5 ao A, que fica com **12**. A resposta só vale quando passa nas duas condições.',
        ],
      },
      {
        t: 'Tabela de tentativas ou barras',
        antes: [
          'Debinha e Dedé gravaram juntos **30 minutos** de vídeo, e ela tem **8 a mais**. Dedé começou em 15 e 15 e foi passando 1 minuto dele para ela. **A diferença cresce de quanto em quanto?**',
        ],
        fig: desenho(
          640,
          212,
          'Tabela de Debinha, Dedé e diferença: 15, 15, 0; 16, 14, 2; 17, 13, 4; 18, 12, 6; 19, 11, 8. Ao lado, barras de 11 mais 8 e de 11',
          tabela(
            14,
            6,
            [92, 76, 104],
            [
              ['Debinha', 'Dedé', 'diferença'],
              ...[0, 1, 2, 3, 4].map((i) => [15 + i, 15 - i, 2 * i]),
            ],
            { h: 33, t: 18, marca: (l) => (l === 5 ? 'amareloClaro' : null) },
          ),
          ...[0, 1, 2, 3].map((i) => txt(306, 78 + i * 33, '+2', { t: 17, c: 'coral' })),
          duasBarras(420, 10, 10.4, ['Debinha', 'Dedé'], 11, 8, ['11', '8']),
          linhas(420, 134, ['30 − 8 = 22', '22 ÷ 2 = 11', '11 + 8 = 19'], { t: 20, a: 'start' }),
        ),
        depois: [
          'De **2 em 2**, porque ele perde 1 minuto e ela ganha 1. Pelas barras é direto: tirando os 8, sobram 22, e cada um fica com 11. Os 8 voltam para ela: **19 e 11**. Confira: 19 + 11 = 30 e 19 − 11 = 8.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: repartir antes de tirar',
      quem: D,
      diz: 'Metade de 30 é 15. Com 8 a mais, Debinha gravou 23 minutos!',
      fig: desenho(
        600,
        140,
        'Com 23 e 7, a soma é 30, mas a diferença é 16. Com 19 e 11, a soma é 30 e a diferença é 8',
        ...(
          [
            [10, 23, 7, 'diferença: 16'],
            [330, 19, 11, 'diferença: 8'],
          ] as const
        ).map(
          ([x, a, b, s], i) =>
            barra(x, 6, 36, [[a * 10, `${a}`, i ? 'verdeClaro' : 'coralClaro']]) +
            barra(x, 50, 36, [[b * 10, `${b}`, 'azulClaro']]) +
            txt(x, 122, s, { t: 19, a: 'start' }) +
            (i ? certo(x + 146, 116) : errado(x + 156, 116)),
        ),
      ),
      p: [
        'Se ela gravou 23, sobram 7 para Dedé, e 23 − 7 = 16. A soma deu 30, mas a diferença **dobrou**: os 8 que entraram na parte dela saíram da parte dele.',
        'Tire os 8 **antes** de repartir: 22 ÷ 2 = 11, e 11 + 8\u00a0=\u00a0**19**.',
      ],
    },
    lembre: 'Tire a diferença, reparta igual e devolva a diferença ao maior.',
    vez: [
      {
        p: 'Dois cadernos custam juntos R$ 34. Um deles custa R$ 6 a mais que o outro. Quanto custa cada caderno?',
        onde: 'Preços:',
        r: '34 − 6 = 28, e 28 ÷ 2 = 14. Os cadernos custam **R$ 14 e R$ 20**. Confira: 14 + 20 = 34 e 20 − 14 = 6.',
      },
      {
        p: 'Uma fita de 80 cm foi cortada em duas partes. A maior tem 14 cm a mais que a menor. Quanto mede cada parte?',
        fig: desenho(
          600,
          92,
          'Duas barras: a parte maior é a menor mais um pedaço de 14 centímetros. As duas juntas medem 80 centímetros',
          duasBarras(150, 4, 5.4, ['maior', 'menor'], 33, 14, ['?', '14 cm']),
          txt(440, 54, 'juntas: 80 cm', { t: 19, a: 'start' }),
        ),
        onde: 'Partes:',
        r: '80 − 14 = 66, e 66 ÷ 2 = 33. As partes medem **33 cm e 47 cm**.',
      },
      {
        p: 'Dois números inteiros podem ter soma 20 e diferença 7 ao mesmo tempo? Explique usando as barras.',
        linhas: 3,
        r: '**Não.** Tirando a diferença, sobram 20 − 7 = 13 para repartir em duas barras iguais. Cada uma ficaria com 6,5, que não é inteiro.',
      },
    ],
    jogo: ['intermediario', 'Somam nove, diferem três'],
  },
  {
    titulo: 'Conjuntos que se sobrepõem',
    assunto: 'Conjuntos',
    ideia:
      'Quem está nos dois grupos entra duas vezes na soma deles. Para contar as pessoas, some os dois grupos e tire o meio **uma vez só**.',
    partes: [
      {
        t: 'Contado duas vezes',
        antes: [
          'No intervalo, **17** colegas jogam futebol, **8** jogam xadrez e **6** fazem as duas coisas. Dedé somou 17 + 8 = 25. **São mesmo 25 pessoas diferentes?**',
        ],
        fig: desenho(
          640,
          218,
          'Dois aros que se cruzam: 11 só no futebol, 6 nos dois e 2 só no xadrez. Ao lado, 17 mais 8 é 25, menos 6 é 19',
          conjuntos(168, 122, 80, ['futebol: 17', 'xadrez: 8'], [11, 6, 2], undefined, 26),
          linhas(362, 56, ['só futebol: 17 − 6 = 11', 'só xadrez: 8 − 6 = 2', 'os dois: 6'], {
            t: 20,
            a: 'start',
          }),
          etiqueta(486, 160, '11 + 6 + 2 = 19 pessoas', { t: 19, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Não. Quem faz as duas coisas fica no meio, dentro dos dois aros. Esses 6 estão no 17 **e** no 8: foram contados duas vezes. Separando as regiões, são **19** pessoas. Na conta: 17 + 8 − 6 = 19. O “menos 6” tira a segunda contagem.',
        ],
      },
      {
        t: 'Tirar o meio uma vez só',
        antes: [
          'Na semana cultural, **14** estão no teatro, **10** na música e **7** nas duas oficinas. Zappy pensou: “O meio foi contado duas vezes, então eu tiraria duas vezes!” **Dá certo?**',
        ],
        fig: desenho(
          640,
          214,
          'Aros com 7 só no teatro, 7 nos dois e 3 só na música. Ao lado, 14 mais 10 é 24, com o meio duas vezes. 24 menos 7 é 17. Tirando 7 outra vez, o meio some',
          conjuntos(160, 120, 76, ['teatro: 14', 'música: 10'], [7, 7, 3], undefined, 26),
          ...(
            [
              ['14 + 10 = 24', 'o meio conta 2 vezes', 'azulClaro'],
              ['24 − 7 = 17', 'o meio conta 1 vez', 'verdeClaro'],
              ['24 − 7 − 7 = 10', 'o meio sumiu', 'coralClaro'],
            ] as const
          ).map(
            ([conta, s, fundo], i) =>
              quadro(332, 8 + i * 68, 262, [conta, s], { t: 18, fundo, h: 58 }) +
              (i === 1 ? certo(616, 105) : i === 2 ? errado(616, 173) : ''),
          ),
        ),
        depois: [
          'Não. Na soma, o meio entrou duas vezes. Tirando **uma**, ele fica contado uma vez, como todo mundo: 14 + 10 − 7\u00a0=\u00a0**17**. Tirando duas, os 7 colegas sumiriam. O desenho confirma: 7 + 7 + 3 = 17.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o número do aro inteiro',
      quem: D,
      diz: 'Escrevo 17 no futebol, 6 no meio e 8 no xadrez. São 31 pessoas!',
      fig: desenho(
        600,
        156,
        'À esquerda, aros com 17, 6 e 8, marcados como errados. À direita, aros com 11, 6 e 2, certos',
        conjuntos(120, 86, 48, ['futebol', 'xadrez'], [17, 6, 8]),
        errado(246, 80, 15),
        conjuntos(420, 86, 48, ['futebol', 'xadrez'], [11, 6, 2]),
        certo(546, 80, 15),
      ),
      p: [
        '“17 jogam futebol” conta o aro **inteiro**, com os 6 do meio. No desenho dele, o aro do futebol ficou com 17 + 6 = 23.',
        'Comece pelo meio: 6. Depois complete cada aro: 17 − 6\u00a0=\u00a0**11** e 8 − 6\u00a0=\u00a0**2**.',
      ],
    },
    lembre: 'Escreva primeiro o meio. Na soma dos grupos, tire o meio uma vez só.',
    vez: [
      {
        p: '15 alunos têm bicicleta, 12 têm skate e 5 têm os dois. Quantos têm pelo menos um?',
        fig: desenho(
          600,
          92,
          'Dois aros que se cruzam, vazios: bicicleta 15 e skate 12',
          aros(300, 46, 44, ['bicicleta: 15', 'skate: 12']),
        ),
        onde: 'Alunos:',
        r: 'Só bicicleta: 10. Os dois: 5. Só skate: 7. Ao todo, 10 + 5 + 7\u00a0=\u00a0**22 alunos**. Confira: 15 + 12 − 5 = 22.',
      },
      {
        p: 'Numa festa, cada uma das 30 pessoas comeu bolo, pudim ou os dois. 22 comeram bolo e 17 comeram pudim. Quantas comeram os dois?',
        onde: 'Comeram os dois:',
        r: '22 + 17 = 39, mas só havia 30 pessoas. As 9 a mais são a segunda contagem do meio: **9 pessoas** comeram os dois.',
      },
      {
        p: '10 colegas fazem dança e 6 fazem teatro. Dedé disse: “São 16 pessoas.” Quando isso é verdade? Quando não é? Explique.',
        linhas: 2,
        r: 'É verdade **só se ninguém faz os dois**. Cada pessoa que faz os dois é contada duas vezes na soma, e aí são menos de 16. Se os 6 do teatro também dançam, são só 10.',
      },
    ],
    jogo: ['basico', 'Bola, corda ou as duas'],
  },
  {
    titulo: 'Somar e subtrair entendendo as trocas',
    assunto: 'Subtração com trocas',
    ideia:
      'Quando falta numa casa, troque **1 da casa da esquerda por 10**. A troca muda o jeito de escrever o número, e não a quantidade.',
    partes: [
      {
        t: 'A troca não muda a quantidade',
        antes: [
          'O personagem de Dedé tem **3\u00a0004** moedas e compra uma armadura de **1\u00a0528**. Nas unidades, 4 − 8 não dá, e as duas casas vizinhas estão vazias. **De onde vem a troca?**',
        ],
        fig: desenho(
          640,
          232,
          'Quadro de ordens com as trocas: 3 004 vira 2, 10, 0, 4; depois 2, 9, 10, 4; depois 2, 9, 9, 14. Tirando 1 528, sobram 1 476',
          tabela(
            16,
            6,
            [252, 88, 88, 88, 88],
            [
              ['', 'milhar', 'centena', 'dezena', 'unidade'],
              ['começo', 3, 0, 0, 4],
              ['1 milhar vira 10 centenas', 2, 10, 0, 4],
              ['1 centena vira 10 dezenas', 2, 9, 10, 4],
              ['1 dezena vira 10 unidades', 2, 9, 9, 14],
              ['tire 1\u00a0528', 1, 5, 2, 8],
              ['sobram', 1, 4, 7, 6],
            ],
            {
              h: 32,
              t: 18,
              marca: (l, c) =>
                l === 6 && c
                  ? 'verdeClaro'
                  : l >= 2 && l <= 4 && (c === l - 1 || c === l)
                    ? 'amareloClaro'
                    : null,
            },
          ),
        ),
        depois: [
          'Vem lá do milhar, uma casa de cada vez. A quantidade é a mesma: 2\u00a0000 + 900 + 90 + 14 = 3\u00a0004. Agora dá para tirar em cada casa: 14 − 8, 9 − 2, 9 − 5 e 2 − 1. Sobram **1\u00a0476** moedas.',
        ],
      },
      {
        t: 'Conferir somando',
        antes: [
          'O time de Debinha tem **5\u00a0002** pontos, e o de Dedé, **2\u00a0736**. Quanto falta para empatar? Dedé achou 3\u00a0734, e Debinha, 2\u00a0266. **Como saber quem acertou sem refazer tudo?**',
        ],
        fig: desenho(
          640,
          204,
          'Duas somas armadas. 3 734 mais 2 736 dá 6 470. 2 266 mais 2 736 dá 5 002, o número de cima',
          txt(150, 18, 'com o resultado de Dedé', { t: 18, c: 'cinza' }),
          armada(196, 80, '+', ['3734', '2736', '6470'], { t: 32, vai: '1 1 ', c: 'coral' }),
          errado(256, 158),
          txt(470, 18, 'com o resultado de Debinha', { t: 18, c: 'cinza' }),
          armada(516, 80, '+', ['2266', '2736', '5002'], { t: 32, vai: '111 ', c: 'verde' }),
          certo(576, 158),
          traco(
            [
              [314, 8],
              [314, 186],
            ],
            { e: 2, b: 'linha' },
          ),
        ),
        depois: [
          'Some o resultado com o que foi tirado: tem de voltar ao número de cima. Com 3\u00a0734, a soma passa de 6\u00a0000. Com 2\u00a0266, ela volta certinho a **5\u00a0002**. Então faltam **2\u00a0266** pontos.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o menor do maior, em cada casa',
      quem: D,
      diz: 'Vou no atalho: em cada casa, tiro o menor do maior.',
      fig: desenho(
        600,
        150,
        'À esquerda, a conta de Dedé, com as três casas trocadas de lugar marcadas. À direita, 5 002 depois das trocas: 4, 9, 9 e 12, menos 2, 7, 3 e 6, dá 2, 2, 6 e 6',
        ret(120, 8, 76, 78, { c: 'coralClaro', r: 6 }),
        armada(182, 38, '−', ['5002', '2736', '3734'], { t: 32, c: 'coral' }),
        errado(236, 118),
        seta(278, 68, 318, 68, { b: 'azul', e: 4 }),
        tabela(
          336,
          8,
          [52, 52, 52, 52],
          [
            [4, 9, 9, 12],
            [2, 7, 3, 6],
            [2, 2, 6, 6],
          ],
          { h: 40, t: 22, marca: (l) => (l === 2 ? 'verdeClaro' : l ? null : 'amareloClaro') },
        ),
        certo(572, 108),
      ),
      p: [
        'Nas três casas marcadas, o número de cima é o **menor**. Fazer 6 − 2 no lugar de 2 − 6 é responder a outra conta.',
        'Ali falta a troca: 5\u00a0002 vira 4 milhares, 9 centenas, 9 dezenas e 12 unidades.',
      ],
    },
    lembre: 'Faltou numa casa? Troque 1 da esquerda por 10. Confira somando.',
    vez: [
      {
        p: 'Faça as trocas e calcule 6\u00a0003 − 2\u00a0457.',
        fig: desenho(
          600,
          136,
          'Quadro de ordens com 6 003, uma linha vazia para as trocas, 2 457 e uma linha vazia para o resultado',
          tabela(
            40,
            2,
            [200, 80, 80, 80, 80],
            [
              ['', 'milhar', 'centena', 'dezena', 'unidade'],
              ['começo', 6, 0, 0, 3],
              ['depois das trocas', ' ', ' ', ' ', ' '],
              ['tire 2\u00a0457', 2, 4, 5, 7],
              ['sobram', ' ', ' ', ' ', ' '],
            ],
            { h: 26, t: 16, marca: (l, c) => (c && (l === 2 || l === 4) ? 'amareloClaro' : null) },
          ),
        ),
        onde: 'Resultado:',
        r: 'Depois das trocas: 5, 9, 9 e 13. O resultado é **3\u00a0546**. Confira: 3\u00a0546 + 2\u00a0457 = 6\u00a0003.',
      },
      {
        p: 'A meta da campanha é juntar 8\u00a0000 latas. Já chegaram 3\u00a0625. Quantas faltam?',
        onde: 'Faltam:',
        r: '8\u00a0000 vira 7, 9, 9 e 10. Faltam **4\u00a0375 latas**. Confira: 4\u00a0375 + 3\u00a0625 = 8\u00a0000.',
      },
      {
        p: 'Um colega escreveu 4\u00a0001 − 1\u00a0876 = 3\u00a0875. Mostre com uma soma que não está certo e explique o que ele fez.',
        linhas: 3,
        r: '3\u00a0875 + 1\u00a0876 = 5\u00a0751, e não 4\u00a0001. Em cada casa, ele tirou o menor do maior, em vez de trocar. O certo é **2\u00a0125**.',
      },
    ],
    jogo: ['intermediario', 'Pedindo emprestado aos zeros'],
  },
  {
    titulo: 'Multiplicação pela decomposição dos fatores',
    assunto: 'Multiplicação',
    ideia:
      'Corte cada número em dezenas e unidades. O retângulo vira **quatro pedaços fáceis**, e a soma dos quatro é o resultado da multiplicação.',
    partes: [
      {
        t: 'Cortar os lados',
        antes: [
          'O piso do palco tem **23** placas de comprimento e **16** de largura. **Como contar todas sem contar uma por uma?**',
        ],
        fig: desenho(
          640,
          238,
          'Retângulo de 23 por 16 cortado em 20 mais 3 e 10 mais 6. Os pedaços têm 200, 120, 30 e 18 placas, e a soma é 368',
          retangulo(40, 26, 13, [20, 3, 10, 6], ['200', '120', '30', '18'], { t: 20 }),
          ...(
            [
              ['20 × 10 = 200', 0],
              ['20 × 6 = 120', 1],
              ['3 × 10 = 30', 2],
              ['3 × 6 = 18', 3],
            ] as const
          ).map(
            ([s, i]) =>
              ret(404, 32 + i * 34, 22, 22, { c: TONS[i], r: 4, ...P2 }) +
              txt(438, 50 + i * 34, s, { t: 20, a: 'start' }),
          ),
          traco(
            [
              [404, 172],
              [600, 172],
            ],
            { e: 2.5 },
          ),
          txt(404, 204, 'juntos: 368 placas', { t: 21, a: 'start', c: 'azul' }),
        ),
        depois: [
          'Corte cada lado em dezenas e unidades: 23 = 20 + 3 e 16 = 10 + 6. Os dois cortes fazem quatro pedaços fáceis. A soma dá o palco todo, **368**, porque cada placa fica em um pedaço, e só em um: nenhuma falta, nenhuma repete.',
        ],
      },
      {
        t: 'Os quatro pedaços',
        antes: [
          'O canteiro da horta tem **17 por 13** covas. Debinha fez 10 × 10 + 7 × 3 = 121 mudas. Dedé fez os quatro pedaços e achou 221. **O que a conta dela deixou de fora?**',
        ],
        fig: desenho(
          640,
          214,
          'Dois canteiros de 17 por 13. No de Debinha, só dois pedaços têm cor, e a soma é 121. No de Dedé, os quatro têm cor, e a soma é 221',
          ...(
            [
              [60, ['100', null, null, '21'], 'Debinha: 100 + 21 = 121'],
              [386, ['100', '30', '70', '21'], 'Dedé: 100 + 30 + 70 + 21 = 221'],
            ] as [number, (string | null)[], string][]
          ).map(
            ([x, r, s], i) =>
              retangulo(x, 26, 11.6, [10, 7, 10, 3], r, { t: 19 }) +
              txt(x + 92, 204, s, { t: 18, c: i ? 'verde' : 'coral' }),
          ),
        ),
        depois: [
          'Os pedaços 10 × 3 e 7 × 10. O retângulo inteiro precisa dos quatro. Uma estimativa também avisa: 17 × 13 fica perto de 15 × 15 = 225, e 121 está longe demais.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o 4 de 43 vale 40',
      quem: B,
      diz: 'Para 43 × 16, cortei em 4 e 3, e em 1 e 6. Deu 4 + 24 + 3 + 18 = 49!',
      fig: desenho(
        600,
        150,
        'Na mesma escala, um quadrado de 7 por 7, com 49 quadradinhos, e o retângulo de 43 por 16, com os pedaços 400, 240, 30 e 18',
        retangulo(20, 60, 7, [4, 3, 1, 6], ['', '', '', ''], { medidas: false, malha: false }),
        txt(44, 132, '49', { t: 20, c: 'coral' }),
        errado(92, 84),
        retangulo(196, 26, 7, [40, 3, 10, 6], ['400', '240', '', ''], {
          t: 17,
          malha: false,
        }),
        txt(506, 67, '30', { t: 17, a: 'start' }),
        txt(506, 123, '18', { t: 17, a: 'start' }),
        certo(568, 60),
        txt(568, 104, '688', { t: 22, c: 'verde' }),
      ),
      p: [
        'O 4 de 43 está na casa das dezenas: vale **40**. E o 1 de 16 vale **10**.',
        'Com 4 e 1, o piso fica minúsculo. O certo é 400 + 240 + 30 + 18\u00a0=\u00a0**688**.',
      ],
    },
    lembre: 'Corte em dezenas e unidades, faça os quatro pedaços e some todos.',
    vez: [
      {
        p: 'Escreva quanto vale cada pedaço. Depois diga quanto é 36 × 15.',
        fig: desenho(
          600,
          136,
          'Retângulo de 36 por 15 cortado em 30 mais 6 e 10 mais 5, com os quatro pedaços vazios',
          retangulo(170, 22, 7.4, [30, 6, 10, 5], ['', '', '', ''], { malha: false }),
        ),
        onde: '36 × 15 =',
        r: '30 × 10 = 300, 30 × 5 = 150, 6 × 10 = 60 e 6 × 5 = 30. A soma é **540**.',
      },
      {
        p: 'Um cinema tem 27 fileiras com 18 cadeiras em cada uma. Quantas cadeiras são?',
        onde: 'Cadeiras:',
        r: '20 × 10 = 200, 20 × 8 = 160, 7 × 10 = 70 e 7 × 8 = 56. Ao todo, são **486 cadeiras**.',
      },
      {
        p: 'Uma colega calculou 52 × 14 assim: 50 × 10 + 2 × 4 = 508. Que pedaços faltaram? Explique por que eles entram e dê o resultado certo.',
        linhas: 3,
        r: 'Faltaram 50 × 4 = 200 e 2 × 10 = 20. Eles também fazem parte do retângulo de 52 por 14, e só os quatro juntos cobrem tudo. O certo é 508 + 220\u00a0=\u00a0**728**.',
      },
    ],
    jogo: ['intermediario', 'Quatro áreas num retângulo'],
  },
]
