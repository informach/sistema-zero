import type { AulaDoAluno } from '../modelo'
import {
  barra,
  boneco,
  type Cor,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  etiqueta,
  malha,
  ret,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { solucao } from '../pecas-avancadas'

const D = 'dede-inventor' as const
const B = 'debinha-inventor' as const
const P = { b: 'noite', e: 2 } as const

/** Um grupo fechado: `n` bolinhas em colunas de `alto`, dentro de uma caixa. (x, y) é o canto da caixa. */
const grupoDe = (
  x: number,
  y: number,
  n: number,
  alto: number,
  o: { c?: Cor; bola?: Cor; r?: number; tracejado?: boolean } = {},
) => {
  const r = o.r ?? 9
  const p = r * 2 + 6
  return (
    ret(x, y, Math.ceil(n / alto) * p + 8, alto * p + 8, {
      c: o.c ?? 'papel',
      b: 'noite',
      e: 2,
      r: 9,
      tracejado: o.tracejado,
    }) +
    Array.from({ length: n }, (_, i) =>
      circ(x + 4 + (Math.floor(i / alto) + 0.5) * p, y + 4 + ((i % alto) + 0.5) * p, r, {
        c: o.bola ?? 'azul',
        ...P,
      }),
    ).join('')
  )
}
/** Dominó que cobre a casa (c, l) e a vizinha da direita, ou a de baixo com `em` de pé. */
const domino = (x: number, y: number, l: number, [c, li]: [number, number], em = false) =>
  ret(x + c * l + 4, y + li * l + 4, (em ? 1 : 2) * l - 8, (em ? 2 : 1) * l - 8, {
    c: 'amarelo',
    r: 8,
    ...P,
  })
/** Tabuleiro 3 por 3 com quatro dominós: `centro` deixa vazia a casa do meio; senão, um canto. */
const tres = (x: number, y: number, l: number, centro: boolean) =>
  malha(x, y, 3, 3, l, (c, li) =>
    c === (centro ? 1 : 2) && li === (centro ? 1 : 2) ? 'coral' : 'papel',
  ) +
  domino(x, y, l, [0, 0]) +
  domino(x, y, l, [2, 0], true) +
  domino(x, y, l, [0, 1], true) +
  (centro ? domino(x, y, l, [1, 2]) : domino(x, y, l, [1, 1], true))
/** Linha do tempo de quem toca a cada `passo`: uma bolinha com o número em cada toque. */
const toques = (
  x: number,
  y: number,
  p: number,
  passo: number,
  ate: number,
  c: Cor,
  juntos: number,
) =>
  traco(
    [
      [x, y],
      [x + ate * p, y],
    ],
    { e: 2.5, b: 'cinza' },
  ) +
  Array.from({ length: Math.floor(ate / passo) + 1 }, (_, i) => i * passo)
    .map(
      (n) =>
        circ(x + n * p, y, 16, { c: n % juntos ? c : 'amarelo', ...P }) +
        txt(x + n * p, y + 6, n, { t: 16 }),
    )
    .join('')

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Divisibilidade e o que sobra',
    assunto: 'Restos',
    ideia:
      'Ao formar grupos iguais, o que sobra é o **resto**. Ele é sempre menor que o grupo: se não for, ainda cabe mais um grupo.',
    partes: [
      {
        t: 'O resto é menor que o grupo',
        antes: [
          'No torneio de vôlei há 23 pessoas, e cada time tem 4. O rascunho de Debinha diz: 4 times, e sobram 7 pessoas. **O rascunho pode estar certo?**',
        ],
        fig: desenho(
          640,
          200,
          'Quatro times de 4 pessoas. Das 7 que restavam, 4 formam mais um time e 3 sobram. Embaixo, a conta 23 = 4 × 5 + 3',
          ...[0, 1, 2, 3].map(
            (i) =>
              grupoDe(34 + i * 74, 44, 4, 2) + txt(62 + i * 74, 120, `time ${i + 1}`, { t: 16 }),
          ),
          chave(338, 524, 38, 'as 7 do rascunho', { acima: true, t: 17, c: 'coral' }),
          grupoDe(338, 44, 4, 2, { c: 'amareloClaro', tracejado: true }),
          txt(366, 120, 'time 5', { t: 16 }),
          ...[0, 1, 2].map((i) => circ(440 + i * 32, 72, 9, { c: 'coral', ...P })),
          txt(472, 120, 'sobram 3', { t: 16, c: 'coral' }),
          ...(
            [
              ['23', 'total'],
              ['=', ''],
              ['4', 'em cada time'],
              ['×', ''],
              ['5', 'times'],
              ['+', ''],
              ['3', 'resto'],
            ] as const
          ).map(
            ([s, r], i) =>
              txt(110 + i * 70, 164, s, { t: 28, c: r === 'resto' ? 'coral' : 'noite' }) +
              (r ? txt(110 + i * 70, 188, r, { t: 16, c: 'cinza' }) : ''),
          ),
        ),
        depois: [
          'Não pode: com 7 pessoas soltas, ainda cabe um time de 4. São **5 times, e sobram 3**. A linha 23 = 4 × 5 + 3 confere tudo: a conta fecha em 23, e o resto 3 é menor que 4.',
        ],
      },
      {
        t: 'Só o resto importa',
        antes: [
          'O truque da feira: pense num número que deixa **resto 3** na divisão por 4, dobre e some 1. Dedé e Debinha dizem o resto do resultado na divisão por 4. **Como, sem saber o número?**',
        ],
        fig: desenho(
          640,
          210,
          'O número tem grupos de 4 e 3 soltas. No dobro, há o dobro de grupos e 6 soltas. Somando 1, são 7 soltas: mais um grupo de 4, e sobram 3',
          txt(250, 14, 'grupos de 4', { t: 16, c: 'cinza' }),
          txt(500, 14, 'soltas', { t: 16, c: 'cinza' }),
          ...['o número', 'o dobro', 'mais 1'].map((s, k) => {
            const y = 24 + k * 60
            const n = [3, 6, 7][k]!
            return (
              txt(16, y + 31, s, { t: 18, a: 'start' }) +
              (k ? [0, 1] : [0])
                .map(
                  (g) =>
                    grupoDe(114 + g * 136, y, 4, 2, { r: 7 }) +
                    grupoDe(166 + g * 136, y, 4, 2, { r: 7 }) +
                    txt(228 + g * 136, y + 28, '…', { t: 24 }),
                )
                .join('') +
              (k === 2
                ? ret(404, y + 6, 112, 38, { c: 'amareloClaro', r: 9, tracejado: true, ...P })
                : '') +
              Array.from({ length: n }, (_, i) =>
                circ(421 + i * 26 + (k === 2 && i > 3 ? 12 : 0), y + 25, 9, {
                  c: i < 3 ? 'coral' : i < 6 ? 'coralClaro' : 'verde',
                  ...P,
                }),
              ).join('')
            )
          }),
          txt(460, 206, 'mais um grupo', { t: 16 }),
          txt(565, 206, 'sobram 3', { t: 16, c: 'coral' }),
        ),
        depois: [
          'Os grupos de 4 continuam grupos de 4. Só as 3 soltas mudam: viram 6 e, com mais uma, 7. Sai um grupo, e **sobram sempre 3**. Testar 7 e 11 dá confiança; olhar os grupos prova.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o último algarismo',
      quem: B,
      diz: 'Cada carrinho leva 3. Somos 22, que termina em 2: vão sobrar 2!',
      fig: desenho(
        640,
        134,
        'As 22 pessoas em dois grupos de 10, com 2 soltas, e em sete grupos de 3, com 1 solta',
        txt(20, 16, 'em grupos de 10: 22 = 10 × 2 + 2', { t: 17, a: 'start' }),
        grupoDe(20, 24, 10, 1, { r: 8 }),
        grupoDe(262, 24, 10, 1, { r: 8 }),
        ...[0, 1].map((i) => circ(520 + i * 26, 39, 8, { c: 'coral', ...P })),
        txt(20, 86, 'em grupos de 3: 22 = 3 × 7 + 1', { t: 17, a: 'start' }),
        ...Array.from({ length: 7 }, (_, i) =>
          grupoDe(20 + i * 82, 94, 3, 1, { r: 8, c: 'amareloClaro' }),
        ),
        circ(610, 109, 8, { c: 'coral', ...P }),
      ),
      p: [
        'O último algarismo mostra a sobra em grupos de **10**, não de 3. Em grupos de 3, são 7 carrinhos cheios, e sobra **1** pessoa.',
        'Para grupos de 2 ou de 5, ele também ajuda, porque esses grupos cabem certinho em 10. O 3 não cabe.',
      ],
    },
    lembre: 'Total = grupo × quantos grupos + resto. O resto é menor que o grupo.',
    vez: [
      {
        p: 'Uma padaria guarda 50 pães de queijo em caixas de 6. Quantas caixas ficam cheias, e quantos pães sobram?',
        onde: 'Caixas e sobra:',
        r: '50 = 6 × 8 + 2: **8 caixas cheias, e sobram 2**. A sobra é menor que 6.',
      },
      {
        p: 'Um número deixa resto 2 na divisão por 5. Que resto o **triplo** dele deixa na divisão por 5?',
        onde: 'Resto:',
        r: 'Os grupos de 5 continuam grupos de 5. As 2 soltas viram 6: sai mais um grupo, e o resto é **1**.',
      },
      {
        p: 'São 47 livros em prateleiras de 6. Debinha: “7 cheias, e sobram 5”. Dedé: “6 cheias, e sobram 11”. As duas contas fecham em 47? Quem está certo? Explique.',
        linhas: 2,
        r: 'As duas fecham: 6 × 7 + 5 = 47 e 6 × 6 + 11 = 47. Mas 11 não é menor que 6: ainda cabe uma prateleira. **Debinha** está certa.',
      },
    ],
    jogo: ['basico', 'Quanto sobra do 38?'],
  },
  {
    titulo: 'Pares, ímpares e impossibilidades',
    assunto: 'Par e ímpar',
    ideia:
      'Um número **ímpar** forma pares, e sobra um. Um número **par** não deixa sobra. Só de olhar as sobras, dá para provar que algumas coisas são impossíveis.',
    partes: [
      {
        t: 'As sobras formam um par',
        antes: [
          'O professor pediu duplas. No grupo de Dedé há 9 pessoas, e no de Debinha há 7. Em cada grupo, uma pessoa fica sozinha. **E se os dois grupos se juntarem?**',
        ],
        fig: desenho(
          640,
          196,
          'Quatro duplas do grupo de Dedé, três duplas do grupo de Debinha e, no meio, as duas pessoas que sobraram formando uma dupla nova',
          ...(
            [
              [20, 20],
              [94, 20],
              [20, 90],
              [94, 90],
              [478, 20],
              [552, 20],
              [515, 90],
            ] as const
          ).map(([x, y]) => {
            const c = x < 300 ? 'azulClaro' : 'amareloClaro'
            return (
              ret(x, y + 4, 66, 60, { c: 'papel', b: 'cinza', e: 1.6, r: 12 }) +
              boneco(x + 20, y + 11, 46, c) +
              boneco(x + 46, y + 11, 46, c)
            )
          }),
          ret(268, 44, 104, 78, { c: 'verdeClaro', b: 'verde', e: 3, r: 14 }),
          boneco(300, 54, 58, 'azulClaro'),
          boneco(340, 54, 58, 'amareloClaro'),
          seta(176, 84, 254, 84, { b: 'verde' }),
          seta(464, 84, 386, 84, { b: 'verde' }),
          txt(216, 74, 'sobra 1', { t: 16 }),
          txt(424, 74, 'sobra 1', { t: 16 }),
          txt(320, 32, 'uma dupla nova', { t: 17, c: 'verde' }),
          txt(90, 184, '9 = 2 × 4 + 1', { t: 19 }),
          txt(320, 184, '9 + 7 = 16', { t: 19, c: 'verde' }),
          txt(548, 184, '7 = 2 × 3 + 1', { t: 19 }),
        ),
        depois: [
          'As duplas continuam duplas, e as duas sobras formam mais uma. Por isso, a soma de **dois ímpares é par**. E um par com um ímpar? A sobra do ímpar continua sozinha: a soma é **ímpar**.',
        ],
      },
      {
        t: 'Tentar ou contar',
        antes: [
          'Cada dominó cobre 2 casas. **Dá para cobrir as 9 casas de um tabuleiro 3 por 3, sem sobrepor e sem deixar casa vazia?** Dedé tentou de vários jeitos, e sempre sobrou uma.',
        ],
        fig: desenho(
          640,
          180,
          'Duas tentativas de Dedé, com quatro dominós e uma casa vazia: no meio e no canto. Ao lado, Debinha contou as casas de 1 a 9',
          ...(
            [
              [30, 'uma tentativa: sobra o meio'],
              [250, 'outra: sobra um canto'],
              [470, 'a conta de Debinha'],
            ] as const
          ).map(([x, s]) => txt(x + 75, 16, s, { t: 16 })),
          tres(30, 30, 50, true),
          tres(250, 30, 50, false),
          malha(470, 30, 3, 3, 50, (c, l) => (l * 3 + c === 8 ? 'coral' : 'azulClaro')),
          ...Array.from({ length: 9 }, (_, i) =>
            txt(470 + ((i % 3) + 0.5) * 50, 30 + (Math.floor(i / 3) + 0.5) * 50 + 8, i + 1, {
              t: 22,
            }),
          ),
          txt(545, 206, '9 = 2 × 4 + 1', { t: 19 }),
        ),
        depois: [
          'As tentativas levantam a desconfiança, mas não provam: talvez falte um jeito. A conta **prova**: cada dominó cobre 2 casas, então toda arrumação cobre um número par, e 9 é ímpar.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: quadrado não é o motivo',
      quem: D,
      diz: 'Sala quadrada nunca dá para cobrir com placas de 2: a 3 por 3 provou.',
      fig: desenho(
        640,
        156,
        'Uma sala de 3 por 3, com quatro placas e uma casa vazia, e uma sala de 4 por 4 coberta por oito placas',
        tres(110, 20, 38, false),
        txt(167, 158, '9 casas', { t: 17 }),
        errado(250, 77, 15),
        malha(390, 0, 4, 4, 34, () => 'papel'),
        ...Array.from({ length: 8 }, (_, i) =>
          domino(390, 0, 34, [(i % 2) * 2, Math.floor(i / 2)]),
        ),
        txt(458, 158, '16 casas', { t: 17 }),
        certo(552, 68, 15),
      ),
      p: [
        'Uma sala 4 por 4 também é quadrada, e 8 placas cobrem tudo. Um caso que derruba uma regra é um **contraexemplo**, e basta um.',
        'O que impede na sala 3 por 3 não é a forma: é ter 9 casas, um número **ímpar**.',
      ],
    },
    lembre: 'Ímpar + ímpar = par. Par + ímpar = ímpar. Olhe sempre as sobras.',
    vez: [
      {
        p: 'Sem calcular a soma, diga se 37 + 58 + 21 é par ou ímpar. Como você sabe?',
        r: 'O 37 e o 21 são ímpares: as duas sobras formam um par. O 58 não tem sobra. A soma é **par**.',
      },
      {
        p: 'Um chão tem 5 fileiras de 7 casas, e cada placa cobre 2 casas vizinhas. Quantas placas cabem, no máximo, sem sobrepor? Desenhe para conferir.',
        fig: desenho(
          600,
          116,
          'Chão quadriculado de 5 fileiras com 7 casas em cada uma',
          malha(223, 2, 7, 5, 22),
        ),
        onde: 'Placas:',
        r: 'São 5 × 7 = 35 casas, e 35 = 2 × 17 + 1. Cabem **17 placas**, e uma casa fica vazia.',
      },
      {
        p: 'Dedé tem 5 cartões, todos com números ímpares. Usando os 5, ele consegue somar 40? Explique pelas sobras, sem testar cartão por cartão.',
        linhas: 2,
        r: '**Não.** São 5 sobras de um: elas formam 2 pares, e uma fica sozinha. A soma de 5 ímpares é sempre ímpar, e 40 é par.',
      },
    ],
    jogo: ['basico', 'Duas peças a menos'],
  },
  {
    titulo: 'Fatores, primos, representações e relações',
    assunto: 'Múltiplos',
    ideia:
      'Dois sinais que se repetem se encontram nos números que estão **nas duas listas** de múltiplos. O primeiro desses números é o **mínimo múltiplo comum**.',
    partes: [
      {
        t: 'O primeiro número das duas listas',
        antes: [
          'Na banda, o prato de Dedé soa a cada 6 segundos, e o gongo de Debinha, a cada 10. Os dois soam juntos no começo. **Daqui a quantos segundos soam juntos de novo?**',
        ],
        fig: desenho(
          640,
          170,
          'Linhas do tempo de 0 a 60 segundos: o prato toca de 6 em 6 e o gongo, de 10 em 10. Eles se encontram no 30 e no 60',
          ...[0, 30, 60].map((n) => ret(76 + n * 8.6, 32, 48, 164, { c: 'amareloClaro', r: 12 })),
          txt(100, 22, 'começo', { t: 16, c: 'cinza' }),
          txt(100 + 30 * 8.6, 22, 'primeiro encontro', { t: 17 }),
          txt(100 + 60 * 8.6, 22, 'de novo', { t: 16, c: 'cinza' }),
          txt(66, 76, 'prato', { t: 17, a: 'end' }),
          txt(66, 166, 'gongo', { t: 17, a: 'end' }),
          toques(100, 70, 8.6, 6, 60, 'azulClaro', 30),
          toques(100, 160, 8.6, 10, 60, 'coralClaro', 30),
          txt(358, 218, 'segundos', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'O primeiro número das duas listas é **30**, o **mínimo múltiplo comum** de 6 e 10. Ele é múltiplo dos dois, por isso “comum”, e é o menor deles, por isso “mínimo”. Já 6 × 10 = 60 também é um encontro, mas vem depois.',
        ],
      },
      {
        t: 'As duas listas ou só a do maior',
        antes: [
          'Às 7 horas, os ônibus de duas linhas saem juntos. A azul sai a cada 15 minutos, e a amarela, a cada 20. **Depois de quantos minutos saem juntos de novo?**',
        ],
        fig: desenho(
          640,
          180,
          'Debinha escreveu as listas 15, 30, 45, 60 e 20, 40, 60. Dedé testou só 20, 40 e 60: o 15 só cabe um número exato de vezes no 60',
          txt(16, 18, 'Debinha: as duas listas', { t: 17, a: 'start' }),
          txt(16, 72, 'azul', { t: 16, a: 'start', c: 'cinza' }),
          ...[15, 30, 45, 60].map((n, i) =>
            cartao(88 + i * 51, 40, n, {
              w: 46,
              h: 52,
              t: 21,
              c: n === 60 ? 'amarelo' : 'azulClaro',
            }),
          ),
          txt(16, 146, 'amarela', { t: 16, a: 'start', c: 'cinza' }),
          ...[20, 40, 60].map((n, i) =>
            cartao(88 + i * 51, 114, n, {
              w: 46,
              h: 52,
              t: 21,
              c: n === 60 ? 'amarelo' : 'amareloClaro',
            }),
          ),
          traco(
            [
              [306, 6],
              [306, 210],
            ],
            { e: 2, b: 'linha' },
          ),
          txt(326, 18, 'Dedé: só a lista da amarela', { t: 17, a: 'start' }),
          ...(
            [
              [20, '15 × 1, e sobram 5'],
              [40, '15 × 2, e sobram 10'],
              [60, '15 × 4, sem sobra'],
            ] as const
          ).map(
            ([n, s], i) =>
              cartao(326, 36 + i * 60, n, {
                w: 50,
                h: 50,
                t: 22,
                c: n === 60 ? 'amarelo' : 'amareloClaro',
              }) +
              txt(390, 68 + i * 60, s, { t: 19, a: 'start' }) +
              (n === 60 ? certo : errado)(604, 61 + i * 60, 13),
          ),
        ),
        depois: [
          'Os dois acharam **60 minutos**: às 8 horas. Com números grandes, o jeito de Dedé dá menos trabalho: a lista do maior pula mais rápido, e basta ver se o outro número cabe sem sobra.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: somar os intervalos',
      quem: B,
      diz: 'Dou uma volta em 4 minutos, e Dedé, em 6. Em 10 nos encontramos!',
      fig: desenho(
        640,
        140,
        'Debinha passa pela largada aos 4, 8 e 12 minutos. Dedé, aos 6 e 12. No minuto 10, nenhum dos dois está na largada',
        ret(110 + 10 * 40 - 22, 26, 44, 116, { c: 'coralClaro', r: 12 }),
        ret(110 + 12 * 40 - 22, 26, 44, 116, { c: 'amareloClaro', r: 12 }),
        txt(100, 58, 'Debinha', { t: 17, a: 'end' }),
        txt(100, 118, 'Dedé', { t: 17, a: 'end' }),
        toques(126, 52, 38.7, 4, 12, 'azulClaro', 12),
        toques(126, 112, 38.7, 6, 12, 'azulClaro', 12),
        txt(110 + 10 * 40, 20, '10', { t: 18, c: 'coral' }),
        txt(110 + 12 * 40, 20, '12', { t: 18 }),
      ),
      p: [
        'No minuto 10, Debinha está no meio da terceira volta: 10 não está na lista dela. O encontro precisa estar **nas duas listas**.',
        'Debinha passa pela largada aos 4, 8 e 12. Dedé, aos 6 e 12. O encontro: **12\u00a0minutos**.',
      ],
    },
    lembre: 'O encontro está nas duas listas. Pule pela lista do maior e confira.',
    vez: [
      {
        p: 'Júlio rega o cacto a cada 8 dias e a orquídea a cada 12. Hoje regou as duas. Daqui a quantos dias vai regar as duas no mesmo dia de novo?',
        onde: 'Dias:',
        r: 'Pela lista do 12: em 12, o 8 não cabe sem sobra; em 24, cabe 3 vezes. Daqui a **24 dias**.',
      },
      {
        p: 'Às 9 horas, três alarmes tocam juntos. Eles tocam a cada 10, a cada 15 e a cada 25 minutos. A que horas os três tocam juntos de novo?',
        onde: 'Horário:',
        r: 'Pela lista do 25: 25, 50, 75, 100, 125, 150. Só no 150 o 10 e o 15 cabem sem sobra. São 150 minutos, 2 horas e meia: **11h30**.',
      },
      {
        p: 'Dedé diz: “Para achar o primeiro encontro, basta multiplicar os dois números”. Teste com 4 e 9 e, depois, com 6 e 9. A regra vale sempre? Explique.',
        linhas: 2,
        r: '**Não.** Com 4 e 9, funciona: o primeiro encontro é 36. Com 6 e 9, o produto é 54, mas 18 já está nas duas listas. Esse caso é um contraexemplo.',
      },
    ],
    jogo: ['basico', 'Luz azul, luz verde'],
  },
  {
    titulo: 'Transformar relações em equações',
    assunto: 'Soma e diferença',
    ideia:
      'Às vezes você sabe a soma de dois valores e a diferença entre eles. **Tire a diferença**: as partes ficam iguais. Reparta e devolva a diferença ao maior.',
    partes: [
      {
        t: 'Tirar a diferença primeiro',
        antes: [
          'No campeonato de skate, Dedé e Debinha fizeram, juntos, 30 pontos. Dedé fez 8 pontos a mais. **Quantos pontos fez cada um?**',
        ],
        fig: desenho(
          640,
          170,
          'A barra de Dedé é igual à de Debinha, mais um pedaço de 8. Ao lado, os três passos: 30 − 8 = 22, 22 ÷ 2 = 11 e 11 + 8 = 19',
          txt(16, 18, 'Dedé', { t: 17, a: 'start' }),
          barra(
            16,
            26,
            48,
            [
              [154, '11', 'azulClaro'],
              [112, '8', 'amarelo'],
            ],
            { t: 22 },
          ),
          txt(16, 104, 'Debinha', { t: 17, a: 'start' }),
          barra(16, 112, 48, [[154, '11', 'azulClaro']], { t: 22 }),
          txt(16, 194, 'barra + barra + 8 = 30', { t: 19, a: 'start', c: 'azul' }),
          solucao(
            316,
            34,
            312,
            [
              'Tire a diferença: 30 − 8 = 22',
              'Reparta: 22 ÷ 2 = 11',
              'Devolva ao maior: 11 + 8 = 19',
            ],
            { t: 18 },
          ),
        ),
        depois: [
          'A figura diz: barra + barra + 8 = 30. Uma igualdade assim, com um valor a descobrir, é uma **equação**. Sem o 8, sobram duas barras iguais: **Debinha fez 11, e Dedé, 19**. Confira as duas condições: 19 + 11 = 30, e 19 − 11 = 8.',
        ],
      },
      {
        t: 'A tabela e as barras',
        antes: [
          'Juntas, as playlists de Dedé e de Debinha têm 40 músicas. A de Dedé tem 6 a mais. Dedé partiu de 20 e 20 e foi passando uma música de cada vez. **O que a tabela dele mostra?**',
        ],
        fig: desenho(
          640,
          180,
          'Tabela de Dedé: 20 e 20, 21 e 19, 22 e 18, 23 e 17, com diferenças 0, 2, 4 e 6. Ao lado, as barras de Debinha: 17 mais 6 e 17',
          txt(16, 18, 'Dedé: uma tabela', { t: 17, a: 'start' }),
          tabela(
            16,
            30,
            [102, 52, 52, 52, 52],
            [
              ['Dedé', 20, 21, 22, 23],
              ['Debinha', 20, 19, 18, 17],
              ['diferença', 0, 2, 4, 6],
            ],
            {
              h: 46,
              t: 19,
              marca: (_, c) => (c === 0 ? 'azulClaro' : c === 4 ? 'amarelo' : 'papel'),
            },
          ),
          ...[0, 1, 2].map((i) => seta(148 + i * 52, 180, 188 + i * 52, 180, { b: 'coral' })),
          txt(220, 206, 'cada música passada: +2', { t: 16, c: 'coral' }),
          txt(384, 18, 'Debinha: as barras', { t: 17, a: 'start' }),
          barra(
            384,
            30,
            46,
            [
              [170, '17', 'azulClaro'],
              [60, '6', 'amarelo'],
            ],
            { t: 21 },
          ),
          barra(384, 88, 46, [[170, '17', 'azulClaro']], { t: 21 }),
          txt(384, 166, '40 − 6 = 34', { t: 18, a: 'start' }),
          txt(384, 192, '34 ÷ 2 = 17, e 17 + 6 = 23', { t: 18, a: 'start' }),
        ),
        depois: [
          'A tabela mostra que cada música que muda de lista aumenta a diferença em **2**: uma lista ganha 1, e a outra perde 1. As barras chegam direto: Debinha tem **17** músicas, e Dedé, **23**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no raciocínio: o que sobra depois de tirar',
      quem: D,
      diz: 'São 26 lápis, 10 quentes a mais. 26 − 10 = 16 de tons quentes!',
      fig: desenho(
        640,
        132,
        'A barra dos tons quentes tem 8 mais 10. A dos frios tem 8. Os 16 são as duas barras de 8 juntas',
        ret(112, 4, 148, 112, { c: 'coralClaro', r: 12 }),
        txt(102, 36, 'quentes', { t: 17, a: 'end' }),
        barra(
          122,
          10,
          42,
          [
            [128, '8', 'azulClaro'],
            [160, '10', 'amarelo'],
          ],
          { t: 20 },
        ),
        txt(102, 92, 'frios', { t: 17, a: 'end' }),
        barra(122, 66, 42, [[128, '8', 'azulClaro']], { t: 20 }),
        etiqueta(424, 88, '16 = as duas partes iguais', { t: 18, w: 262, fundo: 'coralClaro' }),
        seta(288, 88, 268, 88, { b: 'coral' }),
      ),
      p: [
        'Os 16 são **as duas partes iguais juntas**. Falta repartir: 8 para cada tom. Devolvendo os 10, são **18 quentes e 8 frios**.',
        'Confira: com 16 quentes, os frios seriam 10, e a diferença seria só 6, não 10.',
      ],
    },
    lembre: 'Tire a diferença, reparta o resto e devolva a diferença ao maior.',
    vez: [
      {
        p: 'Juntas, duas turmas plantaram 54 mudas. A turma A plantou 12 a mais que a turma\u00a0B. Quantas mudas cada uma plantou?',
        fig: desenho(
          600,
          82,
          'Barra da turma A: uma parte igual à da turma B, mais um pedaço de 12. Juntas, 54',
          txt(94, 24, 'turma A', { t: 17, a: 'end' }),
          barra(104, 2, 34, [
            [178, '', 'azulClaro'],
            [102, '12', 'amarelo'],
          ]),
          txt(94, 68, 'turma B', { t: 17, a: 'end' }),
          barra(104, 46, 34, [[178, '', 'azulClaro']]),
          txt(420, 48, 'juntas: 54', { t: 18, a: 'start' }),
        ),
        onde: 'A e B:',
        r: '54 − 12 = 42, e 42 ÷ 2 = 21. A turma B plantou **21**, e a turma A, 21 + 12 = **33**.',
      },
      {
        p: 'Um caderno e uma caneta custam, juntos, R$ 18,00. O caderno custa R$ 11,00 a mais que a caneta. Quanto custa a caneta?',
        onde: 'Caneta:',
        r: '18 − 11 = 7, e 7 ÷ 2 = 3,50. A caneta custa **R$ 3,50**, e o caderno, R$ 14,50.',
      },
      {
        p: 'Duas gavetas têm, juntas, 25 camisetas. Uma delas pode ter exatamente 8 a mais que a outra? Explique.',
        linhas: 2,
        r: '**Não.** Tirando a diferença, sobram 25 − 8 = 17 camisetas para repartir em duas partes iguais. Como 17 é ímpar, não dá.',
      },
    ],
    jogo: ['intermediario', 'Somam nove, diferem três'],
  },
]
