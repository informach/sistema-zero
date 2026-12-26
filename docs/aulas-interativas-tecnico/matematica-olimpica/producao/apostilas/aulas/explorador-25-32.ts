import type { AulaDoAluno } from '../modelo'
import {
  barra,
  bola,
  boneco,
  caminho,
  certo,
  circ,
  desenho,
  errado,
  grupo,
  linhas,
  malha,
  poli,
  pote,
  relogio,
  ret,
  rosto,
  saco,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'

const D = 'dede-crianca' as const
const B = 'debinha-crianca' as const
const LARANJA = '#ff9b42'
const N = { b: 'noite', e: 2 } as const
// Os sólidos, apoiados em y (a base) e centrados em px.
const esfera = (px: number, y: number, r = 34) =>
  circ(px, y - r, r, { c: 'azulClaro', ...N }) +
  caminho(`M${px - r} ${y - r} Q${px} ${y - r + 18} ${px + r} ${y - r}`, { b: 'azul', e: 1.6 })
const cilindro = (px: number, y: number, r = 28, h = 62) =>
  caminho(`M${px - r} ${y - h} V${y - 8} Q${px} ${y + 10} ${px + r} ${y - 8} V${y - h}`, {
    c: 'verdeClaro',
    ...N,
  }) +
  `<ellipse cx="${px}" cy="${y - h}" rx="${r}" ry="9" fill="#eafaf1" stroke="#0f1a33" stroke-width="2"/>`
const cone = (px: number, y: number, r = 30, h = 72) =>
  caminho(`M${px} ${y - h} L${px + r} ${y - 8} Q${px} ${y + 10} ${px - r} ${y - 8} Z`, {
    c: 'coralClaro',
    ...N,
  }) + caminho(`M${px - r} ${y - 8} Q${px} ${y - 24} ${px + r} ${y - 8}`, { b: 'coral', e: 1.6 })
const bloco3d = (px: number, y: number, w = 58, h = 40, p = 20) =>
  poli(
    [
      [px - w / 2 - p / 2, y - h],
      [px - w / 2 + p / 2, y - h - p * 0.8],
      [px + w / 2 + p / 2, y - h - p * 0.8],
      [px + w / 2 - p / 2, y - h],
    ],
    { c: '#fff6db', ...N },
  ) +
  poli(
    [
      [px + w / 2 - p / 2, y - h],
      [px + w / 2 + p / 2, y - h - p * 0.8],
      [px + w / 2 + p / 2, y - p * 0.8],
      [px + w / 2 - p / 2, y],
    ],
    { c: '#f3cf74', ...N },
  ) +
  ret(px - w / 2 - p / 2, y - h, w, h, { c: 'amareloClaro', ...N })
const piramide = (px: number, y: number, w = 64, h = 70) =>
  poli(
    [
      [px - w / 2, y - 6],
      [px + w * 0.16, y],
      [px, y - h],
    ],
    { c: 'roxoClaro', ...N },
  ) +
  poli(
    [
      [px + w * 0.16, y],
      [px + w / 2, y - 18],
      [px, y - h],
    ],
    { c: '#c5a9ee', ...N },
  )
const cruz = (px: number, py: number, l = 26, num = false) =>
  (
    [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 2],
    ] as const
  )
    .map(
      ([c, r], i) =>
        ret(px + c * l, py + r * l, l, l, { c: 'amareloClaro', ...N }) +
        (num ? txt(px + (c + 0.5) * l, py + (r + 0.5) * l + 6, i + 1, { t: 16 }) : ''),
    )
    .join('')
const estrelaAberta = (px: number, py: number, l = 40) => {
  const a = px - l / 2,
    b = px + l / 2,
    c = py - l / 2,
    d = py + l / 2,
    h = l * 0.85
  return (
    ret(a, c, l, l, { c: 'roxoClaro', ...N }) +
    poli(
      [
        [a, c],
        [b, c],
        [px, c - h],
      ],
      { c: 'papel', ...N },
    ) +
    poli(
      [
        [a, d],
        [b, d],
        [px, d + h],
      ],
      { c: 'papel', ...N },
    ) +
    poli(
      [
        [a, c],
        [a, d],
        [a - h, py],
      ],
      { c: 'papel', ...N },
    ) +
    poli(
      [
        [b, c],
        [b, d],
        [b + h, py],
      ],
      { c: 'papel', ...N },
    )
  )
}
/** Figura desenhada sobre a malha: os cantos em casas, com a malha por baixo. */
const naMalha = (
  px: number,
  py: number,
  cols: number,
  lins: number,
  l: number,
  figs: [[number, number][], string][],
) =>
  malha(px, py, cols, lins, l) +
  figs
    .map(([p, c]) =>
      poli(
        p.map(([a, b]) => [px + a * l, py + b * l]),
        { c, b: 'noite', e: 2.4, op: 0.9 },
      ),
    )
    .join('')
const jarra = (px: number, y: number, nivel: number, h = 130) =>
  ret(px - 44, y - h * nivel * 0.86, 88, h * nivel * 0.86, { c: '#9fd0f5' }) +
  caminho(
    `M${px - 46} ${y - h} V${y - 8} Q${px - 46} ${y} ${px - 36} ${y} H${px + 36} Q${px + 46} ${y} ${px + 46} ${y - 8} V${y - h}`,
    { b: 'noite', e: 3 },
  ) +
  caminho(`M${px + 46} ${y - h * 0.8} Q${px + 76} ${y - h * 0.5} ${px + 46} ${y - h * 0.25}`, {
    b: 'noite',
    e: 3,
  }) +
  traco(
    [
      [px - 46, y - h * 0.86],
      [px - 22, y - h * 0.86],
    ],
    { b: 'coral', e: 3 },
  )
const copo = (px: number, y: number, s: string, h = 48) =>
  poli(
    [
      [px - 20, y - h],
      [px + 20, y - h],
      [px + 15, y],
      [px - 15, y],
    ],
    { c: '#d8ecfb', ...N },
  ) + txt(px, y - h / 2 + 5, s, { t: 14 })
/** Colunas de quadradinhos; `extra` pinta os de cima da primeira coluna. */
const colunas = (
  px: number,
  base: number,
  l: number,
  passo: number,
  dados: [string, number, string][],
  pinta: (c: number, k: number) => string | null = () => null,
  larg = 1.6,
) =>
  dados
    .map(
      ([s, n, c], i) =>
        Array.from({ length: n }, (_, k) =>
          ret(px + i * passo, base - (k + 1) * l, l * larg, l, {
            c: pinta(i, k) ?? c,
            b: 'noite',
            e: 1.8,
          }),
        ).join('') + txt(px + i * passo + (l * larg) / 2, base + 24, s, { t: 17 }),
    )
    .join('') +
  traco(
    [
      [px - 20, base],
      [px + (dados.length - 1) * passo + l * larg + 20, base],
    ],
    { e: 3 },
  )
const boneca = (px: number, py: number, c = 'azulClaro') => boneco(px, py, 58, c)
const placaDePote = (px: number, y: number, c: string, nome: string, ls: string[]) =>
  pote(px - 42, y, 84, 70, c) +
  txt(px, y + 42, nome, { t: 17, c: c === 'amarelo' ? 'noite' : 'papel' }) +
  ret(px - 88, y + 82, 176, 50, { c: 'papel', ...N, r: 6 }) +
  linhas(px, y + 102, ls, { t: 16, p: 700 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Sólidos e a caixa aberta',
    assunto: 'Formas',
    ideia: 'Olhe as faces: planas ou redondas, com ponta ou sem ponta.',
    partes: [
      {
        t: 'Rola, escorrega ou tem ponta',
        antes: [
          'Debinha pôs objetos numa rampa. A bola, a lata e o chapéu de festa rolam. A caixa só escorrega. **Por quê?**',
        ],
        fig: desenho(
          640,
          140,
          'Seis sólidos com o nome e um objeto parecido: esfera, cilindro, cone, cubo, bloco retangular e pirâmide',
          esfera(52, 84),
          cilindro(158, 84),
          cone(262, 84),
          bloco3d(370, 84, 46, 46, 24),
          bloco3d(480, 84, 70, 34, 24),
          piramide(590, 84),
          ...['esfera', 'cilindro', 'cone', 'cubo', 'bloco', 'pirâmide'].map(
            (s, i) =>
              txt([52, 158, 262, 370, 480, 590][i]!, 116, s, { t: 18 }) +
              txt(
                [52, 158, 262, 370, 480, 590][i]!,
                137,
                ['bola', 'lata', 'chapéu', 'dado', 'caixa', 'telhado'][i]!,
                { t: 16, c: 'cinza' },
              ),
          ),
        ),
        depois: [
          'Todas as faces da caixa são planas, por isso ela não rola. No **cubo**, as 6 faces são quadrados iguais. O nome completo do bloco é **bloco retangular**. O cilindro tem 2 círculos. O cone tem 1 círculo e uma ponta.',
        ],
      },
      {
        t: 'A caixa aberta',
        antes: [
          'Dedé desmontou uma caixinha em forma de cubo. **Quantos quadrados aparecem no papelão?**',
        ],
        fig: desenho(
          640,
          170,
          'Caixas abertas: a do cubo tem seis quadrados; a da pirâmide, um quadrado e quatro triângulos; a do cilindro, dois círculos e um retângulo; a do cone, um círculo e uma fatia',
          cruz(4, 12, 36, true),
          estrelaAberta(246, 66, 44),
          ret(356, 40, 110, 52, { c: 'verdeClaro', ...N }),
          circ(411, 20, 19, { c: 'papel', ...N }),
          circ(411, 112, 19, { c: 'papel', ...N }),
          caminho('M572 12 L514 78 Q572 128 630 78 Z', { c: 'coralClaro', ...N }),
          circ(572, 122, 18, { c: 'papel', ...N }),
          ...[
            [76, 'cubo'],
            [246, 'pirâmide'],
            [411, 'cilindro'],
            [572, 'cone'],
          ].map(([a, s]) => txt(a as number, 164, s!, { t: 18 })),
        ),
        depois: [
          'São 4 em volta, mais o de cima e o de baixo: **6 quadrados**. A caixa aberta mostra todas as faces. Esse desenho se chama **planificação**.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: ponta não é tudo',
      quem: D,
      diz: 'O chapéu de festa tem ponta. Então ele é uma pirâmide!',
      fig: desenho(
        640,
        130,
        'O cone, com um círculo embaixo, e a pirâmide, com um quadrado embaixo',
        cone(120, 92, 36, 84),
        txt(120, 124, 'cone', { t: 18 }),
        circ(230, 64, 26, { c: 'coralClaro', ...N }),
        txt(230, 124, 'círculo embaixo', { t: 16, c: 'cinza' }),
        piramide(420, 92, 78, 84),
        txt(420, 124, 'pirâmide', { t: 18 }),
        ret(526, 40, 48, 48, { c: 'roxoClaro', ...N }),
        txt(550, 124, 'quadrado embaixo', { t: 16, c: 'cinza' }),
      ),
      p: [
        'Os dois têm uma ponta. Olhe embaixo e em volta: o cone tem um círculo e é redondo em volta, por isso rola. A pirâmide só tem faces planas. **O chapéu é um cone.**',
      ],
    },
    lembre: 'Duas faces se encontram numa aresta. As arestas se encontram num vértice.',
    vez: [
      {
        p: 'Quantas faces tem uma caixa de sapato fechada?',
        onde: 'Ela tem',
        r: '6 faces: em cima, embaixo e quatro em volta.',
      },
      {
        p: 'Ligue cada objeto ao nome do sólido parecido.',
        fig: desenho(
          640,
          100,
          'Lata, bola, chapéu e dado em cima; os nomes esfera, cubo, cilindro e cone embaixo',
          cilindro(110, 56, 20, 42),
          esfera(250, 56, 24),
          cone(390, 56, 22, 50),
          bloco3d(530, 56, 34, 34, 16),
          ...['esfera', 'cubo', 'cilindro', 'cone'].map(
            (s, i) =>
              circ(110 + i * 140, 78, 3, { c: 'cinza' }) + txt(110 + i * 140, 98, s, { t: 17 }),
          ),
        ),
        onde: 'A lata é um',
        r: 'A lata é um cilindro, a bola é uma esfera, o chapéu é um cone e o dado é um cubo.',
      },
      {
        p: 'Uma caixa aberta tem 1 quadrado e 4 triângulos. Que sólido ela forma?',
        onde: 'Ela forma',
        r: 'Uma pirâmide de base quadrada.',
      },
    ],
  },
  {
    titulo: 'Figuras planas e figuras congruentes',
    assunto: 'Figuras',
    ideia: 'Olhe os lados e os cantos da figura, não a posição dela.',
    partes: [
      {
        t: 'O nome vem dos lados e dos cantos',
        antes: ['Dedé recortou cinco figuras de papel. **Como saber o nome de cada uma?**'],
        fig: desenho(
          640,
          130,
          'Triângulo, quadrado, retângulo, paralelogramo e trapézio',
          poli(
            [
              [10, 90],
              [100, 90],
              [46, 14],
            ],
            { c: 'coralClaro', ...N },
          ),
          ret(136, 18, 72, 72, { c: 'azulClaro', ...N }),
          ret(244, 30, 112, 60, { c: 'verdeClaro', ...N }),
          poli(
            [
              [388, 90],
              [476, 90],
              [506, 30],
              [418, 30],
            ],
            { c: 'amareloClaro', ...N },
          ),
          poli(
            [
              [530, 90],
              [634, 90],
              [610, 30],
              [554, 30],
            ],
            { c: 'roxoClaro', ...N },
          ),
          ...[
            [55, 'triângulo'],
            [172, 'quadrado'],
            [300, 'retângulo'],
            [446, 'paralelogramo'],
            [582, 'trapézio'],
          ].map(([a, s]) => txt(a as number, 120, s!, { t: 17 })),
        ),
        depois: [
          'O **triângulo** tem 3 lados. O **quadrado** tem 4 lados iguais e 4 cantos retos. O **retângulo** também tem 4 cantos retos.',
          'Lados paralelos são como trilhos: nunca se encontram. O **paralelogramo** tem 2 pares. O **trapézio** tem 1 par. Cada canto se chama **vértice**.',
        ],
      },
      {
        t: 'Figuras congruentes',
        antes: ['Debinha recortou três triângulos. **Quais dois são iguaizinhos?**'],
        fig: desenho(
          640,
          170,
          'Três triângulos na malha: A tem lados de 3 e 2 quadradinhos; B é igual, girado; C tem lados de 6 e 4',
          naMalha(4, 8, 24, 5, 26, [
            [
              [
                [1, 4],
                [4, 4],
                [1, 2],
              ],
              '#9dbcf7',
            ],
            [
              [
                [7, 1],
                [9, 1],
                [9, 4],
              ],
              '#9dbcf7',
            ],
            [
              [
                [14, 5],
                [20, 5],
                [14, 1],
              ],
              '#ffb3a8',
            ],
          ]),
          txt(60, 164, 'A', { t: 20 }),
          txt(220, 164, 'B', { t: 20 }),
          txt(440, 164, 'C', { t: 20 }),
        ),
        depois: [
          'Conte os quadradinhos dos lados que seguem a malha: A tem 3 e 2. B também tem 3 e 2: ele só está girado. **A e B são congruentes**: iguais nos lados e nos cantos. C tem 6 e 4: é maior.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: girar não muda o nome',
      quem: D,
      diz: 'Pendurei o quadrado de ponta para cima. Olha, agora ele virou um balão!',
      fig: desenho(
        640,
        120,
        'Um quadrado reto e o mesmo quadrado de ponta para cima, com quatro lados iguais e quatro cantos retos',
        ret(150, 22, 76, 76, { c: 'azulClaro', ...N }),
        seta(256, 60, 320, 60, { e: 4, curva: 10 }),
        poli(
          [
            [410, 6],
            [464, 60],
            [410, 114],
            [356, 60],
          ],
          { c: 'azulClaro', ...N },
        ),
        ...[
          [410, 22, 45],
          [448, 60, 135],
          [410, 98, 225],
          [372, 60, 315],
        ].map(([a, b]) => circ(a!, b!, 4, { c: 'coral' })),
        certo(500, 60, 15),
      ),
      p: [
        'Confira: 4 lados do mesmo tamanho e 4 cantos retos, como o canto de uma folha. Nada disso mudou quando ele girou. **Continua sendo um quadrado.**',
      ],
    },
    lembre: 'Congruentes: mesmos lados e mesmos cantos, em qualquer posição.',
    vez: [
      {
        p: 'Desenhe na malha um quadrado e outro igual, girado. Como você mostra que os dois são congruentes?',
        fig: desenho(
          640,
          90,
          'Malha de pontos vazia',
          ...Array.from({ length: 105 }, (_, i) =>
            circ(40 + (i % 21) * 28, 6 + Math.floor(i / 21) * 20, 2, { c: 'cinza' }),
          ),
        ),
        linhas: 2,
        r: 'Os quatro lados têm a mesma medida e os cantos são iguais. Se você recortar um, ele cobre o outro.',
      },
      {
        p: 'Quais destas figuras têm 4 lados?',
        fig: desenho(
          640,
          72,
          'Cinco figuras giradas: A, retângulo; B, triângulo; C, trapézio; D, quadrado; E, pentágono',
          grupo(80, 28, ret(-34, -16, 68, 32, { c: 'amareloClaro', ...N }), 1, 30),
          grupo(
            200,
            28,
            poli(
              [
                [-26, -20],
                [28, -8],
                [-8, 26],
              ],
              { c: 'amareloClaro', ...N },
            ),
          ),
          grupo(
            320,
            28,
            poli(
              [
                [-34, 18],
                [34, 18],
                [16, -18],
                [-16, -18],
              ],
              { c: 'amareloClaro', ...N },
            ),
            1,
            180,
          ),
          grupo(440, 28, ret(-19, -19, 38, 38, { c: 'amareloClaro', ...N }), 1, 45),
          grupo(
            560,
            28,
            poli(
              [0, 1, 2, 3, 4].map(
                (i) =>
                  [
                    27 * Math.sin((i * 72 * Math.PI) / 180),
                    -27 * Math.cos((i * 72 * Math.PI) / 180),
                  ] as [number, number],
              ),
              { c: 'amareloClaro', ...N },
            ),
            1,
            15,
          ),
          ...['A', 'B', 'C', 'D', 'E'].map((s, i) => txt(80 + i * 120, 74, s, { t: 17 })),
        ),
        r: 'A, C e D. B tem 3 lados e E tem 5.',
      },
      {
        p: 'Um retângulo tem lados de 5 e 3 quadradinhos. Outro tem lados de 3 e 5. Eles são congruentes?',
        r: 'Sim. Os lados têm as mesmas medidas. Um deles só está girado.',
      },
    ],
  },
  {
    titulo: 'Espelho, dobra e deslize',
    assunto: 'Espelho',
    ideia: 'No espelho, cada ponto fica à mesma distância, do outro lado da linha.',
    partes: [
      {
        t: 'O outro lado do espelho',
        antes: [
          'Debinha pintou meia borboleta. A asa termina a 3 casas da linha. **Onde ela termina do outro lado?**',
        ],
        fig: desenho(
          640,
          210,
          'Malha com a linha do espelho no meio: à esquerda, meia borboleta azul; à direita, a outra metade; a asa termina a três casas da linha dos dois lados',
          malha(140, 6, 10, 5, 36, (c, r) => {
            const d = c < 5 ? 4 - c : c - 5
            return [[1, 2], [0, 1, 2], [0, 1], [0, 1, 2], [1]][r]!.includes(d)
              ? c < 5
                ? 'azul'
                : '#8fb2fa'
              : null
          }),
          traco(
            [
              [320, -2],
              [320, 194],
            ],
            { b: '#ff5fa2', e: 5 },
          ),
          ...[1, 2, 3].map(
            (n) =>
              txt(320 - n * 36 + 18, 66, n, { t: 18, c: 'papel' }) +
              txt(320 + n * 36 - 18, 66, n, { t: 18 }),
          ),
        ),
        depois: [
          'Conte da linha até a ponta da asa: 1, 2, 3. Do outro lado, conte 3 também. **É a mesma distância.** A linha se chama **eixo de simetria**.',
        ],
      },
      {
        t: 'O papel dobrado',
        antes: [
          'Dedé dobrou um papel ao meio e fez 1 furo. **Quantos furos vão aparecer quando ele abrir?**',
        ],
        fig: desenho(
          640,
          160,
          'Papel dobrado com um furo; aberto, o papel tem dois furos à mesma distância da dobra',
          ret(96, 14, 100, 124, { c: 'papel', ...N }),
          ret(90, 8, 100, 124, { c: 'amareloClaro', ...N }),
          traco(
            [
              [190, 8],
              [190, 132],
            ],
            { b: '#ff5fa2', e: 5 },
          ),
          circ(140, 70, 9, { c: 'noite' }),
          txt(144, 164, 'dobrado', { t: 18 }),
          seta(236, 70, 300, 70, { e: 4 }),
          ret(340, 8, 200, 124, { c: 'amareloClaro', ...N }),
          traco(
            [
              [440, 8],
              [440, 132],
            ],
            { b: '#ff5fa2', e: 4, tracejado: true },
          ),
          circ(390, 70, 9, { c: 'noite' }),
          circ(490, 70, 9, { c: 'noite' }),
          seta(434, 96, 394, 96, { e: 2.5 }),
          seta(446, 96, 486, 96, { e: 2.5 }),
          txt(440, 164, 'aberto', { t: 18 }),
        ),
        depois: [
          'O papel dobrado tem 2 camadas, e o furo passa pelas duas. **Aparecem 2 furos**, um de cada lado da dobra, à mesma distância. A dobra funciona como o espelho.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: copiar não é espelhar',
      quem: 'zappy',
      diz: 'Para fazer o outro lado do espelho, é só copiar igualzinho!',
      fig: desenho(
        640,
        140,
        'Uma figura e a cópia sem virar, errada; a mesma figura e o reflexo, certo',
        ...[0, 1].map((k) => {
          const X = 30 + k * 310
          const f = (c: number, r: number) => (r === 2 ? c >= 0 && c <= 2 : c === 0)
          return (
            malha(X, 6, 8, 3, 32, (c, r) =>
              c < 4
                ? f(c - 1, r) && c > 0
                  ? 'azul'
                  : null
                : k
                  ? f(6 - c, r)
                    ? '#8fb2fa'
                    : null
                  : f(c - 4, r)
                    ? '#ffb3a8'
                    : null,
            ) +
            traco(
              [
                [X + 128, 0],
                [X + 128, 108],
              ],
              { b: '#ff5fa2', e: 5 },
            ) +
            txt(X + 110, 134, k ? 'espelho' : 'deslize', { t: 18 }) +
            (k ? certo(X + 170, 128, 13) : errado(X + 170, 128, 13))
          )
        }),
      ),
      p: [
        'Copiar igual, sem virar, é **deslizar**. O espelho troca a esquerda pela direita: o que está perto da linha continua perto, e o que está longe continua longe.',
      ],
    },
    lembre: 'Conte as casas da figura até a linha. Conte o mesmo tanto do outro lado.',
    vez: [
      {
        p: 'Um papel foi dobrado ao meio e furado 3 vezes, longe da dobra. Quantos furos há no papel aberto?',
        onde: 'Há',
        r: '6 furos. Cada furo passa pelas duas camadas: 3 e mais 3.',
      },
      {
        p: 'A linha rosa é o espelho. Pinte o outro lado da figura.',
        fig: desenho(
          640,
          116,
          'Malha com metade de uma figura pintada à esquerda da linha',
          malha(180, 4, 10, 4, 28, (c, r) => {
            const d = 4 - c
            return d >= 0 && ([[0], [0, 1], [0, 1, 2, 3], [1]][r] ?? []).includes(d) ? 'azul' : null
          }),
          traco(
            [
              [320, -2],
              [320, 122],
            ],
            { b: '#ff5fa2', e: 5 },
          ),
        ),
        onde: 'Pintei quantas casas?',
        r: '8 casas. Do outro lado, a partir da linha: 1 casa na primeira fila, 2 na segunda e 4 na terceira. Na quarta, só a segunda casa.',
      },
      {
        p: 'Uma casa pintada é a quarta depois da linha. No espelho, onde ela fica?',
        r: 'Também na quarta casa, do outro lado da linha.',
      },
    ],
  },
  {
    titulo: 'Horas, minutos e segundos',
    assunto: 'Relógio',
    ideia: 'O ponteiro pequeno diz a hora. O grande conta os minutos.',
    partes: [
      {
        t: 'Dois ponteiros, duas contagens',
        antes: ['Dedé quer saber que horas são. **O que cada ponteiro diz?**'],
        fig: desenho(
          640,
          210,
          'Relógio marcando 4 horas e 10 minutos, com os minutos contados de cinco em cinco, e o relógio digital com 4:10',
          relogio(180, 104, 92, 4, 10),
          txt(245, 14, '5', { t: 20, c: 'azul' }),
          txt(280, 54, '10', { t: 20, c: 'azul' }),
          txt(400, 50, 'pequeno: passou do 4', { a: 'start', t: 19 }),
          txt(400, 82, 'grande: 5, 10 minutos', { a: 'start', t: 19, c: 'azul' }),
          ret(420, 112, 160, 74, { c: 'noite', r: 12 }),
          txt(500, 166, '4:10', { t: 46, c: 'amarelo' }),
        ),
        depois: [
          'O pequeno passou do 4: são 4 horas e alguma coisa. O grande anda 5 minutos de um número para o outro: até o 1, 5; até o 2, 10. **São 4 horas e 10 minutos.**',
        ],
      },
      {
        t: 'Quanto falta para a hora',
        antes: ['São 2h40. Debinha vai ligar para a avó às 3 horas. **Quantos minutos faltam?**'],
        fig: desenho(
          640,
          120,
          'Relógio marcando 2h40 e uma barra de 60 minutos com 40 passados e 20 que faltam',
          relogio(66, 58, 56, 2, 40),
          txt(400, 18, '1 hora = 60 minutos', { t: 19 }),
          barra(
            170,
            32,
            50,
            [
              [300, '40 minutos passaram', 'azulClaro'],
              [150, 'faltam 20', 'amarelo'],
            ],
            { t: 18 },
          ),
          txt(170, 108, '2h', { t: 18 }),
          txt(470, 108, '2h40', { t: 18 }),
          txt(620, 108, '3h', { t: 18 }),
        ),
        depois: [
          'Uma hora tem 60 minutos. Já passaram 40. De 40 até 60: 10, 20. **Faltam 20 minutos.**',
          'Para saber quando algo começou, volte no relógio. Acabou às 5h e durou 20 minutos? Começou às 4h40.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: o número 2 do relógio',
      quem: 'zappy',
      diz: 'O ponteiro grande está no 2. Então são 2 minutos!',
      fig: desenho(
        640,
        80,
        'Do 12 ao 6, cada número do relógio com os minutos embaixo: 0, 5, 10, 15, 20, 25 e 30',
        tabela(
          20,
          4,
          [140, 65, 65, 65, 65, 65, 65, 65],
          [
            ['número', 12, 1, 2, 3, 4, 5, 6],
            ['minutos', 0, 5, 10, 15, 20, 25, 30],
          ],
          { h: 36, t: 19, marca: (_, c) => (c === 3 ? 'amarelo' : null) },
        ),
      ),
      p: [
        'Aquele 2 serve para as horas. Para os minutos, conte de 5 em 5 a partir do 12: no 1, são 5; no 2, são **10 minutos**.',
      ],
    },
    lembre: '1 hora tem 60 minutos. 1 minuto tem 60 segundos.',
    vez: [
      {
        p: 'São 7:35. Quantos minutos faltam para as 8 horas?',
        onde: 'Faltam',
        r: '25 minutos: de 35 até 60.',
      },
      {
        p: 'Que horas este relógio marca?',
        fig: desenho(
          640,
          130,
          'Relógio de ponteiros marcando 3 horas e 25 minutos',
          relogio(320, 64, 62, 3, 25),
        ),
        onde: 'São',
        r: '3 horas e 25 minutos. O pequeno passou do 3. O grande está no 5: 5, 10, 15, 20, 25.',
      },
      {
        p: 'Um passeio acabou às 6 horas e durou 30 minutos. A que horas ele começou?',
        onde: 'Ele começou às',
        r: '5h30: volte 30 minutos no relógio.',
      },
    ],
  },
  {
    titulo: 'Litro, quilo e metro',
    assunto: 'Medidas',
    ideia: 'Coisa grande, unidade grande. Coisa pequena, unidade pequena.',
    partes: [
      {
        t: 'Quanto cabe em 1 litro',
        antes: [
          'Dedé vai fazer 1 litro de suco. O copo dele é de 200 mililitros. **Quantos copos cheios completam a jarra?**',
        ],
        fig: desenho(
          640,
          160,
          'Cinco copos de 200 mililitros, contados até 1000, e a jarra cheia até a marca de 1 litro',
          ...[1, 2, 3, 4, 5].map(
            (n) =>
              copo(50 + (n - 1) * 78, 86, '200', 56) +
              txt(50 + (n - 1) * 78, 116, n * 200, { t: 19, c: 'azul' }),
          ),
          seta(412, 66, 458, 66, { e: 4 }),
          jarra(530, 140, 1, 128),
          txt(530, 90, '1 L', { t: 26 }),
        ),
        depois: [
          '**1 litro são 1000 mililitros.** Conte de 200 em 200: 200, 400, 600, 800, 1000. **São 5 copos.**',
          'Com o peso é parecido: 1 quilo são 1000 gramas. O pouquinho de sal de um biscoito vem em miligramas: 1000 miligramas formam 1 grama.',
        ],
      },
      {
        t: 'Do milímetro ao metro',
        antes: [
          'Debinha quer uma fita de 1 metro. Cada pedaço tem 25 centímetros. **Quantos pedaços ela emenda?**',
        ],
        fig: desenho(
          640,
          150,
          'Fita de um metro e quatro pedaços de 25 centímetros embaixo; ao lado de uma régua, 1 centímetro com dez milímetros',
          barra(20, 6, 34, [[600, '1 metro = 100 cm', 'roxoClaro']], { t: 18 }),
          barra(
            20,
            48,
            34,
            Array.from(
              { length: 4 },
              () => [150, '25 cm', 'amareloClaro'] as [number, string, 'amareloClaro'],
            ),
            { t: 18 },
          ),
          ...[25, 50, 75, 100].map((n, i) =>
            txt(170 + i * 150 - (i === 3 ? 14 : 0), 106, n, { t: 19, c: 'azul' }),
          ),
        ),
        depois: [
          '**1 metro são 100 centímetros.** Conte de 25 em 25: 25, 50, 75, 100. **São 4 pedaços.**',
          'Uma formiga é pequena: use os risquinhos da régua. **1 centímetro são 10 milímetros.**',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: 500 ou 2?',
      quem: D,
      diz: 'A garrafinha tem 500 mL. A garrafa grande tem 2 litros. Como 500 é maior que 2, a garrafinha tem mais!',
      fig: desenho(
        640,
        90,
        'Dois litros são duas barras de 1000 mililitros; a garrafinha tem 500 mililitros',
        txt(124, 32, 'garrafa', { a: 'end', t: 18 }),
        barra(
          138,
          6,
          36,
          [
            [230, '1000 mL', 'azulClaro'],
            [230, '1000 mL', 'azulClaro'],
          ],
          { t: 17 },
        ),
        txt(124, 78, 'garrafinha', { a: 'end', t: 18 }),
        barra(138, 52, 36, [[115, '500 mL', 'coralClaro']], { t: 17 }),
      ),
      p: [
        'Ponha tudo na mesma unidade: 2 litros são 2000 mililitros. 2000 é mais que 500. **A garrafa grande tem mais.**',
      ],
    },
    lembre: '1 litro = 1000 mL. 1 quilo = 1000 g. 1 metro = 100 cm. 1 cm = 10 mm.',
    vez: [
      {
        p: 'Quantos copos de 250 mL enchem uma garrafa de 1 litro?',
        onde: 'São',
        r: '4 copos: 250, 500, 750, 1000.',
      },
      {
        p: 'O que você usa para medir cada coisa: milímetros, metros, gramas ou quilos?',
        fig: desenho(
          640,
          76,
          'Tabela para completar: uma formiga, uma sala, uma maçã e uma melancia',
          tabela(
            20,
            2,
            [150, 150, 150, 150],
            [
              ['a formiga', 'a sala', 'o peso da maçã', 'o da melancia'],
              ['', '', '', ''],
            ],
            { h: 34, t: 16 },
          ),
        ),
        onde: 'Para a sala, uso',
        r: 'Formiga: milímetros. Sala: metros. Maçã: gramas. Melancia: quilos.',
      },
      { p: 'Quantos milímetros há em 3 centímetros?', onde: 'Há', r: '30 milímetros: 10, 20, 30.' },
    ],
  },
  {
    titulo: 'Vai sair? A chance',
    assunto: 'Chance',
    ideia: 'Antes de dizer o que vai sair, veja tudo o que pode sair.',
    partes: [
      {
        t: 'Quem tem mais chance',
        antes: [
          'Debinha pôs 4 bolas num saco: 3 amarelas e 1 azul. Ela vai tirar uma sem olhar. **Que cor tem mais chance de sair?**',
        ],
        fig: desenho(
          640,
          130,
          'Saco com três bolas amarelas e uma azul; o que pode sair: amarela, com três bolas, ou azul, com uma',
          saco(130, 10, ['amarelo', 'amarelo', 'azul', 'amarelo']),
          txt(300, 24, 'O que pode sair:', { a: 'start', t: 18, c: 'cinza' }),
          txt(300, 64, 'amarela', { a: 'start', t: 20 }),
          ...[0, 1, 2].map((i) => bola(410 + i * 34, 57, 13, 'amarelo')),
          txt(300, 108, 'azul', { a: 'start', t: 20 }),
          bola(410, 101, 13, 'azul'),
        ),
        depois: [
          'Pode sair amarela ou azul. Há 3 amarelas e só 1 azul. **A amarela tem mais chance.** A azul tem menos chance, mas também pode sair.',
        ],
      },
      {
        t: 'Do impossível ao certo',
        antes: ['Dedé quer tirar uma bola verde. **Em qual saco é certo que ela sai?**'],
        fig: desenho(
          640,
          160,
          'Quatro sacos: só vermelhas, verde é impossível; uma verde e cinco vermelhas, pouca chance; cinco verdes e uma vermelha, muita chance; só verdes, é certo',
          ...(
            [
              [[0, 5], ['impossível']],
              [
                [1, 5],
                ['pouca', 'chance'],
              ],
              [
                [5, 1],
                ['muita', 'chance'],
              ],
              [[5, 0], ['é certo']],
            ] as [[number, number], string[]][]
          ).map(
            ([[v, r], s], i) =>
              saco(82 + i * 158, 4, [...Array(v).fill('verde'), ...Array(r).fill('coral')]) +
              linhas(82 + i * 158, 126, s, { t: 18, c: ['coral', 'noite', 'noite', 'verde'][i]! }),
          ),
        ),
        depois: [
          'No último: todas são verdes, então é **certo** que sai verde. No primeiro não há verde nenhuma: é **impossível**. Nos outros dois, a verde pode sair, com pouca ou com muita chance.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: mais chance não é certeza',
      quem: D,
      diz: 'O saco tem 3 amarelas e só 1 azul. É certo que sai amarela!',
      fig: desenho(
        640,
        110,
        'Debinha tirou a bola azul do saco que tinha três amarelas e uma azul',
        saco(180, 6, ['amarelo', 'amarelo', 'amarelo']),
        seta(250, 50, 330, 50, { e: 4 }),
        bola(376, 50, 24, 'azul'),
        rosto(B, 470, 52, 38, 'coralClaro'),
        txt(376, 106, 'saiu a azul!', { t: 18, c: 'azul' }),
      ),
      p: [
        'Debinha tirou uma bola, e saiu a azul. Pode acontecer: a azul estava no saco. **Certo** é só quando não existe outra possibilidade.',
      ],
    },
    lembre: 'Pouca chance não é impossível. Muita chance não é certeza.',
    vez: [
      {
        p: 'Num saco há 4 bolas verdes e 1 amarela. O que tem mais chance de sair? É certo que sai?',
        linhas: 2,
        r: 'A verde tem mais chance, porque há mais verdes. Não é certo: a amarela também pode sair.',
      },
      {
        p: 'Num saco só há bolas vermelhas. Sair uma azul é certo, tem pouca chance ou é impossível?',
        r: 'É impossível: não há azul no saco.',
      },
      {
        p: 'Pinte as 6 bolas de azul e de vermelho. As duas cores aparecem, e a azul tem mais chance.',
        fig: desenho(
          640,
          44,
          'Seis bolas sem cor',
          ...[0, 1, 2, 3, 4, 5].map((i) => circ(190 + i * 52, 22, 18, { c: 'papel', ...N })),
        ),
        onde: 'Pintei de azul',
        r: '4 ou 5 bolas azuis, e o resto de vermelho. Com 3 e 3, a chance é igual.',
      },
    ],
  },
  {
    titulo: 'A pesquisa da turma',
    assunto: 'Gráficos',
    ideia: 'Conte cada resposta uma vez só: contou, marca.',
    partes: [
      {
        t: 'Da pergunta ao gráfico',
        antes: [
          'Debinha perguntou na turma: qual suco você prefere? **Como contar sem esquecer nem repetir ninguém?**',
        ],
        fig: desenho(
          640,
          180,
          'Tabela com risquinhos: laranja 5, uva 3, limão 2; ao lado, o gráfico de quadradinhos com as mesmas quantidades',
          ...(
            [
              ['laranja', 5],
              ['uva', 3],
              ['limão', 2],
            ] as [string, number][]
          ).map(
            ([s, n], i) =>
              ret(6, 26 + i * 44, 268, 44, { c: 'papel', b: 'cinza', e: 1.5 }) +
              txt(20, 55 + i * 44, s, { a: 'start', t: 19 }) +
              Array.from({ length: n }, (_, k) =>
                traco(
                  [
                    [116 + k * 18, 38 + i * 44],
                    [116 + k * 18, 58 + i * 44],
                  ],
                  { e: 3.4, b: 'azul' },
                ),
              ).join('') +
              txt(248, 55 + i * 44, n, { t: 21 }),
          ),
          seta(292, 92, 332, 92, { e: 4 }),
          colunas(370, 160, 27, 92, [
            ['laranja', 5, LARANJA],
            ['uva', 3, 'roxoClaro'],
            ['limão', 2, 'verdeClaro'],
          ]),
          txt(484, 14, 'Suco preferido da turma', { t: 16, c: 'cinza' }),
        ),
        depois: [
          'A cada resposta, faça um risquinho. Depois, cada risquinho vira um quadradinho no gráfico. A coluna mais alta mostra o que mais aparece: **laranja**.',
        ],
      },
      {
        t: 'Linha e coluna',
        antes: [
          'Dedé perguntou como cada pessoa vai à escola, de manhã e à tarde. **Quantas vão a pé de manhã?**',
        ],
        fig: desenho(
          640,
          170,
          'Tabela de dupla entrada: a pé, 4 de manhã e 2 à tarde; ônibus, 1 e 3; bicicleta, 1 e 1; o 4 está em destaque',
          tabela(
            110,
            6,
            [170, 130, 130],
            [
              ['', 'manhã', 'tarde'],
              ['a pé', 4, 2],
              ['ônibus', 1, 3],
              ['bicicleta', 1, 1],
            ],
            {
              h: 40,
              t: 20,
              marca: (l, c) =>
                l === 1 && c === 1
                  ? 'amarelo'
                  : l === 1 || (c === 1 && l > 0)
                    ? 'amareloClaro'
                    : null,
            },
          ),
        ),
        depois: [
          'A linha diz o jeito de ir. A coluna diz a turma. Siga a linha “a pé” e a coluna “manhã”: elas se encontram no **4**.',
          'Para saber quantas pessoas responderam, junte tudo: 4 + 2 + 1 + 3 + 1 + 1 = 12.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: a diferença',
      quem: D,
      diz: 'Quantas pessoas vão a pé a mais do que de bicicleta? A coluna tem 6. São 6 a mais!',
      fig: desenho(
        640,
        150,
        'Colunas de a pé, com seis, e de bicicleta, com duas; as quatro que passam estão em destaque',
        colunas(
          220,
          124,
          20,
          150,
          [
            ['a pé', 6, 'azulClaro'],
            ['bicicleta', 2, 'verdeClaro'],
          ],
          (c, k) => (c === 0 && k > 1 ? 'amarelo' : null),
          2.6,
        ),
        traco(
          [
            [196, 84],
            [450, 84],
          ],
          { e: 2.4, b: 'coral', tracejado: true },
        ),
        txt(180, 50, '4 a mais', { a: 'end', t: 20, c: 'coral' }),
      ),
      p: [
        'Até o 2, as colunas empatam. Conte só o que passa: 3, 4, 5, 6. **São 4 a mais.** “A mais” pede a diferença, e não a coluna inteira.',
      ],
    },
    lembre: '“Quantos a mais” compara duas colunas. “Quantos ao todo” junta todas.',
    vez: [
      {
        p: 'Numa pesquisa, 9 pessoas escolheram futebol e 5 escolheram vôlei. Quantas escolheram futebol a mais?',
        onde: 'São',
        r: '4 pessoas a mais: de 5 até 9 faltam 4.',
      },
      {
        p: 'Quantas crianças da tarde escolheram corda?',
        fig: desenho(
          640,
          98,
          'Tabela: bola, 5 de manhã e 3 à tarde; corda, 2 de manhã e 4 à tarde',
          tabela(
            150,
            2,
            [120, 110, 110],
            [
              ['', 'manhã', 'tarde'],
              ['bola', 5, 3],
              ['corda', 2, 4],
            ],
            { h: 31, t: 18 },
          ),
        ),
        r: '4 crianças: a linha “corda” encontra a coluna “tarde”.',
      },
      {
        p: 'Nessa mesma tabela, quantas crianças responderam ao todo?',
        onde: 'Responderam',
        r: '14 crianças: 5 + 3 + 2 + 4.',
      },
    ],
  },
  {
    titulo: 'Pistas, pares e verdade',
    assunto: 'Pistas',
    ideia: 'Teste cada pista e tire o que não combina, até sobrar um só.',
    partes: [
      {
        t: 'A pista que vem primeiro',
        antes: [
          'Dedé escondeu um carrinho, uma bola e um pião em três caixas. Pista 1: a bola não está na azul. Pista 2: o carrinho está na vermelha. **Onde está cada brinquedo?**',
        ],
        fig: desenho(
          640,
          170,
          'Tabela de pistas: carrinho na vermelha, bola na verde e pião na azul; as outras casas têm um xis',
          ...['vermelha', 'azul', 'verde'].map(
            (s, i) =>
              ret(200 + i * 130, 4, 130, 36, {
                c: ['coralClaro', 'azulClaro', 'verdeClaro'][i]!,
                b: 'cinza',
                e: 1.5,
              }) + txt(265 + i * 130, 29, s, { t: 19 }),
          ),
          ...['carrinho', 'bola', 'pião'].map(
            (s, l) =>
              ret(70, 40 + l * 42, 130, 42, { c: 'papel', b: 'cinza', e: 1.5 }) +
              txt(135, 68 + l * 42, s, { t: 19 }) +
              [0, 1, 2]
                .map(
                  (c) =>
                    ret(200 + c * 130, 40 + l * 42, 130, 42, { c: 'papel', b: 'cinza', e: 1.5 }) +
                    (c === [0, 2, 1][l]
                      ? certo(265 + c * 130, 61 + l * 42, 14)
                      : errado(265 + c * 130, 61 + l * 42, 11)),
                )
                .join(''),
          ),
        ),
        depois: [
          'Comece pela pista que só deixa um lugar: a 2. Carrinho na vermelha. A bola não pode ficar na vermelha nem na azul: sobra a **verde**. O pião fica na **azul**.',
        ],
      },
      {
        t: 'Par ou ímpar',
        antes: ['Debinha tem 9 bonecos e quer pôr todos em duplas. **Todos vão ter uma dupla?**'],
        fig: desenho(
          640,
          110,
          'Nove bonecos: quatro duplas e um sozinho',
          ...[0, 1, 2, 3].map(
            (i) =>
              ret(8 + i * 134, 4, 122, 84, { c: 'papel', b: 'linha', e: 2, r: 12 }) +
              boneca(42 + i * 134, 18) +
              boneca(96 + i * 134, 18) +
              txt(69 + i * 134, 114, i + 1, { t: 19, c: 'azul' }),
          ),
          boneca(590, 18, 'amarelo'),
          txt(590, 114, 'sozinho', { t: 18, c: 'coral' }),
        ),
        depois: [
          'São 4 duplas, e sobra 1. **9 é ímpar.** Se chegar mais um boneco, ele forma a dupla que faltava: **10 é par**. Número par não deixa ninguém sozinho.',
        ],
      },
    ],
    engano: {
      t: 'Olho no engano: confira todas as placas',
      quem: D,
      diz: 'Só uma placa é verdadeira. Testei o pote amarelo, e a placa dele combinou. O botão está nele!',
      fig: desenho(
        640,
        150,
        'Três potes com placas: amarelo, o botão está aqui; azul, o botão não está aqui; roxo, o botão não está no amarelo',
        placaDePote(100, 12, 'amarelo', 'amarelo', ['O botão', 'está aqui.']),
        placaDePote(320, 12, 'azul', 'azul', ['O botão', 'não está aqui.']),
        placaDePote(540, 12, 'roxo', 'roxo', ['O botão não', 'está no amarelo.']),
      ),
      p: [
        'Botão no amarelo: a placa azul também fica verdadeira. São 2, não pode. Botão no roxo: a azul e a roxa são verdadeiras. Não pode. Botão no azul: só a roxa é verdadeira. **O botão está no azul.**',
      ],
    },
    lembre: 'Suponha um caso, confira todas as frases e veja se combina.',
    vez: [
      {
        p: 'Debinha, Dedé e Zappy escolheram uma cor cada um. Debinha não escolheu azul. Dedé escolheu verde. Qual é a cor de cada um?',
        fig: desenho(
          640,
          116,
          'Tabela vazia com Debinha, Dedé e Zappy nas linhas e azul, verde e roxo nas colunas',
          tabela(
            120,
            2,
            [100, 100, 100, 100],
            [
              ['', 'azul', 'verde', 'roxo'],
              ['Debinha', '', '', ''],
              ['Dedé', '', '', ''],
              ['Zappy', '', '', ''],
            ],
            { h: 28, t: 17 },
          ),
        ),
        r: 'Dedé: verde. Debinha não ficou com azul nem com verde: é roxo. Zappy ficou com azul.',
      },
      {
        p: 'O número 14 é par ou ímpar? E o 17?',
        r: '14 é par: 7 duplas. 17 é ímpar: 8 duplas, e sobra 1.',
      },
      {
        p: 'Você tem um número par de meias e ganha mais uma. Fica par ou ímpar?',
        r: 'Ímpar: a meia nova fica sem dupla.',
      },
    ],
  },
]
