import type { AulaDoAluno } from '../modelo'
import { barra, cartao, chave, circ, desenho, malha, ret, seta, tabela, traco, txt } from '../pecas'
import { alturaDaSolucao, armada, quadro, retaReal, solucao } from '../pecas-avancadas'

const DEDE = 'dede-visionario' as const
const DEBINHA = 'debinha-visionario' as const
/** Fórmula que não quebra no meio da linha. */
const j = (s: string) => s.replaceAll(' ', '\u00a0')
const NOITE = { b: 'noite', e: 2 } as const

/** Fila de bolas (`o`) e barras (`|`), uma por casa. */
const fila = (x: number, y: number, s: string, l = 44) =>
  [...s]
    .map(
      (a, i) =>
        ret(x + i * l, y, l, l, { c: 'papel', b: 'linha', e: 1.6 }) +
        (a === 'o'
          ? circ(x + i * l + l / 2, y + l / 2, l * 0.3, { c: 'azul', ...NOITE })
          : ret(x + i * l + l / 2 - l * 0.07, y + l * 0.1, l * 0.14, l * 0.8, {
              c: 'coral',
              r: 2,
            })),
    )
    .join('')
/** Van de 8 lugares vista de lado, com `cheios` ocupados. */
const van = (x: number, y: number, cheios: number) =>
  ret(x, y, 112, 60, { c: 'azulClaro', r: 10, ...NOITE }) +
  Array.from({ length: 8 }, (_, i) =>
    circ(x + 20 + (i % 4) * 24, y + 17 + Math.floor(i / 4) * 24, 9, {
      c: i < cheios ? 'amarelo' : 'papel',
      ...NOITE,
      tracejado: i >= cheios,
    }),
  ).join('') +
  [26, 86].map((d) => circ(x + d, y + 62, 9, { c: 'noite' })).join('')

/** Riscos e algarismos novos por cima da linha de cima da conta armada, nas casas dadas. */
const trocas = (x: number, y: number, t: number, n: number, casas: [number, string][]) =>
  casas.map(([i, s]) => {
    const cx = x - (n - 1 - i) * t * 0.72
    return (
      traco(
        [
          [cx - t * 0.28, y + 1],
          [cx + t * 0.28, y - t * 0.7],
        ],
        { b: 'coral', e: 2.4 },
      ) + txt(cx, y - t * 0.95, s, { t: t * 0.58, c: 'coral' })
    )
  })

const raizes = retaReal(356, 104, 236, 7, 8)
const crachas = retaReal(66, 74, 508, 72, 108, { passo: 12 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Seguir, desfazer e explicar um procedimento',
    assunto: 'Algoritmos',
    ideia:
      'Para achar o que entrou numa máquina, **desfaça os passos do último para o primeiro**, cada um com a operação contrária. Depois rode a ida e confira.',
    partes: [
      {
        t: 'A pontuação do jogo',
        antes: [
          'No jogo de Dedé, a pontuação é o tempo em segundos vezes 4, menos 10. Uma partida terminou com 70 pontos. **Quanto tempo ela durou?**',
        ],
        fig: desenho(
          640,
          190,
          'A ida: 20, vezes 4, dá 80, menos 10, dá 70. A volta: 70, mais 10, dá 80, dividido por 4, dá 20',
          txt(8, 36, 'ida', { t: 18, c: 'azul', a: 'start' }),
          txt(8, 172, 'volta', { t: 18, c: 'verde', a: 'start' }),
          cartao(75, 62, 20, { w: 90, h: 54, t: 28, c: 'amareloClaro' }),
          cartao(285, 62, 80, { w: 90, h: 54, t: 28 }),
          cartao(495, 62, 70, { w: 90, h: 54, t: 28, c: 'azulClaro' }),
          seta(140, 54, 306, 54, { curva: 18 }),
          seta(354, 54, 516, 54, { curva: 18 }),
          txt(223, 24, '× 4', { t: 22, c: 'azul' }),
          txt(435, 24, '− 10', { t: 22, c: 'azul' }),
          txt(120, 137, 'x', { t: 20 }),
          txt(330, 137, '4x', { t: 20 }),
          txt(540, 137, '4x − 10', { t: 20 }),
          seta(494, 132, 356, 132, { curva: -18, b: 'verde' }),
          seta(304, 132, 142, 132, { curva: -18, b: 'verde' }),
          txt(425, 176, '+ 10', { t: 22, c: 'verde' }),
          txt(223, 176, '÷ 4', { t: 22, c: 'verde' }),
        ),
        depois: [
          `O último passo é o primeiro a sair, como o tênis sai antes da meia: 70 + 10 = 80, e 80 ÷ 4 = **20 segundos**. Se f(x) = 4x − 10, a volta é {{y + 10|4}}, a **função inversa**. Vale para qualquer x: a ida dá 4x − 10, somar 10 dá 4x, e dividir por 4 dá x.`,
        ],
      },
      {
        t: 'Tentar entradas ou desfazer',
        antes: [
          'Na feira de ciências, uma máquina soma 8 à entrada e depois multiplica por 3. Saiu 51. **Que número entrou?**',
        ],
        fig: desenho(
          640,
          184,
          'Uma tabela de tentativas: 5 dá 39, 7 dá 45 e 9 dá 51. Ao lado, a volta: 51 dividido por 3 dá 17, menos 8 dá 9, e a conferência pela ida',
          txt(108, 22, 'Dedé tentou', { t: 18 }),
          tabela(
            10,
            36,
            [98, 98],
            [
              ['entrada', 'saída'],
              ['5', '39'],
              ['7', '45'],
              ['9', '51'],
            ],
            { h: 35, t: 18, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          txt(440, 22, 'Debinha desfez', { t: 18 }),
          cartao(260, 60, 51, { w: 76, h: 50, t: 26, c: 'azulClaro' }),
          seta(344, 85, 394, 85, { b: 'verde' }),
          txt(368, 72, '÷ 3', { t: 19, c: 'verde' }),
          cartao(402, 60, 17, { w: 76, h: 50, t: 26 }),
          seta(486, 85, 536, 85, { b: 'verde' }),
          txt(510, 72, '− 8', { t: 19, c: 'verde' }),
          cartao(544, 60, 9, { w: 76, h: 50, t: 26, c: 'amareloClaro' }),
          quadro(260, 132, 360, ['Confira pela ida: (9 + 8) × 3 = 51'], {
            t: 18,
            fundo: 'verdeClaro',
          }),
        ),
        depois: [
          '**Dedé** rodou a máquina para a frente até acertar: serve para conferir, mas acha a entrada por tentativa. **Debinha** começou pelo último passo e chegou direto ao 9. Isso funciona com **qualquer saída**. Junte os dois: desfaça e depois rode a ida.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: sempre dá para voltar?',
      quem: DEBINHA,
      diz: 'Toda máquina de dois passos pode ser desfeita.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Debinha em quatro linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'A máquina multiplica por 0 e depois soma 3. Saiu 3.',
            'Desfaço o último passo: 3 − 3 = 0.',
            'Desfaço o vezes 0: 0 ÷ 0 = 0.',
            'Então entrou 0.',
          ],
          { t: 16, errada: 3, nova: 'O vezes 0 não tem volta: com qualquer entrada, sai 3.' },
        ),
      ),
      p: [
        'Teste a ida: 5 × 0 + 3 = 3, e 9 × 0 + 3 = 3. A saída é sempre a mesma e não conta quem entrou. E não se divide por zero.',
        'A condição: nenhum passo **multiplica por zero**. Aí cada passo tem a sua volta.',
      ],
    },
    lembre: 'Desfaça do último passo para o primeiro e **confira pela ida**.',
    vez: [
      {
        p: 'Uma máquina multiplica por 5 e depois soma 12. Saiu 87. Que número entrou?',
        r: 'Desfaça: 87 − 12 = 75, e 75 ÷ 5 = **15**. Confira: 15 × 5 + 12 = 87.',
      },
      {
        p: 'Escreva a volta da máquina f(x) = 3x − 7. Depois use a volta para achar a entrada que dá 26.',
        linhas: 2,
        r: 'A volta soma 7 e divide por 3: {{y + 7|3}}. Com y = 26, 33 ÷ 3 = **11**. Confira: 3 × 11 − 7 = 26.',
      },
      {
        p: 'Na máquina f(x) = ax + b, o número a não é zero. Prove que duas entradas diferentes nunca dão a mesma saída.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Se x e z dão a mesma saída, ax + b = az + b. Tirando b, ax = az. Como a não é zero, divida por a: x = z. Logo, saída igual só vem de **entrada igual**.',
      },
    ],
    jogo: ['basico', 'Saiu 17, o que entrou?'],
  },
  {
    titulo: 'Quando objetos iguais mudam a contagem',
    assunto: 'Contagem',
    ideia:
      'Com objetos **iguais**, só importa quantos ficam em cada caixa. Uma fila com **barras** entre as caixas troca essa contagem por outra: escolher lugares.',
    partes: [
      {
        t: 'Cinco bolas em três caixas',
        antes: [
          'A robótica vai guardar 5 bolas iguais em três caixas: sensores, motores e peças. Caixa vazia vale. **Quantos jeitos existem?**',
        ],
        fig: desenho(
          640,
          212,
          'Duas filas de sete lugares, com cinco bolas e duas barras. A primeira é 2, 1 e 2; a segunda é 0, 3 e 2. Ao lado, a conta 7 vezes 6 dividido por 2',
          fila(12, 6, 'oo|o|oo', 52),
          chave(16, 112, 62, 'sensores: 2', { t: 16 }),
          chave(172, 216, 62, 'motores: 1', { t: 16 }),
          chave(276, 372, 62, 'peças: 2', { t: 16 }),
          fila(12, 112, '|ooo|oo', 52),
          txt(38, 202, 'sensores: 0', { t: 16, c: 'azul' }),
          chave(68, 216, 168, 'motores: 3', { t: 16 }),
          chave(276, 372, 168, 'peças: 2', { t: 16 }),
          quadro(408, 14, 222, ['7 lugares,', '2 para as barras'], { t: 18 }),
          seta(519, 86, 519, 106, { b: 'noite', e: 2.4 }),
          quadro(408, 112, 222, ['7 × 6 ÷ 2 = 21', 'filas diferentes'], {
            t: 20,
            fundo: 'verdeClaro',
          }),
        ),
        depois: [
          `Não são 3^{5} jeitos: isso contaria bolas com nome. Aqui, cada fila é um jeito. A primeira barra tem 7 lugares, e a segunda, 6. Trocar uma barra pela outra dá a mesma fila, por isso divida por 2: **21**. Com n bolas e 3 caixas, são {{(n + 2)(n + 1)|2}} jeitos.`,
        ],
      },
      {
        t: 'Listar ou escolher os lugares',
        antes: [
          'O grêmio vai pôr 6 canetas iguais em três estojos com nome, e estojo vazio vale. **De quantos jeitos?**',
        ],
        fig: desenho(
          640,
          200,
          'A lista de Debinha, de 6 canetas no primeiro estojo até 0, com 1 a 7 jeitos. Ao lado, a escada azul de 28 casas completa com a amarela um retângulo de 8 por 7',
          tabela(
            8,
            2,
            [104, 74],
            [['1º estojo', 'jeitos'], ...[6, 5, 4, 3, 2, 1, 0].map((n) => [`${n}`, `${7 - n}`])],
            { h: 24, t: 15 },
          ),
          malha(204, 26, 8, 7, 24, (c, l) => (c <= l ? 'azul' : 'amareloClaro')),
          txt(300, 18, '8 colunas', { t: 15 }),
          txt(518, 40, 'Debinha somou a lista:', { t: 16 }),
          quadro(418, 50, 212, ['1 + 2 + … + 7 = 28'], { t: 18, fundo: 'azulClaro' }),
          txt(518, 128, 'Dedé fez a fila:', { t: 16 }),
          quadro(418, 138, 212, ['8 × 7 ÷ 2 = 28'], { t: 18, fundo: 'verdeClaro' }),
        ),
        depois: [
          '**Debinha** listou: com 6 no primeiro estojo há 1 jeito; com 5, há 2; até 7 jeitos com 0. **Dedé** escolheu 2 lugares entre 8. Dá o mesmo porque a escada azul é metade de um retângulo de 8 por 7. A lista mostra cada caso; a fila serve para **qualquer número** de canetas.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: caixas sem nome',
      quem: DEDE,
      diz: 'A fila com barras conta também as caixas iguais, sem nome.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 46,
        'A solução de Dedé em três linhas, com a terceira marcada como errada e reescrita embaixo. No pé, as filas 2 e 0 e 0 e 2 valem o mesmo, e a fila 1 e 1 é outra',
        solucao(
          10,
          2,
          620,
          [
            'São 2 bolas iguais em 2 caixas iguais. Basta uma barra.',
            'As filas são 2 e 0, 1 e 1, 0 e 2: três filas.',
            'Cada fila é um jeito, então são 3 jeitos.',
          ],
          { t: 16, errada: 3, nova: 'Sem nome, 2 e 0 é o mesmo que 0 e 2: só 2 jeitos.' },
        ),
        fila(100, 140, 'oo|', 34),
        txt(224, 164, '=', { t: 24 }),
        fila(246, 140, '|oo', 34),
        fila(440, 140, 'o|o', 34),
      ),
      p: [
        'A fila diz qual é a primeira caixa e qual é a última. Se as caixas são iguais, não existe primeira: virar a fila ao contrário não muda nada.',
        'A condição: as caixas precisam ter **nome**.',
      ],
    },
    lembre: 'Objetos iguais em 3 caixas com nome: faça a fila e escolha o lugar de **2 barras**.',
    vez: [
      {
        p: 'De quantos jeitos 7 selos iguais vão para três envelopes com nome? Envelope vazio vale.',
        r: 'A fila tem 7 selos e 2 barras: 9 lugares. São 9 × 8 ÷ 2 = **36 jeitos**.',
      },
      {
        p: 'As caixas são A, B e C, nessa ordem. Quantas bolas esta fila põe em cada uma? Quantas filas existem com essas mesmas peças?',
        fig: desenho(
          600,
          42,
          'Fila com três bolas, duas barras seguidas e cinco bolas',
          fila(4, 2, 'ooo||ooooo', 38),
        ),
        r: '**A tem 3, B tem 0 e C tem 5.** São 10 lugares e 2 barras: 10 × 9 ÷ 2 = **45 filas**.',
      },
      {
        p: 'Agora nenhuma das três caixas pode ficar vazia. Prove que n bolas iguais, com n maior que 2, têm {{(n − 1)(n − 2)|2}} jeitos.',
        linhas: 3,
        onde: 'Prova:',
        r: 'Ponha 1 bola em cada caixa. Sobram n − 3, que vão livres, com vazio valendo. Na fórmula, troque n por n − 3: (n − 3 + 2)(n − 3 + 1) ÷ 2, ou seja, {{(n − 1)(n − 2)|2}}.',
      },
    ],
    jogo: ['intermediario', 'Três objetos iguais, três caixas'],
  },
  {
    titulo: 'Raízes, estimativas e operações que preservam o valor',
    assunto: 'Raízes',
    ideia:
      'A **raiz quadrada** de n é o número não negativo que, ao quadrado, dá n: o lado do quadrado de área n. Os quadrados vizinhos dizem entre quais inteiros ela fica.',
    partes: [
      {
        t: 'O painel de 55 azulejos',
        antes: [
          'Debinha tem 55 azulejos e quer um painel quadrado com todos eles. **Dá certo? Entre quais inteiros fica o lado?**',
        ],
        fig: desenho(
          640,
          184,
          'Um quadrado de 8 por 8 com 49 azulejos azuis formando 7 por 7, 6 amarelos na coluna seguinte e 9 casas vazias. Ao lado, a raiz de 55 na reta, entre 7 e 8',
          malha(12, 10, 8, 8, 21, (c, l) =>
            c < 7 && l < 7 ? 'azul' : c === 7 && l < 6 ? 'amarelo' : null,
          ),
          txt(198, 46, '7 × 7 = 49', { t: 18, c: 'azul', a: 'start' }),
          txt(198, 74, 'mais 6 = 55', { t: 18, c: '#8a6400', a: 'start' }),
          txt(198, 102, '8 × 8 = 64', { t: 18, a: 'start' }),
          txt(198, 124, 'faltam 9', { t: 18, c: 'cinza', a: 'start' }),
          raizes.svg,
          circ(raizes.em(Math.sqrt(55)), 104, 8, { c: 'coral', b: 'papel', e: 2 }),
          txt(raizes.em(Math.sqrt(55)), 82, '√{55}', { t: 22, c: 'coral' }),
          txt(raizes.em(7), 82, '√{49}', { t: 18, c: 'azul' }),
          txt(raizes.em(8), 82, '√{64}', { t: 18 }),
        ),
        depois: [
          'Não fecha: nenhum inteiro ao quadrado dá 55. Lado maior dá quadrado maior, e 49 < 55 < 64. Por isso, **7 < √{55} < 8**. Em geral, para a inteiro e não negativo: se a^{2} ≤ n < (a + 1)^{2}, então a ≤ √{n} < a + 1.',
        ],
      },
      {
        t: 'A calculadora ou os quadrados vizinhos',
        antes: [
          'Um canteiro quadrado da horta vai ocupar 150 m^{2}. **Quantos metros inteiros, no máximo, cabem no lado?**',
        ],
        fig: desenho(
          640,
          196,
          'A calculadora mostra 12,247. Ao lado, o quadrado de 12 por 12, com 144, cabe em 150, e o de 13 por 13, com 169, passa',
          ret(16, 8, 116, 146, { c: 'azulClaro', r: 12, ...NOITE }),
          ret(28, 20, 92, 34, { c: 'papel', r: 5, ...NOITE }),
          txt(74, 44, '12,247…', { t: 19 }),
          ...Array.from({ length: 12 }, (_, i) =>
            ret(30 + (i % 4) * 23.5, 66 + Math.floor(i / 4) * 27, 18, 19, {
              c: i % 4 === 3 ? 'amarelo' : 'papel',
              r: 4,
              b: 'noite',
              e: 1.6,
            }),
          ),
          txt(74, 176, 'um valor', { t: 17 }),
          malha(226, 12, 12, 12, 11, () => 'azulClaro'),
          txt(292, 166, '12 × 12 = 144', { t: 18 }),
          txt(292, 188, 'cabe em 150', { t: 17, c: 'verde' }),
          malha(458, 1, 13, 13, 11, (c, l) => (l * 13 + c < 150 ? 'amareloClaro' : 'coralClaro')),
          txt(529, 166, '13 × 13 = 169', { t: 18 }),
          txt(529, 188, 'passa de 150', { t: 17, c: 'coral' }),
        ),
        depois: [
          '**Dedé** usou a calculadora: ela mostra casas decimais, mas não diz por quê. **Debinha** comparou com os quadrados vizinhos: 12^{2} = 144 cabe e 13^{2} = 169 passa. Essa conta **prova** que o lado é **12 m** e serve para qualquer número.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: a raiz da soma',
      quem: DEBINHA,
      diz: 'A raiz de uma soma é a soma das raízes.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Debinha em três linhas, com a terceira marcada como errada e reescrita embaixo. Ao lado, os quadrados de lado 3 e de lado 4 não enchem o de lado 7',
        solucao(
          6,
          2,
          480,
          [
            'Com 9 e 0: √{9 + 0} = 3, e 3 + 0 = 3. Confere.',
            'Agora 9 e 16: as raízes são 3 e 4, e 3 + 4 = 7.',
            'Então √{9 + 16} = 7.',
          ],
          { t: 16, errada: 3, nova: '√{9 + 16} = √{25} = 5.' },
        ),
        malha(508, 8, 7, 7, 17, (c, l) =>
          c < 3 && l < 3 ? 'azul' : c > 2 && l > 2 ? 'amarelo' : null,
        ),
      ),
      p: [
        `O quadrado de lado 7 tem 49 casas. Os de 9 e de 16 somam só 25: sobram dois retângulos de 3 por 4. Com letras, ${j('(a + b)^{2} = a^{2} + b^{2} + 2ab')}.`,
        'A frase vale só quando a sobra 2ab é zero, ou seja, quando **um dos dois é zero**.',
      ],
    },
    lembre: 'Ache os quadrados vizinhos: se a^{2} cabe e (a + 1)^{2} passa, o inteiro é **a**.',
    vez: [
      {
        p: 'Entre quais inteiros seguidos fica √{200}? Que conta prova isso?',
        r: '14^{2} = 196 cabe, e 15^{2} = 225 passa. Então √{200} fica **entre 14 e 15**.',
      },
      {
        p: 'Um terreno quadrado tem 1 000 m^{2}. Quantos metros inteiros, no máximo, cabem no lado? Um quadrado com esse lado deixa quantos m^{2} de sobra?',
        linhas: 2,
        r: '31^{2} = 961 cabe, e 32^{2} = 1 024 passa: **31 m**. Sobram 1 000 − 961 = **39 m^{2}**.',
      },
      {
        p: 'Prove que, para a e b positivos, √{a} + √{b} é sempre maior que √{a + b}.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Ao quadrado, √{a} + √{b} dá a + b + 2√{a}√{b}, e √{a + b} dá a + b. O primeiro é maior, porque 2√{a}√{b} é positivo. Quadrado maior tem **lado maior**.',
      },
    ],
    jogo: ['intermediario', '√50 mora perto de quem?'],
  },
  {
    titulo: 'Escolher e conferir as quatro operações',
    assunto: 'Operações',
    ideia:
      'Dividir para guardar deixa um **resto**. Se a sobra também precisa de lugar, conte **mais um** grupo. O resto é sempre menor que o divisor.',
    partes: [
      {
        t: 'As vans da viagem de formatura',
        antes: [
          'Na viagem de formatura vão 38 estudantes, e cada van leva 8. **Quantas vans a escola precisa contratar?**',
        ],
        fig: desenho(
          640,
          184,
          'Quatro vans com os 8 lugares cheios e a quinta com 6 pessoas e 2 lugares vazios. Embaixo, 38 = 8 vezes 4 mais 6, com o nome de cada número',
          ...[0, 1, 2, 3].map((i) => van(8 + i * 127, 6, 8)),
          van(516, 6, 6),
          chave(10, 500, 86, '4 vans cheias: 32 pessoas', { t: 17 }),
          txt(572, 121, 'resto: 6', { t: 17, c: 'coral' }),
          txt(150, 156, '38', { t: 28 }),
          txt(204, 156, '=', { t: 28 }),
          txt(258, 156, '8', { t: 28 }),
          txt(306, 156, '×', { t: 28 }),
          txt(354, 156, '4', { t: 28 }),
          txt(410, 156, '+', { t: 28 }),
          txt(466, 156, '6', { t: 28, c: 'coral' }),
          txt(150, 178, 'n pessoas', { t: 16, c: 'cinza' }),
          txt(258, 178, 'c lugares', { t: 16, c: 'cinza' }),
          txt(354, 178, 'q cheias', { t: 16, c: 'cinza' }),
          txt(466, 178, 'r de resto', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'As 4 vans cheias levam 32, e 6 pessoas ficam de fora. Elas cabem numa van só, porque o resto é menor que 8: são **5 vans**. Com n pessoas e c lugares, n = c × q + r. Se r = 0, bastam **q** vans. Se r > 0, são **q + 1**.',
        ],
      },
      {
        t: 'Múltiplos em fila ou divisão com resto',
        antes: [
          'O grêmio vai imprimir 103 crachás, e cada folha tem lugar para 12. **Quantas folhas são?**',
        ],
        fig: desenho(
          640,
          186,
          'Os múltiplos de 12 na reta: 72, 84, 96 e 108, com 6, 7, 8 e 9 folhas. O 103 fica entre 96 e 108. Embaixo, 103 = 12 vezes 8 mais 7',
          crachas.svg,
          ...[72, 84, 96].map((n) =>
            seta(crachas.em(n) + 3, 60, crachas.em(n + 12) - 3, 60, { curva: 14, e: 2.4 }),
          ),
          ...[78, 90, 102].map((n) => txt(crachas.em(n), 32, '+ 12', { t: 16, c: 'azul' })),
          ...[6, 7, 8, 9].map((n) =>
            txt(crachas.em(12 * n), 120, `${n} folhas`, { t: 16, c: 'cinza' }),
          ),
          circ(crachas.em(103), 74, 7.5, { c: 'coral', b: 'papel', e: 2 }),
          txt(crachas.em(103), 99, '103', { t: 18, c: 'coral' }),
          quadro(60, 140, 240, ['103 = 12 × 8 + 7'], { t: 20, fundo: 'papel' }),
          seta(310, 161, 344, 161, { b: 'noite', e: 2.4 }),
          quadro(354, 140, 240, ['8 + 1 = 9 folhas'], { t: 20, fundo: 'verdeClaro' }),
        ),
        depois: [
          '**Debinha** andou pelos múltiplos: 96 é pouco, e 108 passa. **Dedé** dividiu: 8 folhas cheias e resto 7, então 8 + 1 = **9**. A reta mostra onde a impressão passa do pedido; a divisão serve para qualquer pedido. E 103 = 12 × 7 + 19 não serve: 19 ainda enche uma folha.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: juntas ou separadas?',
      quem: DEDE,
      diz: 'Duas turmas gastam o mesmo número de vans, juntas ou separadas.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Dedé em quatro linhas, com a quarta marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Com 38 e 40, separadas: 5 + 5 = 10 vans.',
            'Com 38 e 40, juntas: 78 = 8 × 9 + 6, e são 10 vans. Confere.',
            'Com 33 e 33, separadas: 5 + 5 = 10 vans.',
            'Então, juntas, as turmas de 33 também usam 10 vans.',
          ],
          { t: 16, errada: 4, nova: 'Juntas: 66 = 8 × 8 + 2, e bastam 9 vans.' },
        ),
      ),
      p: [
        'Como 33 = 8 × 4 + 1, cada turma separada paga uma van para 1 pessoa só. Juntas, essas 2 pessoas vão na mesma van.',
        'A frase vale quando **uma das turmas não deixa resto**, como a de 40.',
      ],
    },
    lembre: 'Leia o que se pede: a sobra precisa de lugar? Então some **mais um** grupo.',
    vez: [
      {
        p: 'Um elevador leva 9 pessoas por viagem. Quantas viagens ele faz para subir 75 pessoas?',
        r: '75 = 9 × 8 + 3. São 8 viagens cheias e mais uma para as 3 pessoas: **9 viagens**.',
      },
      {
        p: 'De uma fita de 200 cm saem pedaços de 15 cm. Quantos pedaços inteiros saem? Por que aqui não se soma mais um?',
        linhas: 2,
        r: '200 = 15 × 13 + 5. Saem **13 pedaços**. A sobra de 5 cm não chega a um pedaço inteiro, e a pergunta pede só os **inteiros**.',
      },
      {
        p: 'Prove que duas turmas juntas nunca precisam de mais vans do que separadas.',
        linhas: 4,
        onde: 'Prova:',
        r: 'Pegue as vans que as turmas usam separadas. Nelas, todas as pessoas têm lugar. Essas mesmas vans servem para o grupo junto. Então, juntas, elas precisam **desse número ou de menos**.',
      },
    ],
    jogo: ['basico', 'Ninguém fica fora do ônibus'],
  },
  {
    titulo: 'Comprimento, massa e capacidade: a unidade importa',
    assunto: 'Medidas',
    ideia:
      'Uma medida é um **número vezes uma unidade**. Antes de comparar, somar ou subtrair, escreva tudo na **mesma unidade**.',
    partes: [
      {
        t: 'O maior número da tabela',
        antes: [
          'Na feira de ciências, Dedé ordenou os objetos só pelos números: 900 é o maior. **O pacote de açúcar é o mais pesado?**',
        ],
        fig: desenho(
          640,
          176,
          'Tabela: tijolo 3,2 quilos, açúcar 900 gramas, celular 0,18 quilo. Ao lado, as três barras em gramas: 3 200, 900 e 180',
          tabela(
            8,
            6,
            [100, 100],
            [
              ['objeto', 'medida'],
              ['tijolo', '3,2 kg'],
              ['açúcar', '900 g'],
              ['celular', '0,18 kg'],
            ],
            { h: 40, t: 18, marca: (l) => (l === 1 ? 'verdeClaro' : null) },
          ),
          txt(222, 33, 'tudo em gramas', { t: 18, a: 'start', c: 'azul' }),
          barra(222, 52, 28, [[230, '3 200 g', 'verdeClaro']], { t: 18 }),
          txt(462, 72, '= 3,2 × 1 000 g', { t: 18, a: 'start' }),
          barra(222, 92, 28, [[65, '900 g', 'azulClaro']], { t: 18 }),
          barra(222, 132, 28, [[13, '', 'azulClaro']]),
          txt(245, 152, '180 g = 0,18 × 1 000 g', { t: 18, a: 'start' }),
        ),
        depois: [
          'Não: o tijolo tem 3 200 g. Como 1 kg = 10^{3} g, trocar kg por 1 000 g é trocar um fator por outro **igual**, e o produto não muda. Então x kg = x × 10^{3} g, para qualquer x ≥ 0. Escrever três zeros no fim não serve: 3,2000 ainda é 3,2.',
        ],
      },
      {
        t: 'Quanto ainda cabe na mala',
        antes: [
          'A mala de Debinha pode ter até 8 kg e já tem 6 450 g. **Quantos gramas ainda cabem?**',
        ],
        fig: desenho(
          640,
          186,
          'À esquerda, a conta 8 000 menos 6 450 igual a 1 550, com as trocas. À direita, os saltos de 6 450 a 6 500 e de 6 500 a 8 000',
          txt(130, 22, 'Dedé subtraiu', { t: 18 }),
          armada(186, 92, '−', ['8 000', '6 450', '1 550'], { t: 32 }),
          ...trocas(186, 92, 32, 5, [
            [0, '7'],
            [2, '9'],
            [3, '10'],
          ]),
          txt(450, 22, 'Debinha completou', { t: 18 }),
          traco(
            [
              [280, 112],
              [622, 112],
            ],
            { e: 2.6 },
          ),
          ...[300, 376, 600].map((x) =>
            traco(
              [
                [x, 105],
                [x, 119],
              ],
              { e: 2.6 },
            ),
          ),
          seta(303, 100, 373, 100, { curva: 14, b: 'verde' }),
          seta(379, 100, 597, 100, { curva: 26, b: 'verde' }),
          txt(337, 74, '+ 50', { t: 18, c: 'verde' }),
          txt(488, 62, '+ 1 500', { t: 18, c: 'verde' }),
          txt(300, 140, '6 450', { t: 17 }),
          txt(376, 140, '6 500', { t: 17 }),
          txt(600, 140, '8 000', { t: 17 }),
          txt(450, 174, '50 + 1 500 = 1 550 g', { t: 19, c: 'verde' }),
        ),
        depois: [
          'Primeiro, a mesma unidade: 8 kg = 8 000 g. **Dedé** subtraiu, com trocas. **Debinha** completou até o limite, e a soma já confere: 6 450 + 1 550 = 8 000. A falta f é o número que faz **m + f = L**, com a massa m e o limite L na mesma unidade.',
        ],
      },
    ],
    engano: {
      t: 'Prova ou contraexemplo: em gramas é sempre mais?',
      quem: DEBINHA,
      diz: 'O número em gramas é sempre maior que o número em quilos.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Debinha em três linhas, com a terceira marcada como errada e reescrita embaixo',
        solucao(
          10,
          2,
          620,
          [
            'Para passar de kg para g, multiplico o número por 1 000.',
            '3,2 kg viram 3 200 g, e 0,18 kg viram 180 g. Cresceram.',
            'Então o número cresce com qualquer massa.',
          ],
          { t: 16, errada: 3, nova: 'Com 0 kg, não cresce: 0 × 1 000 = 0, e 0 kg = 0 g.' },
        ),
      ),
      p: [
        'Dois exemplos a favor não provam “sempre”, e um caso contra derruba a frase.',
        'Com uma condição, ela vira verdade. O número x vira 1 000x, que passa de x em 999x. Se **x é maior que zero**, 999x também é, e o número cresce.',
      ],
    },
    lembre:
      'Mesma unidade primeiro. De kg para g, **multiplique por 1 000**. De g para kg, divida.',
    vez: [
      {
        p: 'Escreva em ordem, da menor massa para a maior: 1,05 kg, 980 g e 0,9 kg.',
        r: 'Em gramas: 1 050, 980 e 900. A ordem é **0,9 kg, 980 g e 1,05 kg**.',
      },
      {
        p: 'Uma jarra tem 1,5 L de suco, e 1 L = 1 000 mL. Dela saíram dois copos de 350 mL. Quantos mL ainda há na jarra?',
        linhas: 2,
        r: '1,5 L = 1 500 mL. Os copos levaram 2 × 350 = 700 mL. Sobram 1 500 − 700 = **800 mL**. Confira: 700 + 800 = 1 500.',
      },
      {
        p: '1 m = 100 cm. Prove que 1 m^{2} não é 100 cm^{2} e ache o valor certo.',
        linhas: 4,
        onde: 'Prova:',
        r: '1 m^{2} é 1 m × 1 m. Troque cada metro por 100 cm: 100 cm × 100 cm = **10 000 cm^{2}**. A unidade aparece **duas vezes** na conta, e o fator 100 também.',
      },
    ],
    jogo: ['intermediario', 'Malas acima do limite'],
  },
]
