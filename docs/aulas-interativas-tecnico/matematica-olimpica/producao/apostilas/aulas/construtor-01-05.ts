import type { AulaDoAluno } from '../modelo'
import {
  balao,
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
  poli,
  repetir,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { armada, retaReal } from '../pecas-avancadas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
/** Número com o ponto dos milhares, como a aula 2 ensina. */
const mil = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.')
const divisa = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

// ── Fichas: roxa 1.000, azul 100, verde 10 e amarela 1 ──────────────────────────────────────────

type Valor = 1000 | 100 | 10 | 1
const COR_DA_FICHA: Record<Valor, Cor> = {
  1000: 'roxoClaro',
  100: 'azulClaro',
  10: 'verdeClaro',
  1: 'amarelo',
}
const ficha = (x: number, y: number, v: Valor, r = 13, sai = false) =>
  circ(x, y, r, { c: COR_DA_FICHA[v], b: sai ? 'coral' : 'noite', e: sai ? 3 : 1.8 }) +
  txt(x, y + r * 0.34, mil(v), { t: r * { 1000: 0.7, 100: 0.8, 10: 1, 1: 1 }[v] })
/** `n` fichas iguais em linhas de `porLinha`, com o centro da linha cheia em `cx`. */
const fichas = (cx: number, y: number, n: number, v: Valor, porLinha = 6, passo = 29, r = 13) =>
  repetir(
    n,
    porLinha,
    passo,
    passo,
    (a, b) => ficha(a, b, v, r),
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
/** O ponto dos milhares em cada linha de uma conta armada de três linhas. */
const pontos = (x: number, y: number, t: number) =>
  [0, 1.18, 2.66]
    .map((k, i) => circ(x - 2.5 * t * 0.72, y + k * t, t * 0.06, { c: i < 2 ? 'noite' : 'azul' }))
    .join('')
const casas = (x: number, y: number, n: number[], marca: (i: number) => boolean) =>
  tabela(x, y, [46, 46, 46], [['C', 'D', 'U'], n], {
    h: 34,
    t: 19,
    marca: (l, c) => (l && marca(c) ? 'amarelo' : null),
  })

// ── Casas dos números grandes ───────────────────────────────────────────────────────────────────

const NOMES = [
  ['centena', 'de milhar'],
  ['dezena', 'de milhar'],
  ['milhar'],
  ['centena'],
  ['dezena'],
  ['unidade'],
]
/** O meio de cada uma das seis casas, com um vão para o ponto entre os milhares e o resto. */
const casaEm = (x: number, passo: number, vao: number) => (i: number) =>
  x + i * passo + (i > 2 ? vao : 0)
const nomesDasCasas = (em: (i: number) => number, y: number, de = 0) =>
  NOMES.map((ls, i) =>
    i < de
      ? ''
      : ls
          .map((s, k) => txt(em(i), y + (k + 2 - ls.length) * 17, s, { t: 15, c: 'cinza' }))
          .join(''),
  ).join('')
/** Os algarismos de `n` nos cartões, um em cada casa. */
const nasCasas = (
  em: (i: number) => number,
  y: number,
  n: number,
  pinta: (casa: number, algarismo: number) => Cor,
) => {
  const a = [...String(n)].map(Number)
  return a
    .map((v, i) => {
      const casa = 6 - a.length + i
      return cartao(em(casa) - 28, y, v, { w: 56, h: 46, t: 28, c: pinta(casa, v) })
    })
    .join('')
}

// ── Bichinhos, fundos e pizzas ──────────────────────────────────────────────────────────────────

const olhos = (x: number, y: number, d: number) =>
  circ(x - d, y, 1.8, { c: 'noite' }) + circ(x + d, y, 1.8, { c: 'noite' })
const BICHOS: [string, (x: number, y: number) => string][] = [
  [
    'sapo',
    (x, y) =>
      circ(x - 7, y - 10, 5, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      circ(x + 7, y - 10, 5, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      circ(x, y, 13, { c: '#5cb879', b: 'noite', e: 1.6 }) +
      olhos(x, y - 10, 7) +
      caminho(`M${x - 6} ${y + 3} q6 5 12 0`, { b: 'noite', e: 1.8 }),
  ],
  [
    'gato',
    (x, y) =>
      [-1, 1]
        .map((s) =>
          poli(
            [
              [x + 12 * s, y - 3],
              [x + 11 * s, y - 16],
              [x + 2 * s, y - 10],
            ],
            { c: '#c9ced8', b: 'noite', e: 1.6 },
          ),
        )
        .join('') +
      circ(x, y, 13, { c: '#c9ced8', b: 'noite', e: 1.6 }) +
      olhos(x, y - 2, 5) +
      caminho(`M${x - 4} ${y + 5} q2 3 4 0 q2 3 4 0`, { b: 'noite', e: 1.6 }),
  ],
  [
    'peixe',
    (x, y) =>
      poli(
        [
          [x + 8, y],
          [x + 18, y - 9],
          [x + 18, y + 9],
        ],
        { c: '#b79be8', b: 'noite', e: 1.6 },
      ) +
      caminho(
        `M${x - 16} ${y} Q${x - 3} ${y - 17} ${x + 11} ${y} Q${x - 3} ${y + 17} ${x - 16} ${y} Z`,
        { c: '#b79be8', b: 'noite', e: 1.6 },
      ) +
      circ(x - 8, y - 2, 1.9, { c: 'noite' }),
  ],
]
const FUNDOS: [string, Cor][] = [
  ['verde', '#8fd3a8'],
  ['azul', '#a9c6fb'],
  ['amarela', '#ffdf7a'],
  ['laranja', '#f9b57c'],
]
/** Pizza brotinho: o miolo é o sabor, e o anel é a borda. */
const SABORES: Cor[] = ['#ffe08a', '#f08a7c', '#8fd3a8', '#c9a7ec']
const BORDAS: Cor[] = ['#d9a566', '#8a5a2b', '#fff6db']
const pizza = (x: number, y: number, sabor: number, borda: number, r = 12) =>
  circ(x, y, r, { c: BORDAS[borda], b: 'noite', e: 1.6 }) +
  circ(x, y, r * 0.62, { c: SABORES[sabor], b: 'noite', e: 1.2 })

const CDU = ['centenas', 'dezenas', 'unidades']
const NO_ESTADIO = casaEm(156, 78, 30)
const NO_VIDEO = casaEm(76, 84, 24)
const VAZIAS = casaEm(56, 84, 24)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'O lugar de cada algarismo',
    assunto: 'Números',
    ideia:
      'Cada algarismo vale pela casa em que está. A casa da esquerda é a que vale mais. O zero guarda o lugar da casa vazia.',
    partes: [
      {
        t: 'O zero guarda o lugar',
        antes: [
          'Na gincana, a ficha azul vale 100 pontos, a verde vale 10 e a amarela vale 1. A equipe de Dedé ganhou 4 azuis, nenhuma verde e 6 amarelas. **Que número vai no placar?**',
        ],
        fig: desenho(
          640,
          215,
          'Quatro fichas azuis de cem na casa das centenas, nenhuma ficha na casa das dezenas e seis fichas amarelas de um na casa das unidades. Embaixo, os algarismos 4, 0 e 6',
          ...CDU.map((s, i) => txt(120 + i * 200, 16, s, { t: 17, c: 'cinza' })),
          divisa(220, 6, 206),
          divisa(420, 6, 206),
          fichas(120, 48, 4, 100, 2, 46, 20),
          txt(320, 77, 'nenhuma verde', { t: 16, c: 'cinza', p: 700 }),
          fichas(520, 48, 6, 1, 3, 46, 20),
          ...(
            [
              [4, 'vale 400', 'azulClaro'],
              [0, 'vale 0', 'papel'],
              [6, 'vale 6', 'amarelo'],
            ] as [number, string, Cor][]
          ).map(
            ([n, v, c], i) =>
              cartao(72 + i * 200, 134, n, { c, w: 50, h: 62, t: 32 }) +
              txt(132 + i * 200, 171, v, { a: 'start', t: 17 }),
          ),
        ),
        depois: [
          'O zero mostra que não há dezena e **guarda o lugar**. Assim o 4 continua valendo 400, e o placar marca **406**. Sem o zero, ficaria 46, um número bem menor.',
        ],
      },
      {
        t: 'O cartão maior na casa que vale mais',
        antes: [
          'No jogo de cartas, saíram 2, 7 e 5. Ganha quem montar o maior número. Dedé testou todas as ordens. Debinha montou uma vez só. **Como ela teve certeza?**',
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
          divisa(290, 6, 164),
          rosto(B, 338, 42, 34, 'coralClaro'),
          ...[7, 5, 2].map(
            (n, i) =>
              txt(424 + i * 84, 16, CDU[i]!, { t: 15, c: 'cinza' }) +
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
        'Quadro com as casas de 199 e de 405. O 1 de 199 vale 100, e o 4 de 405 vale 400',
        tabela(
          40,
          4,
          [120, 100, 100, 100],
          [
            ['', ...CDU],
            ['Debinha', 1, 9, 9],
            ['Dedé', 4, 0, 5],
          ],
          {
            h: 42,
            t: 18,
            marca: (l, c) => (l && c === 1 ? 'amarelo' : null),
          },
        ),
        txt(480, 74, 'o 1 vale 100', { t: 18, a: 'start' }),
        txt(480, 116, 'o 4 vale 400', { t: 18, a: 'start', c: 'azul' }),
      ),
      p: [
        'A soma esquece que cada algarismo vale pela **casa** em que está.',
        'Os dois números têm três casas. Olhe primeiro a da esquerda: Debinha tem 1 centena, e Dedé tem 4. Então **405** é maior, e quem ganhou foi Dedé.',
      ],
    },
    lembre: 'Para comparar, comece pela casa que vale mais: a da esquerda.',
    vez: [
      {
        p: 'Na gincana, a equipe de Debinha ganhou estas fichas. Que número vai no placar?',
        fig: desenho(
          600,
          60,
          'Três fichas azuis de cem e duas fichas verdes de dez',
          ...([100, 100, 100, 10, 10] as Valor[]).map((v, i) => ficha(168 + i * 62, 30, v, 20)),
        ),
        onde: 'Pontos:',
        r: 'São 3 centenas, 2 dezenas e nenhuma unidade: **320**. O zero guarda a casa das unidades.',
      },
      {
        p: 'Use uma vez cada carta: 6, 0 e 8. Monte o maior número de três algarismos e, depois, o menor. O zero não pode ficar na casa das centenas.',
        onde: 'Maior e menor:',
        r: 'No maior, a carta 8 vai na centena, depois 6 e 0: **860**. No menor, a menor centena possível é 6, depois 0 e 8: **608**.',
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
    titulo: 'Números que passam de mil',
    assunto: 'Números grandes',
    ideia:
      'Para ler um número grande, separe os milhares do resto e leia primeiro os milhares. Cada casa vale dez vezes a casa que está à direita dela.',
    partes: [
      {
        t: 'Separar os milhares do resto',
        antes: [
          'O telão do estádio mostrou quantas pessoas vieram ver o jogo. Dedé ficou parado olhando: cinco algarismos de uma vez! **Como se lê o número 36.052?**',
        ],
        fig: desenho(
          640,
          200,
          'As seis casas, da centena de milhar até a unidade. O número do estádio é 36.052, e o do desfile é 112.009. O ponto fica entre os milhares e as três últimas casas',
          nomesDasCasas(NO_ESTADIO, 14),
          txt(104, 74, 'estádio', { t: 17, a: 'end' }),
          nasCasas(NO_ESTADIO, 44, 36052, (c, v) =>
            c < 3 ? 'azulClaro' : v ? 'papel' : 'amarelo',
          ),
          txt(104, 130, 'desfile', { t: 17, a: 'end' }),
          nasCasas(NO_ESTADIO, 100, 112009, (c, v) =>
            c < 3 ? 'azulClaro' : v ? 'papel' : 'amarelo',
          ),
          ...[84, 140].map((y) => circ(366, y, 5, { c: 'coral' })),
          seta(366, 172, 366, 152, { b: 'coral' }),
          chave(128, 340, 156, 'milhares', { t: 17 }),
          chave(392, 604, 156, 'o resto', { t: 17, c: 'cinza' }),
          txt(366, 191, 'ponto', { t: 17, c: 'coral' }),
        ),
        depois: [
          'O **ponto** separa os milhares do resto. Leia primeiro o 36: **trinta e seis mil e cinquenta e duas** pessoas. Num desfile havia cento e doze mil e nove: **112.009**. Depois do ponto são sempre três casas, e o zero guarda as vazias.',
        ],
      },
      {
        t: 'Desmontar e comparar',
        antes: [
          'Debinha achou um vídeo de uma capivara tomando banho, com 26.304 visualizações. Outro vídeo tem 8.100. O 8 é maior que o 2. **Então o outro tem mais?**',
        ],
        fig: desenho(
          640,
          180,
          'O número 26.304 nas casas, com o valor de cada algarismo: 20.000, 6.000, 300 e 4. Embaixo, o número 8.100, que tem uma casa a menos',
          nomesDasCasas(NO_VIDEO, 14, 1),
          txt(10, 64, 'capivara', { t: 17, a: 'start' }),
          txt(10, 86, '5 casas', { t: 17, a: 'start', c: 'verde' }),
          nasCasas(NO_VIDEO, 42, 26304, (c) => (c === 1 ? 'amarelo' : 'papel')),
          ...([20000, 6000, 300, 0, 4] as const).map((v, i) =>
            v ? txt(NO_VIDEO(i + 1), 108, mil(v), { t: 17, c: 'azul' }) : '',
          ),
          txt(10, 148, 'outro', { t: 17, a: 'start' }),
          txt(10, 170, '4 casas', { t: 17, a: 'start', c: 'coral' }),
          nasCasas(NO_VIDEO, 126, 8100, () => 'papel'),
          ...[82, 166].map((y) => circ((NO_VIDEO(2) + NO_VIDEO(3)) / 2, y, 5, { c: 'coral' })),
        ),
        depois: [
          'Desmontar é dizer quanto vale cada algarismo: 26.304 são 20.000 + 6.000 + 300 + 4. Antes de comparar os algarismos, conte as casas: **cinco casas ganham de quatro**. O vídeo da capivara tem mais.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: olhar só o primeiro algarismo',
      quem: D,
      diz: 'Fiz 9.740, e Debinha fez 11.300. O meu começa com 9: ganhei!',
      fig: desenho(
        640,
        156,
        'Quadro com as casas de 9.740 e de 11.300. O 9 está na casa do milhar, e o primeiro 1 está na dezena de milhar',
        tabela(
          24,
          4,
          [100, 156, 84, 84, 84, 84],
          [
            ['', 'dezena de milhar', 'milhar', 'centena', 'dezena', 'unidade'],
            ['Dedé', '', 9, 7, 4, 0],
            ['Debinha', 1, 1, 3, 0, 0],
          ],
          {
            h: 38,
            t: 17,
            marca: (l, c) => ((l === 1 && c === 2) || (l === 2 && c === 1) ? 'amarelo' : null),
          },
        ),
        txt(170, 148, 'este 1 vale 10.000', { t: 18, c: 'azul' }),
        txt(460, 148, 'este 9 vale 9.000', { t: 18 }),
      ),
      p: [
        'O 9 de Dedé está no milhar. O primeiro 1 de Debinha está uma casa antes, e já vale dez mil sozinho. Quem ganhou foi **Debinha**.',
        'Conte as casas primeiro. Só compare os algarismos quando a quantidade de casas for a mesma.',
      ],
    },
    lembre: 'Primeiro conte as casas. Só depois compare os algarismos.',
    vez: [
      {
        p: 'Escreva nas casas o número quarenta e oito mil e seis.',
        fig: desenho(
          600,
          84,
          'Cinco casas vazias: dezena de milhar, milhar, centena, dezena e unidade, com o ponto depois do milhar',
          nomesDasCasas(VAZIAS, 14, 1),
          ...[1, 2, 3, 4, 5].map((i) =>
            ret(VAZIAS(i) - 28, 40, 56, 42, { c: 'papel', b: 'noite', e: 2, r: 8 }),
          ),
          circ((VAZIAS(2) + VAZIAS(3)) / 2, 76, 5, { c: 'coral' }),
        ),
        onde: 'Número:',
        r: 'Antes do ponto vai o 48. Depois do ponto são três casas, e o 6 precisa de dois zeros antes dele: **48.006**.',
      },
      {
        p: 'Desmonte o número 70.590. Quanto vale o 7? E o 5? E o 9?',
        onde: 'Valem:',
        r: 'O 7 vale **70.000**, o 5 vale **500**, e o 9 vale **90**. Os zeros guardam as casas vazias.',
      },
      {
        p: 'Ponha em ordem, do menor para o maior: 31.500, 9.900 e 31.050. Por que essa é a ordem certa?',
        linhas: 2,
        r: '**9.900, 31.050 e 31.500.** O 9.900 tem quatro casas, e os outros têm cinco. No 31.050 e no 31.500, a primeira casa diferente é a centena: 0 é menor que 5.',
      },
    ],
    jogo: ['basico', 'Montando um número bem grande'],
  },
  {
    titulo: 'Somar com troca e pensar antes',
    assunto: 'Soma',
    ideia:
      'Antes de somar, pense perto de quanto vai dar. Na conta, dez fichas de uma casa viram uma ficha da casa da esquerda.',
    partes: [
      {
        t: 'Pensar antes quanto vai dar',
        antes: [
          'Na campanha da escola, a turma da manhã juntou 1.190 latinhas, e a turma da tarde juntou 2.820. Dedé fez a conta depressa e escreveu 3.010. **Dá para confiar?**',
        ],
        fig: (() => {
          const manha = retaReal(48, 62, 240, 1100, 1200, {
            passo: 10,
            t: 17,
            setas: false,
            rotulo: (n) => (n % 100 ? '' : mil(n)),
          })
          const tarde = retaReal(362, 62, 240, 2800, 2900, {
            passo: 10,
            t: 17,
            setas: false,
            rotulo: (n) => (n % 100 ? '' : mil(n)),
          })
          return desenho(
            640,
            206,
            'Dois pedaços da reta. O 1.190 está pertinho do 1.200, e o 2.820 está perto do 2.800. Somando os redondos, 1.200 mais 2.800 são 4.000. Dedé tinha escrito 3.010',
            manha.svg,
            tarde.svg,
            seta(manha.em(1190), 48, manha.em(1200), 48, { b: 'azul', curva: 12 }),
            circ(manha.em(1190), 62, 6, { c: 'coral' }),
            txt(manha.em(1190) - 8, 30, '1.190', { t: 18, c: 'coral', a: 'end' }),
            seta(tarde.em(2820), 48, tarde.em(2800), 48, { b: 'azul', curva: 12 }),
            circ(tarde.em(2820), 62, 6, { c: 'coral' }),
            txt(tarde.em(2820) + 10, 30, '2.820', { t: 18, c: 'coral', a: 'start' }),
            rosto(D, 46, 162, 34, 'azulClaro'),
            balao(104, 141, 124, ['Deu 3.010!'], { t: 18 }),
            errado(252, 162, 14),
            etiqueta(462, 162, '1.200 + 2.800 = 4.000', { t: 21, w: 280, fundo: 'amarelo' }),
          )
        })(),
        depois: [
          'Troque cada número por um **redondo** bem perto dele: 1.200 e 2.800. De cabeça, eles dão **4.000**. A conta certa tem de ficar perto disso, e 3.010 está quase mil longe. Alguma coisa ficou para trás.',
        ],
      },
      {
        t: 'Dez de uma casa viram uma da esquerda',
        antes: [
          'Dedé refez a soma com fichas: a roxa vale 1.000, a azul vale 100, a verde vale 10 e a amarela vale 1. Nas dezenas deu 11 verdes, mas numa casa só cabe um algarismo. **E agora?**',
        ],
        fig: desenho(
          640,
          222,
          'Antes das trocas há 3 fichas de mil, 9 de cem e 11 de dez. Dez verdes viram uma azul, e dez azuis viram uma roxa. Depois das trocas há 4 fichas de mil, nenhuma de cem e 1 de dez. A conta armada: 1.190 mais 2.820 é igual a 4.010',
          ...['milhares', 'centenas', 'dezenas', 'unidades'].map((s, i) =>
            txt([123, 239, 345, 443][i]!, 14, s, { t: 16, c: 'cinza' }),
          ),
          ...[190, 288].flatMap((x) => [divisa(x, 4, 116), divisa(x, 160, 216)]),
          ...[402, 486].map((x) => divisa(x, 4, 216)),
          txt(2, 66, 'antes', { t: 16, a: 'start', c: 'cinza' }),
          txt(2, 178, 'depois', { t: 16, a: 'start', c: 'cinza' }),
          fichas(123, 40, 3, 1000, 4, 32, 15),
          fichas(239, 36, 9, 100, 3, 27, 12),
          fichas(345, 36, 11, 10, 4, 27, 12),
          txt(443, 66, 'nenhuma', { t: 16, c: 'cinza', p: 700 }),
          seta(337, 146, 249, 146, { b: 'coral', e: 3.4 }),
          txt(293, 136, '1 azul', { t: 16, c: 'coral' }),
          seta(229, 146, 133, 146, { b: 'coral', e: 3.4 }),
          txt(181, 136, '1 roxa', { t: 16, c: 'coral' }),
          fichas(123, 172, 4, 1000, 4, 32, 15),
          txt(239, 178, 'nenhuma', { t: 16, c: 'cinza', p: 700 }),
          fichas(345, 172, 1, 10, 4, 27, 12),
          txt(443, 178, 'nenhuma', { t: 16, c: 'cinza', p: 700 }),
          ...[4, 0, 1, 0].map((n, i) => txt([123, 239, 345, 443][i]!, 212, n, { t: 20 })),
          armada(622, 84, '+', ['1190', '2820', '4010'], { t: 34, vai: '11  ' }),
          pontos(622, 84, 34),
        ),
        depois: [
          '**Dez verdes viram uma azul**, e sobra 1 verde. Com essa azul, são 10 azuis, que viram uma roxa. Não sobra azul, e o zero guarda a casa. São **4.010** latinhas, pertinho de 4.000.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: dois algarismos numa casa só',
      quem: B,
      diz: '156 + 78: escrevi 14, depois 12, e desci o 1. São 11.214!',
      fig: desenho(
        640,
        146,
        'À esquerda, a conta de Debinha, com 1, 12 e 14 dentro das casas. No meio, os números redondos: 160 mais 80 são 240. À direita, a conta certa: 156 mais 78 é igual a 234',
        tabela(
          20,
          4,
          [58, 58, 58],
          [
            ['C', 'D', 'U'],
            [1, 5, 6],
            ['', 7, 8],
            [1, 12, 14],
          ],
          { h: 34, t: 20, marca: (l, c) => (l === 3 && c ? 'coralClaro' : null) },
        ),
        errado(218, 123, 14),
        txt(352, 44, 'pensando antes', { t: 17, c: 'cinza' }),
        etiqueta(352, 74, '160 + 80 = 240', { t: 20, w: 190, fundo: 'amarelo' }),
        armada(570, 52, '+', ['156', '78', '234'], { t: 32, vai: '11 ', c: 'verde' }),
        certo(610, 132, 14),
      ),
      p: [
        'Ela tinha 156 figurinhas e ganhou 78. O total fica perto de 240, e não de 11 mil!',
        '14 unidades são 1 dezena e 4 unidades. Agora são 13 dezenas: 1 centena e 3 dezenas. Ficam 2 centenas ao todo: **234**.',
      ],
    },
    lembre: 'Passou de nove? Troque dez por uma da casa da esquerda.',
    vez: [
      {
        p: 'Dedé juntou todas estas fichas. Faça a troca. Quantos pontos ele tem?',
        fig: desenho(
          600,
          82,
          'Duas fichas azuis de 100, treze fichas verdes de 10 e cinco fichas amarelas de 1',
          fichas(64, 22, 2, 100, 2, 38, 17),
          fichas(286, 22, 13, 10, 7, 38, 17),
          fichas(514, 22, 5, 1, 3, 38, 17),
        ),
        onde: 'Pontos:',
        r: 'Dez verdes viram uma azul, e sobram 3 verdes. São 3 azuis, 3 verdes e 5 amarelas: **335 pontos**.',
      },
      {
        p: 'Pense antes: 3.680 + 1.740 vai dar perto de quanto? Depois faça a conta.',
        onde: 'Perto de, e a conta:',
        r: 'Perto de 3.700 + 1.700 = 5.400. Na conta, as dezenas e as centenas passam de nove e pedem troca: **5.420**.',
      },
      {
        p: 'Dedé fez 467 + 285 e escreveu 642. Dá para confiar nesse resultado? Por quê?',
        linhas: 2,
        r: '**Não.** Pensando antes, 470 + 290 = 760, e 642 está longe. Ele esqueceu as fichas que vieram das trocas. O certo é 752.',
      },
    ],
    jogo: ['basico', 'Junta dez, vira dezena'],
  },
  {
    titulo: 'Tirar com troca',
    assunto: 'Subtração',
    ideia:
      'Quando falta numa casa, troque 1 ficha da casa da esquerda por 10 fichas menores. O valor continua o mesmo. No fim, confira somando.',
    partes: [
      {
        t: 'Trocar quando falta',
        antes: [
          'Debinha tem 352 pontos: 3 fichas azuis de 100, 5 verdes de 10 e 2 amarelas de 1. No pedágio do jogo, ela perdeu 127. **Como tirar 7 amarelas, se ela só tem 2?**',
        ],
        fig: desenho(
          640,
          206,
          'Em cima, 3 fichas de cem, 5 de dez e 2 de um. Uma ficha de dez vira dez fichas de um. Embaixo, 3 fichas de cem, 4 de dez e 12 de um. À direita, a conta armada: 352 menos 127 é igual a 225',
          ...CDU.map((s, i) => txt([54, 186, 352][i]!, 14, s, { t: 16, c: 'cinza' })),
          divisa(106, 4, 200),
          divisa(260, 4, 200),
          fichas(54, 44, 3, 100),
          fichas(172, 44, 4, 10, 6, 28),
          ficha(242, 44, 10, 13, true),
          fichas(352, 44, 2, 1),
          seta(242, 64, 300, 118, { b: 'coral', e: 3.4 }),
          txt(310, 82, '1 verde vira', { t: 16, a: 'start', c: 'coral' }),
          txt(310, 103, '10 amarelas', { t: 16, a: 'start', c: 'coral' }),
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
          'Uma verde vira dez amarelas, e o valor não muda. Agora dá para tirar casa por casa: 12 − 7 = 5, 4 − 2 = 2 e 3 − 1 = 2. Ficam **225 pontos**.',
        ],
      },
      {
        t: 'A casa vazia, e a soma que confere',
        antes: [
          'Na rodada seguinte, Debinha tem 304 pontos e perde 116. De 4 não dá para tirar 6, e a casa das dezenas está vazia. **De onde vem a troca?**',
        ],
        fig: desenho(
          640,
          216,
          'Três quadros de casas: 3, 0 e 4; depois 2, 10 e 4; depois 2, 9 e 14. Embaixo, a conta 304 menos 116 é igual a 188 e a conferência 188 mais 116 é igual a 304',
          casas(4, 8, [3, 0, 4], (i) => i === 0),
          casas(251, 8, [2, 10, 4], (i) => i === 1),
          casas(498, 8, [2, 9, 14], (i) => i === 2),
          ...['1 azul', '1 verde'].flatMap((s, i) => [
            txt(196 + i * 247, 22, s, { t: 16, c: 'coral' }),
            seta(154 + i * 247, 40, 240 + i * 247, 40, { b: 'coral', e: 3.4 }),
            txt(196 + i * 247, 68, ['10 verdes', '10 amarelas'][i]!, { t: 16, c: 'coral' }),
          ]),
          depoisDaTroca(210, 128, 30, [2, 9, 14]),
          armada(210, 128, '−', ['304', '116', '188'], { t: 30 }),
          seta(280, 160, 346, 160, { b: 'cinza', e: 4 }),
          txt(313, 142, 'conferir', { t: 16, c: 'cinza' }),
          armada(478, 128, '+', ['188', '116', '304'], { t: 30, c: 'verde' }),
          certo(526, 198, 14),
        ),
        depois: [
          'Vem das centenas e **passa pela casa vazia**: uma azul vira dez verdes, e uma dessas vira dez amarelas. Tire casa por casa: 14 − 6 = 8, 9 − 1 = 8 e 2 − 1 = 1. Ficam **188**. Dedé somou de volta e chegou aos 304 do começo.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: virar a conta da casa',
      quem: D,
      diz: 'Li 268 das 523 páginas. Fiz 8 − 3, 6 − 2 e 5 − 2: faltam 345!',
      fig: desenho(
        640,
        128,
        'Três contas. A de Dedé: 523 menos 268, com o resultado errado 345. A conferência: 345 mais 268 dá 613. A conta certa: 255',
        armada(140, 46, '−', ['523', '268', '345'], { t: 26, c: 'coral' }),
        errado(172, 110, 13),
        armada(340, 46, '+', ['345', '268', '613'], { t: 26, c: 'coral' }),
        txt(316, 12, 'conferindo', { t: 16, c: 'cinza' }),
        errado(372, 110, 13),
        ...[4, 11, 13].map((n, i) => txt([498, 520, 544][i]!, 20, n, { t: 15, c: 'coral' })),
        armada(540, 46, '−', ['523', '268', '255'], { t: 26, c: 'verde' }),
        certo(572, 110, 13),
      ),
      p: [
        'Somando de volta, dá 613, e o livro nem tem tudo isso de páginas! Em duas casas, ele **virou a conta**: tirou o de cima do de baixo.',
        'Quando falta, se troca: 13 − 8 = 5, 11 − 6 = 5 e 4 − 2 = 2. Faltam **255 páginas**.',
      ],
    },
    lembre: 'Faltou? Troque 1 da esquerda por 10. Depois confira somando.',
    vez: [
      {
        p: 'Debinha tem estas fichas e perde 38 pontos. Com quantos pontos ela fica?',
        fig: desenho(
          600,
          44,
          'Duas fichas azuis de 100, quatro fichas verdes de 10 e cinco fichas amarelas de 1',
          ...([100, 100, 10, 10, 10, 10, 1, 1, 1, 1, 1] as Valor[]).map((v, i) =>
            ficha(76 + i * 40 + (i > 1 ? 24 : 0) + (i > 5 ? 24 : 0), 22, v, 17),
          ),
        ),
        onde: 'Pontos:',
        r: 'São 245 pontos. Troque uma ficha de 10: 15 − 8 = 7 e 3 − 3 = 0. Ela fica com **207 pontos**.',
      },
      {
        p: 'Faça 3.005 − 1.268. Depois confira somando.',
        onde: 'Conta e conferência:',
        r: 'A troca vem do milhar: 3.005 são 2 milhares, 9 centenas, 9 dezenas e 15 unidades. Dá **1.737**. Conferindo: 1.737 + 1.268 = 3.005.',
      },
      {
        p: 'Dedé fez 620 − 385 e achou 365. Ele conferiu: 365 + 385 = 750. A conta de Dedé está certa? Por quê?',
        linhas: 2,
        r: '**Não.** A soma precisava voltar aos 620 do começo, e deu 750. Com as trocas, o certo é **235**.',
      },
    ],
    jogo: ['basico', 'Os pontos que Dedé ganhou'],
  },
  {
    titulo: 'Contar pares sem esquecer nenhum',
    assunto: 'Combinações',
    ideia:
      'Uma tabela mostra todos os pares, sem esquecer nenhum. Se algum par não vale, conte todos e tire o proibido.',
    partes: [
      {
        t: 'Cada linha encontra cada coluna',
        antes: [
          'O lanche da cantina tem um sanduíche e um suco. Há 3 sanduíches: queijo, frango e atum. Há 4 sucos: laranja, uva, maracujá e caju. **Quantos lanches diferentes dá para montar?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela com os 3 sanduíches nas linhas e os 4 sucos nas colunas. As casas estão numeradas de 1 a 12, e a casa de frango com uva está em destaque',
          tabela(
            10,
            6,
            [92, 108, 108, 108, 108],
            [
              ['', 'laranja', 'uva', 'maracujá', 'caju'],
              ['queijo', 1, 2, 3, 4],
              ['frango', 5, 6, 7, 8],
              ['atum', 9, 10, 11, 12],
            ],
            {
              h: 47,
              t: 18,
              marca: (l, c) => (l === 2 && c === 2 ? 'amarelo' : l && !c ? 'azulClaro' : null),
            },
          ),
          ...[4, 8, 12].map(
            (n, i) =>
              seta(544, 77 + i * 47, 568, 77 + i * 47, { b: 'cinza', e: 3 }) +
              txt(598, 84 + i * 47, n, { t: 21, c: n === 12 ? 'verde' : 'noite' }),
          ),
        ),
        depois: [
          'Cada casa é um lanche. A casa amarela é frango com uva. Cada sanduíche faz 4 lanches, um com cada suco. São 3 linhas de 4: 4, 8, **12 lanches**.',
        ],
      },
      {
        t: 'Contar todos e tirar o proibido',
        antes: [
          'Debinha faz cartões com um de 3 bichinhos e uma de 4 cores de fundo. O sapo é verde e some no fundo verde, então esse cartão não vale. **Quantos cartões ela pode fazer?**',
        ],
        fig: desenho(
          640,
          190,
          'Tabela com sapo, gato e peixe nas linhas e as cores verde, azul, amarela e laranja nas colunas. O cartão do sapo no fundo verde está riscado',
          ...FUNDOS.map(([s], i) => txt(130 + i * 86, 16, s, { t: 16, c: 'cinza' })),
          ...BICHOS.map(
            ([s, bicho], l) =>
              txt(76, 56 + l * 56, s, { t: 17, a: 'end' }) +
              FUNDOS.map(
                ([, c], i) =>
                  ret(92 + i * 86, 26 + l * 56, 76, 48, { c, b: 'noite', e: 2, r: 7 }) +
                  bicho(130 + i * 86, 53 + l * 56),
              ).join(''),
          ),
          errado(160, 32, 15),
          etiqueta(536, 60, '3 × 4 = 12', { t: 20, w: 170 }),
          etiqueta(536, 126, '12 − 1 = 11', { t: 21, w: 170, fundo: 'amareloClaro' }),
        ),
        depois: [
          'São 3 linhas de 4: 12 cartões ao todo. Tire o proibido e ficam **11 cartões**. Quando quase tudo pode, é mais fácil contar todos e **tirar o que não vale**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar os itens em vez dos pares',
      quem: D,
      diz: 'São 4 sabores e 3 bordas. 4 + 3 = 7: posso pedir 7 brotinhos!',
      fig: desenho(
        640,
        170,
        'Tabela com 4 sabores nas linhas e 3 bordas nas colunas. Em cada casa há uma pizza brotinho diferente. Ao lado, a contagem 3, 6, 9 e 12',
        ...[0, 1, 2].map((b) => txt(240 + b * 90, 16, `borda ${b + 1}`, { t: 16, c: 'cinza' })),
        ...[0, 1, 2, 3].map(
          (s) =>
            txt(180, 46 + s * 35, `sabor ${s + 1}`, { t: 16, a: 'end', c: 'cinza' }) +
            [0, 1, 2]
              .map(
                (b) =>
                  ret(195 + b * 90, 23 + s * 35, 90, 35, { c: 'papel', b: 'cinza', e: 1.4 }) +
                  pizza(240 + b * 90, 40.5 + s * 35, s, b, 14.5),
              )
              .join('') +
            txt(494, 47 + s * 35, (s + 1) * 3, { t: 20, c: s === 3 ? 'verde' : 'noite' }),
        ),
      ),
      p: [
        '4 + 3 conta os itens do cardápio. Mas cada pizza é um **par**: um sabor com uma borda.',
        'Cada sabor faz 3 pizzas: 3, 6, 9, 12. São **12 brotinhos** diferentes.',
      ],
    },
    lembre: 'Para contar pares, conte as casas da tabela, e não os itens soltos.',
    vez: [
      {
        p: 'O crachá tem um símbolo e uma cor. Quantos crachás há nesta tabela?',
        fig: desenho(
          600,
          99,
          'Tabela vazia com 3 símbolos nas linhas, estrela, círculo e triângulo, e 6 cores nas colunas',
          ...(['azul', 'coral', 'verde', 'amarelo', 'roxo', 'madeira'] as const).map((c, i) =>
            cartao(143 + i * 66, 1, '', { c, w: 56, h: 16 }),
          ),
          ...Array.from({ length: 18 }, (_, i) =>
            ret(138 + (i % 6) * 66, 21 + Math.floor(i / 6) * 25, 66, 25, {
              c: 'papel',
              b: 'cinza',
              e: 1.6,
            }),
          ),
          estrela(114, 34.5, 11, 'linha'),
          circ(114, 58.5, 9.5, { c: 'linha', b: 'noite', e: 2 }),
          poli(
            [
              [114, 74],
              [125, 93],
              [103, 93],
            ],
            { c: 'linha', b: 'noite', e: 2 },
          ),
        ),
        onde: 'Crachás:',
        r: 'São 3 linhas de 6 casas: 3 × 6 = **18 crachás**.',
      },
      {
        p: 'Dedé tem 4 camisetas e 5 bermudas. Só não usa a camiseta verde com a bermuda vermelha. De quantos jeitos ele pode se vestir?',
        onde: 'Jeitos:',
        r: 'Ao todo, são 4 × 5 = 20 pares. Um não vale: 20 − 1 = **19 jeitos**.',
      },
      {
        p: 'O caderno de Debinha leva uma capa e um adesivo. Ela tem 2 capas e 7 adesivos. São 9 ou 14 jeitos? Por quê?',
        linhas: 2,
        r: 'São **14**. Cada capa combina com os 7 adesivos: 2 × 7 = 14. A soma 2 + 7 = 9 só conta os itens soltos.',
      },
    ],
    jogo: ['basico', 'Adesivos de símbolo e moldura'],
  },
]
