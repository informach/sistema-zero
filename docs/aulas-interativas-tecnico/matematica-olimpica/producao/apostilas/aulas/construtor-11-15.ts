import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  type Cor,
  cadeado,
  caixa,
  caminho,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  meia,
  poli,
  regua,
  repetir,
  ret,
  rosto,
  saco,
  seta,
  traco,
  txt,
  unidade,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const VERMELHO = '#f08a7d'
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

/** Muda de feijão com a altura certa: `h` é o caule, do chão até a ponta. */
const broto = (x: number, y: number, h: number, c: Cor = VERDE) =>
  traco(
    [
      [x, y],
      [x, y - h + 8],
    ],
    { e: 4, b: 'verde' },
  ) +
  [0.45, 0.95]
    .map((k) => {
      const v = y - (h - 8) * k
      return caminho(
        `M${x} ${v} q-8 -17 -26 -13 q4 17 26 13 Z M${x} ${v} q8 -17 26 -13 q-4 17 -26 13 Z`,
        { c, b: 'verde', e: 1.6 },
      )
    })
    .join('')
const MUDAS = [14, 8, 10]
const mudas = (x: number, lista: number[], meio = false) =>
  ret(x - 45, 160, 260, 12, { c: 'madeira', b: 'noite', e: 2, r: 4 }) +
  lista
    .map(
      (h, i) =>
        broto(x + i * 85, 160, h * 9, meio && i === 1 ? 'amarelo' : VERDE) +
        txt(x + i * 85, 194, `${h} cm`, { t: 17, c: meio && i === 1 ? 'azul' : 'noite' }),
    )
    .join('')
const ordem = (l: number[]) => [...l].sort((a, b) => a - b)

const SALTOS = [130, 150, 110]
const BASQUETE = [8, 14, 3]

const bala = (x: number, y: number) =>
  poli(
    [
      [x - 10, y],
      [x - 22, y - 9],
      [x - 22, y + 9],
    ],
    { c: 'roxoClaro', b: 'noite', e: 1.8 },
  ) +
  poli(
    [
      [x + 10, y],
      [x + 22, y - 9],
      [x + 22, y + 9],
    ],
    { c: 'roxoClaro', b: 'noite', e: 1.8 },
  ) +
  circ(x, y, 12, { c: 'roxoClaro', b: 'noite', e: 1.8 })
const balaoDeFesta = (x: number, y: number, c: Cor, dentro: string) =>
  caminho(`M${x} ${y + 52} q-12 18 0 34 q10 14 0 26`, { b: 'cinza', e: 2 }) +
  poli(
    [
      [x, y + 44],
      [x - 8, y + 56],
      [x + 8, y + 56],
    ],
    { c, b: 'noite', e: 2 },
  ) +
  caminho(
    `M${x} ${y + 48} C${x - 66} ${y + 14} ${x - 48} ${y - 50} ${x} ${y - 50} C${x + 48} ${y - 50} ${x + 66} ${y + 14} ${x} ${y + 48} Z`,
    {
      c,
      b: 'noite',
      e: 2,
    },
  ) +
  dentro

const dino = (x: number, y: number) =>
  caminho(
    `M${x - 34} ${y + 8} Q${x - 22} ${y - 8} ${x - 6} ${y - 8} Q${x + 8} ${y - 8} ${x + 12} ${y - 22} Q${x + 16} ${y - 34} ${x + 30} ${y - 30} Q${x + 36} ${y - 24} ${x + 24} ${y - 21} Q${x + 24} ${y + 2} ${x + 14} ${y + 8} V${y + 22} H${x + 6} V${y + 12} H${x - 8} V${y + 22} H${x - 16} V${y + 8} Q${x - 24} ${y + 4} ${x - 34} ${y + 8} Z`,
    { c: VERDE, b: 'noite', e: 2 },
  ) + circ(x + 24, y - 27, 2, { c: 'noite' })
const planeta = (x: number, y: number) =>
  circ(x, y, 20, { c: '#f6b26b', b: 'noite', e: 2 }) +
  caminho(
    `M${x - 19} ${y - 6} Q${x - 42} ${y + 14} ${x} ${y + 7} Q${x + 42} ${y - 4} ${x + 19} ${y - 9}`,
    {
      b: 'noite',
      e: 4,
    },
  )
/** Capa de livro com a etiqueta colada embaixo. */
const livro = (x: number, y: number, c: Cor, figura: string, etiquetaCor: Cor) =>
  ret(x - 48, y, 96, 126, { c, b: 'noite', e: 2, r: 6 }) +
  traco(
    [
      [x - 38, y + 2],
      [x - 38, y + 124],
    ],
    { e: 1.6 },
  ) +
  figura +
  ret(x - 24, y + 92, 58, 22, { c: etiquetaCor, b: 'noite', e: 2, r: 4 })

const nuvem = (x: number, y: number) =>
  [-18, 0, 18]
    .map((d) =>
      traco(
        [
          [x + d + 3, y + 22],
          [x + d - 3, y + 36],
        ],
        { e: 3.4, b: 'azul' },
      ),
    )
    .join('') +
  caminho(
    `M${x - 26} ${y + 14} q-18 -2 -14 -18 q4 -12 18 -10 q6 -18 24 -14 q14 2 16 16 q18 0 18 14 q0 12 -14 12 Z`,
    { c: 'linha', b: 'noite', e: 2 },
  )
const sol = (x: number, y: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const g = (i * Math.PI) / 4
    return traco(
      [
        [x + 24 * Math.cos(g), y + 24 * Math.sin(g)],
        [x + 33 * Math.cos(g), y + 33 * Math.sin(g)],
      ],
      { e: 3.4, b: 'amarelo' },
    )
  }).join('') + circ(x, y, 18, { c: 'amarelo', b: 'noite', e: 2 })
const quadra = (x: number, y: number) =>
  ret(x - 44, y - 26, 88, 52, { c: 'madeiraClara', b: 'noite', e: 2, r: 4 }) +
  traco(
    [
      [x, y - 26],
      [x, y + 26],
    ],
    { e: 1.6 },
  ) +
  circ(x, y, 12, { b: 'noite', e: 1.6 }) +
  cadeado(x, y)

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

const bandeirinha = (x: number, y: number) =>
  traco(
    [
      [x, y],
      [x, y - 40],
    ],
    { e: 3 },
  ) +
  poli(
    [
      [x, y - 40],
      [x + 26, y - 31],
      [x, y - 22],
    ],
    { c: 'coral', b: 'noite', e: 2 },
  )

const carta = (x: number, y: number, c: Cor = 'papel') =>
  ret(x - 21, y, 42, 56, { c, b: 'noite', e: 2, r: 6 }) + estrela(x, y + 28, 11, 'azulClaro')
const balde = (x: number, y: number, n: number, extra = false) =>
  repetir(n, 2, 26, -24, (a, b) => bola(a, b, 11.5, 'amareloClaro'), x - 13, y + 46) +
  (extra ? bola(x, y - 2, 11.5, 'amarelo') : '') +
  caminho(`M${x - 38} ${y + 6} L${x - 30} ${y + 62} H${x + 30} L${x + 38} ${y + 6}`, {
    b: 'noite',
    e: 3,
  })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Ler dados antes de calcular',
    assunto: 'Mediana',
    ideia:
      'Para achar o valor do meio, primeiro ponha tudo em ordem, do menor para o maior. Esse valor do meio se chama mediana.',
    partes: [
      {
        t: 'Primeiro, pôr em ordem',
        antes: [
          'Na horta da escola, Debinha mediu três mudas de feijão. Ela quer a altura do meio: nem a maior, nem a menor. **É a da muda que está no meio do canteiro?**',
        ],
        fig: desenho(
          640,
          225,
          'À esquerda, o canteiro com mudas de 14, 8 e 10 centímetros. À direita, as mesmas mudas em ordem: 8, 10 e 14 centímetros, com a de 10 no meio',
          mudas(62, MUDAS),
          txt(147, 219, 'como estão no canteiro', { t: 16, c: 'cinza' }),
          seta(292, 110, 348, 110, { b: 'cinza', e: 4 }),
          mudas(420, ordem(MUDAS), true),
          txt(505, 219, 'em ordem', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Não. A do meio do canteiro tem 8 cm e é a menor de todas. Em ordem: 8, 10, 14. Agora sim, a altura do meio é **10 cm**. O meio só vale com a fila em ordem.',
        ],
      },
      {
        t: 'O valor do meio se chama mediana',
        antes: [
          'Dedé deu três saltos: 130 cm, 150 cm e 110 cm. A professora pediu o salto do meio. Cada um achou do seu jeito. **Os dois jeitos dão o mesmo valor?**',
        ],
        fig: desenho(
          640,
          200,
          'À esquerda, Debinha pôs os saltos em ordem: 110, 130 e 150, com o 130 marcado no meio. À direita, Dedé riscou o maior, 150, e o menor, 110, e sobrou o 130',
          rosto(B, 40, 42, 34, 'coralClaro'),
          txt(84, 48, 'pôs em ordem', { t: 17, a: 'start' }),
          ...ordem(SALTOS).map(
            (s, i) =>
              ret(20, 90 + i * 34, s * 1.5, 26, {
                c: i === 1 ? 'amarelo' : 'azulClaro',
                b: 'noite',
                e: 2,
                r: 5,
              }) + txt(20 + s * 0.75, 109 + i * 34, `${s} cm`, { t: 17 }),
          ),
          divisa(306, 6, 194),
          rosto(D, 360, 42, 34, 'azulClaro'),
          txt(404, 48, 'riscou as pontas', { t: 17, a: 'start' }),
          ...SALTOS.map(
            (s, i) =>
              cartao(334 + i * 100, 94, s, { w: 84, h: 56, t: 24, c: i ? 'papel' : 'amarelo' }) +
              (i ? errado(376 + i * 100, 94, 13) : '') +
              txt(376 + i * 100, 178, ['sobrou', 'o maior', 'o menor'][i]!, {
                t: 16,
                c: i ? 'cinza' : 'azul',
              }),
          ),
        ),
        depois: [
          'Sim: os dois acharam **130 cm**. Sem o maior e sem o menor, só sobra quem está no meio da fila em ordem. Esse valor do meio tem um nome: **mediana**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o meio da lista bagunçada',
      quem: D,
      diz: 'Debinha fez 8, 14 e 3 pontos. A mediana é 14, no meio da lista!',
      fig: desenho(
        640,
        122,
        'A lista como foi anotada, 8, 14 e 3, e a lista em ordem, 3, 8 e 14, com o 8 no meio',
        ...BASQUETE.map((n, i) => cartao(60 + i * 74, 8, n, { w: 62, h: 62, t: 28 })),
        txt(165, 100, 'como foi anotada', { t: 17, c: 'coral' }),
        seta(300, 40, 356, 40, { b: 'cinza', e: 4 }),
        ...ordem(BASQUETE).map((n, i) =>
          cartao(396 + i * 74, 8, n, { w: 62, h: 62, t: 28, c: i === 1 ? 'amarelo' : 'papel' }),
        ),
        txt(501, 100, 'em ordem', { t: 17, c: 'verde' }),
      ),
      p: [
        'A lista não estava em ordem. O 14 é o **maior** de todos, e não o do meio.',
        'Arrume a fila: 3, 8, 14. A mediana é **8 pontos**.',
      ],
    },
    lembre: 'Ponha em ordem primeiro. Só depois procure o valor do meio.',
    vez: [
      {
        p: 'Conte os blocos de cada torre. Qual é a mediana das três alturas?',
        fig: desenho(
          600,
          100,
          'Três torres de blocos, nesta ordem: uma de 6 blocos, uma de 2 blocos e uma de 5 blocos',
          ...[6, 2, 5].map((n, i) =>
            repetir(n, 1, 0, -16, (a, b) => unidade(a, b, 16, 'azulClaro'), 200 + i * 92, 80),
          ),
          traco(
            [
              [170, 97],
              [430, 97],
            ],
            { e: 3 },
          ),
        ),
        onde: 'Blocos:',
        r: 'As torres têm 6, 2 e 5 blocos. Em ordem: 2, 5, 6. A mediana é **5 blocos**.',
      },
      {
        p: 'Cinco amigos leram 4, 9, 2, 7 e 5 livros no ano. Qual é a mediana?',
        onde: 'Mediana:',
        r: 'Em ordem: 2, 4, 5, 7, 9. O do meio tem dois de cada lado: **5 livros**.',
      },
      {
        p: 'Três primos medem 110 cm, 125 cm e 140 cm. O mais alto cresceu e foi para 150 cm. A mediana mudou? Por quê?',
        linhas: 2,
        r: '**Não.** Em ordem, agora fica 110, 125, 150. Quem está no meio continua sendo o de 125 cm.',
      },
    ],
    jogo: ['basico', 'Leituras de março a maio'],
  },
  {
    titulo: 'Pistas, certezas e contraexemplos',
    assunto: 'Lógica',
    ideia:
      'Uma regra com “todo” vale para cada um daquele tipo. Dos outros, ela não diz nada. E, virada ao contrário, ela pode não valer.',
    partes: [
      {
        t: 'Uma regra que vale para todos',
        antes: [
          'Na festa, a regra é esta: **todo balão vermelho tem uma bala dentro**. Dedé pegou um balão vermelho e um amarelo, sem estourar. **De qual ele tem certeza?**',
        ],
        fig: desenho(
          640,
          215,
          'Um balão vermelho com uma bala dentro, marcado com certeza, e um balão amarelo com um ponto de interrogação',
          balaoDeFesta(90, 72, VERMELHO, bala(90, 70)),
          txt(172, 60, 'balão vermelho', { t: 19, a: 'start' }),
          certo(184, 88, 13),
          txt(206, 94, 'tem bala', { t: 18, a: 'start', c: 'verde' }),
          divisa(330, 14, 200),
          balaoDeFesta(410, 72, 'amarelo', txt(410, 84, '?', { t: 40 })),
          txt(490, 60, 'balão amarelo', { t: 19, a: 'start' }),
          txt(490, 88, 'não dá', { t: 18, a: 'start', c: 'cinza' }),
          txt(490, 111, 'para saber', { t: 18, a: 'start', c: 'cinza' }),
        ),
        depois: [
          'Do vermelho. A regra diz “todo”, então vale para **esse balão também**. Sobre os amarelos, a regra não diz nada: pode ter bala, e pode não ter.',
        ],
      },
      {
        t: 'Ao contrário não vale',
        antes: [
          'Na biblioteca, a regra é: **todo livro de dinossauro tem etiqueta verde**. Debinha achou um livro com etiqueta verde. **Ele precisa ser de dinossauro?**',
        ],
        fig: desenho(
          640,
          205,
          'Dois livros de dinossauro com etiqueta verde e um livro de planetas, também com etiqueta verde',
          livro(80, 8, 'azulClaro', dino(86, 52), 'verde'),
          livro(200, 8, 'coralClaro', dino(206, 52), 'verde'),
          txt(140, 162, 'de dinossauro:', { t: 17 }),
          txt(140, 186, 'todos têm etiqueta verde', { t: 17, c: 'verde' }),
          divisa(300, 8, 192),
          livro(380, 8, 'roxoClaro', planeta(386, 46), 'verde'),
          txt(380, 162, 'de planetas:', { t: 17 }),
          txt(380, 186, 'verde também', { t: 17, c: 'verde' }),
          etiqueta(538, 70, 'contraexemplo', { t: 18, fundo: 'amareloClaro' }),
        ),
        depois: [
          'Não. A regra não diz que **só** eles têm etiqueta verde. Dedé achou um livro de planetas com etiqueta verde. Ele é um **contraexemplo**: mostra que a frase “se é verde, é de dinossauro” não vale sempre.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a regra virada ao contrário',
      quem: D,
      diz: 'A quadra está fechada, então está chovendo!',
      fig: desenho(
        640,
        126,
        'À esquerda, a regra: chuva leva à quadra fechada. À direita, hoje: sol e a quadra fechada por causa da pintura do chão',
        nuvem(62, 42),
        seta(118, 44, 160, 44, { b: 'cinza', e: 4 }),
        quadra(220, 44),
        txt(145, 112, 'a regra: choveu, fechou', { t: 17, c: 'verde' }),
        divisa(310, 6, 120),
        sol(392, 44),
        seta(446, 44, 488, 44, { b: 'cinza', e: 4 }),
        quadra(548, 44),
        txt(475, 112, 'hoje: sol e pintura no chão', { t: 17, c: 'coral' }),
      ),
      p: [
        'A regra é: todo dia de chuva, a quadra fecha. Ela não diz que **só** fecha com chuva.',
        'Hoje faz sol, e a quadra fechou para pintar o chão. É um **contraexemplo**.',
      ],
    },
    lembre: 'Leia a regra na ordem em que ela foi escrita. Não vire ao contrário.',
    vez: [
      {
        p: 'Toda caixa azul tem uma estrela dentro. Em quais caixas há estrela com certeza?',
        fig: desenho(
          600,
          72,
          'Cinco caixas fechadas: A azul, B amarela, C rosa, D azul e E verde',
          ...['A', 'B', 'C', 'D', 'E'].map((s, i) =>
            caixa(62 + i * 100, 4, 76, 62, [AZUL, 'amarelo', 'coralClaro', AZUL, VERDE][i], s),
          ),
        ),
        onde: 'Caixas:',
        r: 'Nas caixas **A e D**, que são azuis. Das outras, a regra não diz nada.',
      },
      {
        p: 'Na banca, todo gibi novo tem um adesivo. Debinha viu um gibi com adesivo. Ele é novo com certeza?',
        r: '**Não.** A regra não diz que só os novos têm adesivo. Um gibi velho também pode ter.',
      },
      {
        p: 'Dedé disse: “Todo bicho que voa é uma ave”. O morcego voa e não é ave. A frase de Dedé vale sempre? Por quê?',
        linhas: 2,
        r: '**Não.** O morcego é um contraexemplo: ele voa e não é ave. Um contraexemplo já mostra que a frase não vale sempre.',
      },
    ],
    jogo: ['intermediario', 'Listrado é sempre triângulo?'],
  },
  {
    titulo: 'A porcentagem precisa de uma base',
    assunto: 'Porcentagem',
    ideia:
      'Antes de calcular uma porcentagem, descubra a base: quanto valem os 100%. Se a quantidade muda, a base muda também.',
    partes: [
      {
        t: 'Vinte por cento de quê?',
        antes: [
          'Dedé e Debinha vão ler 20% do livro hoje. O livro de Dedé tem 50 páginas, e o de Debinha tem 150. **Os dois vão ler a mesma quantidade de páginas?**',
        ],
        fig: desenho(
          640,
          226,
          'Duas barras cortadas em 10 colunas iguais. No livro de 50 páginas, cada coluna vale 5, e 20% são 10 páginas. No livro de 150 páginas, cada coluna vale 15, e 20% são 30 páginas',
          rosto(D, 34, 34, 30, 'azulClaro'),
          colunas(78, 14, 184, 42, '5', 2),
          chave(78, 78 + 184 / 5, 60, '20% = 10 páginas', { t: 17 }),
          txt(278, 41, 'o livro todo: 50 páginas', { t: 17, a: 'start', c: 'cinza' }),
          rosto(B, 34, 158, 30, 'coralClaro'),
          txt(630, 124, 'o livro todo: 150 páginas', { t: 17, a: 'end', c: 'cinza' }),
          colunas(78, 136, 552, 42, '15', 2, 18),
          chave(78, 78 + 552 / 5, 182, '20% = 30 páginas', { t: 17 }),
        ),
        depois: [
          'Não. O livro inteiro é 100%. Cortado em 10 partes iguais, cada parte é 10%, e duas partes são 20%. São **10 páginas** para Dedé e **30** para Debinha. A porcentagem é igual, mas a **base** é diferente.',
        ],
      },
      {
        t: 'Depois do aumento, a base mudou',
        antes: [
          'A turma tinha 500 tampinhas. O pote aumentou 20%. Depois, a turma doou 25% do que tinha. **Esses 25% são de 500 ou da quantidade nova?**',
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
          txt(559, 194, 'sai', { t: 17, c: 'coral' }),
        ),
        depois: [
          'Da nova. 10% de 500 são 50, então 20% são 100: agora são 600. Depois do aumento, **a base é 600**. E 25% é um quarto: 600 ÷ 4 = 150. Saem 150 e ficam **450 tampinhas**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: aumento e desconto não se anulam',
      quem: B,
      diz: 'A caixa de R$ 80 subiu 25% e baixou 25%: voltou a R$ 80!',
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
        'O aumento é um quarto de 80: R$ 20. O preço foi para R$ 100, e a base mudou.',
        'O desconto é um quarto de **100**: R$ 25. A caixa ficou por **R$ 75**.',
      ],
    },
    lembre: 'Antes de cada conta, pergunte: quanto valem os 100% agora?',
    vez: [
      {
        p: 'A barra toda são 90 figurinhas. Quantas figurinhas são a parte amarela?',
        fig: desenho(
          600,
          48,
          'Uma barra cortada em 10 colunas iguais, com 3 colunas amarelas',
          colunas(60, 4, 480, 40, '', 3),
        ),
        onde: 'Figurinhas:',
        r: 'Cada parte é 10%: 90 ÷ 10 = 9. A parte amarela é 30%: 9 + 9 + 9 = **27 figurinhas**.',
      },
      {
        p: 'Um pote tinha 200 botões e aumentou 10%. Depois, saíram 25% dos botões. Quantos ficaram?',
        onde: 'Botões:',
        r: '10% de 200 são 20: o pote foi para 220. Um quarto de 220 são 55. Ficaram 220 − 55 = **165 botões**.',
      },
      {
        p: 'Uma mochila custava R$ 100. O preço subiu 10% e depois baixou 10%. Ela voltou a custar R$ 100? Por quê?',
        linhas: 2,
        r: '**Não.** Ela subiu R$ 10 e foi para R$ 110. O desconto é de 10% de 110, que são R$ 11. Ela ficou por **R$ 99**.',
      },
    ],
    jogo: ['basico', 'Dez por cento, uma fatia fina'],
  },
  {
    titulo: 'Razões, proporcionalidade e situações que não são proporcionais',
    assunto: 'Escala',
    ideia:
      'A escala diz quanto vale, de verdade, cada centímetro do mapa. Meça no mapa, faça a conta e passe para metros.',
    partes: [
      {
        t: 'Cada centímetro do mapa vale muito mais',
        antes: [
          'O mapa do parque tem escala 1 para 300, que se escreve 1 : 300. Cada centímetro do mapa vale 300 centímetros de verdade. **Quanto mede a trilha até o lago?**',
        ],
        fig: desenho(
          640,
          222,
          'Mapa com uma trilha da entrada até o lago. A régua, com o zero no começo da trilha, marca 5 centímetros. Embaixo de cada centímetro, o valor de verdade: 300, 600, 900, 1\u00a0200 e 1\u00a0500',
          ret(20, 4, 600, 108, { c: 'verdeClaro', b: 'noite', e: 2, r: 10 }),
          txt(560, 28, '1 : 300', { t: 18 }),
          caminho('M560 60 q26 -14 40 6 q16 24 -10 34 q-30 10 -44 -8 q-14 -20 14 -32 Z', {
            c: '#a9d8f5',
            b: 'azul',
            e: 2.4,
          }),
          txt(575, 85, 'lago', { t: 16, c: 'azul' }),
          traco(
            [
              [80, 90],
              [530, 90],
            ],
            { e: 7, b: 'coral' },
          ),
          bandeirinha(80, 88),
          txt(116, 72, 'entrada', { t: 16, a: 'start' }),
          regua(80, 122, 0, 5, 90, { h: 44, t: 17 }),
          ...[1, 2, 3, 4, 5].map((n) =>
            txt(80 + n * 90, 194, [300, 600, 900, '1\u00a0200', '1\u00a0500'][n - 1]!, {
              t: 17,
              c: n === 5 ? 'verde' : 'azul',
            }),
          ),
          txt(305, 217, 'centímetros de verdade', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Primeiro meça no mapa, com o zero da régua no começo da trilha: 5 cm. Cada centímetro vale 300: 5 × 300 = 1\u00a0500. A trilha tem **1\u00a0500 centímetros** de verdade.',
        ],
      },
      {
        t: 'De centímetros para metros',
        antes: [
          'Na planta da escola, a escala é 1 : 200, e o corredor mede 8 cm. **Quantos metros o corredor tem de verdade?** Lembre: 100 centímetros fazem 1 metro.',
        ],
        fig: desenho(
          640,
          196,
          'O corredor da planta em 8 partes de 1 centímetro, cada uma valendo 2 metros. Dedé fez 8 vezes 200, 1\u00a0600 centímetros, 16 metros. Debinha fez 200 centímetros, 2 metros, 8 vezes 2, 16 metros',
          barra(
            40,
            6,
            40,
            Array.from({ length: 8 }, () => [70, '2 m', 'madeiraClara']),
            { t: 17 },
          ),
          ...Array.from({ length: 9 }, (_, i) => txt(40 + i * 70, 66, i, { t: 15, c: 'cinza' })),
          txt(620, 66, 'cm', { t: 15, c: 'cinza' }),
          rosto(D, 40, 106, 26, 'azulClaro'),
          etiqueta(185, 106, '8 × 200 cm', { t: 18, w: 190 }),
          seta(288, 106, 318, 106, { b: 'cinza' }),
          etiqueta(415, 106, '1\u00a0600 cm', { t: 18, w: 170 }),
          seta(508, 106, 538, 106, { b: 'cinza' }),
          etiqueta(588, 106, '16 m', { t: 19, w: 84, fundo: 'amarelo' }),
          rosto(B, 40, 166, 26, 'coralClaro'),
          etiqueta(185, 166, '200 cm = 2 m', { t: 18, w: 190, fundo: 'coralClaro' }),
          seta(288, 166, 318, 166, { b: 'cinza' }),
          etiqueta(415, 166, '8 × 2 m', { t: 18, w: 170, fundo: 'coralClaro' }),
          seta(508, 166, 538, 166, { b: 'cinza' }),
          etiqueta(588, 166, '16 m', { t: 19, w: 84, fundo: 'amarelo' }),
        ),
        depois: [
          'Dedé passou para metros no fim. Debinha passou no começo: cada centímetro da planta vale 2 metros. Os dois acharam **16 metros**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: um metro não tem dez centímetros',
      quem: D,
      diz: 'São 7\u00a0000 centímetros. Divido por 10: 700 metros!',
      fig: desenho(
        640,
        106,
        'O caminho da girafa ao leão em 7 partes de 1\u00a0000 centímetros. Cada parte são 10 metros, e o caminho todo são 70 metros',
        barra(
          40,
          6,
          38,
          Array.from({ length: 7 }, () => [80, '10 m', 'madeiraClara']),
          { t: 17 },
        ),
        chave(40, 120, 48, '1\u00a0000 cm', { t: 16, c: 'cinza' }),
        etiqueta(260, 78, '100 cm = 1 m', { t: 18, w: 160 }),
        etiqueta(490, 78, '7 × 10 m = 70 m', { t: 18, w: 200, fundo: 'amarelo' }),
      ),
      p: [
        'No zoológico, a escala é 1 : 1\u00a0000, e o caminho mede 7 cm. São mesmo 7\u00a0000 cm. Mas um metro tem **100** centímetros, e não 10: são **70 metros**.',
        'Desconfie: 700 metros seriam uns sete campos de futebol.',
      ],
    },
    lembre: 'Para passar de centímetros para metros, junte de 100 em 100.',
    vez: [
      {
        p: 'A escala do mapa é 1 : 500. Quantos centímetros a rua tem de verdade?',
        fig: desenho(
          600,
          86,
          'Uma rua no mapa e a régua embaixo. A rua começa no zero e termina no 4',
          traco(
            [
              [90, 14],
              [370, 14],
            ],
            { e: 13, b: 'cinza' },
          ),
          txt(400, 21, 'rua', { t: 17, a: 'start' }),
          regua(90, 34, 0, 6, 70, { h: 46, t: 17 }),
        ),
        onde: 'Centímetros:',
        r: 'A rua mede 4 cm no mapa. Cada centímetro vale 500: 4 × 500 = **2\u00a0000 cm**.',
      },
      {
        p: 'Na escala 1 : 100, uma sala mede 6 cm na planta. Quantos metros ela tem?',
        onde: 'Metros:',
        r: 'São 6 × 100 = 600 cm. De 100 em 100, dá **6 metros**.',
      },
      {
        p: 'A escala é 1 : 400, e um muro mede 5 cm na planta. Debinha disse: “Ele tem 200 metros”. Ela acertou? Por quê?',
        linhas: 2,
        r: '**Não.** São 5 × 400 = 2\u00a0000 cm. Um metro tem 100 cm, então o muro tem **20 metros**. Ela dividiu por 10.',
      },
    ],
    jogo: ['intermediario', 'Uma rua de três centímetros'],
  },
  {
    titulo: 'Garantir exige olhar o pior caso',
    assunto: 'Certeza',
    ideia:
      'Sorte não é certeza. Para garantir, imagine o pior caso: tudo cheio até o limite, sem dar certo. Depois, ponha mais uma.',
    partes: [
      {
        t: 'Garantir é pensar no pior caso',
        antes: [
          'Dedé tira bolinhas de um saco sem olhar. Há muitas vermelhas e muitas azuis. **Quantas ele precisa tirar para ter certeza de pegar três da mesma cor?**',
        ],
        fig: desenho(
          640,
          206,
          'Um saco com bolinhas vermelhas e azuis. No meio, o pior caso: duas vermelhas e duas azuis. À direita, a quinta bolinha completa três vermelhas ou três azuis',
          saco(80, 40, [VERMELHO, AZUL, AZUL, VERMELHO, AZUL, VERMELHO, VERMELHO, AZUL]),
          txt(80, 166, 'sem olhar', { t: 16, c: 'cinza' }),
          divisa(172, 8, 198),
          txt(278, 24, 'o pior caso', { t: 18 }),
          ...[VERMELHO, AZUL].flatMap((c, l) =>
            [0, 1].map((i) => bola(256 + i * 44, 62 + l * 62, 18, c)),
          ),
          txt(278, 172, '2 + 2 = 4', { t: 18, c: 'azul' }),
          txt(278, 194, 'ainda não tem três', { t: 16, c: 'cinza' }),
          divisa(386, 8, 198),
          txt(514, 24, 'mais uma bolinha', { t: 18 }),
          ...[VERMELHO, AZUL].flatMap((c, l) => [
            ...[0, 1, 2].map((i) => bola(430 + i * 44, 62 + l * 62, 18, c)),
            circ(518, 62 + l * 62, 23, { b: 'verde', e: 3, tracejado: true }),
            certo(566, 62 + l * 62, 13),
          ]),
          txt(452, 98, 'ou', { t: 16, c: 'cinza' }),
          txt(514, 172, '4 + 1 = 5', { t: 18, c: 'verde' }),
          txt(514, 194, 'qualquer cor completa três', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'Com sorte, três bolinhas já bastam. Mas sorte não é certeza. O pior caso é sair 2 vermelhas e 2 azuis. A próxima só pode ser vermelha ou azul, e **qualquer uma completa três**. Então **5 bolinhas** garantem.',
        ],
      },
      {
        t: 'Encher todas até o limite',
        antes: [
          'Debinha distribui cartas em 5 montes, sem olhar. Dedé testou com 6 cartas, e um monte ficou com três. Foi sorte. **Quantas cartas garantem um monte com três?**',
        ],
        fig: desenho(
          640,
          212,
          'Cinco montes com duas cartas em cada um, dez cartas ao todo. Mais uma carta vai cair em algum monte e fazer três',
          ...Array.from(
            { length: 5 },
            (_, i) =>
              carta(60 + i * 88, 22) +
              carta(74 + i * 88, 34) +
              txt(67 + i * 88, 114, 2, { t: 18, c: 'cinza' }),
          ),
          chave(38, 448, 124, '5 × 2 = 10 cartas, e nenhum monte com três', { t: 18 }),
          divisa(478, 10, 176),
          carta(562, 34, 'amarelo'),
          txt(562, 18, 'mais uma', { t: 17 }),
          txt(562, 114, '10 + 1 = 11', { t: 18, c: 'verde' }),
          txt(562, 160, 'faz três em', { t: 16, c: 'cinza' }),
          txt(562, 180, 'algum monte', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'O pior caso enche os 5 montes até o limite: 2 cartas em cada um. Todos já têm duas, então a próxima carta faz três em algum monte. **11 cartas** garantem. Testar mostra que pode dar certo. O pior caso mostra que **sempre** dá.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: basta uma caixa',
      quem: D,
      diz: 'Cada balde precisa de 5 bolinhas. 4 × 5 = 20: preciso de 20!',
      fig: desenho(
        640,
        118,
        'Quatro baldes com quatro bolinhas em cada um. Mais uma bolinha cai num deles e faz cinco',
        ...[0, 1, 2, 3].map((i) => balde(70 + i * 104, 34, 4, i === 1)),
        txt(470, 50, '4 × 4 = 16', { t: 20, a: 'start' }),
        txt(470, 84, '16 + 1 = 17', { t: 20, a: 'start', c: 'verde' }),
      ),
      p: [
        'São 4 baldes, e o prêmio pede 5 bolinhas em **algum** deles, não em todos.',
        'O pior caso é cada balde com 4, sem prêmio: 16 bolinhas. Mais uma faz 5 em algum balde. Bastam **17 bolinhas**.',
      ],
    },
    lembre: 'Encha todas até o limite, sem dar certo. Depois ponha mais uma.',
    vez: [
      {
        p: 'Na gaveta há muitas meias destas 3 cores. Sem olhar, quantas garantem 2 da mesma cor?',
        fig: desenho(
          600,
          70,
          'Uma meia amarela, uma meia roxa e uma meia verde',
          ...(['amarelo', '#b79cf0', VERDE] as Cor[]).map((c, i) =>
            meia(200 + i * 100, 36, c, 1.1),
          ),
        ),
        onde: 'Meias:',
        r: 'O pior caso é uma de cada cor: 3 meias. A próxima repete alguma cor: 3 + 1 = **4 meias**.',
      },
      {
        p: 'Debinha guarda livros em 6 caixas, sem olhar. Quantos livros garantem alguma caixa com 4?',
        onde: 'Livros:',
        r: 'O pior caso é 3 livros em cada caixa: 6 × 3 = 18. Mais um faz 4 em alguma: **19 livros**.',
      },
      {
        p: 'Dedé guardou 9 carrinhos em 4 caixas. É certeza que alguma caixa ficou com 3 ou mais? Por quê?',
        linhas: 2,
        r: '**Sim.** Com 2 em cada caixa, só cabem 4 × 2 = 8 carrinhos. O nono carrinho faz 3 em alguma caixa.',
      },
    ],
    jogo: ['basico', 'Três bolinhas, duas caixas'],
  },
]
