import type { AulaDoAluno } from '../modelo'
import {
  balanca,
  barra,
  caminho,
  cartao,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  poli,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, conjuntos, plano, quadro, retaReal, solucao } from '../pecas-avancadas'

const DEDE = 'dede-visionario' as const
const DEBINHA = 'debinha-visionario' as const
/** Fórmula que não quebra no meio da linha. */
const j = (s: string) => s.replaceAll(' ', '\u00a0')
const NOITE = { b: 'noite', e: 2 } as const

/** Bateria em pé, com a base em `y`. */
const bateria = (x: number, y: number) =>
  ret(x - 6, y - 45, 12, 7, { c: 'cinza', ...NOITE }) +
  ret(x - 15, y - 38, 30, 38, { c: 'verdeClaro', r: 4, ...NOITE }) +
  txt(x, y - 13, 'b', { t: 20 })
const bloco = (x: number, y: number, w: number, h: number, s: string, c = 'amareloClaro') =>
  ret(x - w / 2, y - h, w, h, { c, r: 4, ...NOITE }) + txt(x, y - h / 2 + 6, s, { t: 17 })
const triangulo = (x: number, y: number, r = 19) =>
  poli(
    [
      [x, y - r],
      [x + r, y + r * 0.8],
      [x - r, y + r * 0.8],
    ],
    { c: 'azul', ...NOITE },
  )
const redonda = (x: number, y: number, r = 17) => circ(x, y, r, { c: 'coral', ...NOITE })
const quadrado = (x: number, y: number, l = 30) =>
  ret(x - l / 2, y - l / 2, l, l, { c: 'verde', r: 3, ...NOITE })

const minutos = retaReal(44, 128, 552, 0, 30, { passo: 5 })
/** Os dados na reta, já em ordem. */
const tempo = (n: number) => circ(minutos.em(n), 128, 8.5, { c: 'azul', b: 'papel', e: 2 })

const salgado = (x: number, y: number) =>
  caminho(
    `M${x} ${y - 21} Q${x + 24} ${y + 4} ${x + 15} ${y + 14} Q${x} ${y + 22} ${x - 15} ${y + 14} Q${x - 24} ${y + 4} ${x} ${y - 21} Z`,
    {
      c: 'madeira',
      ...NOITE,
    },
  )
const suco = (x: number, y: number) =>
  traco(
    [
      [x + 3, y - 8],
      [x + 9, y - 25],
    ],
    { e: 3, b: 'coral' },
  ) +
  poli(
    [
      [x - 14, y - 14],
      [x + 14, y - 14],
      [x + 10, y + 19],
      [x - 10, y + 19],
    ],
    { c: 'amarelo', ...NOITE },
  )
const cantina = plano(62, 26, 15, [0, 0], [9, 11], { rotulos: 1, nomes: ['x', 'y'] })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Códigos e números escondidos',
    assunto: 'Equações',
    ideia:
      'Para achar um número escondido, faça **a mesma operação nos dois lados** da igualdade até ele ficar sozinho. Depois confira o valor em todas as pistas.',
    partes: [
      {
        t: 'Duas baterias e um controle',
        antes: [
          'Dedé pesou duas baterias iguais junto com o controle do drone, de 60 g: deu 200 g. Debinha dividiu 200 por 2 e apostou em 100 g por bateria. **Quanto pesa cada bateria?**',
        ],
        fig: desenho(
          640,
          164,
          'Uma balança em equilíbrio com duas baterias e o controle de 60 de um lado e 200 do outro. Tirando 60 dos dois lados, ficam duas baterias e 140',
          balanca(
            150,
            68,
            bateria(-38, 0) + bateria(-4, 0) + bloco(32, 0, 34, 32, '60'),
            bloco(0, 0, 66, 40, '200'),
            0,
            84,
            62,
          ),
          txt(150, 156, '2b + 60 = 200', { t: 20 }),
          txt(320, 12, 'tire 60', { t: 16, c: 'azul' }),
          txt(320, 30, 'dos dois', { t: 16, c: 'azul' }),
          txt(320, 48, 'lados', { t: 16, c: 'azul' }),
          seta(300, 60, 340, 60),
          balanca(490, 68, bateria(-19, 0) + bateria(19, 0), bloco(0, 0, 58, 34, '140'), 0, 84, 62),
          txt(490, 156, '2b = 140', { t: 20 }),
        ),
        depois: [
          'A aposta falha: 100 + 100 + 60 = 260. Dividir logo por 2 repartiu também o controle. Primeiro tire 60 dos dois lados, e a balança fica reta: 2b = 140. Depois divida os dois lados por 2: **b = 70 g**.',
        ],
      },
      {
        t: 'A pista que tem um símbolo só',
        antes: [
          'No jogo de Dedé, o cadeado da porta tem duas pistas com símbolos. Cada símbolo esconde sempre o mesmo número. **Quanto vale cada um?**',
        ],
        fig: desenho(
          640,
          186,
          'As pistas: triângulo mais triângulo dá 44 e triângulo mais círculo dá 30. Ao lado, o triângulo vale 22 e o círculo vale 8. Embaixo, a tentativa 15 e 15, que falha na primeira pista',
          ret(10, 4, 262, 118, { c: 'papel', r: 12, ...NOITE }),
          triangulo(46, 36),
          txt(82, 42, '+', { t: 24 }),
          triangulo(118, 36),
          txt(178, 43, '= 44', { t: 24 }),
          triangulo(46, 92),
          txt(82, 98, '+', { t: 24 }),
          redonda(118, 92),
          txt(178, 99, '= 30', { t: 24 }),
          seta(284, 34, 330, 34),
          triangulo(362, 36),
          txt(390, 42, '= 44 ÷ 2 = 22', { t: 20, a: 'start' }),
          seta(284, 90, 330, 90),
          redonda(362, 92),
          txt(390, 98, '= 30 − 22 = 8', { t: 20, a: 'start' }),
          errado(28, 160, 12),
          txt(50, 166, 'Tentativa 15 e 15: 15 + 15 = 30 na segunda, mas a primeira pede 44.', {
            t: 17,
            a: 'start',
            p: 700,
          }),
        ),
        depois: [
          '**Debinha** testou pares que dão 30 e acertou uma pista por sorte. **Dedé** começou pela pista com **um símbolo só**: cada valor achado vira número conhecido na pista seguinte. Se nenhuma pista tem um símbolo só, some ou subtraia as pistas até sobrar um.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: vezes qualquer número?',
      quem: DEDE,
      diz: 'Multiplicar os dois lados pelo mesmo número nunca muda a solução.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Dedé em quatro linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            '2b + 60 = 200 tem uma solução só: b = 70.',
            'Vezes 2: 4b + 120 = 400. A solução continua b = 70.',
            'Vezes 0 também não muda a solução.',
            'Então 0 = 0 tem uma solução só: b = 70.',
          ],
          { t: 16, errada: 3, nova: 'Vezes 0, sobra 0 = 0, e aí qualquer peso serve.' },
        ),
      ),
      p: [
        'A igualdade 0 = 0 é verdadeira, mas não fala mais da bateria: b = 70 serve, e b = 100 também. O vezes 2 tem volta: basta dividir por 2. O vezes 0 não tem, porque não se divide por zero.',
        'A condição: multiplique ou divida por um número **diferente de zero**.',
      ],
    },
    lembre: 'Tire o que está somado, depois divida. Confira o valor em **todas** as pistas.',
    vez: [
      {
        p: 'Três cadernos iguais e um estojo de 120 g pesam juntos 900 g. Quanto pesa cada caderno?',
        r: '3c + 120 = 900. Tire 120: 3c = 780. Divida por 3: c = **260 g**.',
      },
      {
        p: 'Cada símbolo esconde um número. Quanto valem o quadrado, a estrela e o círculo?',
        fig: desenho(
          600,
          46,
          'Três pistas: quadrado mais estrela dá 40; estrela mais círculo dá 50; três quadrados dão 51',
          quadrado(20, 23),
          txt(50, 30, '+', { t: 22 }),
          estrela(80, 24, 18),
          txt(132, 30, '= 40', { t: 22 }),
          estrela(214, 24, 18),
          txt(244, 30, '+', { t: 22 }),
          redonda(274, 23, 16),
          txt(326, 30, '= 50', { t: 22 }),
          ...[396, 454, 512].map((x) => quadrado(x, 23)),
          ...[425, 483].map((x) => txt(x, 30, '+', { t: 22 })),
          txt(564, 30, '= 51', { t: 22 }),
        ),
        r: 'Comece pela pista de um símbolo só: quadrado = 51 ÷ 3 = **17**. Estrela = 40 − 17 = **23**. Círculo = 50 − 23 = **27**.',
      },
      {
        p: 'Na equação ax + b = c, os números a, b e c são conhecidos. Prove que, se a não é zero, só um valor de x serve. O que pode acontecer se a = 0?',
        linhas: 4,
        onde: 'Prova:',
        r: 'Tirando b dos dois lados, ax = c − b. Como a não é zero, divida por a: x = {{c − b|a}}, **um valor só**. Se a = 0, sobra b = c: se for verdade, **qualquer x** serve; se for falso, **nenhum** serve.',
      },
    ],
    jogo: ['basico', 'Triângulo e quadrado viram números'],
  },
  {
    titulo: 'Média, mediana e conclusões sustentadas pelos dados',
    assunto: 'Estatística',
    ideia:
      'A **média** reparte o total por igual. A **mediana** é o valor do meio, com os dados em ordem. Um valor muito distante puxa a média e pode não mexer na mediana.',
    partes: [
      {
        t: 'O tempo típico do aplicativo',
        antes: [
          'Em três dias, o carro do aplicativo levou 8, 25 e 9 minutos para chegar. Dedé resumiu com o do meio da lista escrita: 25. **Esse é um tempo típico?**',
        ],
        fig: desenho(
          640,
          166,
          'Os tempos 8, 25 e 9 na ordem da lista e depois em ordem crescente, com o 9 no meio. Embaixo, na reta, a mediana em 9 e a média em 14',
          ...[8, 25, 9].map((n, i) => cartao(60 + i * 58, 4, n, { w: 50, h: 44, t: 23 })),
          seta(252, 26, 350, 26),
          txt(300, 16, 'em ordem', { t: 16, c: 'azul' }),
          ...[8, 9, 25].map((n, i) =>
            cartao(372 + i * 58, 4, n, { w: 50, h: 44, t: 23, c: i === 1 ? 'amarelo' : 'papel' }),
          ),
          minutos.svg,
          tempo(8),
          tempo(9),
          tempo(25),
          txt(minutos.em(9) - 8, 88, 'mediana 9', { t: 17, c: 'verde' }),
          seta(minutos.em(9), 94, minutos.em(9), 114, { b: 'verde' }),
          txt(minutos.em(14) + 8, 88, 'média 14', { t: 17, c: 'coral' }),
          seta(minutos.em(14), 94, minutos.em(14), 118, { b: 'coral' }),
        ),
        depois: [
          'Em ordem, o do meio é 9: essa é a **mediana**. A **média** é (8 + 25 + 9) ÷ 3 = 42 ÷ 3 = 14. O dia ruim puxou a média para cima, e a mediana nem sentiu. Com n medidas em ordem e n ímpar, a mediana é a de posição {{n + 1|2}}.',
        ],
      },
      {
        t: 'O vídeo que viralizou',
        antes: [
          'Três vídeos do canal de Dedé tinham 200, 300 e 400 visualizações. O de 400 viralizou e foi a 1 300. **O que muda na mediana e na média?**',
        ],
        fig: desenho(
          640,
          166,
          'Barras com 200, 300 e 1300 visualizações, com os 900 a mais pintados. Ao lado, a tabela: a mediana fica em 300 e a média vai de 300 para 600',
          ...[200, 300, 400].map(
            (n, i) =>
              txt(48, 38 + i * 46, n + (i === 2 ? 900 : 0) === 1300 ? '1 300' : n, {
                t: 17,
                a: 'end',
              }) +
              barra(
                56,
                16 + i * 46,
                32,
                i === 2
                  ? [
                      [400 * 0.235, '400', 'azulClaro'],
                      [900 * 0.235, '+ 900', 'amarelo'],
                    ]
                  : [[n * 0.235, '', 'azulClaro']],
                { t: 16 },
              ),
          ),
          tabela(
            384,
            30,
            [92, 76, 76],
            [
              ['', 'antes', 'depois'],
              ['mediana', 300, 300],
              ['média', 300, 600],
            ],
            { h: 38, t: 18, marca: (l, c) => (l === 2 && c === 2 ? 'amareloClaro' : null) },
          ),
        ),
        depois: [
          '**Dedé** refez as contas. **Debinha** pensou antes: a ordem não mudou, então o meio também não. A soma cresceu 900, e 900 ÷ 3 = 300 é o que a média sobe. Se o vídeo de 300 caísse para 100, a ordem mudaria, e a mediana seria 200.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: sempre há um do meio?',
      quem: DEDE,
      diz: 'Com as medidas em ordem, a mediana é a medida do meio da lista.',
      fig: desenho(
        640,
        182,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo. No fim, os cartões 8, 9, 20 e 25 com o meio entre o 9 e o 20',
        solucao(
          10,
          2,
          620,
          [
            'Entrou a quarta corrida, de 20 minutos. Em ordem: 8, 9, 20, 25.',
            'São 4 medidas, e a metade de 4 é 2.',
            'A mediana é a segunda medida: 9 minutos.',
          ],
          {
            t: 16,
            errada: 3,
            nova: 'O meio fica entre a segunda e a terceira: (9 + 20) ÷ 2 = 14,5.',
          },
        ),
        ...[8, 9, 20, 25].map((n, i) =>
          cartao(150 + i * 62 + (i > 1 ? 92 : 0), 140, n, { w: 52, h: 38, t: 20 }),
        ),
        txt(312, 166, '14,5', { t: 21, c: 'verde' }),
      ),
      p: [
        'Com 9 no meio, ficaria uma medida antes e duas depois. Quando a quantidade é **par**, nenhuma medida está no centro, e a mediana é a média das duas centrais.',
        'A frase de Dedé vale com uma condição: a quantidade de medidas é **ímpar**.',
      ],
    },
    lembre: 'Primeiro ordene. Com quantidade par, faça a média das **duas centrais**.',
    vez: [
      {
        p: 'Os treinos de Debinha duraram 31, 27, 45, 29 e 28 minutos. Qual é a mediana? E a média?',
        onde: 'Mediana e média:',
        r: 'Em ordem: 27, 28, 29, 31, 45. A mediana é **29**. A soma é 160, e a média, 160 ÷ 5 = **32**.',
      },
      {
        p: 'Em quatro provas, a média de Dedé é 7,5. Três notas são 6, 9 e 7. Qual é a quarta? E qual é a mediana das quatro?',
        linhas: 2,
        r: 'As quatro somam 4 × 7,5 = 30. A quarta é 30 − 22 = **8**. Em ordem: 6, 7, 8, 9. A mediana é (7 + 8) ÷ 2 = **7,5**.',
      },
      {
        p: 'Uma lista tem n números, com n maior que 2. O maior deles aumenta 10. Prove que a média sobe {{10|n}} e que a mediana não muda.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Se a soma era S, ela vira S + 10, e a média vira {{S + 10|n}} = {{S|n}} + {{10|n}}: sobe **{{10|n}}**. O maior continua no fim da ordem, e, com mais de 2 números, o fim não é uma das posições centrais. Por isso, **a mediana não muda**.',
      },
    ],
    jogo: ['basico', 'Cinco notas, quem fica no meio?'],
  },
  {
    titulo: 'Sinais, frações e operações com significado',
    assunto: 'Soma e diferença',
    ideia:
      'Com a **soma S** e a **diferença D** de dois números, dá para achar os dois. O maior é {{S + D|2}}, e o menor é {{S − D|2}}. O desenho em barras mostra por quê.',
    partes: [
      {
        t: 'As rifas da formatura',
        antes: [
          'A manhã e a tarde venderam juntas 110 rifas, e a manhã vendeu 20 a mais. Debinha dividiu ao meio: 55 e 55. A soma serve, mas a diferença dá zero. **Quantas cada turno vendeu?**',
        ],
        fig: desenho(
          640,
          168,
          'A barra da manhã é igual à da tarde mais um pedaço de 20. Sem o pedaço, ficam duas barras iguais de 45. Ao lado, as equações somadas',
          txt(76, 42, 'manhã', { t: 18, a: 'end' }),
          barra(86, 16, 40, [
            [45 * 4.2, '45', 'azulClaro'],
            [20 * 4.2, '20', 'amarelo'],
          ]),
          txt(76, 96, 'tarde', { t: 18, a: 'end' }),
          barra(86, 70, 40, [[45 * 4.2, '45', 'azulClaro']]),
          chave(86, 275, 118, '110 − 20 = 90, e 90 ÷ 2 = 45', { t: 17 }),
          quadro(404, 12, 226, ['m + t = 110', 'm − t = 20'], { t: 20, fundo: 'papel' }),
          seta(517, 84, 517, 102, { b: 'noite', e: 2.4 }),
          quadro(404, 106, 226, ['2m = 130, e m = 65'], { t: 20, h: 44, fundo: 'azulClaro' }),
        ),
        depois: [
          'Sem o pedaço de 20, sobram duas barras de 45. A tarde vendeu **45**; a manhã, 45 + 20 = **65**. Somando as equações, o t desaparece: 2m = 130. Vale para quaisquer S e D: o maior é {{S + D|2}}.',
        ],
      },
      {
        t: 'Direto ao maior',
        antes: [
          'Dois sabores de bolo somaram 60 fatias vendidas, e o de chocolate vendeu 16 a mais. **Quantas foram de chocolate?**',
        ],
        fig: desenho(
          640,
          176,
          'A barra do chocolate tem 22, 8 e 8. A do outro sabor tem 22. A metade da soma, 30, fica no meio do pedaço de 16',
          txt(100, 48, 'chocolate', { t: 18, a: 'end' }),
          barra(112, 22, 40, [
            [22 * 9, '22', 'azulClaro'],
            [8 * 9, '8', 'amarelo'],
            [8 * 9, '8', 'amarelo'],
          ]),
          txt(100, 102, 'outro', { t: 18, a: 'end' }),
          barra(112, 76, 40, [[22 * 9, '22', 'azulClaro']]),
          ret(112 + 198, 76, 72, 40, { b: 'cinza', e: 2, tracejado: true }),
          traco(
            [
              [112 + 270, 8],
              [112 + 270, 130],
            ],
            { b: 'coral', e: 2.6, tracejado: true },
          ),
          txt(112 + 270, 150, 'metade da soma: 30', { t: 17, c: 'coral' }),
          txt(470, 48, '30 + 8 = 38', { t: 21, a: 'start' }),
          txt(470, 102, '30 − 8 = 22', { t: 21, a: 'start' }),
        ),
        depois: [
          '**Debinha** tirou o pedaço (60 − 16 = 44), repartiu (22) e devolveu: 22 + 16 = **38**. **Dedé** somou a metade da soma com a metade da diferença: 30 + 8 = **38**. É só a metade porque, repartindo 60 por igual, 8 do pedaço já foram para cada barra.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a soma dobrou',
      quem: DEDE,
      diz: 'Se a soma dobra, o maior também dobra.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Dedé em quatro linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Com soma 110 e diferença 20, o maior é 65.',
            'Agora a soma é 220, e a diferença continua 20.',
            'O maior dobra: 2 × 65 = 130.',
            'O menor é 220 − 130 = 90.',
          ],
          { t: 16, errada: 3, nova: 'O maior é (220 + 20) ÷ 2 = 120, e o menor é 100.' },
        ),
      ),
      p: [
        'Confira a diferença: 130 − 90 = 40, e não 20. Em {{S + D|2}}, a diferença também conta.',
        'O maior só dobra se **a soma e a diferença** dobram juntas. Com soma 220 e diferença 40, ele é (220 + 40) ÷ 2 = 130.',
      ],
    },
    lembre: 'Maior: metade da soma **mais** metade da diferença. Menor: metade **menos** metade.',
    vez: [
      {
        p: 'Dedé e Debinha leram juntos 84 páginas. Debinha leu 18 a mais que Dedé. Quantas páginas leu cada pessoa?',
        r: 'Debinha: 42 + 9 = **51**. Dedé: 42 − 9 = **33**. Confira: 51 + 33 = 84 e 51 − 33 = 18.',
      },
      {
        p: 'A soma de dois números é 10, e a diferença entre o maior e o menor é 24. Quais são os números?',
        linhas: 2,
        r: 'O maior é (10 + 24) ÷ 2 = **17**, e o menor é (10 − 24) ÷ 2 = **−7**. Confira: 17 + (−7) = 10 e 17 − (−7) = 24.',
      },
      {
        p: 'Dois números inteiros têm soma S e diferença D. Prove que S e D são os dois pares ou os dois ímpares.',
        linhas: 4,
        onde: 'Prova:',
        r: 'O maior é {{S + D|2}}, então S + D = 2 × (o maior), que é par. Um par mais um ímpar daria ímpar. Logo, S e D são **os dois pares ou os dois ímpares**.',
      },
    ],
    jogo: ['basico', 'Soma nove, diferença três'],
  },
  {
    titulo: 'Conjuntos que se sobrepõem',
    assunto: 'Conjuntos',
    ideia:
      'Quem está nos **dois** grupos é contado duas vezes quando você soma os totais. Por isso, some os dois grupos e **tire uma vez** quem está nos dois.',
    partes: [
      {
        t: 'A lista que não fechava com a soma',
        antes: [
          'Na pesquisa do grêmio, 28 estudantes vão à robótica (A), 22 ao clube de leitura (B), e 9 vão aos dois. Dedé somou 28 + 22 = 50. A lista de nomes tem 41. **De onde vêm os 9 a mais?**',
        ],
        fig: desenho(
          640,
          196,
          'Dois círculos que se cruzam: 19 só em robótica, 9 nos dois e 13 só em leitura. Ao lado, as contas 50 menos 9 e 19 mais 9 mais 13, que dão 41',
          conjuntos(168, 112, 70, ['A: 28', 'B: 22'], [19, 9, 13], undefined, 23),
          quadro(338, 24, 292, ['28 + 22 = 50', 'os 9 do meio entram duas vezes'], {
            t: 18,
            fundo: 'coralClaro',
          }),
          seta(484, 90, 484, 112, { b: 'noite', e: 2.4 }),
          quadro(338, 116, 292, ['50 − 9 = 41', 'e 19 + 9 + 13 = 41'], {
            t: 18,
            fundo: 'verdeClaro',
          }),
        ),
        depois: [
          `Escreva A ∩ B para “está nos dois” e A ∪ B para “está em pelo menos um”. Para quaisquer dois grupos finitos, vale **${j('n(A ∪ B) = n(A) + n(B) − n(A ∩ B)')}**: quem está nos dois entrou duas vezes e sai uma.`,
        ],
      },
      {
        t: 'Dois jeitos de contar o simulado',
        antes: [
          'No simulado, 61 estudantes acertaram a questão de geometria, 54 a de estatística e 46 as duas. **Quantos acertaram pelo menos uma?**',
        ],
        fig: desenho(
          640,
          196,
          'À esquerda, os círculos com 15, 46 e 8. À direita, a barra de 61 e a barra de 54, que se sobrepõem em 46, dentro de um total de 69',
          conjuntos(168, 112, 70, ['geometria', 'estatística'], [15, 46, 8], undefined, 23),
          barra(344, 34, 36, [[61 * 4, '61', 'azulClaro']], { t: 20 }),
          barra(344 + 15 * 4, 78, 36, [[54 * 4, '54', 'amareloClaro']], { t: 20 }),
          ...[15, 61].map((n) =>
            traco(
              [
                [344 + n * 4, 26],
                [344 + n * 4, 122],
              ],
              { b: 'coral', e: 2.4, tracejado: true },
            ),
          ),
          txt(344 + 38 * 4, 20, '46 contados duas vezes', { t: 16, c: 'coral' }),
          chave(344, 344 + 69 * 4, 130, '61 + 54 − 46 = 69', { t: 19 }),
        ),
        depois: [
          '**Dedé** achou cada região: 61 − 46 = 15 só em geometria e 54 − 46 = 8 só em estatística. Total: 15 + 46 + 8 = 69. **Debinha** usou a fórmula. Os círculos mostram quem acertou só uma. A fórmula é curta, mas pede os **totais** dos grupos, com o meio dentro.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: os dados separados',
      quem: DEBINHA,
      diz: 'A fórmula vale com qualquer dado da pesquisa. É só tirar o meio.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a segunda marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'A planilha diz: só robótica, 19; só leitura, 13; os dois, 9.',
            'Então n(A) = 19 e n(B) = 13.',
            'Tiro o meio uma vez: 19 + 13 − 9.',
            'Total: 23 estudantes.',
          ],
          { t: 16, errada: 2, nova: 'n(A) = 19 + 9 = 28 e n(B) = 13 + 9 = 22, com o meio dentro.' },
        ),
      ),
      p: [
        'O resultado avisa: 23 é menos que os 19 + 13 = 32 que vão a um lugar só. “Só robótica” já deixou os 9 de fora, e a conta tirou de novo.',
        'Com os totais, 28 + 22 − 9 = 41. Com os três pedaços separados, só se soma: 19 + 9 + 13 = 41.',
      ],
    },
    lembre: 'Totais com o meio dentro: some e tire o meio **uma vez**. Pedaços separados: só some.',
    vez: [
      {
        p: 'Numa turma, 18 pessoas têm gato, 23 têm cachorro e 7 têm os dois. Quantas têm pelo menos um desses bichos? Quantas têm só gato?',
        onde: 'Pelo menos um e só gato:',
        r: 'Pelo menos um: 18 + 23 − 7 = **34**. Só gato: 18 − 7 = **11**.',
      },
      {
        p: 'De 50 estudantes, 33 fazem esporte, 21 fazem música e 6 não fazem nenhum dos dois. Quantos fazem os dois?',
        linhas: 2,
        r: 'Fazem pelo menos um: 50 − 6 = 44. Como 33 + 21 = 54, sobram 54 − 44 = **10**, contados duas vezes: são os que fazem os dois.',
      },
      {
        p: 'Um grupo tem 30 pessoas, e outro tem 18. Juntando os dois, qual é o maior número possível de pessoas diferentes? E o menor? Justifique.',
        linhas: 3,
        r: 'O total é 48 − m, em que m é quem está nos dois. O maior é **48**, com m = 0. Como m não passa de 18, o menor é 48 − 18 = **30**, quando todo o grupo menor está dentro do maior.',
      },
    ],
    jogo: ['basico', '28 pessoas, dois aplicativos'],
  },
  {
    titulo: 'Duas condições precisam valer ao mesmo tempo',
    assunto: 'Sistemas',
    ideia:
      'Num **sistema**, o mesmo par de números precisa servir nas duas equações. Subtrair uma equação da outra mantém a igualdade e pode fazer uma letra sumir.',
    partes: [
      {
        t: 'O lanche da festa do grêmio',
        antes: [
          'Dedé pagou R$ 26,00 por três salgados e um suco. Debinha pagou R$ 14,00 por um salgado e um suco. **Quanto custa cada um?**',
        ],
        fig: desenho(
          640,
          184,
          'A nota de Dedé, com três salgados e um suco por 26, em cima da nota de Debinha, com um salgado e um suco por 14. O que é igual sai, e sobram dois salgados por 12',
          ret(156, 4, 136, 112, { c: 'coralClaro', r: 10, op: 0.8 }),
          ...[46, 114, 190].map((x) => salgado(x, 34)),
          suco(256, 36),
          txt(304, 41, '= 26', { t: 22, a: 'start' }),
          salgado(190, 88),
          suco(256, 90),
          txt(304, 95, '= 14', { t: 22, a: 'start' }),
          traco(
            [
              [14, 122],
              [366, 122],
            ],
            { e: 2.4 },
          ),
          salgado(46, 154),
          salgado(114, 154),
          txt(304, 161, '= 12', { t: 22, a: 'start' }),
          quadro(410, 8, 220, ['3x + y = 26', 'x + y = 14'], { t: 20 }),
          seta(520, 80, 520, 100, { b: 'noite', e: 2.4 }),
          quadro(410, 104, 220, ['2x = 12', 'x = 6 e y = 8'], { t: 20, fundo: 'azulClaro' }),
        ),
        depois: [
          'Debinha testou pares: 4 e 10 servem na nota dela, mas dariam 22 na de Dedé. Subtraindo as notas, some o que é igual e sobra 2x = 12. O salgado custa **R$ 6,00**, e o suco, **R$ 8,00**. O par confere nas duas: 18 + 8 = 26 e 6 + 8 = 14.',
        ],
      },
      {
        t: 'Substituir ou desenhar as retas',
        antes: [
          'Na cantina, dois pães de queijo e um suco custam R$ 11,00. Um pão de queijo e um suco custam R$ 7,00. **Que preços x e y servem nas duas contas?**',
        ],
        fig: desenho(
          640,
          216,
          'No plano, as retas 2x + y = 11 e x + y = 7 se cruzam no ponto 4, 3. Ao lado, a substituição em quatro passos',
          cantina.svg,
          cantina.linha([
            [0, 11],
            [5.5, 0],
          ]),
          cantina.linha(
            [
              [0, 7],
              [7, 0],
            ],
            { b: 'verde' },
          ),
          cantina.linha(
            [
              [4, 0],
              [4, 3],
              [0, 3],
            ],
            { b: 'coral', e: 2, tracejado: true },
          ),
          cantina.ponto(4, 3),
          txt(214, 58, '2x + y = 11', { t: 18, c: 'azul', a: 'start' }),
          txt(214, 86, 'x + y = 7', { t: 18, c: 'verde', a: 'start' }),
          txt(214, 128, 'ponto (4, 3)', { t: 18, c: 'coral', a: 'start' }),
          quadro(348, 14, 282, ['x + y = 7, então y = 7 − x'], {
            t: 18,
            h: 40,
            fundo: 'verdeClaro',
          }),
          seta(489, 56, 489, 70, { b: 'noite', e: 2.4 }),
          quadro(348, 72, 282, ['2x + (7 − x) = 11'], { t: 18, h: 40, fundo: 'azulClaro' }),
          seta(489, 114, 489, 128, { b: 'noite', e: 2.4 }),
          quadro(348, 130, 282, ['x + 7 = 11, então x = 4'], { t: 18, h: 40 }),
          txt(489, 196, 'y = 7 − 4 = 3', { t: 20 }),
        ),
        depois: [
          '**Debinha** substituiu e achou o par exato, mesmo que os preços fossem quebrados. **Dedé** desenhou: cada equação é uma reta, e só o ponto **(4, 3)** está nas duas. O desenho mostra quantos pares existem antes de qualquer conta.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: subtrair sempre resolve?',
      quem: DEDE,
      diz: 'Subtrair uma equação da outra sempre faz sumir uma letra.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'As equações são 3x + y = 26 e x + 2y = 17.',
            'Subtraio a segunda da primeira: 2x − y = 9.',
            'O y sumiu, então 2x = 9 e x = 4,5.',
          ],
          { t: 16, errada: 3, nova: 'Dobro a primeira: 6x + 2y = 52. Subtraio: 5x = 35, e x = 7.' },
        ),
      ),
      p: [
        'A linha 2 está certa, mas as duas letras continuam lá. Uma letra só some quando aparece **o mesmo número de vezes** nas duas equações.',
        'Se não aparece, multiplique antes uma delas. Dobrando a primeira, há 2y nas duas. Com x = 7, y = 26 − 21 = 5. Confira na segunda: 7 + 10 = 17.',
      ],
    },
    lembre: 'Iguale a quantidade de uma letra, subtraia e **confira o par nas duas** equações.',
    vez: [
      {
        p: 'Quatro canetas e um lápis custam R$ 19,00. Uma caneta e um lápis custam R$ 7,00. Quanto custa cada um?',
        onde: 'Caneta e lápis:',
        r: 'Subtraindo, 3 canetas custam 12: a caneta custa **R$ 4,00**, e o lápis, 7 − 4 = **R$ 3,00**. Confira: 16 + 3 = 19.',
      },
      {
        p: 'Ache o par (x, y) que serve em 2x + 3y = 23 e em x + y = 9.',
        linhas: 3,
        r: 'Dobre a segunda: 2x + 2y = 18. Subtraia: **y = 5**, e **x = 4**. Confira: 8 + 15 = 23 e 4 + 5 = 9.',
      },
      {
        p: 'Prove que nenhum par serve em x + y = 10 e em 2x + 2y = 25 ao mesmo tempo. O que isso diz sobre as duas retas?',
        linhas: 3,
        onde: 'Prova:',
        r: 'Se x + y = 10, dobrando os dois lados, 2x + 2y = 20. Não pode ser 25 também. Logo, **nenhum par serve**: as retas não têm ponto em comum, ou seja, são **paralelas**.',
      },
    ],
    jogo: ['intermediario', 'Dois ingressos inteiros, um reduzido'],
  },
]
