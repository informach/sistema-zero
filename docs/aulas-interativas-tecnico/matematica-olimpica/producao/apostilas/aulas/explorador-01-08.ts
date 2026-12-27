import type { AulaDoAluno } from '../modelo'
import {
  bandeira,
  barra,
  barra10,
  bermuda,
  bola,
  cadeado,
  caminho,
  caminhoNaMalha,
  camiseta,
  cartao,
  certo,
  chave,
  circ,
  desenho,
  errado,
  estrela,
  etiqueta,
  lapis,
  malha,
  pessoa,
  placa,
  poli,
  regua,
  repetir,
  ret,
  rosto,
  seta,
  sorvete,
  tabela,
  torres,
  traco,
  txt,
  unidade,
} from '../pecas'
import { emPe } from '../pecas-faisca'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const P = 58
const espacos = (x: number, y: number, n: number) =>
  Array.from(
    { length: n },
    (_, i) =>
      seta(x + i * P + 4, y, x + (i + 1) * P - 4, y, { curva: 16, e: 3 }) +
      circ(x + (i + 0.5) * P, y - 28, 12, { c: 'azul' }) +
      txt(x + (i + 0.5) * P, y - 22, i + 1, { t: 16, c: 'papel' }),
  ).join('')
/** Conta de colar ou figura da fila. */
const figura = (x: number, y: number, f: 'e' | 'c' | 'q' | '?') =>
  f === 'e'
    ? estrela(x, y, 18)
    : f === 'c'
      ? bola(x, y, 14, 'azulClaro')
      : f === 'q'
        ? ret(x - 14, y - 14, 28, 28, { c: 'verdeClaro', b: 'noite', e: 2 })
        : ret(x - 15, y - 15, 30, 30, { b: 'cinza', tracejado: true, e: 2, r: 5 }) +
          txt(x, y + 7, '?', { c: 'cinza' })
const bau = (x: number, y: number) =>
  ret(x - 17, y - 4, 34, 18, { c: 'madeira', b: 'noite', e: 2, r: 2 }) +
  caminho(
    `M${x - 17} ${y - 4} Q${x - 17} ${y - 17} ${x} ${y - 17} Q${x + 17} ${y - 17} ${x + 17} ${y - 4} Z`,
    { c: 'amarelo', b: 'noite', e: 2 },
  ) +
  ret(x - 4, y - 7, 8, 9, { c: 'noite', r: 2 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'Números',
    ideia: 'Cada algarismo vale pela casa em que ele está.',
    partes: [
      {
        t: 'Dez soltas viram um pacote',
        antes: [
          'Dedé tem muitas figurinhas. Contar uma por uma demora. Ele junta 10 e faz um pacote. E 10 pacotes enchem uma caixa de 100.',
          '**Quantas figurinhas há em 1 caixa, 2 pacotes e 4 soltas?**',
        ],
        fig: desenho(
          640,
          220,
          'Uma caixa de cem, dois pacotes de dez e quatro figurinhas soltas, com o número 124 escrito embaixo',
          placa(60, 16, 120),
          txt(120, 162, '1 caixa', { t: 17 }),
          barra10(290, 16, 120),
          barra10(316, 16, 120),
          txt(309, 162, '2 pacotes', { t: 17 }),
          repetir(4, 2, 24, 24, (a, b) => unidade(a, b, 15), 476, 60),
          txt(495, 162, '4 soltas', { t: 17 }),
          ...(
            [
              [120, '1', '100', 'azulClaro'],
              [309, '2', '20', 'verdeClaro'],
              [495, '4', '4', 'amareloClaro'],
            ] as const
          ).map(
            ([x, a, v, c]) =>
              cartao(x - 62, 176, a, { c, w: 48, h: 52 }) +
              txt(x - 4, 210, `vale ${v}`, { a: 'start', t: 17, c: 'cinza' }),
          ),
        ),
        depois: ['Comece pelo maior: 100, 110, 120. Mais as 4 soltas: **124 figurinhas**.'],
      },
      {
        t: 'A casa da esquerda vale mais',
        antes: [
          'Debinha e Dedé jogam cartas. Ganha quem formar o maior número. Os dois tiraram as mesmas cartas: 1, 3 e 6. **Quem ganhou?**',
        ],
        fig: desenho(
          640,
          200,
          'Debinha montou 136 e Dedé montou 631 com as cartas 1, 3 e 6',
          ...['centenas', 'dezenas', 'unidades'].map((s, i) =>
            txt(235 + i * 120, 18, s, { t: 16, c: 'cinza' }),
          ),
          rosto(B, 70, 66, 34, 'coralClaro'),
          ...[1, 3, 6].map((n, i) =>
            cartao(210 + i * 120, 34, n, { c: i ? 'papel' : 'coralClaro', w: 50, h: 62, t: 32 }),
          ),
          txt(560, 76, '136', { t: 30, f: 'titulo' }),
          rosto(D, 70, 152, 34, 'azulClaro'),
          ...[6, 3, 1].map((n, i) =>
            cartao(210 + i * 120, 120, n, { c: i ? 'papel' : 'azulClaro', w: 50, h: 62, t: 32 }),
          ),
          txt(560, 162, '631', { t: 30, f: 'titulo', c: 'azul' }),
        ),
        depois: [
          'Dedé ganhou. A casa da esquerda é a das centenas. Ali o 6 vale 600, e o 1 vale só 100.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o que cada número conta',
      quem: D,
      diz: 'São 4 pacotes de 10 e mais 3 balas soltas. Quatro e três são 7 balas!',
      fig: desenho(
        640,
        130,
        'Quatro pacotes de dez balas e três balas soltas',
        ...[0, 1, 2, 3].map(
          (i) =>
            ret(20 + i * 112, 24, 100, 46, { c: 'papel', b: 'coral', e: 3, r: 10 }) +
            repetir(
              10,
              5,
              18,
              18,
              (a, b) => circ(a, b, 7, { c: 'coralClaro', b: 'noite', e: 1.4 }),
              34 + i * 112,
              38,
            ) +
            txt(70 + i * 112, 98, (i + 1) * 10, { t: 20 }),
        ),
        ...[0, 1, 2].map(
          (i) =>
            circ(490 + i * 46, 47, 9, { c: 'coralClaro', b: 'noite', e: 1.6 }) +
            txt(490 + i * 46, 98, 41 + i, { t: 20, c: 'coral' }),
        ),
      ),
      p: [
        'O 4 conta pacotes de 10. O 3 conta balas soltas. Conte de 10 em 10: 10, 20, 30, 40. Mais 3 soltas: **43 balas**.',
        'Antes de juntar dois números, pergunte: o que cada um conta?',
      ],
    },
    lembre: '10 soltas fazem 1 pacote de 10. E 10 pacotes fazem 1 caixa de 100.',
    vez: [
      {
        p: 'Cada placa vale 100, cada barra vale 10 e cada cubinho vale 1. Que número é este?',
        fig: desenho(
          640,
          84,
          'Duas placas de cem, três barras de dez e cinco cubinhos',
          placa(60, 6, 72),
          placa(146, 6, 72),
          ...[0, 1, 2].map((i) => barra10(270 + i * 18, 6, 72)),
          repetir(5, 3, 24, 24, (a, b) => unidade(a, b, 14), 400, 24),
        ),
        onde: 'O número é',
        r: '235: 200, mais 30, mais 5.',
      },
      {
        p: 'Use as cartas 0, 4 e 5, uma vez cada uma. Qual é o maior número de três algarismos?',
        onde: 'O maior número é',
        r: '540. O 5 vai para as centenas, o 4 para as dezenas e o 0 para as unidades.',
      },
      {
        p: 'Uma caixa tem 6 pacotes de 10 lápis e mais 2 lápis soltos. Quantos lápis são?',
        onde: 'São',
        r: '62 lápis: 60 dos pacotes e mais 2 soltos.',
      },
    ],
  },
  {
    titulo: 'Blocos repetidos e sequências que crescem',
    assunto: 'Padrões',
    ideia: 'Para seguir uma fila, conte os pulos ou ache o pedaço que volta.',
    partes: [
      {
        t: 'Entre os números ficam os saltos',
        antes: [
          'Debinha inventou um jogo. O sapinho pula de 2 em 2 degraus na escada de brinquedo. Ele começa no 1. Depois pula para o 3, o 5 e o 7. **Quantos pulos ele deu?**',
        ],
        fig: desenho(
          640,
          200,
          'Escada de sete degraus com um sapinho no degrau 1 e três pulos: do 1 ao 3, do 3 ao 5 e do 5 ao 7',
          ...Array.from(
            { length: 7 },
            (_, i) =>
              ret(110 + i * 66, 172 - i * 18, 66, 28 + i * 18, {
                c: i % 2 ? 'papel' : 'amareloClaro',
                b: 'noite',
                e: 2,
              }) + txt(143 + i * 66, 194 - i * 18, i + 1, { t: 18 }),
          ),
          rosto(B, 52, 164, 34, 'coralClaro'),
          emPe('clube-sapo', 143, 172, 46),
          ...[0, 1, 2].map(
            (i) =>
              seta(
                (i ? 145 : 168) + i * 132,
                (i ? 164 : 140) - i * 36,
                271 + i * 132,
                128 - i * 36,
                { curva: 26, e: 4 },
              ) +
              circ((i ? 200 : 216) + i * 132, (i ? 104 : 88) - i * 36, 14, { c: 'azul' }) +
              txt((i ? 200 : 216) + i * 132, (i ? 111 : 95) - i * 36, i + 1, { c: 'papel' }),
          ),
        ),
        depois: [
          'O sapinho já estava no degrau 1. Isso não é um pulo. Conte só os pulos: do 1 ao 3, do 3 ao 5 e do 5 ao 7. **São 3 pulos.**',
          'Entre 4 números cabem 3 pulos: sempre um a menos.',
        ],
      },
      {
        t: 'O bloco que volta',
        antes: [
          'Dedé pendura bandeirinhas: vermelha, amarela, azul, vermelha, amarela, azul. **Qual vai ser a cor da bandeirinha 12?**',
        ],
        fig: desenho(
          640,
          150,
          'Doze bandeirinhas numeradas: nove pintadas em blocos de vermelha, amarela e azul, e três ainda sem cor',
          traco(
            [
              [8, 34],
              [632, 34],
            ],
            { e: 3 },
          ),
          ...Array.from(
            { length: 12 },
            (_, i) =>
              bandeira(
                16 + i * 51,
                34,
                i < 9 ? (['coral', 'amarelo', 'azul'] as const)[i % 3]! : null,
                40,
                50,
              ) + txt(36 + i * 51, 106, i + 1, { t: 18, c: i % 3 === 2 ? 'azul' : 'noite' }),
          ),
          txt(36 + 11 * 51, 64, '?', { t: 22 }),
          ...[0, 1, 2].map((i) =>
            chave(20 + i * 153, 154 + i * 153, 116, i ? '' : 'bloco de 3', { t: 16 }),
          ),
        ),
        depois: [
          'O pedaço que volta tem 3 bandeirinhas. A azul fecha cada bloco: 3, 6, 9. Conte de 3 em 3 até o 12. **A bandeirinha 12 é azul**, e você nem precisou pintar todas.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: dois tipos, três no bloco',
      quem: D,
      diz: 'O bloco deste colar tem 2 contas: estrela e bola!',
      fig: desenho(
        640,
        110,
        'Colar com estrela, bola, bola, repetido duas vezes; cada bloco tem três contas',
        traco(
          [
            [60, 34],
            [580, 34],
          ],
          { e: 3, b: 'cinza' },
        ),
        ...(['e', 'c', 'c', 'e', 'c', 'c'] as const).map((f, i) => figura(110 + i * 84, 34, f)),
        chave(80, 308, 60, 'bloco de 3', { t: 16 }),
        chave(332, 560, 60, 'bloco de 3', { t: 16 }),
      ),
      p: [
        'Há 2 tipos de conta, é verdade. Mas o pedaço que volta tem 3: estrela, bola, bola.',
        'Para achar o bloco, procure onde a fila **recomeça igual**.',
      ],
    },
    lembre: 'Quem conta pulos não conta o número de onde saiu.',
    vez: [
      {
        p: 'A fila repete estrela, bola, quadrado. Qual figura fica no lugar 9?',
        fig: desenho(
          640,
          70,
          'Fila com estrela, bola e quadrado repetidos duas vezes e três lugares vazios',
          ...(['e', 'c', 'q', 'e', 'c', 'q', '?', '?', '?'] as const).map(
            (f, i) => figura(50 + i * 66, 22, f) + txt(50 + i * 66, 62, i + 1, { t: 16 }),
          ),
        ),
        onde: 'No lugar 9 fica',
        r: 'O quadrado. Ele fecha cada bloco: fica no 3, no 6 e no 9.',
      },
      {
        p: 'Um sapo está no 4 e pula de 5 em 5: 4, 9, 14, 19. Quantos pulos ele deu?',
        r: '3 pulos. O 4 é onde ele já estava.',
      },
      {
        p: 'As luzinhas repetem verde, verde, rosa. Qual é a cor da luzinha 12? Como você descobriu?',
        linhas: 2,
        r: 'Rosa. A rosa fecha cada bloco de 3: fica no 3, no 6, no 9 e no 12.',
      },
    ],
  },
  {
    titulo: 'Os cubinhos escondidos',
    assunto: 'Formas',
    ideia: 'Num bloco de cubinhos, alguns ficam escondidos. Conte por camadas.',
    partes: [
      {
        t: 'De cima aparece o escondido',
        antes: [
          'Dedé montou um muro com bloquinhos. De frente aparecem 3. **Será que o muro só tem 3?**',
        ],
        fig: desenho(
          640,
          210,
          'O muro visto de frente com três bloquinhos, visto de cima com seis, e com duas camadas e doze bloquinhos',
          malha(20, 128, 3, 1, 44, () => 'azulClaro'),
          txt(86, 212, 'De frente: 3', { t: 18 }),
          malha(224, 84, 3, 2, 44, () => 'azulClaro'),
          txt(290, 212, 'De cima: 6', { t: 18 }),
          torres(
            500,
            78,
            [
              [2, 2, 2],
              [2, 2, 2],
            ],
            38,
          ),
          txt(517, 212, '2 camadas: 12', { t: 18, c: 'azul' }),
        ),
        depois: [
          'De frente só aparece a primeira fila. De cima aparecem as duas filas: 3 e mais 3 são 6.',
          'Dedé põe outra camada igual em cima: 6 embaixo e 6 em cima. **São 12 bloquinhos.**',
        ],
      },
      {
        t: 'Cada torre tem a sua altura',
        antes: [
          'Debinha fez três torres. De cima, elas parecem iguais. **Quantos bloquinhos há nas três torres juntas?**',
        ],
        fig: desenho(
          640,
          210,
          'Três torres vistas de cima, todas iguais, e vistas de frente, com alturas dois, três e quatro',
          ...[0, 1, 2].map((i) =>
            ret(40 + i * 62, 120, 42, 42, { c: 'coralClaro', b: 'noite', e: 2 }),
          ),
          txt(125, 202, 'De cima', { t: 18 }),
          ...[2, 3, 4].map(
            (n, i) =>
              repetir(
                n,
                1,
                0,
                -42,
                (a, b) => ret(a, b, 42, 42, { c: 'coralClaro', b: 'noite', e: 2 }),
                350 + i * 84,
                134,
              ) + txt(371 + i * 84, 202, n, { t: 22, c: 'azul' }),
          ),
          traco(
            [
              [330, 177],
              [580, 177],
            ],
            { e: 3 },
          ),
        ),
        depois: [
          'De cima só aparece o topo. De frente aparece a altura de cada uma. Conte cada torre e junte: 2 + 3 = 5, e 5 + 4 = 9. **São 9 bloquinhos.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o cubinho escondido',
      quem: D,
      diz: 'Eu contei os bloquinhos deste cubo e deu 7!',
      fig: desenho(
        640,
        150,
        'Cubo de duas camadas de quatro bloquinhos e as duas camadas separadas',
        torres(
          120,
          60,
          [
            [2, 2],
            [2, 2],
          ],
          36,
        ),
        seta(210, 76, 270, 76, { e: 4 }),
        torres(
          360,
          64,
          [
            [1, 1],
            [1, 1],
          ],
          30,
        ),
        txt(360, 132, '4 em cima', { t: 17 }),
        torres(
          530,
          64,
          [
            [1, 1],
            [1, 1],
          ],
          30,
        ),
        txt(530, 132, '4 embaixo', { t: 17 }),
      ),
      p: [
        'Dedé contou só o que aparece. Um bloquinho está escondido lá atrás, embaixo. Conte por camadas: 4 em cima e 4 embaixo. **São 8.**',
      ],
    },
    lembre: 'Contando por camadas, nenhum cubinho escondido fica de fora.',
    vez: [
      {
        p: 'Este bloco tem 2 camadas iguais. Em cada camada há 2 filas de 4 cubinhos. Quantos cubinhos ele tem?',
        fig: desenho(
          640,
          130,
          'Bloco com duas camadas de duas filas de quatro cubinhos',
          torres(
            300,
            52,
            [
              [2, 2, 2, 2],
              [2, 2, 2, 2],
            ],
            17,
          ),
        ),
        onde: 'O bloco tem',
        r: '16 cubinhos: 8 em cada camada, e 8 + 8 = 16.',
      },
      {
        p: 'Três torres têm 4, 5 e 6 cubinhos de altura. Quantos cubinhos são?',
        r: '15 cubinhos: 4 + 5 = 9, e 9 + 6 = 15.',
      },
      {
        p: 'Quais destas figuras são quadrados? Escreva as letras.',
        fig: desenho(
          640,
          92,
          'Cinco figuras: A, quadrado; B, quadrado de ponta; C, retângulo; D, quadrado pequeno; E, triângulo',
          ret(38, 6, 38, 38, { c: 'azulClaro', b: 'noite', e: 2 }),
          poli(
            [
              [180, 0],
              [205, 25],
              [180, 50],
              [155, 25],
            ],
            { c: 'azulClaro', b: 'noite', e: 2 },
          ),
          ret(276, 11, 62, 28, { c: 'azulClaro', b: 'noite', e: 2 }),
          ret(424, 13, 24, 24, { c: 'azulClaro', b: 'noite', e: 2 }),
          poli(
            [
              [532, 45],
              [576, 45],
              [554, 5],
            ],
            { c: 'azulClaro', b: 'noite', e: 2 },
          ),
          ...(
            [
              [92, 'A'],
              [220, 'B'],
              [354, 'C'],
              [464, 'D'],
              [592, 'E'],
            ] as const
          ).map(([x, s]) => txt(x, 32, s, { t: 19 })),
        ),
        onde: 'São quadrados:',
        r: 'A, B e D. Virar ou diminuir não muda: são 4 lados iguais e 4 cantos retos.',
      },
    ],
  },
  {
    titulo: 'O pedaço que falta',
    assunto: 'Problemas',
    ideia: 'Um desenho de barras mostra o que falta e o que é igual.',
    partes: [
      {
        t: 'O pedaço que falta',
        antes: [
          'Debinha ganhou 9 adesivos para o álbum. Ela já colou 6. **Quantos faltam colar?**',
        ],
        fig: desenho(
          640,
          190,
          'Duas barras alinhadas: a de cima com 9 adesivos e a de baixo com 6 e um pedaço vazio de 3',
          txt(26, 26, 'Todos: 9', { a: 'start' }),
          malha(26, 36, 9, 1, 62, () => 'amareloClaro'),
          txt(26, 130, 'Já colou: 6', { a: 'start' }),
          malha(26, 140, 6, 1, 62, () => 'verdeClaro'),
          ret(398, 140, 186, 62, { b: 'coral', e: 3, tracejado: true }),
          ...[7, 8, 9].map((n, i) => txt(429 + i * 62, 180, n, { t: 22, c: 'coral' })),
        ),
        depois: [
          'As duas barras começam no mesmo lugar. O pedaço vazio é o que falta. Conte do 6 até o 9: 7, 8, 9. **Faltam 3 adesivos.**',
        ],
      },
      {
        t: 'Partes iguais e as soltas',
        antes: [
          'Dedé tem 2 potes iguais de bolinhas e mais 3 bolinhas soltas. Ao todo, são 13. **Quantas bolinhas há em cada pote?**',
        ],
        fig: desenho(
          640,
          180,
          'Barra de 13 bolinhas em cima de uma barra com dois potes iguais e 3 soltas',
          barra(20, 16, 56, [[598, '13 bolinhas', 'azulClaro']], { t: 21 }),
          barra(
            20,
            92,
            56,
            [
              [230, '1 pote', 'verdeClaro'],
              [230, '1 pote', 'verdeClaro'],
              [138, '3 soltas', 'amareloClaro'],
            ],
            { t: 20 },
          ),
          chave(24, 476, 154, '13 − 3 = 10', { c: 'verde', t: 19 }),
        ),
        depois: [
          'Tire as 3 soltas: 13 − 3 = 10. Agora reparta 10 em dois potes iguais: 5 e 5. **Cada pote tem 5 bolinhas.**',
          'Confira: 5 + 5 + 3 = 13.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o desenho que não mostra',
      quem: D,
      diz: 'Debinha tem 3 figurinhas a mais que eu. Desenhei duas barras iguais, com estrelinhas!',
      fig: desenho(
        640,
        130,
        'À esquerda, duas barras iguais, com um xis; à direita, a barra de Debinha com 3 a mais, com um visto',
        ...[14, 66].map(
          (y) =>
            ret(20, y, 200, 36, { c: 'amareloClaro', b: 'noite', e: 2 }) +
            estrela(70, y + 18, 11) +
            estrela(120, y + 18, 11) +
            estrela(170, y + 18, 11),
        ),
        errado(250, 58, 16),
        txt(382, 38, 'Debinha', { a: 'end', t: 17 }),
        txt(382, 90, 'Dedé', { a: 'end', t: 17 }),
        barra(
          392,
          14,
          36,
          [
            [140, '', 'coralClaro'],
            [54, '+3', 'coral'],
          ],
          { t: 18, c: 'papel' },
        ),
        barra(392, 66, 36, [[140, '', 'azulClaro']]),
        certo(616, 58, 16),
      ),
      p: [
        'Barras iguais dizem que os dois têm o mesmo tanto. A de Debinha precisa ser mais comprida, com um pedaço de 3 a mais.',
        'O desenho de matemática não precisa ser bonito. Ele precisa mostrar o que importa.',
      ],
    },
    lembre: 'Comece as barras no mesmo lugar. O que passa ou o que falta é a diferença.',
    vez: [
      {
        p: 'Qual número completa a barra de baixo?',
        fig: desenho(
          640,
          88,
          'Barra de 10 em cima e, embaixo, barra de 6 com um pedaço vazio',
          barra(20, 4, 36, [[600, '10', 'azulClaro']], { t: 20 }),
          barra(20, 48, 36, [[360, '6', 'verdeClaro']], { t: 20 }),
          ret(380, 48, 240, 36, { b: 'coral', e: 2.5, tracejado: true }),
          txt(500, 73, '?', { t: 20, c: 'coral' }),
        ),
        onde: 'Falta',
        r: '4, porque 6 + 4 = 10.',
      },
      {
        p: 'Dois potes iguais de tampinhas e mais 4 tampinhas soltas dão 12. Quantas tampinhas há em cada pote? Desenhe as barras aqui.',
        onde: 'Cada pote tem',
        r: '4 tampinhas. 12 − 4 = 8, e 8 repartido em 2 potes dá 4 em cada um.',
      },
      {
        p: 'Dedé tem 7 figurinhas. Debinha tem 2 a mais que ele. Quantas Debinha tem?',
        onde: 'Debinha tem',
        r: '9 figurinhas: 7 + 2 = 9.',
      },
    ],
  },
  {
    titulo: 'O que uma medida realmente conta',
    assunto: 'Medidas',
    ideia: 'Medir é contar quantas vezes a unidade cabe, do começo até o fim.',
    partes: [
      {
        t: 'Conte os espaços, não o número do fim',
        antes: [
          'A régua de Dedé quebrou bem no começo. Agora ela começa no 2. O lápis vai do 2 até o 7. **Quanto mede o lápis?**',
        ],
        fig: desenho(
          640,
          190,
          'Régua quebrada que começa no 2, com um lápis do 2 até o 7 e os cinco espaços numerados',
          espacos(90, 66, 5),
          lapis(90, 90 + 5 * P, 80, 26),
          regua(90, 114, 2, 11, P, { quebrada: true, t: 19 }),
        ),
        depois: [
          'O 7 mostra onde o lápis termina. Ele não diz o tamanho.',
          'Conte os espaços entre o começo e o fim: 1, 2, 3, 4, 5. **O lápis mede 5 cm.**',
        ],
      },
      {
        t: 'Mesma unidade para comparar',
        antes: [
          'A corda de Debinha tem 2 metros. A de Dedé tem 150 centímetros. **Qual corda é mais comprida?**',
        ],
        fig: desenho(
          640,
          190,
          'Duas barras alinhadas: a de Debinha com 200 centímetros e a de Dedé com 150 centímetros',
          rosto(B, 40, 42, 32, 'coralClaro'),
          txt(86, 26, 'Debinha: 2 metros', { a: 'start' }),
          barra(86, 36, 38, [
            [260, '100 cm', 'coralClaro'],
            [260, '100 cm', 'coralClaro'],
          ]),
          rosto(D, 40, 130, 32, 'azulClaro'),
          txt(86, 114, 'Dedé: 150 centímetros', { a: 'start' }),
          barra(86, 124, 38, [
            [260, '100 cm', 'azulClaro'],
            [130, '50 cm', 'azulClaro'],
          ]),
          ret(476, 124, 130, 38, { b: 'coral', tracejado: true, e: 2 }),
          txt(541, 149, 'faltam 50 cm', { c: 'coral', t: 16 }),
        ),
        depois: [
          'O número 150 é maior que 2, mas as unidades são diferentes. **1 metro são 100 centímetros.** Então 2 metros são 200 centímetros.',
          '200 é mais que 150. A corda de Debinha é a mais comprida.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a mesa não cresceu',
      quem: D,
      diz: 'Eu contei 6 palmos. Helena contou 4. A mesa ficou maior quando eu medi!',
      fig: desenho(
        640,
        130,
        'A mesma mesa medida com 6 palmos de Dedé e com 4 palmos de Helena',
        txt(150, 34, 'Palmos de Dedé', { a: 'end', t: 16 }),
        barra(
          165,
          12,
          34,
          Array.from(
            { length: 6 },
            (_, i) => [74, String(i + 1), 'azulClaro'] as [number, string, 'azulClaro'],
          ),
        ),
        txt(150, 80, 'Palmos de Helena', { a: 'end', t: 16 }),
        barra(
          165,
          58,
          34,
          Array.from(
            { length: 4 },
            (_, i) => [111, String(i + 1), 'amareloClaro'] as [number, string, 'amareloClaro'],
          ),
        ),
        traco(
          [
            [185, 110],
            [185, 130],
          ],
          { e: 9, b: 'madeira' },
        ),
        traco(
          [
            [590, 110],
            [590, 130],
          ],
          { e: 9, b: 'madeira' },
        ),
        ret(155, 98, 464, 14, { c: 'madeira', b: 'noite', e: 2, r: 4 }),
      ),
      p: [
        'A mesa é a mesma. A mão de Dedé é menor, por isso cabem mais palmos dele. Mudou a unidade, mudou o número. O tamanho da mesa não mudou.',
      ],
    },
    lembre: 'Olhe o começo e o fim. E só compare medidas que estão na mesma unidade.',
    vez: [
      {
        p: 'Esta fita começa no 3 e termina no 9. Quanto ela mede?',
        fig: desenho(
          640,
          92,
          'Régua do 0 ao 10 com uma fita do 3 até o 9',
          ret(50 + 3 * 54, 8, 6 * 54, 22, { c: 'roxoClaro', b: 'noite', e: 2 }),
          regua(50, 34, 0, 10, 54, { t: 18 }),
        ),
        onde: 'A fita mede',
        r: '6 cm. Do 3 até o 9 são 6 espaços.',
      },
      {
        p: 'Uma fita mede 4 metros. Outra mede 435 centímetros. Qual é a mais comprida? Quantos centímetros a mais?',
        linhas: 2,
        r: '4 metros são 400 cm. A de 435 cm é a mais comprida, com 35 cm a mais.',
      },
      {
        p: 'Debinha mediu a mesma mesa e contou 7 palmos dela. Dedé contou 6. De quem é a mão menor?',
        r: 'De Debinha. Quanto menor a mão, mais palmos cabem na mesa.',
      },
    ],
  },
  {
    titulo: 'Localizar, girar e mudar de perspectiva',
    assunto: 'Caminhos',
    ideia: 'Para explicar um caminho, conte os passos e combine de quem é a direita.',
    partes: [
      {
        t: 'Passo a passo até o tesouro',
        antes: [
          'Dedé escondeu um baú no quintal e desenhou um mapa. O caminho vai 3 quadradinhos para a direita e 2 para cima. **Quantos passos ele dá?**',
        ],
        fig: desenho(
          640,
          220,
          'Malha com Dedé no canto, o baú e um caminho de três passos para a direita e dois para cima',
          malha(130, 10, 7, 4, 50, (c, r) => (c === 1 && r === 3 ? 'linha' : null)),
          rosto(D, 205, 185, 18, 'azulClaro'),
          bau(355, 82),
          caminhoNaMalha(130, 10, 50, [
            [1, 3],
            [2, 3],
            [3, 3],
            [4, 3],
            [4, 2],
            [4, 1],
          ]),
        ),
        depois: [
          'Um passo é ir de um quadradinho para o vizinho. Para a direita: 1, 2, 3. Para cima: 4, 5. **São 5 passos.** O quadradinho de onde ele saiu não conta.',
        ],
      },
      {
        t: 'A direita de quem está de frente',
        antes: [
          'Debinha dança de frente para nós. A música diz: “Levanta a mão direita!” Ela levanta a mão que está do nosso lado esquerdo. **Ela errou?**',
        ],
        fig: desenho(
          640,
          230,
          'Debinha de frente: a mão direita dela fica do nosso lado esquerdo, e a mão esquerda dela, do nosso lado direito',
          pessoa(B, 320, 0, 236),
          etiqueta(128, 60, 'nosso lado esquerdo', { t: 17, w: 210 }),
          etiqueta(512, 60, 'nosso lado direito', { t: 17, w: 210 }),
          txt(136, 112, 'mão direita dela:', { c: 'coral', t: 19 }),
          txt(136, 136, 'é esta que sobe', { c: 'coral', t: 19 }),
          seta(276, 140, 268, 60, { b: 'coral', e: 5 }),
          txt(504, 122, 'mão esquerda dela', { c: 'verde', t: 19 }),
          seta(412, 118, 358, 134, { b: 'verde', e: 4 }),
        ),
        depois: [
          'Ela não errou. Ela está de frente para nós, então a direita dela fica do lado contrário da nossa.',
          'Para achar a direita de alguém, imagine você no lugar dessa pessoa, olhando para onde ela olha.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a direita de quem?',
      quem: D,
      diz: 'Debinha, vira para a direita! Ué, ela foi para o lado da árvore, e eu queria o escorregador!',
      fig: desenho(
        640,
        160,
        'Vista de cima: Dedé e Debinha frente a frente; a direita de Dedé aponta para o escorregador e a de Debinha, para a árvore',
        rosto(B, 320, 34, 28, 'coralClaro'),
        rosto(D, 320, 126, 28, 'azulClaro'),
        seta(286, 34, 196, 34, { b: 'coral', e: 5 }),
        txt(242, 20, 'direita dela', { t: 16, c: 'coral' }),
        seta(354, 126, 444, 126, { e: 5 }),
        txt(400, 152, 'direita dele', { t: 16, c: 'azul' }),
        circ(110, 66, 38, { c: 'verdeClaro', b: 'verde', e: 3 }),
        ret(103, 100, 14, 34, { c: 'madeira', b: 'noite', e: 2 }),
        txt(110, 156, 'árvore', { t: 16 }),
        traco(
          [
            [500, 130],
            [500, 60],
            [524, 60],
          ],
          { e: 5 },
        ),
        caminho('M524 60 Q548 64 560 108 Q566 130 596 130', { b: 'coral', e: 9 }),
        txt(548, 156, 'escorregador', { t: 16 }),
      ),
      p: [
        'Dedé usou a direita dele. Debinha usou a direita dela. Os dois estão de frente um para o outro, por isso foram para lados contrários.',
      ],
    },
    lembre: 'Conte um passo por quadradinho. E, antes de virar, combine: direita de quem?',
    vez: [
      {
        p: 'Do portão até a árvore são 4 quadradinhos para a direita e 2 para cima. Desenhe o caminho. Quantos passos ele tem?',
        fig: desenho(
          640,
          126,
          'Malha com o portão no canto de baixo e a árvore quatro quadradinhos à direita e dois acima',
          malha(180, 2, 7, 3, 30),
          etiqueta(195, 77, 'P', { w: 22, t: 15 }),
          circ(315, 14, 9, { c: 'verdeClaro', b: 'verde', e: 2.5 }),
          ret(312.5, 21, 5, 9, { c: 'madeira' }),
          txt(166, 83, 'portão', { t: 17, a: 'end' }),
          txt(404, 23, 'árvore', { t: 17, a: 'start' }),
        ),
        onde: 'O caminho tem',
        r: '6 passos: 4 para a direita e mais 2 para cima.',
      },
      {
        p: 'Dedé, de frente para você, levanta a mão esquerda dele. De que lado você vê essa mão?',
        r: 'Do seu lado direito. Ele está de frente, então os lados ficam trocados.',
      },
      {
        p: 'Um robô anda 2 passos para a frente, vira para a direita e anda mais 3 passos. Quantos passos ele andou?',
        r: '5 passos. Virar não é um passo.',
      },
    ],
  },
  {
    titulo: 'Contar com organização',
    assunto: 'Combinações',
    ideia: 'Escolha uma coisa e combine com todas as outras. Só depois troque.',
    partes: [
      {
        t: 'Um sabor de cada vez',
        antes: [
          'Na sorveteria há 2 sabores, morango e chocolate, e 3 coberturas: granulado, calda e confete. **Quantos sorvetes diferentes dá para pedir, com 1 sabor e 1 cobertura?**',
        ],
        fig: desenho(
          640,
          230,
          'Tabela com os sabores nas linhas e as coberturas nas colunas: seis sorvetes numerados',
          ret(170, 34, 420, 92, { c: 'coralClaro', op: 0.5 }),
          ret(170, 130, 420, 92, { c: 'madeiraClara', op: 0.6 }),
          ...(['granulado', 'calda', 'confete'] as const).flatMap((k, c) => [
            txt(240 + c * 140, 24, k, { t: 18 }),
            sorvete(232 + c * 140, 58, '#f58aa0', k),
            sorvete(232 + c * 140, 154, '#9a5a2c', k),
            txt(276 + c * 140, 90, c + 1, { t: 20, c: 'azul' }),
            txt(276 + c * 140, 186, c + 4, { t: 20, c: 'azul' }),
          ]),
          txt(156, 88, 'morango', { a: 'end', t: 18 }),
          txt(156, 184, 'chocolate', { a: 'end', t: 18 }),
        ),
        depois: [
          'Comece pelo morango: 3 sorvetes. Depois o chocolate: mais 3. **São 6 sorvetes.** Cada sabor ganha uma linha, e nenhum sorvete fica esquecido.',
        ],
      },
      {
        t: 'A combinação que não vale',
        antes: [
          'Dedé vai montar lanches com 3 pães e 3 recheios. Ele não gosta de pão doce com presunto. **Quantos lanches ele pode montar?**',
        ],
        fig: desenho(
          640,
          200,
          'Tabela de três pães por três recheios, com um cadeado na casa do pão doce com presunto',
          ...['queijo', 'presunto', 'banana'].map((s, i) => txt(280 + i * 120, 24, s, { t: 18 })),
          ...['pão francês', 'pão de forma', 'pão doce'].map((s, i) =>
            txt(206, 64 + i * 52, s, { a: 'end', t: 18 }),
          ),
          ...[0, 1, 2].flatMap((l) =>
            [0, 1, 2].map((c) => {
              const nao = l === 2 && c === 1
              return (
                ret(220 + c * 120, 34 + l * 52, 120, 52, {
                  c: nao ? 'linha' : 'papel',
                  b: 'cinza',
                  e: 1.6,
                }) +
                (nao ? cadeado(280 + c * 120, 60 + l * 52) : certo(280 + c * 120, 60 + l * 52, 14))
              )
            }),
          ),
        ),
        depois: [
          'Monte a tabela toda: 3, 6, 9 casas. Tire só a casa que não vale: 9 − 1 = 8. **São 8 lanches.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: somar peças não conta roupas',
      quem: D,
      diz: 'Tenho 3 camisetas e 2 bermudas. Dá para montar 5 roupas diferentes!',
      fig: desenho(
        640,
        170,
        'Três camisetas, cada uma combinada com duas bermudas: seis roupas',
        ...(['coral', 'azul', 'amarelo'] as const).map((c, i) => {
          const x = 20 + i * 208
          return (
            ret(x, 6, 190, 126, { c: 'papel', b: 'linha', e: 2, r: 10 }) +
            camiseta(x + 50, 40, c, 0.95) +
            bermuda(x + 50, 92, 'verde', 0.95) +
            camiseta(x + 140, 40, c, 0.95) +
            bermuda(x + 140, 92, 'roxo', 0.95) +
            txt(x + 95, 160, (i + 1) * 2, { t: 22, c: 'azul' })
          )
        }),
      ),
      p: [
        'Somar conta as peças, e não as roupas montadas. Cada camiseta pode ir com cada bermuda: 2 roupas para cada camiseta. Conte: 2, 4, 6. **São 6 roupas.**',
      ],
    },
    lembre: 'Quando cada coisa combina com cada outra, monte a tabela e conte as casas.',
    vez: [
      {
        p: 'Cada lanche tem 1 comida e 1 bebida. Faça um X em cada casa. Quantos lanches diferentes dá para montar?',
        fig: desenho(
          640,
          104,
          'Tabela vazia com bolo e torta nas linhas e quatro bebidas nas colunas',
          tabela(
            60,
            2,
            [100, 105, 105, 105, 105],
            [
              ['', 'suco', 'leite', 'água', 'chá'],
              ['bolo', '', '', '', ''],
              ['torta', '', '', '', ''],
            ],
            { h: 34, t: 17 },
          ),
        ),
        onde: 'Dá para montar',
        r: '8 lanches: 2 linhas de 4 casas.',
      },
      {
        p: 'Há 4 símbolos e 4 molduras. Só um par não pode. Quantos pares dá?',
        r: '15 pares. A tabela tem 4 linhas de 4, que são 16 casas. Tire a que não pode.',
      },
      {
        p: 'Debinha tem 4 camisetas e 3 saias. Quantas roupas dá para montar?',
        r: '12 roupas: 3 para cada camiseta. Conte 3, 6, 9, 12.',
      },
    ],
  },
  {
    titulo: 'Ler dados antes de calcular',
    assunto: 'Tabelas e gráficos',
    ideia: 'Leia o nome antes de contar. Ele diz o que cada barra conta.',
    partes: [
      {
        t: 'O nome diz o que a barra conta',
        antes: [
          'Debinha perguntou na família: qual é o seu bicho favorito? Cada quadradinho é uma pessoa. **Quantas pessoas responderam?**',
        ],
        fig: desenho(
          640,
          210,
          'Gráfico de quadradinhos: cachorro com quatro, gato com dois e peixe com um',
          ...(
            [
              ['cachorro', 4, 'azulClaro'],
              ['gato', 2, 'coralClaro'],
              ['peixe', 1, 'verdeClaro'],
            ] as const
          ).map(
            ([s, n, c], i) =>
              repetir(
                n,
                1,
                0,
                -42,
                (a, b) => ret(a, b, 70, 42, { c, b: 'noite', e: 2 }),
                135 + i * 150,
                134,
              ) +
              txt(170 + i * 150, 202, s, { t: 19 }) +
              txt(170 + i * 150, 126 - (n - 1) * 42, n, { t: 21, c: 'azul' }),
          ),
          traco(
            [
              [100, 177],
              [540, 177],
            ],
            { e: 3 },
          ),
        ),
        depois: [
          'Leia o nome de cada barra. Cada uma conta um bicho diferente, então junte as três: 4 + 2 = 6, e 6 + 1 = 7. **Responderam 7 pessoas.**',
        ],
      },
      {
        t: 'Só muda a barra que mudou',
        antes: [
          'A vovó chegou para o almoço e também respondeu. O bicho favorito dela é o gato. **Qual barra vai mudar?**',
        ],
        fig: desenho(
          640,
          210,
          'O mesmo gráfico, agora com três quadradinhos na barra do gato; o quadradinho novo está em destaque',
          ...(
            [
              ['cachorro', 4, 'azulClaro'],
              ['gato', 2, 'coralClaro'],
              ['peixe', 1, 'verdeClaro'],
            ] as const
          ).map(
            ([s, n, c], i) =>
              repetir(
                n,
                1,
                0,
                -42,
                (a, b) => ret(a, b, 70, 42, { c, b: 'noite', e: 2 }),
                135 + i * 150,
                134,
              ) + txt(170 + i * 150, 202, s, { t: 19 }),
          ),
          ret(285, 50, 70, 42, { c: 'amarelo', b: 'noite', e: 3 }),
          txt(320, 78, 'vovó', { t: 17 }),
          seta(430, 40, 366, 64, { e: 4 }),
          txt(440, 40, '1 pessoa a mais', { a: 'start', t: 18, c: 'azul' }),
          traco(
            [
              [100, 177],
              [540, 177],
            ],
            { e: 3 },
          ),
        ),
        depois: [
          'Só a barra do gato ganha um quadradinho. As outras ficam iguais, porque ninguém novo escolheu esses bichos. O total passa de 7 para **8**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: contar duas vezes',
      quem: D,
      diz: 'Cinco, mais três, mais oito: dezesseis frutas!',
      fig: desenho(
        640,
        130,
        'Tabela da banca: maçãs, 5; bananas, 3; todas as frutas, 8',
        tabela(
          130,
          4,
          [250, 120],
          [
            ['Fruta', 'Quantas'],
            ['maçãs', 5],
            ['bananas', 3],
            ['todas as frutas', 8],
          ],
          { h: 31, t: 18, marca: (l) => (l === 3 ? 'amareloClaro' : null) },
        ),
        seta(560, 52, 514, 108, { b: 'coral', curva: 0, e: 4 }),
        txt(566, 44, '5 + 3', { a: 'start', t: 19, c: 'coral' }),
      ),
      p: [
        'A linha “todas as frutas” já junta as maçãs e as bananas. Dedé contou cada fruta duas vezes. A banca tem **8 frutas**.',
      ],
    },
    lembre: 'Antes de somar, leia o nome de cada linha e de cada barra.',
    vez: [
      {
        p: 'Quantas frutas este gráfico conta ao todo? Qual é a fruta que mais aparece?',
        fig: desenho(
          640,
          150,
          'Gráfico de quadradinhos: maçã com três, banana com cinco e uva com duas',
          ...(
            [
              ['maçã', 3, 'coralClaro'],
              ['banana', 5, 'amareloClaro'],
              ['uva', 2, 'roxoClaro'],
            ] as const
          ).map(
            ([s, n, c], i) =>
              repetir(
                n,
                1,
                0,
                -23,
                (a, b) => ret(a, b, 60, 23, { c, b: 'noite', e: 1.8 }),
                150 + i * 140,
                100,
              ) + txt(180 + i * 140, 144, s, { t: 17 }),
          ),
          traco(
            [
              [120, 124],
              [520, 124],
            ],
            { e: 3 },
          ),
        ),
        r: '10 frutas: 3 + 5 + 2. A que mais aparece é a banana.',
      },
      {
        p: 'Numa pesquisa, 4 pessoas escolheram cachorro, 6 escolheram gato e 3 escolheram peixe. Quantas pessoas responderam?',
        r: '13 pessoas: 4 + 6 = 10, e 10 + 3 = 13.',
      },
      {
        p: 'Uma lista diz: carrinhos, 6; bonecos, 4; todos os brinquedos, 10. Quantos brinquedos há?',
        r: '10 brinquedos. A última linha já junta os carrinhos e os bonecos.',
      },
    ],
  },
]
